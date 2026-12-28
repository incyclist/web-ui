import React from 'react'
import { RideViewNotice } from '../../../components/modules/Ride/notice'

const TEXT = 'Slow connection: the video is behind you and may skip ahead. Your ride data is correct.'
const DISMISS_AFTER = 12000

/**
 * Tells the rider why the video does not match the current position. The ride itself is not affected.
 *
 * @param {{ts:number}} [props.notice]  set by the service (once per ride)
 */
export const SlowConnectionNotice = ({ notice }) => <RideViewNotice notice={notice} message={TEXT} prominent dismissAfter={DISMISS_AFTER} />
