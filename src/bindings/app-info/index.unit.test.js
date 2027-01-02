import { describe, test, expect, afterEach, vi } from 'vitest'
import AppInfoBinding from './index'

describe('AppInfoBinding.getLaunchPath', () => {
    const create = (platform, sourceDir) => {
        const appInfo = new AppInfoBinding()
        appInfo.binding = { getOS: () => ({ platform }), getAppInfo: () => ({ sourceDir }) }
        return appInfo
    }

    afterEach(() => { vi.unstubAllGlobals() })

    test('Windows: the program next to the folder of the version', () => {
        const dir = String.raw`C:\Users\me\AppData\Local\incyclist`
        expect(create('win32', String.raw`${dir}\app-26.12.3\resources\app.asar\src`).getLaunchPath()).toBe(String.raw`${dir}\Incyclist.exe`)
    })

    test('Windows: not installed', () => {
        expect(create('win32', String.raw`C:\dev\desktop\src`).getLaunchPath()).toBeUndefined()
        expect(create('win32', undefined).getLaunchPath()).toBeUndefined()
    })

    test('Linux: the AppImage', () => {
        vi.stubGlobal('process', { ...process, env: { APPIMAGE: '/home/me/Incyclist.AppImage' } })
        expect(create('linux').getLaunchPath()).toBe('/home/me/Incyclist.AppImage')
        vi.stubGlobal('process', { ...process, env: {} })
        expect(create('linux').getLaunchPath()).toBeUndefined()
    })

    test('macOS: not known', () => {
        expect(create('darwin', '/Applications/Incyclist.app/Contents/Resources/app.asar/src').getLaunchPath()).toBeUndefined()
    })
})
