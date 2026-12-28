import React from 'react'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'

import { RideViewNotice } from './RideViewNotice'

describe('RideViewNotice', () => {

    beforeEach(() => { vi.useFakeTimers() })
    afterEach(() => { vi.useRealTimers() })

    test('shows nothing without a notice', () => {
        const { container } = render(<RideViewNotice message='hello' />)
        expect(container).toBeEmptyDOMElement()
    })

    test('shows the message and dismisses it after a while, even if the one-shot notice is cleared in between', () => {
        const { rerender } = render(<RideViewNotice notice={{ ts: 1 }} message='hello' />)
        expect(screen.queryByText('hello')).not.toBeNull()

        rerender(<RideViewNotice notice={undefined} message='hello' />)
        expect(screen.queryByText('hello')).not.toBeNull()

        act(() => { vi.advanceTimersByTime(8000) })
        expect(screen.queryByText('hello')).toBeNull()
    })

    test('a new notice shows the message again', () => {
        const { rerender } = render(<RideViewNotice notice={{ ts: 1 }} message='hello' />)
        act(() => { vi.advanceTimersByTime(8000) })
        expect(screen.queryByText('hello')).toBeNull()

        rerender(<RideViewNotice notice={{ ts: 2 }} message='hello' />)
        expect(screen.queryByText('hello')).not.toBeNull()
    })

    test('stays as long as requested', () => {
        render(<RideViewNotice notice={{ ts: 1 }} message='hello' prominent dismissAfter={12000} />)

        act(() => { vi.advanceTimersByTime(11900) })
        expect(screen.queryByText('hello')).not.toBeNull()

        act(() => { vi.advanceTimersByTime(100) })
        expect(screen.queryByText('hello')).toBeNull()
    })

    test('is not shown while hidden', () => {
        render(<RideViewNotice notice={{ ts: 1 }} message='hello' hidden />)
        expect(screen.queryByText('hello')).toBeNull()
    })
})
