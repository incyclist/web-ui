// Logs every visible stop of the picture. The player events (waiting, stalled) only tell when it runs
// out of data, but the picture can also stop for other reasons - and too shortly to be seen elsewhere.

/** a longer time between two frames is visible to the rider */
export const MIN_GAP_MS = 250
/** below this rate the frames are that far apart anyway */
const MIN_RATE = 0.3
const MAX_EVENTS = 100

/**
 * @param video - the video element
 * @param log - receives the event
 * @param getContext - returns additional fields for the event
 * @returns a function which stops the monitor
 */
export const createFrameGapMonitor = ({ video, log, getContext = () => ({}) }) => {
    if (typeof video?.requestVideoFrameCallback !== 'function')
        return () => {}

    let last, handle, stopped = false, events = 0
    let blocked = []

    // tells whether the picture stopped, or only the application was too busy to notice the frames
    let observer
    try {
        observer = new PerformanceObserver(list => {
            blocked = [...blocked, ...list.getEntries()].slice(-20)
        })
        observer.observe({ entryTypes: ['longtask'] })
    }
    catch {
        // not supported: the event is logged without it
    }

    const reset = () => { last = undefined }
    const interruptions = ['pause', 'seeking']
    interruptions.forEach(name => video.addEventListener?.(name, reset))

    const getBlockedMs = (from) => Math.round(blocked
        .filter(t => t.startTime + t.duration > from)
        .reduce((sum, t) => sum + t.duration, 0))

    const onFrame = (now, frame) => {
        if (stopped)
            return

        const active = !video.paused && !video.seeking && video.playbackRate >= MIN_RATE && !globalThis.document?.hidden
        const gapMs = last ? now - last.now : 0

        if (active && gapMs > MIN_GAP_MS && events < MAX_EVENTS) {
            events++
            log({
                message: 'video frame gap',
                gapMs: Math.round(gapMs),
                videoTime: video.currentTime,
                videoAdvancedMs: Math.round((frame.mediaTime - last.mediaTime) * 1000),
                framesPresented: frame.presentedFrames - last.presentedFrames,
                rate: video.playbackRate,
                readyState: video.readyState,
                mainThreadBlockedMs: getBlockedMs(last.now),
                ...getContext()
            })
        }

        last = active ? { now, mediaTime: frame.mediaTime, presentedFrames: frame.presentedFrames } : undefined
        handle = video.requestVideoFrameCallback(onFrame)
    }
    handle = video.requestVideoFrameCallback(onFrame)

    return () => {
        stopped = true
        video.cancelVideoFrameCallback?.(handle)
        interruptions.forEach(name => video.removeEventListener?.(name, reset))
        observer?.disconnect()
    }
}
