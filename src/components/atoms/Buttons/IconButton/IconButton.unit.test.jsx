import React from 'react'
import { describe, test, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { IconButton } from './index'

describe('IconButton', () => {
    test('has an accessible name and tooltip from its label', () => {
        render(<IconButton label='Edit title'><svg /></IconButton>)
        const btn = screen.getByRole('button', { name: 'Edit title' })
        expect(btn.getAttribute('title')).toBe('Edit title')
    })

    test('reports clicks and ignores them while disabled', () => {
        const onClick = vi.fn()
        const { rerender } = render(<IconButton label='Delete' onClick={onClick}><svg /></IconButton>)
        fireEvent.click(screen.getByRole('button'))
        expect(onClick).toHaveBeenCalledTimes(1)
        rerender(<IconButton label='Delete' onClick={onClick} disabled><svg /></IconButton>)
        fireEvent.click(screen.getByRole('button'))
        expect(onClick).toHaveBeenCalledTimes(1)
    })
})
