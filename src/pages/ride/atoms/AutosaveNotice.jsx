import React from 'react'
import { InfoText } from '../../../components/molecules/Ride/InfoText'

const TEXT = 'Disk full – autosave paused.\nFree up space before you finish your ride.'

/**
 * Tells the rider that the ride could not be saved in between, because the disk is full. The ride itself goes on.
 *
 * @param {{ts:number}} [props.notice]  set by the service (once per ride). `ts` identifies the notice
 */
export const AutosaveNotice = ({ notice }) => {
    if (!notice)
        return null
    return <InfoText text={TEXT} routeDistance={notice.ts} timeout={10000} />
}
