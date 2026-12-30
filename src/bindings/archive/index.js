import { api, hasFeature } from '../../utils'

/**
 * Desktop binding for unpacking ZIP files (the Electron shell does the work). Not available in the browser or
 * on a shell without the `archive-unzip` capability: callers must check `isSupported()`.
 */
export class ArchiveBinding {

    isSupported() {
        try {
            return hasFeature('archive-unzip') && typeof api?.archive?.unzip === 'function'
        }
        catch {
            return false
        }
    }

    /**
     * @param {string} file the ZIP file
     * @param {string} dest the folder to create
     * @param {{replace?: boolean, maxBytes?: number, maxEntries?: number}} [opts]
     * @returns {Promise<{files:number, bytes:number}>}
     * @throws {Error} with a `code` (see `ArchiveError` in incyclist-services)
     */
    async unzip(file, dest, opts) {
        if (!this.isSupported()) {
            const err = new Error('unpacking archives is not supported here')
            err.code = 'unzip-failed'
            throw err
        }

        const res = await api.archive.unzip(file, dest, opts)
        if (!res?.success) {
            const err = new Error(res?.error?.message ?? 'unzip failed')
            err.code = res?.error?.code ?? 'unzip-failed'
            throw err
        }
        return { files: res.files, bytes: res.bytes }
    }
}

export const getArchiveBinding = () => new ArchiveBinding()
