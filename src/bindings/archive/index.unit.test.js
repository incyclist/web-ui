import { describe, test, expect, vi, beforeEach } from 'vitest'

const { api, hasFeature } = vi.hoisted(() => ({ api: { archive: { unzip: vi.fn() } }, hasFeature: vi.fn() }))
vi.mock('../../utils', () => ({ api, hasFeature }))

import { getArchiveBinding } from './index'

describe('ArchiveBinding', () => {
    beforeEach(() => { vi.clearAllMocks(); hasFeature.mockReturnValue(true) })

    test('is supported with the capability of the shell only', () => {
        expect(getArchiveBinding().isSupported()).toBe(true)
        expect(hasFeature).toHaveBeenCalledWith('archive-unzip')
        hasFeature.mockReturnValue(false)
        expect(getArchiveBinding().isSupported()).toBe(false)
    })

    test('unzip returns the outcome', async () => {
        api.archive.unzip.mockResolvedValue({ success: true, files: 2, bytes: 9 })
        expect(await getArchiveBinding().unzip('/a.zip', '/out', { replace: true })).toEqual({ files: 2, bytes: 9 })
        expect(api.archive.unzip).toHaveBeenCalledWith('/a.zip', '/out', { replace: true })
    })

    test('a failure becomes an error with a code', async () => {
        api.archive.unzip.mockResolvedValue({ success: false, error: { code: 'unsafe-path', message: 'bad entry' } })
        await expect(getArchiveBinding().unzip('/a.zip', '/out')).rejects.toMatchObject({ code: 'unsafe-path', message: 'bad entry' })
    })

    test('without the capability nothing is called', async () => {
        hasFeature.mockReturnValue(false)
        await expect(getArchiveBinding().unzip('/a.zip', '/out')).rejects.toMatchObject({ code: 'unzip-failed' })
        expect(api.archive.unzip).not.toHaveBeenCalled()
    })
})
