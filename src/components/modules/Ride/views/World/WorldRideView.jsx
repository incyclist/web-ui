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
    right: 8px;
    bottom: 4px;
    max-width: 60%;
    font-size: 10px;
    line-height: 12px;
    color: rgba(255,255,255,0.85);
    text-shadow: 0 0 3px black;
    text-align: right;
    pointer-events: none;
`
const Status = styled.div`
    position: absolute;
    left: 8px;
    bottom: 4px;
    font-size: 11px;
    color: rgba(255,255,255,0.8);
    text-shadow: 0 0 3px black;
    pointer-events: none;
`

/**
 * 3D world as the main view of the ride page (pure view: everything comes in through props).
 *
 * @param {object} props.world        what to show: attribution. Errors are not shown here: while starting the start overlay
 *                                    reports them, while riding the ride page shows a notice.
 * @param {boolean} [props.shown]     the scenery is drawn (the sky picture is shown until then)
 * @param {string} [props.status]     one line about the state of the view (testing aid)
 * @param {function} props.load       reads a package file by its relative path
 * @param {object} [props.observer]   commands from the ride
 * @param {function} [props.onEvent]  events of the renderer
 */
export const WorldRideView = ({ world, status, load, observer, onEvent, visible = true, shown = true, zIndex }) => (
    <ViewArea className='world' zIndex={zIndex} style={{ display: visible ? 'block' : 'none' }}>
        <WorldCanvas load={load} observer={observer} onEvent={onEvent} hidden={!shown} />
        {status ? <Status>{status}</Status> : null}
        {world?.attribution?.length ? <Attribution>{world.attribution.join(' · ')}</Attribution> : null}
    </ViewArea>
)
