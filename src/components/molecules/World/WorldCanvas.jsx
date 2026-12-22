import React, { useEffect, useRef } from 'react'
import styled from 'styled-components'
import { createWorldRenderer } from './worldRenderer'

const Canvas = styled.canvas`
    width: 100%;
    height: 100%;
    display: block;
`

const EVENTS = ['initialized', 'fetched', 'firstFrame', 'loaded', 'failed', 'freed', 'playback', 'waiting', 'resumed', 'stats', 'hud', 'pixelRatio', 'error']

/**
 * Canvas that shows a modelled 3D world (ORW package). It executes the commands of the ride service and reports
 * events back; it does not interpret the world.
 *
 * @param {(path:string)=>Promise<ArrayBuffer>} props.load  returns a package file by its path relative to the package root
 * @param {boolean} [props.governor] false: the pixel ratio stays at the cap of the tier (testing)
 * @param {boolean} [props.hidden]   not drawn on screen (the view behind it shows through)
 * @param {object} [props.observer]   commands from the ride service: `command` events (see the world contract in incyclist-services)
 * @param {(event:string, data?:any)=>void} [props.onEvent] events of the renderer: mounted, initialized, loaded, failed, freed,
 *        playback, waiting, resumed, stats, error
 */
export const WorldCanvas = ({ load, observer, onEvent, hidden = false, governor = true }) => {
    const canvasRef = useRef(null)
    const onEventRef = useRef(onEvent)
    onEventRef.current = onEvent

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas || !load)
            return

        const emit = (event, data) => onEventRef.current?.(event, data)

        let view
        try {
            view = createWorldRenderer(canvas, { load, governor })
        }
        catch (err) {
            emit('error', { code: 'no-webgl2', message: err.message })
            return
        }

        EVENTS.forEach(name => view.on(name, (data) => emit(name, data)))

        const onCommand = (cmd) => view.command(cmd)
        observer?.on('command', onCommand)

        const resize = () => view.resize(canvas.clientWidth, canvas.clientHeight)
        const ro = new ResizeObserver(resize)
        ro.observe(canvas)
        resize()

        // ready for commands: the service answers with `init`
        emit('mounted', {})

        return () => {
            observer?.off?.('command', onCommand)
            ro.disconnect()
            view.dispose()
        }
    }, [load, observer, governor])

    // hidden (not removed): the canvas keeps its size and the renderer keeps working while the world is made ready
    return <Canvas ref={canvasRef} style={{ visibility: hidden ? 'hidden' : 'visible' }} />
}
