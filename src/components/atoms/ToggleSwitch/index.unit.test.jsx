import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ToggleSwitch } from './index'

describe('ToggleSwitch', () => {
    it('renders switch with accessible label and toggles value on click', () => {
        const onValueChange = vi.fn()
        render(<ToggleSwitch label="Use ERG Mode" value={false} onValueChange={onValueChange} />)

        const sw = screen.getByRole('switch', { name: 'Use ERG Mode' })
        expect(sw).toHaveAttribute('aria-checked', 'false')

        fireEvent.click(sw)
        expect(onValueChange).toHaveBeenCalledWith(true)
    })

    it('does not toggle when disabled', () => {
        const onValueChange = vi.fn()
        render(<ToggleSwitch label="Use ERG Mode" value={true} disabled onValueChange={onValueChange} />)

        const sw = screen.getByRole('switch', { name: 'Use ERG Mode' })
        expect(sw).toBeDisabled()
        fireEvent.click(sw)
        expect(onValueChange).not.toHaveBeenCalled()
    })
})
