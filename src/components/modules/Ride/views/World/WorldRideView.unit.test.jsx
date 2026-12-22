import React from 'react'
import { describe, test, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('../../../../molecules', () => ({ WorldCanvas: () => <canvas data-testid='canvas' /> }))

import { WorldRideView } from './WorldRideView'

describe('WorldRideView', () => {
    test('shows the canvas, the attribution and the status', () => {
        render(<WorldRideView world={{ attribution: ['A', 'B'] }} status='3D world: ready' />)
        expect(screen.queryByTestId('canvas')).not.toBeNull()
        expect(screen.queryByText('A · B')).not.toBeNull()
        expect(screen.queryByText('3D world: ready')).not.toBeNull()
    })

    test('shows an error openly', () => {
        render(<WorldRideView world={{ error: { code: 'load-failed', message: 'The files of this 3D world were not found.' } }} />)
        expect(screen.getByText(/3D world not available/).textContent).toContain('were not found')
        expect(screen.getByText(/3D world not available/).textContent).not.toContain('load-failed')
    })

    test('hidden when not visible', () => {
        const { container } = render(<WorldRideView world={{}} visible={false} />)
        expect(container.firstChild.style.display).toBe('none')
    })
})
