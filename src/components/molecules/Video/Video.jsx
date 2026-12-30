import React, { useCallback, useEffect, useRef,useState } from 'react';
import styled from 'styled-components';
import { Observer } from 'incyclist-services';
import { EventLogger } from 'gd-eventlog';

import { Autosize, ErrorBoundary, Loader } from '../../atoms';
import { useUnmountEffect } from '../../../hooks';
import { withLegacyLocalUrlWorkaround } from '../../../utils/legacyVideoUrlWorkaround';
import {
    clampPlaybackRate, buildElementErrorLog, createPlayFailureTracker, handlePlayFailure, reportUnplayable
} from './videoDiagnostics';
import { createFrameGapMonitor } from './frameGapMonitor';


export const VideoContainer = styled(Autosize)`
    width: ${props => props.width};
    height: ${props => props.height};   
`

export const VideoView = styled.video`
    object-fit:fill;
    width:100%;
    height:100%;

    // display: ${props => props.hidden ?  'none' : 'block'  };
` 

export const Video = ( { src, startTime, observer, width, height,muted=true,loop=false,hidden=false, segment,
                         onPlaybackUpdate, onLoaded, onLoadError, onPlaybackError, onStalled, onWaiting, onEnded } ) => {

    // src already went through resolvePlaybackUrl() (incyclist-services), which can resolve
    // to desktop's custom video: protocol depending on which scheme the route was stored
    // with - that protocol handler is a direct Electron/Chromium resource request, invisible
    // to the IPC-level workaround in bindings/video/desktop.js, so it needs its own fix here.
    const resolvedSrc = withLegacyLocalUrlWorkaround(src)

    const refVideo = useRef(null)
    const [state,setState] = useState({mounted:false})
    const refInfo = useRef({
        playing:false, loading:false, canPlay:false,  startPlaying:false, ended:false
    })

    const loggerRef = useRef( new EventLogger('video'))
    const refTracker = useRef( createPlayFailureTracker())

    const logEvent = useCallback((e)=> {
        try {
            if (e) {
                e.video = src
            }
            loggerRef.current.logEvent(e)
        }
        catch {}
    },[src])

    const logError = useCallback( ( fn, e, args={}) => {
        logEvent( {message:'error',fn,error:e?.message,...args})
    },[logEvent])


    const onPlayFailed = useCallback( (e) => {
        // play() is rejected (AbortError) when the element is removed while it is pending - that is expected
        if (refInfo.current.unmounted)
            return

        const video = refVideo.current
        const giveUp = handlePlayFailure({ tracker:refTracker.current, error:e, video, src, resolvedSrc, segment, log:logEvent })
        if (giveUp && !refInfo.current.errorReported) {
            refInfo.current.errorReported = true
            reportUnplayable({ loading:refInfo.current.loading, video, error:e, onLoadError, onPlaybackError })
        }
    },[logEvent, src, resolvedSrc, segment, onLoadError, onPlaybackError])

    const startPlay = useCallback(()=> {
        if (!refVideo.current || refInfo.current.playing)
            return

        // a failing source is not retried on every sync tick
        if (!refTracker.current.canAttempt())
            return

        refInfo.current.startPlaying = true
        refInfo.current.pauseRequested = false
        refInfo.current.ended = false
        refVideo.current.play()       
            .then( ()=>  { 
                refInfo.current.playing = true; 
                refTracker.current.recordSuccess() 
                applyPendingPause()
            })
            .catch( onPlayFailed )
            .finally( ()=> refInfo.current.startPlaying = false)
    },[onPlayFailed])

    // a pause that was requested while play() was still pending has to be applied once play() resolved
    const applyPendingPause = () => {
        if (!refInfo.current.pauseRequested)
            return
        refInfo.current.pauseRequested = false
        try { refVideo.current?.pause() } catch {}
        refInfo.current.playing = false
    }

    const pausePlay = ()=> {
        if (refInfo.current.startPlaying) {
            refInfo.current.pauseRequested = true
            return
        }

        if (!refVideo.current || refInfo.current.paused) 
            return;

        refVideo.current.pause()            
        refInfo.current.playing = false;
    }

    const getBufferedTime = ()=> {
        const {buffered,currentTime: time} = refVideo.current??{}

        let bufferEnd=time

        for (let i=0; i<buffered?.length; i++) {
            
            const start = buffered?.start(i)
            const end = buffered?.end(i) 
            if (start<=time && end>=time) {                    
                bufferEnd = end
            }
        }

        return bufferEnd-time
    }
    const getBufferedArray = ()=> {
        const {buffered} = refVideo.current??{}

        const bufferedArray = []

        for (let i=0; i<buffered?.length; i++) {
            
            const start = buffered?.start(i)
            const end = buffered?.end(i) 
            bufferedArray.push({start,end})
        }

        return bufferedArray
    }


    // muted is decided by services (sound setting, playback rate) - the element just follows the prop
    const applyMuted = useCallback( ()=>{
        const shouldMute = muted
        if (refVideo.current && refVideo.current.muted!==shouldMute)
            refVideo.current.muted = shouldMute
    },[muted])

    // keep the element's muted state in sync with the prop, so sound can be switched on/off during a ride
    useEffect( ()=>{
        applyMuted()
    },[applyMuted])

    const setRate = useCallback( ( rate )=> {       
        if (!refVideo.current)
            return

        if (rate===undefined || rate===null || isNaN(rate) || !isFinite(rate))    
            return

        refInfo.current.requestedRate = rate

        // rates below the supported range would throw
        const effectiveRate = clampPlaybackRate(rate)

        if (effectiveRate===refVideo.current.playbackRate) 
            return;


        try {
            // playback speed follows the rider's speed - keep the audio at its natural pitch
            refVideo.current.preservesPitch = true
            refVideo.current.playbackRate = effectiveRate        
            refInfo.current.tsRateChange = Date.now()
            if (rate>0)
                startPlay()
            else if (rate===0) 
                pausePlay() 

        }
        catch (err) {
            logEvent({message:'failed to set rate', reason:err.message})
        }

    },[logEvent, startPlay])


    const setTime = useCallback( (time) => {
        if (!refVideo.current)
            return

        if (time===undefined || time===null || isNaN(time) || !isFinite(time))    
            return
        
        refVideo.current.currentTime = time
        try {
            refInfo.current.requestedTime = time
        } catch {}

    },[refVideo])

    // loads the video again, for a player which does not react anymore (decided by services)
    const reload = useCallback( (time) => {
        if (!refVideo.current || !Number.isFinite(time))
            return

        refInfo.current.reloadTime = time
        refInfo.current.playing = false
        refInfo.current.canPlay = true
        refVideo.current.load()
    },[])

    // continues at the requested position and rate, once the reloaded video is available
    const continueAfterReload = () => {
        const rate = refInfo.current.requestedRate
        setTime(refInfo.current.reloadTime)
        delete refInfo.current.reloadTime
        // play() calls that failed before (or because of) the reload must not delay or block the next one
        refTracker.current = createPlayFailureTracker()

        if (rate===0)
            return

        if (rate>0)
            refVideo.current.playbackRate = clampPlaybackRate(rate)
        startPlay()
    }

    const onTimeUpdate = () => {

        // while the video is loaded again, the element reports the start of the video
        if (typeof onPlaybackUpdate!=='function' || refInfo.current.ended || refInfo.current.reloadTime!==undefined)
            return

        const time = refVideo.current?.currentTime
        const rate = refVideo.current?.playbackRate

        if (!refInfo.current.initObserver ) {

            const {readyState,networkState} = refVideo.current??{}
            const bufferedTime = getBufferedTime()

            if (typeof onPlaybackUpdate ==='function')
                onPlaybackUpdate(time,rate,{readyState,networkState,bufferedTime})
        }
        else  {
            if ( refInfo.current?.requestedTime===time ) {        
                refInfo.current.initObserver.emit('done')
            }
        }
    }

    const onLoadedMetadata = (e) => {
        if (!refVideo.current)
            refVideo.current = e.target

        if (refInfo.current.reloadTime!==undefined) {
            continueAfterReload()
            return
        }
        
        refInfo.current.stopFrameMonitor?.()
        refInfo.current.stopFrameMonitor = createFrameGapMonitor({ video:refVideo.current, log:logEvent,
            getContext: ()=>({
                bufferedAhead: getBufferedTime(),
                msSinceRateChange: refInfo.current.tsRateChange ? Date.now()-refInfo.current.tsRateChange : undefined
            })
        })
        
        refInfo.current.loading = false;
        refInfo.current.loaded = true;
        refInfo.current.initObserver = new Observer()

        if (startTime!==undefined && startTime!==null && !isNaN(startTime) && isFinite(startTime)) {
            setTime(startTime)
        }

        refInfo.current.initObserver.once('ready',()=> {
            if (onLoaded) {
                const bufferedTime = getBufferedTime()  
                onLoaded(bufferedTime)
            }

            refInfo.current.initObserver.stop()
            delete refInfo.current.initObserver            
        })


    }

    const onEndedHandler = () => {
        if (!refVideo.current)
            return

        refInfo.current.playing = false
        refInfo.current.ended = true
        setRate(0)

        if (typeof onEnded === 'function') {
            onEnded()
        }
    }

    const onError = (e) => {
        if (!refVideo.current)
            refVideo.current = e.target

        const phase = refInfo.current?.loading ? 'loading' : 'playback'
        logEvent(buildElementErrorLog({ video:refVideo.current, phase, src, resolvedSrc, segment }))
        refInfo.current.errorReported = true

        if (phase==='loading' && onLoadError) {
            onLoadError(refVideo.current.error)
        }
        else if (phase==='playback' && onPlaybackError) {
            onPlaybackError(refVideo.current.error)
        }
    }

    const onWaitingHandler = () => {
        if (refInfo.current?.ended)
            return

        if (onWaiting) {
            const time = refVideo.current?.currentTime
            const rate = refVideo.current?.playbackRate

            const bufferedTime = getBufferedTime()  
            onWaiting(time, rate, bufferedTime, getBufferedArray())
        }
    }   

    const onStalledHandler = () => {
        if (onStalled) {
            const time = refVideo.current?.currentTime
            const bufferedTime = getBufferedTime()  
            onStalled(time, bufferedTime, getBufferedArray())
        }
    }

    const onCanPlay = ()=> {
        const wasReady = refInfo.current?.canPlay
        if (wasReady)
            return

        refInfo.current.canPlay = true
        if (refInfo.current.initObserver) {
            refInfo.current.initObserver.emit('ready')
        }

    }

    useEffect( ()=>{
        if (state.mounted)
            return;

        refInfo.current.loading = true;
        refInfo.current.loaded = false;
        refInfo.current.playing = false;

        if (observer)
            observer
                .on('rate-update',setRate)
                .on('time-update',setTime)
                .on('reload',reload)
                


        setState({mounted:true})
    },[observer, reload, setRate, setTime, src, startTime, state])

    // start time changes
    useEffect( ()=>{
        if (startTime!==undefined)
            setTime(startTime)
    },[setTime, src, startTime])


    useEffect( ()=>{
        refInfo.current.unmounted = false
    },[])

    useUnmountEffect( ()=>{
        refInfo.current.unmounted = true
        refInfo.current.stopFrameMonitor?.()
        if (observer) {
            observer.stop()
        }
        try {
            setRate(0)
            refVideo.current.pause()            
        }
        catch {}
    })

    if (typeof src !== 'string') {
        return null
    }

    try {
        if (!state.mounted) { 
            return  (
            <ErrorBoundary hideOnError debug>            
                <VideoContainer width={width} height={height} className='video-container'>
                    <Loader /> 
                </VideoContainer>
            </ErrorBoundary>)   

        }
        return  (
        <ErrorBoundary hideOnError debug>
        
            
                {loop ? 
                    <VideoView  ref={refVideo}   className='video-loop' 
                        width={width} height={height} hidden={hidden}
                        preload='auto'
                        loop
                        src={resolvedSrc} 
                        onTimeUpdate={onTimeUpdate}
                        onLoadedMetadata={onLoadedMetadata}
                        onError={onError}
                        onEnded={onEndedHandler}
                        onWaiting={ onWaitingHandler }   
                        onCanPlay={ onCanPlay }
                        onStalled={onStalledHandler}
                        muted={muted}                 
                        controls={false}  
                        autoPlay={false}
                    />   :
                    <VideoView  ref={refVideo}    className='video-no-loop'
                        width={width} height={height} hidden={hidden}
                        preload='auto'
                        src={resolvedSrc} 
                        onTimeUpdate={onTimeUpdate}
                        onLoadedMetadata={onLoadedMetadata}
                        onError={onError}
                        onEnded={onEndedHandler}
                        onWaiting={ onWaitingHandler }   
                        onCanPlay={ onCanPlay }
                        onStalled={onStalledHandler}
                        muted={muted}                 
                        controls={false}  
                        autoPlay={false}
                    />
                }
            
        </ErrorBoundary>)   
        
    }
    catch(err) {
        logError('<Video>', err)
        return null
    }

}
