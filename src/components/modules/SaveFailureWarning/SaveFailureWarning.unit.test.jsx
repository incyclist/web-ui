import React from 'react'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act, fireEvent, cleanup } from '@testing-library/react'

let pathname = '/routes'
vi.mock('react-router', () => ({ useLocation: () => ({ pathname }) }))
vi.mock('gd-eventlog', async (importOriginal) => ({ ...await importOriginal(), EventLogger: class { logEvent() {} set() {} } }))
vi.mock('../Settings/Support', () => ({ SupportArea: () => <div>support area</div> }))
vi.mock('../../../utils/electron/integration', () => ({ api: { openPath: vi.fn() }, hasFeature: () => true }))

import { api } from '../../../utils/electron/integration'
import { reportSaveFailure, resetSaveFailure, isSaveWarningPending } from '../../../utils/saveFailure'
import { SaveFailureWarning, SHOW_DELAY } from './SaveFailureWarning'

const TITLE = "Incyclist can't save your data"
const NOTICE = "Your ride can't be saved on this computer. Details after the ride."
const wait = () => act(() => { vi.advanceTimersByTime(SHOW_DELAY) })
const fail = () => act(() => { reportSaveFailure('/data/routes') })

describe('SaveFailureWarning', () => {

    beforeEach(() => {
        vi.useFakeTimers()
        resetSaveFailure()
        pathname = '/routes'
        delete window.activeDialog
    })
    afterEach(() => {
        cleanup()
        vi.useRealTimers()
    })

    test('shows nothing without a failure', () => {
        render(<SaveFailureWarning />)
        wait()
        expect(screen.queryByText(TITLE)).toBeNull()
    })

    test('shows the warning with the folder on a calm page', () => {
        render(<SaveFailureWarning />)
        fail()
        wait()
        expect(screen.getByText(TITLE)).toBeTruthy()
        expect(screen.getByText('/data/routes')).toBeTruthy()
    })

    test('waits until the user has left pairing', () => {
        pathname = '/pairingStart'
        const { rerender } = render(<SaveFailureWarning />)
        fail()
        wait()
        expect(screen.queryByText(TITLE)).toBeNull()

        pathname = '/routes'
        rerender(<SaveFailureWarning />)
        wait()
        expect(screen.getByText(TITLE)).toBeTruthy()
    })

    test('during a ride only the notice is shown, the warning follows afterwards', () => {
        pathname = '/rideOK'
        const { rerender } = render(<SaveFailureWarning />)
        fail()
        wait()
        expect(screen.getByText(NOTICE)).toBeTruthy()
        expect(screen.queryByText(TITLE)).toBeNull()

        pathname = '/routes'
        rerender(<SaveFailureWarning />)
        wait()
        expect(screen.getByText(TITLE)).toBeTruthy()
    })

    test('waits while another dialog is open', () => {
        window.activeDialog = 'RouteDetails'
        render(<SaveFailureWarning />)
        fail()
        wait()
        expect(screen.queryByText(TITLE)).toBeNull()

        delete window.activeDialog
        act(() => { window.dispatchEvent(new CustomEvent('incyclist-dialog-closed')) })
        wait()
        expect(screen.getByText(TITLE)).toBeTruthy()
    })

    test('"Continue anyway" closes it for the rest of the session', () => {
        const { rerender } = render(<SaveFailureWarning />)
        fail()
        wait()
        fireEvent.click(screen.getByText('Continue anyway'))
        expect(screen.queryByText(TITLE)).toBeNull()
        expect(isSaveWarningPending()).toBe(false)

        pathname = '/activities'
        rerender(<SaveFailureWarning />)
        wait()
        expect(screen.queryByText(TITLE)).toBeNull()
    })

    test('"Open folder" opens the folder, the warning stays', () => {
        render(<SaveFailureWarning />)
        fail()
        wait()
        fireEvent.click(screen.getByText('Open folder'))
        expect(api.openPath).toHaveBeenCalledWith('/data/routes')
        expect(screen.getByText(TITLE)).toBeTruthy()
    })

    test('"Contact support" shows the support settings on top of the warning', () => {
        render(<SaveFailureWarning />)
        fail()
        wait()
        fireEvent.click(screen.getByText('Contact support'))
        expect(screen.getByText('support area')).toBeTruthy()
        expect(screen.getByText(TITLE)).toBeTruthy()

        fireEvent.click(screen.getByText('Close'))
        expect(screen.queryByText('support area')).toBeNull()
        expect(screen.getByText(TITLE)).toBeTruthy()
    })
})
