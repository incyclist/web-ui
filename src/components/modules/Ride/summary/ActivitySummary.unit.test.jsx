import React from 'react'
import { describe, expect, test } from 'vitest'
import { render, screen } from '@testing-library/react'

import { ActivitySummaryView } from './ActivitySummary'

describe('ActivitySummaryView', () => {
    test.each([[true], [false]])('Continue follows canContinue of the service (%s)', (canContinue) => {
        render(<ActivitySummaryView activity={{ logs: [] }} showSave={true} canContinue={canContinue} />)
        expect(screen.getByText('Continue').closest('button').disabled).toBe(!canContinue)
    })
})
