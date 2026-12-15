import React from 'react'
import { describe, test, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('gd-eventlog', () => ({ EventLogger: vi.fn(function () { return { logEvent: vi.fn() } }) }))
vi.mock('../../../utils/electron/integration', () => ({ hasFeature: () => false, api: undefined }))

import { AutosaveNotice } from './AutosaveNotice'

describe('AutosaveNotice', () => {

    test('tells the rider that the disk is full', () => {
        render(<AutosaveNotice notice={{ ts: 1 }} />)

        expect(screen.queryByText(/Disk full – autosave paused/)).not.toBeNull()
        expect(screen.queryByText(/Free up space before you finish your ride/)).not.toBeNull()
    })

    test('shows nothing as long as the service did not report anything', () => {
        const { container } = render(<AutosaveNotice />)

        expect(container).toBeEmptyDOMElement()
    })
})
