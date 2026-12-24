import React from 'react'
import { describe, test, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { useAppState } from 'incyclist-services'
import { Button } from './index'

vi.mock('incyclist-services', async (importOriginal) => ({ ...(await importOriginal()), useAppState: vi.fn() }))

describe('Button', () => {
    test('has the redesign corners with NEW_UI on and the old ones with it off', () => {
        useAppState.mockReturnValue({ hasFeature: () => true })
        const on = render(<Button text='Go' />)
        expect(getComputedStyle(screen.getByText('Go')).borderRadius).toBe('8px')
        on.unmount()
        useAppState.mockReturnValue({ hasFeature: () => false })
        render(<Button text='Go' />)
        expect(getComputedStyle(screen.getByText('Go')).borderRadius).toBe('4px')
    })
})
