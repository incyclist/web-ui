import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router'

vi.mock('../MainPage', () => ({
    MainPage: ({ children }) => <div data-testid="main-page">{children}</div>,
    default: ({ children }) => <div data-testid="main-page">{children}</div>,
}))

vi.mock('incyclist-services', async (importOriginal) => {
    const actual = await importOriginal()
    return {
        ...actual,
        useAppState: () => ({ getPersistedState: () => 'routes' }),
        useDevicePairing: () => ({ isReadyToStart: () => true }),
    }
})

import { AppShell } from './index'

describe('AppShell', () => {
    it('renders top menu bar title, actions, and 4 primary navigation destinations', () => {
        render(
            <MemoryRouter>
                <AppShell selected="routes" title="Routes" actions={<button>Free Ride</button>}>
                    <div>Body Content</div>
                </AppShell>
            </MemoryRouter>
        )

        expect(screen.getByRole('heading', { name: 'Routes' })).toBeInTheDocument()
        expect(screen.getByAltText('Incyclist')).toBeInTheDocument()
        expect(screen.getByText('Free Ride')).toBeInTheDocument()
        expect(screen.getByText('Body Content')).toBeInTheDocument()

        const nav = screen.getByRole('navigation', { name: 'Main navigation' })
        expect(nav.querySelectorAll('button')).toHaveLength(4)
        expect(nav.querySelector('button[aria-current="page"]')).toHaveTextContent('Routes')
    })

    it('renders back button in detailMode and calls onBack', () => {
        const onBack = vi.fn()
        render(
            <MemoryRouter>
                <AppShell selected="routes" title="Arnbach" subtitle="Germany · Loop" detailMode backLabel="Routes" onBack={onBack}>
                    <div>Detail Canvas</div>
                </AppShell>
            </MemoryRouter>
        )

        const backBtn = screen.getByRole('button', { name: 'Back to Routes' })
        fireEvent.click(backBtn)
        expect(onBack).toHaveBeenCalledTimes(1)
        expect(screen.getByText('Arnbach')).toBeInTheDocument()
    })
})
