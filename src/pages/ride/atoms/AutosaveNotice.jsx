import React from 'react'
import { RideViewNotice } from '../../../components/modules/Ride/notice'

const TEXT = 'Disk full – autosave paused. Free up space before you finish your ride.'

/**
 * Tells the rider that the ride could not be saved in between, because the disk is full. The ride itself goes on.
 *
 * @param {{ts:number}} [props.notice]  set by the service (once per ride)
 */
export const AutosaveNotice = ({ notice }) => <RideViewNotice notice={notice} message={TEXT} />
