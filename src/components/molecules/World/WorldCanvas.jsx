import React, { useEffect, useRef } from 'react'
import styled from 'styled-components'
import { createWorldRenderer } from './worldRenderer'

const Canvas = styled.canvas`
    width: 100%;
    height: 100%;
    display: block;
`

const EVENTS = ['loading', 'ready', 'playback', 'waiting', 'stats', 'error']

/**
 * Canvas that shows a modelled 3D world (ORW package). It does not interpret the world beyond rendering it.
 *
 * @param {(path:string)=>Promise<ArrayBuffer>} props.load  returns a package file by its path relative to the package root
 * @param {'high'|'mid'|'low'} [props.tier]                 chosen by the caller
 * @param {object} [props.observer]                         commands from the ride: `command` events ({type:'seek'|'speed'|'pause', ...})
 * @param {(event:string, data?:any)=>void} [props.onEvent] events of the renderer: loading, ready, playback, waiting, stats, error
 */
export const WorldCanvas = ({ load, tier, observer, onEvent }) => {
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
            view = createWorldRenderer(canvas, { load, tier })
        }
        catch (err) {
            emit('error', { code: 'no-webgl2', message: err.message })
            return
        }

        EVENTS.forEach(name => view.on(name, (data) => emit(name, data)))

        const onCommand = (cmd) => {
            if (cmd.type === 'seek') view.seek(cmd.routeDistance)
            else if (cmd.type === 'speed') view.setSpeed(cmd.speed)
            else if (cmd.type === 'pause') view.setPaused(cmd.paused)
        }
        observer?.on('command', onCommand)

        const resize = () => view.resize(canvas.clientWidth, canvas.clientHeight)
        const ro = new ResizeObserver(resize)
        ro.observe(canvas)
        resize()

        return () => {
            observer?.off?.('command', onCommand)
            ro.disconnect()
            view.dispose()
        }
    }, [load, tier, observer])

    return <Canvas ref={canvasRef} />
}
