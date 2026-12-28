import React from 'react'
import { describe, test, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('gd-eventlog', () => ({ EventLogger: vi.fn(function () { return { logEvent: vi.fn() } }) }))
vi.mock('../../../utils/electron/integration', () => ({ hasFeature: () => false, api: undefined }))

import { SlowConnectionNotice } from './SlowConnectionNotice'

describe('SlowConnectionNotice', () => {

    test('tells the rider that the video is behind and that the ride data is correct', () => {
        render(<SlowConnectionNotice notice={{ ts: 1 }} />)

        expect(screen.queryByText(/Slow connection: the video is behind you/)).not.toBeNull()
        expect(screen.queryByText(/Your ride data is correct/)).not.toBeNull()
    })

    test('shows nothing as long as the service did not report anything', () => {
        const { container } = render(<SlowConnectionNotice />)

        expect(container).toBeEmptyDOMElement()
    })
})
