import React from 'react'
import { describe, test, expect } from 'vitest'
import { render } from '@testing-library/react'
import { RouteTitle } from '.'

describe('RouteTitle', () => {

    test('shows the route name', () => {
        const { container } = render(<RouteTitle title='Mallorca' />)
        expect(container.textContent).toBe('Mallorca')
    })

    test('renders nothing without a name', () => {
        const { container } = render(<RouteTitle />)
        expect(container.innerHTML).toBe('')
    })
})
