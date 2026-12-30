import React from 'react'
import { describe, test, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { useAppState } from 'incyclist-services'
import { RideControlButton } from './index'

vi.mock('incyclist-services', async (importOriginal) => ({ ...(await importOriginal()), useAppState: vi.fn() }))

describe('RideControlButton', () => {
    test('looks the same with NEW_UI on and off', () => {
        useAppState.mockReturnValue({ hasFeature: () => false })
        const off = render(<RideControlButton text='Go' />)
        const offStyle = getComputedStyle(screen.getByText('Go')).cssText
        off.unmount()
        useAppState.mockReturnValue({ hasFeature: () => true })
        render(<RideControlButton text='Go' />)
        expect(getComputedStyle(screen.getByText('Go')).cssText).toBe(offStyle)
        expect(getComputedStyle(screen.getByText('Go')).borderRadius).toBe('4px')
    })

    test('reports clicks', () => {
        const onClick = vi.fn()
        render(<RideControlButton text='Go' onClick={onClick} />)
        fireEvent.click(screen.getByText('Go'))
        expect(onClick).toHaveBeenCalledTimes(1)
    })
})
