import { renderHook } from '@testing-library/react'
import { useAppState } from 'incyclist-services'
import AppTheme, { newUITheme } from '../../theme'
import { redesignTheme } from '../../themes/redesign'
import { useInitAppTheme, useNewUI } from './app'

vi.mock('incyclist-services', () => ({ useAppState: vi.fn() }))

const hasFeature = vi.fn()

describe('useNewUI', () => {

    beforeEach(() => {
        useAppState.mockReturnValue({ hasFeature })
        hasFeature.mockReset()
    })

    test('keeps the current theme while NEW_UI is off', () => {
        hasFeature.mockReturnValue(false)

        const { result } = renderHook(() => useNewUI())

        expect(result.current).toBe(false)
        expect(hasFeature).toHaveBeenCalledWith('NEW_UI')
        expect(AppTheme.get()).toBe(newUITheme)
    })

    test('selects the redesign theme when NEW_UI is on', () => {
        hasFeature.mockReturnValue(true)

        const { result } = renderHook(() => useNewUI())

        expect(result.current).toBe(true)
        expect(AppTheme.get()).toBe(redesignTheme)
    })

    test('follows a changed value on the next render', () => {
        hasFeature.mockReturnValue(false)
        const { result, rerender } = renderHook(() => useNewUI())

        hasFeature.mockReturnValue(true)
        rerender()

        expect(result.current).toBe(true)
        expect(AppTheme.get()).toBe(redesignTheme)
    })

    test('useInitAppTheme selects the current theme by default', () => {
        hasFeature.mockReturnValue(false)

        renderHook(() => useInitAppTheme())

        expect(AppTheme.get()).toBe(newUITheme)
    })

    test('the redesign theme does not change the current theme', () => {
        expect(newUITheme.palette).toBeUndefined()
        expect(redesignTheme.dialog).not.toBe(newUITheme.dialog)
        expect(newUITheme.dialog.borderRadius).toBe('1vh 1vw')
    })
})
