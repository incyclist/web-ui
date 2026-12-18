import { describe, test, expect, vi, beforeEach } from 'vitest'

const { hasFeature, isElectron } = vi.hoisted(() => ({ hasFeature: vi.fn(), isElectron: vi.fn() }))

vi.mock('../../utils', () => ({ hasFeature, isElectron, isReactNative: () => false, api: {} }))

import DownloadManager from './download'

describe('DownloadManager.hasPartFile', () => {

    beforeEach(() => {
        hasFeature.mockReset()
        isElectron.mockReset()
    })

    test('true if the desktop app writes downloads to a part file', () => {
        isElectron.mockReturnValue(true)
        hasFeature.mockImplementation(name => name === 'download.partfile')

        expect(new DownloadManager().hasPartFile()).toBe(true)
    })

    test('false if the desktop app is older', () => {
        isElectron.mockReturnValue(true)
        hasFeature.mockReturnValue(false)

        expect(new DownloadManager().hasPartFile()).toBe(false)
    })

    test('false outside of the desktop app', () => {
        isElectron.mockReturnValue(false)
        hasFeature.mockReturnValue(true)

        expect(new DownloadManager().hasPartFile()).toBe(false)
    })
})
