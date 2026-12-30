// Logs the stops of the picture. The player events (waiting, stalled) only tell when it runs
// out of data, but the picture can also stop for other reasons - and too shortly to be seen elsewhere.
//
// The callback of this monitor also runs late if the application is busy, while the picture keeps playing
// (95% of the gaps in the first field data). Such a gap is only logged if it is long enough to be a stall
// of the application itself.

/** a longer time between two frames is visible to the rider */
export const MIN_GAP_MS = 250
/** a late callback, while the video kept playing, is logged from this length */
export const MIN_LATE_GAP_MS = 1000
/** the picture counts as stopped, if the video advanced less than this share of the expected time */
const STOPPED_BELOW = 0.5
/** below this rate the frames are that far apart anyway */
const MIN_RATE = 0.3
// A rider on a slow machine can have hundreds of stops: the log gets a limited number per minute,
// and the next event tells how many were left out
const MAX_EVENTS_PER_MINUTE = 10
const WINDOW_MS = 60000

/**
 * @param video - the video element
 * @param log - receives the event
 * @param getContext - returns additional fields for the event
 * @returns a function which stops the monitor
 */
export const createFrameGapMonitor = ({ video, log, getContext = () => ({}) }) => {
    if (typeof video?.requestVideoFrameCallback !== 'function')
        return () => {}

    let last, handle, stopped = false
    let logged = [], skipped = 0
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

    const isLimited = (now) => {
        logged = logged.filter(ts => now - ts < WINDOW_MS)
        const limited = logged.length >= MAX_EVENTS_PER_MINUTE
        if (limited)
            skipped++
        return limited
    }

    const onFrame = (now, frame) => {
        if (stopped)
            return

        const active = !video.paused && !video.seeking && video.playbackRate >= MIN_RATE && !globalThis.document?.hidden
        const gapMs = last ? now - last.now : 0

        const videoAdvancedMs = last ? Math.round((frame.mediaTime - last.mediaTime) * 1000) : 0
        const pictureStopped = videoAdvancedMs < STOPPED_BELOW * gapMs * video.playbackRate
        const relevant = gapMs > MIN_GAP_MS && (pictureStopped || gapMs >= MIN_LATE_GAP_MS)

        if (active && relevant && !isLimited(now)) {
            const skippedBefore = skipped
            skipped = 0
            logged.push(now)
            log({
                message: 'video frame gap',
                picture: pictureStopped ? 'stopped' : 'playing',
                gapMs: Math.round(gapMs),
                videoTime: video.currentTime,
                videoAdvancedMs,
                framesPresented: frame.presentedFrames - last.presentedFrames,
                rate: video.playbackRate,
                readyState: video.readyState,
                mainThreadBlockedMs: getBlockedMs(last.now),
                ...(skippedBefore ? { skippedBefore } : {}),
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
