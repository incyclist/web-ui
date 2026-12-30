import { describe, test, expect, vi, beforeEach } from 'vitest'
import { MapOverlay } from './MapOverlay'

const settings = { get: vi.fn(), set: vi.fn() }

vi.mock('incyclist-services', async (importOriginal) => ({
    ...await importOriginal(),
    useUserSettings: () => settings
}))

describe('MapOverlay - zoom level', () => {

    beforeEach(() => {
        settings.get.mockReset()
        settings.set.mockReset()
    })

    test('starts with the saved zoom level', () => {
        settings.get.mockReturnValue(14)
        const overlay = new MapOverlay({ zoomSettingsKey: 'preferences.rideMapZoom' })
        expect(overlay.savedZoom).toBe(14)
    })

    test('saves a changed zoom level once', () => {
        const overlay = new MapOverlay({ zoomSettingsKey: 'preferences.rideMapZoom' })
        overlay.saveZoom(12)
        overlay.saveZoom(12)
        expect(settings.set).toHaveBeenCalledTimes(1)
        expect(settings.set).toHaveBeenCalledWith('preferences.rideMapZoom', 12)
    })

    test('does not touch the settings without a settings key', () => {
        const overlay = new MapOverlay({})
        overlay.saveZoom(12)
        expect(settings.get).not.toHaveBeenCalled()
        expect(settings.set).not.toHaveBeenCalled()
    })
})
