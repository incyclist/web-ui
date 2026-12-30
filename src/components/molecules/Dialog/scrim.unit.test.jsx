import React from 'react'
import { describe, test, expect, vi } from 'vitest'
import { render } from '@testing-library/react'
import { useAppState } from 'incyclist-services'
import { Dialog } from './index'

vi.mock('incyclist-services', async (importOriginal) => ({ ...(await importOriginal()), useAppState: vi.fn() }))

const backdropStyle = () => getComputedStyle(document.querySelector('.dialog').parentElement)

describe('Dialog scrim', () => {
    test('has no dark background and no blur by default', () => {
        useAppState.mockReturnValue({ hasFeature: () => true })
        render(<Dialog id='ride' />)
        expect(backdropStyle().backdropFilter || 'none').toBe('none')
    })

    test('draws the scrim only when the dialog asks for it', () => {
        useAppState.mockReturnValue({ hasFeature: () => true })
        render(<Dialog id='menu' scrim />)
        expect(backdropStyle().backdropFilter).toContain('blur')
    })

    test('ignores scrim with NEW_UI off', () => {
        useAppState.mockReturnValue({ hasFeature: () => false })
        render(<Dialog id='menu' scrim />)
        expect(backdropStyle().backdropFilter || 'none').toBe('none')
    })
})
