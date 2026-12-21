import { vi } from 'vitest'
import { createFrameGapMonitor } from './frameGapMonitor'

describe('createFrameGapMonitor', () => {
    let callback, video, log, listeners

    beforeEach(() => {
        listeners = {}
        log = vi.fn()
        video = {
            paused: false, seeking: false, playbackRate: 1.3, currentTime: 12, readyState: 4,
            requestVideoFrameCallback: cb => { callback = cb },
            addEventListener: (name, fn) => { listeners[name] = fn }
        }
    })

    const frame = (now, mediaTime, presentedFrames) => callback(now, { mediaTime, presentedFrames })

    test('logs a visible stop of the picture with its context', () => {
        createFrameGapMonitor({ video, log, getContext: () => ({ bufferedAhead: 2.2 }) })
        frame(1000, 10, 100)
        frame(1033, 10.04, 101)
        expect(log).not.toHaveBeenCalled()

        frame(1933, 10.08, 102)

        expect(log).toHaveBeenCalledWith(expect.objectContaining({
            message: 'video frame gap', gapMs: 900, videoAdvancedMs: 40, framesPresented: 1, rate: 1.3, bufferedAhead: 2.2
        }))
    })

    test('a pause is no stop', () => {
        createFrameGapMonitor({ video, log })
        frame(1000, 10, 100)
        listeners.pause()
        frame(5000, 10.04, 101)

        expect(log).not.toHaveBeenCalled()
    })

    test('does nothing if the player cannot report frames', () => {
        expect(() => createFrameGapMonitor({ video: {}, log })()).not.toThrow()
    })
})
