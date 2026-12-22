import React from 'react'
import styled from 'styled-components'
import { WorldCanvas } from '../../../../molecules'

const ViewArea = styled.div`
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    bottom: 0;
    margin: 0;
    padding: 0;
    /* while the world is being made ready: a picture of the sky instead of a black screen */
    background: black url('images/world-sky.jpg') center top / cover no-repeat;
    z-index: ${props => props.zIndex ?? 0};
`
const Attribution = styled.div`
    position: absolute;
    right: 1vh;
    bottom: 1vh;
    max-width: 60%;
    padding: 0.3vh 0.8vh;
    border-radius: 0.6vh;
    background: rgba(0, 0, 0, 0.45);
    font-size: 1.6vh;
    line-height: 2vh;
    color: rgba(255, 255, 255, 0.95);
    text-align: right;
    pointer-events: none;
`
const Stats = styled.div`
    position: absolute;
    left: 8px;
    bottom: 4px;
    padding: 2px 6px;
    border-radius: 4px;
    background: rgba(0, 0, 0, 0.55);
    font: 12px/16px monospace;
    color: #fff;
    white-space: pre;
    pointer-events: none;
`

/**
 * 3D world as the main view of the ride page (pure view: everything comes in through props).
 *
 * @param {object} props.world        what to show: attribution. Errors are not shown here: while starting the start overlay
 *                                    reports them, while riding the ride page shows a notice.
 * @param {boolean} [props.shown]     the scenery is drawn (the sky picture is shown until then)
 * @param {string} [props.status]     text of the stats display (shown only if world.showStats: setting ride.world.stats)
 * @param {function} props.load       reads a package file by its relative path
 * @param {object} [props.observer]   commands from the ride
 * @param {function} [props.onEvent]  events of the renderer
 */
export const WorldRideView = ({ world, status, load, observer, onEvent, visible = true, shown = true, zIndex }) => (
    <ViewArea className='world' zIndex={zIndex} style={{ display: visible ? 'block' : 'none' }}>
        <WorldCanvas load={load} observer={observer} onEvent={onEvent} hidden={!shown} />
        {world?.showStats && status ? <Stats>{status}</Stats> : null}
        {world?.attribution?.length ? <Attribution>{world.attribution.join(' · ')}</Attribution> : null}
    </ViewArea>
)
