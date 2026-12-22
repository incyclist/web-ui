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
 * @param {object} props.world        what to show. A changed `viewKey` re-creates the canvas (a lost graphics context cannot be reused). The credits are not drawn here: they are in the route details and shown as a notice shortly after the start. Errors are not shown here: while starting the start overlay
 *                                    reports them, while riding the ride ends and the end dialog tells why.
 * @param {boolean} [props.shown]     the scenery is drawn (the sky picture is shown until then)
 * @param {string} [props.status]     text of the stats display (shown only if world.showStats: setting ride.world.stats)
 * @param {function} props.load       reads a package file by its relative path
 * @param {object} [props.observer]   commands from the ride
 * @param {function} [props.onEvent]  events of the renderer
 */
export const WorldRideView = ({ world, status, load, observer, onEvent, visible = true, shown = true, zIndex }) => (
    <ViewArea className='world' zIndex={zIndex} style={{ display: visible ? 'block' : 'none' }}>
        <WorldCanvas key={world?.viewKey ?? 0} load={load} observer={observer} onEvent={onEvent} hidden={!shown} governor={world?.governor !== false} />
        {world?.showStats && status ? <Stats>{status}</Stats> : null}
    </ViewArea>
)
