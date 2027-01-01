import React from 'react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { act, render } from '@testing-library/react'

const { service, viewProps } = vi.hoisted(() => ({ service: {}, viewProps: { current: undefined } }))

vi.mock('incyclist-services', () => ({ useActivityRide: () => service }))
vi.mock('./ActivitySummary', () => ({
    ActivitySummaryView: (props) => { viewProps.current = props; return null },
}))

import { DynamicActivitySummary } from './wrapper'

describe('DynamicActivitySummary', () => {
    let finishSave

    beforeEach(() => {
        let showSave = true
        const running = new Promise(resolve => { finishSave = () => { showSave = false; resolve(true) } })
        service.save = vi.fn(() => ({ wait: () => running }))
        service.getActivitySummaryDisplayProperties = () => ({ showSave })
        delete service.getSaveState
    })

    test('opened while the save is still running: shows the running save and its result', async () => {
        service.getSaveState = () => 'saving'
        render(<DynamicActivitySummary />)
        expect(viewProps.current.isSaving).toBe(true)

        await act(async () => { finishSave() })
        expect(viewProps.current.isSaving).toBe(false)
        expect(viewProps.current.showSave).toBe(false)
    })

    test.each([['unsaved', () => 'unsaved'], ['services without getSaveState()', undefined]])('%s: nothing is saved without a click', (_name, getSaveState) => {
        service.getSaveState = getSaveState
        render(<DynamicActivitySummary />)
        expect(service.save).not.toHaveBeenCalled()
        expect(viewProps.current.isSaving).toBe(false)
    })
})
