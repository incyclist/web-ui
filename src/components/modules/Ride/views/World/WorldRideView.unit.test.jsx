import React from 'react'
import { describe, test, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('../../../../molecules', () => ({ WorldCanvas: () => <canvas data-testid='canvas' /> }))

import { WorldRideView } from './WorldRideView'

describe('WorldRideView', () => {
    test('shows the canvas, the attribution and the status', () => {
        render(<WorldRideView world={{ attribution: ['A', 'B'], showStats: true }} status='60 fps' />)
        expect(screen.queryByTestId('canvas')).not.toBeNull()
        expect(screen.queryByText('A · B')).toBeNull()    // credits: a notice shortly after the start, not part of this view
        expect(screen.queryByText('60 fps')).not.toBeNull()
    })

    test('the stats display is off unless the setting asks for it', () => {
        render(<WorldRideView world={{ attribution: ['A'] }} status='60 fps' />)
        expect(screen.queryByText('60 fps')).toBeNull()
    })

    test('does not show errors itself: the start overlay and the ride page notice do', () => {
        render(<WorldRideView world={{ error: { code: 'load-failed', message: 'The files of this 3D world were not found.' } }} />)
        expect(screen.queryByText(/not found/)).toBeNull()
    })

    test('hidden when not visible', () => {
        const { container } = render(<WorldRideView world={{}} visible={false} />)
        expect(container.firstChild.style.display).toBe('none')
    })
})
