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
            message: 'video frame gap', picture: 'stopped', gapMs: 900, videoAdvancedMs: 40, framesPresented: 1, rate: 1.3, bufferedAhead: 2.2
        }))
    })

    test('a late callback of a video which kept playing is not logged', () => {
        createFrameGapMonitor({ video, log })
        frame(1000, 10, 100)
        // 600 ms later, the video advanced as expected at rate 1.3: only the application was busy
        frame(1600, 10.78, 118)

        expect(log).not.toHaveBeenCalled()
    })

    test('a long stall of the application is logged, also if the video kept playing', () => {
        createFrameGapMonitor({ video, log })
        frame(1000, 10, 100)
        frame(3500, 13.25, 190)

        expect(log).toHaveBeenCalledWith(expect.objectContaining({ picture: 'playing', gapMs: 2500, videoAdvancedMs: 3250 }))
    })

    test('a slow picture is logged as stopped', () => {
        createFrameGapMonitor({ video, log })
        frame(1000, 10, 100)
        frame(1600, 10.2, 104)

        expect(log).toHaveBeenCalledWith(expect.objectContaining({ picture: 'stopped', gapMs: 600, videoAdvancedMs: 200 }))
    })

    test('logs a limited number of stops per minute and reports how many were left out', () => {
        createFrameGapMonitor({ video, log })
        let now = 1000
        frame(now, 10, 100)
        for (let i = 1; i <= 15; i++) {
            now += 500
            frame(now, 10 + i * 0.04, 100 + i)
        }
        expect(log).toHaveBeenCalledTimes(10)

        now += 60000
        frame(now, 20, 200)
        expect(log).toHaveBeenCalledTimes(11)
        expect(log.mock.calls[10][0]).toMatchObject({ skippedBefore: 5 })
        expect(log.mock.calls[0][0].skippedBefore).toBeUndefined()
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
