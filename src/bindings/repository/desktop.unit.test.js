import { describe, test, expect, vi, beforeEach } from 'vitest'

const { mocks } = vi.hoisted(() => ({
    mocks: {
        appInfo: { appDir: '/app' },
        settings: {},
        join: vi.fn(),
        fs: { ensureDir: vi.fn(), readdir: vi.fn(), readFile: vi.fn(), writeFile: vi.fn(), canRename: vi.fn(), rename: vi.fn(), unlink: vi.fn() },
        logEvent: vi.fn(),
    },
}))

vi.mock('incyclist-services', () => ({
    useUserSettings: () => ({ get: (key) => mocks.settings[key] }),
}))

vi.mock('gd-eventlog', () => ({
    EventLogger: class { logEvent(e) { mocks.logEvent(e) } },
}))

vi.mock('../../utils/electron/integration', () => ({
    api: { fs: { unlink: vi.fn() } },
    hasFeature: () => false,
}))

vi.mock('..', () => ({
    usePath: () => ({ join: mocks.join }),
    fs: mocks.fs,
    AppInfoBinding: { getInstance: () => ({ getAppInfo: () => mocks.appInfo }) },
}))

import { RepositoryAppBinding } from './desktop'
import { getSaveFailure, resetSaveFailure } from '../../utils/saveFailure'

describe('RepositoryAppBinding', () => {

    let binding
    let written

    // like the path binding of the desktop app, which returns null if path.join throws in the main process
    const strictJoin = (...parts) => (parts.every(p => typeof p === 'string') ? parts.join('/') : null)

    beforeEach(() => {
        vi.clearAllMocks()
        resetSaveFailure()
        mocks.appInfo = { appDir: '/app' }
        mocks.settings = {}
        mocks.join.mockImplementation(strictJoin)
        written = ''
        mocks.fs.ensureDir.mockResolvedValue(true)
        mocks.fs.writeFile.mockImplementation(async (_file, str) => { written = str })
        mocks.fs.readFile.mockImplementation(async () => written)
        mocks.fs.canRename.mockReturnValue(false)
        mocks.fs.rename.mockResolvedValue(true)
        mocks.fs.unlink.mockResolvedValue(undefined)
    })

    describe('write', () => {

        test('writes to <appDir>/<repo>/<resource>.json', async () => {
            binding = new RepositoryAppBinding()
            const repo = await binding.create('activities')

            const ok = await repo.write('db', { a: 1 })

            expect(ok).toBe(true)
            expect(mocks.fs.writeFile).toHaveBeenCalledWith('/app/activities/db.json', '{"a":1}', expect.anything())
        })

        test('does not call writeFile with a null path if the app directory is not available, and logs why (once)', async () => {
            mocks.appInfo = {}
            binding = new RepositoryAppBinding()
            const repo = await binding.create('activities')

            const first = await repo.write('db', { a: 1 })
            const second = await repo.write('db', { a: 2 })

            expect(first).toBe(false)
            expect(second).toBe(false)
            expect(mocks.fs.writeFile).not.toHaveBeenCalled()
            expect(mocks.logEvent).toHaveBeenCalledTimes(1)
            expect(mocks.logEvent).toHaveBeenCalledWith(expect.objectContaining({
                message: 'error', fn: 'write', repo: 'activities', error: 'repository path not available',
                baseDirType: 'undefined', repoDirType: 'object', settingType: 'undefined',
            }))
        })

        test('recovers once the app directory becomes available (repository created without a directory)', async () => {
            mocks.appInfo = {}
            binding = new RepositoryAppBinding()
            const repo = await binding.create('activities')
            expect(await repo.write('db', { a: 1 })).toBe(false)

            mocks.appInfo = { appDir: '/app' }
            const ok = await repo.write('db', { a: 1 })

            expect(ok).toBe(true)
            expect(mocks.fs.ensureDir).toHaveBeenCalledWith('/app/activities')
            expect(mocks.fs.writeFile).toHaveBeenCalledWith('/app/activities/db.json', '{"a":1}', expect.anything())
        })

        test('a repository directory in the user settings that is not a string is ignored', async () => {
            mocks.settings['repo.activities'] = { not: 'a path' }
            binding = new RepositoryAppBinding()
            const repo = await binding.create('activities')

            await repo.write('db', { a: 1 })

            expect(mocks.fs.writeFile).toHaveBeenCalledWith('/app/activities/db.json', '{"a":1}', expect.anything())
        })

        test('a repository directory in the user settings is used', async () => {
            mocks.settings['repo.activities'] = '/custom/dir'
            binding = new RepositoryAppBinding()
            const repo = await binding.create('activities')

            await repo.write('db', { a: 1 })

            expect(mocks.fs.writeFile).toHaveBeenCalledWith('/custom/dir/db.json', '{"a":1}', expect.anything())
        })

        describe('if the app can rename files', () => {

            beforeEach(() => { mocks.fs.canRename.mockReturnValue(true) })

            test('writes to a temporary file and renames it over the target', async () => {
                binding = new RepositoryAppBinding()
                const repo = await binding.create('activities')

                const ok = await repo.write('db', { a: 1 })

                expect(ok).toBe(true)
                expect(mocks.fs.writeFile).toHaveBeenCalledWith('/app/activities/db.json.tmp', '{"a":1}', expect.anything())
                expect(mocks.fs.rename).toHaveBeenCalledWith('/app/activities/db.json.tmp', '/app/activities/db.json')
            })

            test('rename not supported after all: writes in place without logging an error', async () => {
                binding = new RepositoryAppBinding()
                const repo = await binding.create('activities')
                mocks.fs.rename.mockResolvedValue(false)

                const ok = await repo.write('db', { a: 1 })

                expect(ok).toBe(true)
                expect(mocks.fs.writeFile).toHaveBeenLastCalledWith('/app/activities/db.json', '{"a":1}', expect.anything())
                expect(mocks.fs.unlink).toHaveBeenCalledWith('/app/activities/db.json.tmp')
                expect(mocks.logEvent).not.toHaveBeenCalled()
            })

            test('a disk that is full: the target is not touched, the temporary file is removed and it is not logged as error', async () => {
                binding = new RepositoryAppBinding()
                const repo = await binding.create('activities')
                mocks.fs.writeFile.mockRejectedValue(new Error('ENOSPC: no space left on device, write'))

                const ok = await repo.write('db', { a: 1 })

                expect(ok).toBe(false)
                expect(repo.isStorageFull()).toBe(true)
                expect(mocks.fs.rename).not.toHaveBeenCalled()
                expect(mocks.fs.writeFile).not.toHaveBeenCalledWith('/app/activities/db.json', expect.anything(), expect.anything())
                expect(mocks.fs.unlink).toHaveBeenCalledWith('/app/activities/db.json.tmp')
                expect(mocks.logEvent).toHaveBeenCalledWith(expect.objectContaining({ message: 'write failed', reason: 'storage full' }))
                expect(mocks.logEvent).not.toHaveBeenCalledWith(expect.objectContaining({ message: 'error' }))
            })

            test('a later successful write clears the storage full state', async () => {
                binding = new RepositoryAppBinding()
                const repo = await binding.create('activities')
                mocks.fs.writeFile.mockRejectedValueOnce(new Error('ENOSPC: no space left on device, write'))
                await repo.write('db', { a: 1 })

                const ok = await repo.write('db', { a: 1 })

                expect(ok).toBe(true)
                expect(repo.isStorageFull()).toBe(false)
            })

            test('other failures are still logged as error', async () => {
                binding = new RepositoryAppBinding()
                const repo = await binding.create('activities')
                mocks.fs.writeFile.mockRejectedValue(new Error('UNKNOWN: unknown error, open'))

                const ok = await repo.write('db', { a: 1 })

                expect(ok).toBe(false)
                expect(repo.isStorageFull()).toBe(false)
                expect(mocks.logEvent).toHaveBeenCalledWith(expect.objectContaining({ message: 'error', fn: 'write' }))
            })
        })

        test.each(['EPERM: operation not permitted, open', 'EACCES: permission denied, open'])(
            '"%s": reported for the user warning and logged once as warning, not as error', async (error) => {
                binding = new RepositoryAppBinding()
                const repo = await binding.create('activities')
                mocks.fs.writeFile.mockRejectedValue(new Error(error))

                expect(await repo.write('db', { a: 1 })).toBe(false)
                expect(await repo.write('db', { a: 2 })).toBe(false)

                expect(getSaveFailure()).toEqual({ folder: '/app/activities' })
                expect(mocks.logEvent).toHaveBeenCalledTimes(1)
                expect(mocks.logEvent).toHaveBeenCalledWith(expect.objectContaining({ message: 'write failed', reason: 'access denied' }))
            })

        test.each([
            ['outside of the app folder', '/app', '/home/user/videos'],
            ['only sharing the start of the name of the app folder', '/app', '/app-backup/routes'],
        ])('access denied in a folder %s: logged, but the user is not warned', async (_name, appDir, dir) => {
            mocks.appInfo = { appDir }
            mocks.settings['repo.videos'] = dir
            binding = new RepositoryAppBinding()
            const repo = await binding.create('videos')
            mocks.fs.writeFile.mockRejectedValue(new Error('EPERM: operation not permitted, open'))

            expect(await repo.write('db', { a: 1 })).toBe(false)

            expect(getSaveFailure()).toBeNull()
            expect(mocks.logEvent).toHaveBeenCalledWith(expect.objectContaining({ message: 'write failed', reason: 'access denied' }))
        })

        test.each([
            ['the app folder itself', '/app', '/app'],
            ['a Windows path in different case and with other separators', 'C:\\Users\\a\\Incyclist', 'c:/users/a/incyclist/routes'],
        ])('access denied in %s: the user is warned', async (_name, appDir, dir) => {
            mocks.appInfo = { appDir }
            mocks.settings['repo.routes'] = dir
            binding = new RepositoryAppBinding()
            const repo = await binding.create('routes')
            mocks.fs.writeFile.mockRejectedValue(new Error('EPERM: operation not permitted, open'))

            await repo.write('db', { a: 1 })

            expect(getSaveFailure()).toEqual({ folder: dir })
        })

        test('does not write if the path binding fails to join', async () => {
            binding = new RepositoryAppBinding()
            const repo = await binding.create('activities')
            mocks.join.mockReturnValue(null)

            const ok = await repo.write('db', { a: 1 })

            expect(ok).toBe(false)
            expect(mocks.fs.writeFile).not.toHaveBeenCalled()
        })
    })

    describe('parallel access to the same file', () => {

        let log
        const tick = () => new Promise(resolve => setTimeout(resolve, 1))

        beforeEach(() => {
            log = []
            const files = {}
            mocks.fs.writeFile.mockImplementation(async (file, str) => {
                log.push(`write start ${str}`)
                await tick()
                files[file] = str
                log.push(`write end ${str}`)
            })
            mocks.fs.readFile.mockImplementation(async (file) => files[file])
        })

        const createRepo = () => new RepositoryAppBinding().create('routes')

        test('writes run one after the other, in call order', async () => {
            const repo = await createRepo()

            const results = await Promise.all([repo.write('db', { v: 1 }), repo.write('db', { v: 2 }), repo.write('db', { v: 3 })])

            expect(results).toEqual([true, true, true])
            expect(log).toEqual([1, 2, 3].flatMap(v => [`write start {"v":${v}}`, `write end {"v":${v}}`]))
        })

        test('a read waits for the writes called before it', async () => {
            const repo = await createRepo()

            const writes = [repo.write('db', { v: 1 }), repo.write('db', { v: 2 })]
            const data = await repo.read('db')

            expect(data).toEqual({ v: 2 })
            await Promise.all(writes)
        })

        test('a delete waits for the writes called before it', async () => {
            const repo = await createRepo()

            const write = repo.write('db', { v: 1 })
            const deleted = repo.delete('db') // the app has no unlink here: an empty record is written
            await Promise.all([write, deleted])

            expect(log).toEqual(['write start {"v":1}', 'write end {"v":1}', 'write start {}', 'write end {}'])
        })

        test('a failed write does not block the following ones', async () => {
            const repo = await createRepo()
            mocks.fs.writeFile.mockRejectedValueOnce(new Error('boom'))

            const results = await Promise.all([repo.write('db', { v: 1 }), repo.write('db', { v: 2 })])

            expect(results).toEqual([false, true])
        })

        test('different files are written independently', async () => {
            const repo = await createRepo()

            await Promise.all([repo.write('a', { v: 1 }), repo.write('b', { v: 2 })])

            expect(log.slice(0, 2)).toEqual(['write start {"v":1}', 'write start {"v":2}'])
        })
    })

    describe('read', () => {
        test('returns null instead of reading a null path', async () => {
            mocks.appInfo = {}
            binding = new RepositoryAppBinding()
            const repo = await binding.create('activities')

            expect(await repo.read('db')).toBeNull()
            expect(mocks.fs.readFile).not.toHaveBeenCalled()
        })
    })

    describe('list', () => {
        test('returns an empty list if the directory is not available', async () => {
            mocks.appInfo = {}
            binding = new RepositoryAppBinding()

            expect(await binding.list('activities')).toEqual([])
            expect(mocks.fs.readdir).not.toHaveBeenCalled()
        })
    })
})
