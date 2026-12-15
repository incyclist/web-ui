import React from 'react'
import { describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

vi.mock('../../../../utils/electron/integration', () => ({
    hasFeature: () => false, api: {},
}))

import { SaveErrorLine } from './ActivitySummary'

describe('SaveErrorLine', () => {
    test('a full disk: tells the rider what to do', () => {
        render(<SaveErrorLine saveError='storage-full' />)

        const alert = screen.getByRole('alert')
        expect(alert.textContent).toBe('Your ride is not saved yet: the disk is full. Free up space and click Save again.')
    })

    test.each(['failed', 'something-new'])('%s: asks to try again', (saveError) => {
        render(<SaveErrorLine saveError={saveError} />)

        expect(screen.getByRole('alert').textContent).toBe('Your ride could not be saved. Please click Save to try again.')
    })
})
