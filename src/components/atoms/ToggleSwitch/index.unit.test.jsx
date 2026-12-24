import React from 'react'
import { describe, test, expect, vi } from 'vitest'
import { render, fireEvent, screen } from '@testing-library/react'
import { useAppState } from 'incyclist-services'
import { ToggleSwitch } from './index'

vi.mock('incyclist-services', async (importOriginal) => ({ ...(await importOriginal()), useAppState: vi.fn() }))

describe('ToggleSwitch', () => {
    test('exposes state as a switch and reports changes', () => {
        useAppState.mockReturnValue({ hasFeature: () => true })
        const onValueChange = vi.fn()
        render(<ToggleSwitch label='ERG' value={false} onValueChange={onValueChange} />)
        const sw = screen.getByRole('switch')
        expect(sw.getAttribute('aria-checked')).toBe('false')
        fireEvent.click(sw)
        expect(onValueChange).toHaveBeenCalledWith(true)
    })

    test('does not report changes while disabled', () => {
        useAppState.mockReturnValue({ hasFeature: () => true })
        const onValueChange = vi.fn()
        render(<ToggleSwitch label='ERG' value disabled onValueChange={onValueChange} />)
        fireEvent.click(screen.getByRole('switch'))
        expect(onValueChange).not.toHaveBeenCalled()
    })

    test('renders without crashing with NEW_UI off', () => {
        useAppState.mockReturnValue({ hasFeature: () => false })
        render(<ToggleSwitch label='ERG' value />)
        expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true')
    })
})
