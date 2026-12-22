import React, { useCallback, useMemo, useState } from 'react'
import { EventLogger } from 'gd-eventlog'
import { getBindings } from 'incyclist-services'
import { createWorldLoader } from '../../../../molecules'
import { WorldRideView } from './WorldRideView'

const logger = new EventLogger('WorldRide')

const readFile = async (path) => getBindings().fs.readFile(path)

// events of the renderer that the ride service wants to know about, and the name it knows them by
const TO_SERVICE = { ready: 'Ready', playback: 'Playback', waiting: 'Waiting', error: 'Error' }

/**
 * Hosts the 3D world on the ride page. It does not interpret the world: the service decides what to show
 * (`world`), sends commands through `observer` and gets the renderer's events through `onEvent`.
 */
export const WorldRide = ({ world, observer, onEvent, visible, zIndex }) => {
    const [status, setStatus] = useState('3D world: starting')
    const { baseUrl, tier } = world ?? {}

    const load = useMemo(() => baseUrl ? createWorldLoader(baseUrl, { readFile }) : undefined, [baseUrl])

    const handleEvent = useCallback((event, data) => {
        if (event === 'loading')
            setStatus(`3D world: loading ${data.loaded}/${data.total}`)
        else if (event === 'ready')
            setStatus('3D world: ready')
        else if (event === 'stats') {
            setStatus(`3D world: ${data.fpsAvg} fps, canvas ${data.canvas}, ${data.drawCalls} calls, ${data.triangles} triangles, s=${data.routeDistance} m`)
            logger.logEvent({ message: 'world stats', ...data })
        }
        else if (event === 'error') {
            console.error('world error', data)
            logger.logEvent({ message: 'world view error', code: data.code, error: data.message })
        }

        if (TO_SERVICE[event])
            onEvent?.(TO_SERVICE[event], data)
    }, [onEvent])

    return <WorldRideView world={world} status={status} load={load} tier={tier} observer={observer}
                onEvent={handleEvent} visible={visible} zIndex={zIndex} />
}
