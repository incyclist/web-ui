import React, { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import styled from 'styled-components'
import { useLocation } from 'react-router'
import { EventLogger } from 'gd-eventlog'
import { Dialog } from '../../molecules/Dialog'
import { Button, ButtonBar } from '../../atoms'
import { SupportArea } from '../Settings/Support'
import { RideViewNotice } from '../Ride/notice'
import { api, hasFeature } from '../../../utils/electron/integration'
import { claimRideNotice, dismissSaveWarning, getSaveFailure, isSaveWarningPending, subscribeSaveFailure } from '../../../utils/saveFailure'
import { SaveFailureWarningView } from './SaveFailureWarningView'

// the screens on which the user has time to read; never the loading screen, pairing or a ride
const CALM_PAGES = ['/routes', '/search', '/workouts', '/activities']
// lets the page finish loading, and lets a navigation that follows the closing of a dialog happen first
export const SHOW_DELAY = 1000
const DIALOG_CLOSED = 'incyclist-dialog-closed'
const RIDE_NOTICE = "Your ride can't be saved on this computer. Details after the ride."

const SupportContent = styled.div`
    height: calc(100% - 7vh);
    overflow-y: auto;
`

/**
 * Shows the warning once per session, on the first calm screen after the app failed to save data.
 * While riding, only a short notice is shown.
 */
export const SaveFailureWarning = () => {
    const { pathname } = useLocation()
    const pending = useSyncExternalStore(subscribeSaveFailure, isSaveWarningPending)
    const [open, setOpen] = useState(false)
    const [showSupport, setShowSupport] = useState(false)
    const [rideNotice, setRideNotice] = useState(null)

    const isRide = pathname.startsWith('/ride')
    const isCalm = CALM_PAGES.includes(pathname)

    useEffect(() => {
        if (!pending || !isCalm)
            return

        let timer
        const schedule = () => {
            clearTimeout(timer)
            timer = setTimeout(show, SHOW_DELAY)
        }
        const show = () => {
            // another dialog is open: wait until it has been closed
            if (window.activeDialog) {
                window.addEventListener(DIALOG_CLOSED, schedule, { once: true })
                return
            }
            setOpen(true)
        }
        schedule()

        return () => {
            clearTimeout(timer)
            window.removeEventListener(DIALOG_CLOSED, schedule)
            setOpen(false)
            setShowSupport(false)
        }
    }, [pending, isCalm, pathname])

    useEffect(() => {
        if (pending && isRide && claimRideNotice())
            setRideNotice({ ts: Date.now() })
    }, [pending, isRide])

    const folder = getSaveFailure()?.folder

    const onOpenFolder = useCallback(async () => {
        try {
            await api.openPath(folder)
        }
        catch (err) {
            new EventLogger('SaveFailureWarning').logEvent({ message: 'could not open folder', error: err?.message })
        }
    }, [folder])

    const onContactSupport = useCallback(() => setShowSupport(true), [])
    const onCloseSupport = useCallback(() => setShowSupport(false), [])

    return <>
        {isRide ? <RideViewNotice notice={rideNotice} message={RIDE_NOTICE} /> : null}
        {open ? <SaveFailureWarningView folder={folder} isWindows={navigator.userAgent.includes('Windows')}
            onOpenFolder={hasFeature('shell.openPath') ? onOpenFolder : undefined}
            onContactSupport={onContactSupport} onContinue={dismissSaveWarning} /> : null}
        {showSupport ? <Dialog id='SaveFailureSupport' title='Support' level={13} onESC={onCloseSupport}>
            <SupportContent><SupportArea /></SupportContent>
            <ButtonBar justify='center'><Button text='Close' height='5vh' onClick={onCloseSupport} /></ButtonBar>
        </Dialog> : null}
    </>
}
