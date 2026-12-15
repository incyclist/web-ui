import React from 'react'
import { InfoText } from '../../../components/molecules/Ride/InfoText'

const TEXT = 'Disk full – autosave paused. Free up space before you finish your ride.'

/**
 * Tells the rider that the ride could not be saved in between, because the disk is full. The ride itself goes on.
 *
 * Shown as a small toast at the bottom centre (the notice variant of InfoText, without actions), so that it does not
 * cover the ride view like a regular info text does.
 *
 * @param {{ts:number}} [props.notice]  set by the service (once per ride). `ts` identifies the notice
 */
export const AutosaveNotice = ({ notice }) => {
    if (!notice)
        return null
    return <InfoText text={TEXT} routeDistance={notice.ts} actions={[]} timeout={10000} width='50vw' left='25vw' top='88vh' />
}
