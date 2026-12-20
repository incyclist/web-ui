import { useUserSettings } from 'incyclist-services';
import {EventLogger} from 'gd-eventlog'
import { api, hasFeature } from '../../utils/electron/integration';
import { usePath,fs, AppInfoBinding } from '..';
import { reportSaveFailure } from '../../utils/saveFailure';

const isValidPath = (path) => typeof path === 'string' && path.length > 0

const isStorageFullError = (err) => /ENOSPC|no space left/i.test(err?.message ?? '')

const isAccessDeniedError = (err) => /EPERM|EACCES/.test(err?.message ?? '')

// Windows paths are not case sensitive and can use both separators
const normalizeDir = (dir) => {
    const isWindowsPath = /^[a-z]:|\\/i.test(dir)
    const unified = dir.replaceAll('\\', '/').replace(/\/$/, '')
    return isWindowsPath ? unified.toLowerCase() : unified
}

const isSameOrChildDir = (dir, parent) => `${normalizeDir(dir)}/`.startsWith(`${normalizeDir(parent)}/`)

export class RepositoryAppBinding  { // implements extends AbstractJsonRepositoryBinding
    static _instance; 
    
    static getInstance() {
        if (!RepositoryAppBinding._instance)
            RepositoryAppBinding._instance = new RepositoryAppBinding()
        return RepositoryAppBinding._instance
    }

    
    constructor() {
        
        this.baseDir = AppInfoBinding.getInstance().getAppInfo()?.appDir;
        this.repositories = {}
        this.pathErrorLogged = {}
        this.accessDeniedLogged = {}
        this.queues = new Map()
        this.logger  = new EventLogger('Repository')
    }

    /**
     * The app directory is looked up again as long as it is not known, so that a value that was not (yet) available when 
     * the binding was created does not stay unusable for the whole session
     */
    getBaseDir() {
        if (!isValidPath(this.baseDir)) {
            try {
                this.baseDir = AppInfoBinding.getInstance().getAppInfo()?.appDir
            }
            catch { /* handled by the caller */ }
        }
        return this.baseDir
    }

    getRepoFromUserSettings(name) {
        try {
            const repo =  useUserSettings().get(`repo.${name}`)
            return isValidPath(repo) ? repo : null
        }
        catch {
            return null;
        }

    }

    /**
     * @returns the directory of the repository, or null if it could not be determined
     */
    getPath(name) {
        const configured = this.getRepoFromUserSettings(name)
        if (configured)
            return configured

        const baseDir = this.getBaseDir()
        if (!isValidPath(baseDir))
            return null

        const repoDir = usePath().join( baseDir, name)
        return isValidPath(repoDir) ? repoDir : null
    }

    /**
     * Returns the directory of a repository. If it could not be determined when the repository was created, 
     * it is determined (and created) now
     */
    async getRepoDir(repo) {
        if (isValidPath(repo.repoDir))
            return repo.repoDir

        const repoDir = this.getPath(repo.name)
        if (!repoDir)
            return null

        repo.status = await fs.ensureDir(repoDir)
        repo.repoDir = repoDir
        return repoDir
    }

    async getFileName(repo, resourceName) {
        const repoDir = await this.getRepoDir(repo)
        if (!repoDir)
            return null

        const fileName = usePath().join(repoDir, `${resourceName}.json`)
        return isValidPath(fileName) ? fileName : null
    }

    // only log the types - the values are paths that contain the name of the user
    logPathError(repoName, resourceName, fn) {
        if (this.pathErrorLogged[repoName])
            return
        this.pathErrorLogged[repoName] = true

        let settingType
        try { settingType = typeof useUserSettings().get(`repo.${repoName}`) } catch { settingType = 'error' }

        this.logger.logEvent({
            message:'error', fn, repo:repoName, resource:resourceName, error:'repository path not available',
            baseDirType: typeof this.baseDir, repoDirType: typeof this.repositories[repoName]?.repoDir, settingType
        })
    }

    // the computer does not allow the app to write: not a malfunction of the app, the user has to solve it
    onAccessDenied(repo, logInfo, err) {
        // the user is only warned about the data folder of the app, not about folders which were configured elsewhere
        const appDir = this.getBaseDir()
        if (isValidPath(appDir) && isSameOrChildDir(repo.repoDir, appDir))
            reportSaveFailure(repo.repoDir)

        // every further write to the repository fails as well, one warning is enough
        if (this.accessDeniedLogged[repo.name])
            return
        this.accessDeniedLogged[repo.name] = true
        this.logger.logEvent({message:'write failed', ...logInfo, reason:'access denied', error:err.message})
    }

    async create(name) {

        const repoDir = this.getPath(name)
        const status = repoDir ? await fs.ensureDir(repoDir) : false

        const repo = {
            name,
            status,
            repoDir, 
            read: async (resource)=>{ return await this.read(name,resource)},
            write: async (resource,data)=>{ return await this.write(name,resource,data)},
            /** true if the last write failed because the storage is full */
            isStorageFull: ()=> this.repositories[name]?.storageFull===true,
            delete:  async (resource)=>{ return await this.delete(name,resource)},
            list: async()=>{ return await this.list(name)}
        }
        this.repositories[name] = repo
        return repo
        
    }

    async get(name) {
        const repo = this.repositories[name]
        if (!repo)
            return null
        return repo
    }

    async list(name) {
        const repoDir = this.getPath(name)
        if (!repoDir) {
            this.logPathError(name, undefined, 'list')
            return []
        }

        const names = await fs.readdir(repoDir)   
        return names
    }
 
    async release(name) {
        delete this.repositories[name]
        return true;
    }

    /**
     * Runs the operations on one file one after the other, in the order in which they were called. 
     * The operation is queued synchronously, so that parallel callers cannot overtake each other
     */
    enqueue(repoName, resourceName, operation) {
        const key = `${repoName}/${resourceName}`
        const previous = this.queues.get(key) ?? Promise.resolve()
        const result = previous.then(operation)

        // a failed operation must not block the following ones
        const tail = result.catch(() => { /* reported to the caller of this operation */ }).then(() => {
            if (this.queues.get(key) === tail)
                this.queues.delete(key)
        })
        this.queues.set(key, tail)

        return result
    }

    async read(repoName,resourceName){
        return this.enqueue(repoName, resourceName, () => this.readFile(repoName, resourceName))
    }

    async readFile(repoName,resourceName){

        const repo= await this.get(repoName)
        const fileName = await this.getFileName(repo, resourceName)
        if (!fileName) {
            this.logPathError(repoName, resourceName, 'read')
            return null
        }

        try {
            const str = await fs.readFile(fileName,  {encoding:'utf8',flag:'r'})
            return JSON.parse(str)
        }
        catch(err) {
            return null;
        }

    }

    async delete(repoName,resourceName){
        return this.enqueue(repoName, resourceName, () => this.deleteFile(repoName, resourceName))
    }

    async deleteFile(repoName,resourceName){

        try {
            if (hasFeature('fileSystem.unlink')) {
                const repo= await this.get(repoName)
                const fileName = await this.getFileName(repo, resourceName)
                if (!fileName) {
                    this.logPathError(repoName, resourceName, 'delete')
                    return false
                }
                return await api.fs.unlink(fileName)
                
            }
            // not yet implemented in App
            // workaround: write empty file

            // already queued: writing through write() would wait for this delete
            return await this.writeFile(repoName,resourceName,{})
        }
        catch(err) {
            if (err.message?.startsWith('ENOENT'))
                return true
            throw err
        }
    }

    async write(repoName,resourceName,data){
        if (data===undefined)
            return;

        return this.enqueue(repoName, resourceName, () => this.writeFile(repoName, resourceName, data))
    }

    async writeFile(repoName,resourceName,data){

        const repo= await this.get(repoName)
        const fileName = await this.getFileName(repo, resourceName)
        if (!fileName) {
            this.logPathError(repoName, resourceName, 'write')
            return false
        }

        const promise = new Promise (async done=> {
            const str = JSON.stringify(data)
            const bytes = str.length
            let tryNo = 0,writeOK=false, written
            let bytesWritten;

            // If the app can rename files, the data is written to a temporary file first and renamed over the target
            // afterwards. A write that fails half way (e.g. disk full) then leaves the previous content of the target
            // untouched, instead of a truncated file
            const useTemp = fs.canRename?.()===true
            const target = useTemp ? `${fileName}.tmp` : fileName
            const removeTemp = async () => { if (useTemp) await fs.unlink(target).catch( () => { /* nothing to clean up */ }) }
            
            try {                
                while (tryNo<3 && !writeOK) {
                    await fs.writeFile(target, str, {encoding:'utf8',flag:'w'})
                    written = await fs.readFile(target,  {encoding:'utf8',flag:'r'})
                    bytesWritten = written.length

                    writeOK =  (bytesWritten===bytes) 
                    if (!writeOK)
                        tryNo++
                }

                if (!writeOK) {
                    const logInfo = {repo:repoName, resource:resourceName,bytes,bytesWritten}
                    this.logger.logEvent({message:'warning', fn:'write', ...logInfo, error:'could not write all bytes'})
                    await removeTemp()
                    done(false)
                    return
                }

                JSON.parse(written)
                if (useTemp) {
                    const renamed = await fs.rename(target, fileName)
                    if (!renamed) {
                        // legacy app without rename support: write the verified content in place
                        await removeTemp()
                        await fs.writeFile(fileName, str, {encoding:'utf8',flag:'w'})
                    }
                }
                repo.storageFull = false
                done(true)
            }
            catch (err) {
                await removeTemp()

                const logInfo = {repo:repoName, resource:resourceName,bytes,bytesWritten}
                if ( bytes<100) logInfo.data = str

                if (isStorageFullError(err)) {
                    // not a malfunction of the app: the user has to free up space. Reported to the caller (see isStorageFull())
                    repo.storageFull = true
                    this.logger.logEvent({message:'write failed', ...logInfo, reason:'storage full', error:err.message})
                }
                else if (isAccessDeniedError(err)) {
                    this.onAccessDenied(repo, logInfo, err)
                }
                else {
                    this.logger.logEvent({message:'error', fn:'write', ...logInfo, error:err.message, stack:err.stack})
                }
                done(false)
            }

        })


        try {
            return await promise
        }
        catch(err) {
            this.logger.logEvent({message:'error', fn:'write',  error:err.message, stack:err.stack})
            return false
        }

    }

}