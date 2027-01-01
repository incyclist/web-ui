import React from 'react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { act, render } from '@testing-library/react'

const { service, viewProps } = vi.hoisted(() => ({ service: {}, viewProps: { current: undefined } }))

vi.mock('incyclist-services', () => ({ useActivityRide: () => service }))
vi.mock('./ActivitySummary', () => ({
    ActivitySummaryView: (props) => { viewProps.current = props; return null },
}))

import { DynamicActivitySummary } from './wrapper'

const UNSAVED = { showSave: true, isSaving: false }
const SAVING = { showSave: true, isSaving: true }
const SAVED = { showSave: false, isSaving: false }

describe('DynamicActivitySummary', () => {
    let displayProps
    let finishSave
    let observer

    beforeEach(() => {
        displayProps = UNSAVED
        const running = new Promise(resolve => { finishSave = (result) => { displayProps = result; resolve(true) } })
        observer = { wait: () => running }
        service.save = vi.fn(() => { displayProps = SAVING; return observer })
        service.getActivitySummaryDisplayProperties = () => ({ ...displayProps })
        service.getSaveObserver = () => undefined
    })

    test.each([['saved', SAVED], ['failed', UNSAVED]])('Save clicked: shows the state of the service until it has %s', async (_name, result) => {
        render(<DynamicActivitySummary />)
        expect(service.save).not.toHaveBeenCalled()
        expect(viewProps.current).toMatchObject(UNSAVED)

        act(() => { viewProps.current.onSave() })
        expect(viewProps.current).toMatchObject(SAVING)

        await act(async () => { finishSave(result) })
        expect(viewProps.current).toMatchObject(result)
    })

    test('opened while the ride is being saved: follows the running save without starting one', async () => {
        displayProps = SAVING
        service.getSaveObserver = () => observer
        render(<DynamicActivitySummary />)
        expect(viewProps.current).toMatchObject(SAVING)

        await act(async () => { finishSave(SAVED) })
        expect(viewProps.current).toMatchObject(SAVED)
        expect(service.save).not.toHaveBeenCalled()
    })
})
