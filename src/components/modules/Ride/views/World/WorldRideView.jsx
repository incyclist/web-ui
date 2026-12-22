import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'
import { EventLogger } from 'gd-eventlog'
import { getBindings } from 'incyclist-services'
import { createWorldView, createWorldLoader } from '../../../../../world'

const logger = new EventLogger('WorldRideView')

const ViewArea = styled.div`
    position: absolute;
    top: 0;
    right: 0;
    left: 0;
    bottom: 0;
    margin: 0;
    padding: 0;
    background: black;
    z-index: ${props => props.zIndex ?? 0};
`
const Canvas = styled.canvas`
    width: 100%;
    height: 100%;
    display: block;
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

const ErrorText = styled.div`
    position: absolute;
    left: 10%;
    right: 10%;
    top: 40%;
    text-align: center;
    font-size: 20px;
    color: #ff8a80;
    white-space: pre-wrap;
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

const readFile = async (path) => getBindings().fs.readFile(path)

/**
 * Hosts the 3D view of a virtual world on the ride page.
 * It does not interpret the world: the service decides what to show (`world`), sends commands through
 * `observer` and gets the view's events through `onEvent`.
 */
export const WorldRideView = ({ world, observer, onEvent, visible = true, zIndex }) => {
    const canvasRef = useRef(null)
    const viewRef = useRef(null)
    const [status, setStatus] = useState('3D world: starting')
    const onEventRef = useRef(onEvent)
    onEventRef.current = onEvent

    const { baseUrl, tier } = world ?? {}

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas || !baseUrl)
            return

        const report = (event, data) => onEventRef.current?.(event, data)

        let view
        try {
            view = createWorldView(canvas, { load: createWorldLoader(baseUrl, { readFile }), tier })
        }
        catch (err) {
            console.error('world view failed', err)
            logger.logEvent({ message: 'world view failed', error: err.message })
            report('Error', { code: 'no-webgl2', message: err.message })
            return
        }
        viewRef.current = view

        const size = () => `${canvas.clientWidth}x${canvas.clientHeight}`
        setStatus(`3D world: starting (canvas ${size()})`)
        view.on('loading', (l) => setStatus(`3D world: loading ${l.loaded}/${l.total} (canvas ${size()})`))
        view.on('ready', () => { setStatus(`3D world: ready (canvas ${size()})`); report('Ready') })
        view.on('stats', (s) => setStatus(`3D world: ${s.fpsAvg} fps, canvas ${s.canvas}, ${s.drawCalls} calls, ${s.triangles} triangles, s=${s.routeDistance} m`))
        view.on('playback', (p) => report('Playback', p))
        view.on('error', (e) => { console.error('world error', e); logger.logEvent({ message: 'world view error', code: e.code, error: e.message }); report('Error', e) })
        view.on('waiting', (w) => report('Waiting', w))
        view.on('stats', (s) => logger.logEvent({ message: 'world stats', ...s }))

        const onCommand = (cmd) => {
            if (cmd.type === 'seek') view.seek(cmd.routeDistance)
            else if (cmd.type === 'speed') view.setSpeed(cmd.speed)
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
            viewRef.current = null
        }
    }, [baseUrl, tier, observer])

    return (
        <ViewArea className='world' zIndex={zIndex} style={{ display: visible ? 'block' : 'none' }}>
            <Canvas ref={canvasRef} />
            {world?.error ? <ErrorText>{`3D world failed\n${world.error.message ?? ''}\n(${world.error.code})`}</ErrorText> : null}
            <Status>{status}</Status>
            {world?.attribution?.length ? <Attribution>{world.attribution.join(' · ')}</Attribution> : null}
        </ViewArea>
    )
}
