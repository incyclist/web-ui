import React, { useCallback, useMemo, useState } from 'react'
import { getBindings } from 'incyclist-services'
import { createWorldLoader } from '../../../../molecules'
import { WorldRideView } from './WorldRideView'

const readFile = async (path) => getBindings().fs.readFile(path)

/**
 * Hosts the 3D world on the ride page. It does not interpret the world: the service decides what to show
 * (`world`) and what to load, sends commands through `observer` and gets the renderer's events through `onEvent`.
 * The status line is a testing aid.
 */
export const WorldRide = ({ world, observer, onEvent, visible, zIndex }) => {
    const [status, setStatus] = useState('3D world: starting')
    const [shown, setShown] = useState(false)
    const { baseUrl } = world ?? {}

    const load = useMemo(() => baseUrl ? createWorldLoader(baseUrl, { readFile }) : undefined, [baseUrl])

    const handleEvent = useCallback((event, data) => {
        if (event === 'initialized') {
            setStatus('3D world: loading')
            setShown(false)
        }
        else if (event === 'firstFrame')
            setShown(true)
        else if (event === 'hud')
            setStatus(`tier ${data.tier}  ${data.fps} fps  ratio ${data.pixelRatio}  ${data.canvas}\n` +
                `${data.drawCalls} calls  ${(data.triangles / 1e6).toFixed(2)} M tri  ${data.chunks} chunks  s=${data.routeDistance} m\n` +
                `hitches ${data.hitches} (>100 ms: ${data.stalls}, with new chunk: ${data.hitchesWithChunk}, worst ${data.worstMs} ms)`)
        else if (event === 'error')
            console.error('world error', data)

        onEvent?.(event, data)
    }, [onEvent])

    return <WorldRideView world={world} status={status} load={load} observer={observer}
                onEvent={handleEvent} visible={visible} shown={shown} zIndex={zIndex} />
}
