import React, { useEffect, useMemo, useState } from 'react'
import styled from 'styled-components'
import { FileDirectoryIcon } from '@primer/octicons-react'
import { useUnitConverter } from 'incyclist-services'
import { EventLogger } from 'gd-eventlog'

import { AppThemeProvider, getTheme } from '../../../../theme'
import {
    Button, EditNumber, SingleSelect,
    Text, Loader, EditText, ErrorBoundary, Image, Center, ErrorText, SegmentedControl, ToggleSwitch
} from '../../../atoms'
import { Dropzone, FreeMap, ElevationGraph, VideoProbe, AttachmentChip } from '../../../molecules'
import { AppShell } from '../../../molecules/AppShell'
import {
    DetailLayout, KeyFiguresStrip, KeyFigure, DetailGrid, DetailStageColumn, VisualStage,
    ConfigPanel, PanelHeading, SectionDivider
} from '../../../molecules/DetailLayout'
import { VideoPreview } from '../../video'

const MainVisualStage = styled(VisualStage)`
    height: clamp(280px, 42vh, 460px);
    min-height: 260px;

    > img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    @media (max-width: 650px) {
        height: 240px;
        min-height: 220px;
    }
`

const MediaToggleBar = styled.div`
    position: absolute;
    left: 12px;
    top: 12px;
    z-index: 410;
    display: inline-flex;
    gap: 3px;
    padding: 3px;
    border-radius: ${p => getTheme(p).radius.control};
    background: ${p => getTheme(p).shell.surface};
    border: 1px solid ${p => getTheme(p).detail.border};
`

const MediaToggleButton = styled.button`
    border: none;
    border-radius: calc(${p => getTheme(p).radius.control} - 2px);
    padding: 6px 14px;
    min-height: 32px;
    font-family: inherit;
    font-size: ${p => getTheme(p).typography.label};
    font-weight: ${p => p.$active ? 650 : 500};
    background: ${p => p.$active ? getTheme(p).colors.primaryButton : 'transparent'};
    color: ${p => p.$active ? getTheme(p).colors.primaryButtonInk : getTheme(p).detail.text};
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease;

    &:hover {
        background: ${p => p.$active ? getTheme(p).colors.primaryButtonHover : getTheme(p).shell.hoverBackground};
    }
    &:focus-visible {
        outline: 2px solid ${p => getTheme(p).colors.focus};
        outline-offset: 1px;
    }
    @media (prefers-reduced-motion: reduce) { transition: none; }
`

const MediaInsetButton = styled.button`
    position: absolute;
    right: 12px;
    bottom: 12px;
    z-index: 410;
    width: clamp(120px, 24%, 220px);
    aspect-ratio: 4 / 3;
    padding: 0;
    border-radius: ${p => getTheme(p).radius.control};
    border: 2px solid ${p => getTheme(p).detail.insetBorder};
    background: ${p => getTheme(p).detail.stageBackground};
    overflow: hidden;
    cursor: pointer;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
    transition: border-color 150ms ease, transform 150ms ease;

    > img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        pointer-events: none;
    }

    &:hover {
        border-color: ${p => getTheme(p).colors.controlBorderHover};
        transform: translateY(-1px);
    }
    &:focus-visible {
        outline: 3px solid ${p => getTheme(p).colors.focus};
        outline-offset: 2px;
    }

    @media (max-width: 650px) {
        display: none;
    }
    @media (prefers-reduced-motion: reduce) { transition: none; }
`

const InsetInner = styled.div`
    width: 100%;
    height: 100%;
    pointer-events: none;
`

const ElevationStage = styled(VisualStage)`
    flex: 1 0 auto;
    height: clamp(160px, 20vh, 220px);
    min-height: 156px;
    padding: 12px 14px 8px 14px;
    background: ${p => getTheme(p).detail.panelBackground};
    display: flex;
    flex-direction: column;
    opacity: ${p => p.$dimmed ? 0.6 : 1};
    transition: opacity 160ms ease;

    @media (max-width: 650px) {
        height: 148px;
        padding: 8px 10px 6px 10px;
    }
`

const StageLabel = styled.div`
    font-size: ${p => getTheme(p).typography.label};
    font-weight: 600;
    color: ${p => getTheme(p).detail.subtleText};
    margin-bottom: 6px;
    flex-shrink: 0;
`

const GraphSlot = styled.div`
    flex: 1 1 auto;
    min-height: 0;
    width: 100%;
    position: relative;
`

const OfflineCard = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    padding: 20px;
    text-align: center;
    color: ${p => getTheme(p).detail.subtleText};
    font-size: ${p => getTheme(p).typography.body};
    line-height: 1.5;
    box-sizing: border-box;
`

const MissingVideoCard = styled.div`
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 12px;
    height: 100%;
    padding: 16px;
    box-sizing: border-box;
    background: ${p => getTheme(p).detail.panelBackground};
    border: 1px solid ${p => getTheme(p).status.danger};
    border-radius: ${p => getTheme(p).radius.panel};
`

const ErrorPath = styled.div`
    font-size: ${p => getTheme(p).typography.label};
    color: ${p => getTheme(p).detail.subtleText};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    margin-top: 4px;
`

const DropSlot = styled.div`
    flex: 1 1 auto;
    min-height: 84px;
    display: flex;
`

const ControlGroup = styled.div`
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
`

const SmoothingCopy = styled.div`
    min-height: 40px;
    opacity: ${p => p.$dimmed ? 0.6 : 1};
    transition: opacity 160ms ease;
`

const SmoothingNote = styled.div`
    font-size: ${p => getTheme(p).typography.label};
    line-height: 1.35;
    color: ${p => getTheme(p).detail.text};
`

const SmoothingDetail = styled.div`
    font-size: ${p => getTheme(p).typography.label};
    line-height: 1.35;
    color: ${p => getTheme(p).detail.mutedText};
    padding-top: 2px;
`

const StatusNote = styled.div`
    font-size: ${p => getTheme(p).typography.label};
    color: ${p => getTheme(p).detail.subtleText};
`

const StatusBanner = styled.div`
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
    border-radius: ${p => getTheme(p).radius.control};
    border: 1px solid ${p => p.$error ? getTheme(p).status.danger : getTheme(p).detail.border};
    background: ${p => getTheme(p).input.background};
`

const StatusRow = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
`

const StandaloneFrame = styled.div`
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    min-height: 100vh;
    background: ${p => getTheme(p).overlay.surface};
    color: ${p => getTheme(p).detail.text};
`

const StandaloneHeader = styled.header`
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 56px;
    padding: 0 24px;
    border-bottom: 1px solid ${p => getTheme(p).detail.divider};
    h1 {
        margin: 0;
        font-size: ${p => getTheme(p).typography.title};
        font-weight: 650;
    }
`

const PROFILE_LINE = { color: 'white' }

const buildSmoothingOptions = (maxLevel) => {
    const levels = Number.isFinite(maxLevel) && maxLevel > 0 ? Math.round(maxLevel) : 0
    const options = [{ value: 0, label: 'Off' }]
    for (let level = 1; level <= levels; level++)
        options.push({ value: level, label: String(level) })
    return options
}

const formatDelta = (smoothed, original) => {
    const delta = Math.round(smoothed - original)
    return delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`
}

const computeMaxGradient = (routeDescr, points) => {
    if (Number.isFinite(routeDescr?.maxSlope)) return `${routeDescr.maxSlope.toFixed(1)} %`
    if (!Array.isArray(points) || points.length === 0) return null
    let maxSlope = -Infinity
    for (const pt of points) {
        if (Number.isFinite(pt?.slope) && pt.slope > maxSlope) {
            maxSlope = pt.slope
        }
    }
    return Number.isFinite(maxSlope) && maxSlope > 0 ? `${maxSlope.toFixed(1)} %` : null
}

export const RouteDetails = ({
    route, markers, segment, startPos, endPos, realityFactor,
    downloadProgress, convertOngoing, convertSupported, convertProgress, activeRides, convertError,
    downloadOngoing, downloadError, canStart = true, isOnline = true, requestVideoDir = false,
    showLoopOverwrite = false, showNextOverwrite = false,
    videoChecking, videoMissing, onVideoSelected, videoDir,
    loopOverwrite, nextOverwrite, attachedWorkout, onClearWorkout,
    totalDistance, totalElevation, xScale, yScale,
    smoothingLevel, smoothingAvailable = false, smoothingMaxLevel = 0, smoothedElevation, smoothedPoints, smoothedGradient, onSmoothingPreview,
    showPrev = false, prevRides, onRefresh, onPrevRidesClicked, loading, onChangeVideoDir,
    onStart, onCancel, onDownload, onCancelDownload, onConvert, onCancelConvert, onSelectVideoDir, onAddWorkout, updateMarkers, updateStartPos,
    inShell = false, shellSelected = 'routes', backLabel = 'Routes', closePage
}) => {
    const [initialized, setInitialized] = useState(false)

    const routeDescr = route?.description ?? {}
    const routeData = route?.details ?? {}
    const points = routeDescr?.points ?? routeData?.points

    if (routeData && !routeData.points) routeData.points = points

    const { previewUrl, videoUrl, videoFormat, isLocal, requiresDownload, isDownloaded, hasVideo } = routeDescr || {}
    const hasMapPanel = Boolean(points && routeDescr?.hasGpx)
    const hasVideoPanel = Boolean(hasVideo || videoMissing || videoChecking || previewUrl || videoUrl)
    const dualMedia = hasMapPanel && hasVideoPanel

    // Default to video when both visuals exist so video preview stays immediately visible with map inset
    const [activeMedia, setActiveMedia] = useState(hasVideoPanel ? 'video' : 'map')

    const dataFromProps = {
        startPos: startPos === undefined ? { value: 0, unit: totalDistance?.unit ?? 'km' } : startPos,
        endPos,
        realityFactor: realityFactor === undefined ? 100 : realityFactor,
        segment,
        markers,
        prevRides,
        loopOverwrite,
        nextOverwrite,
        showPrev,
        smoothingLevel: smoothingLevel ?? 0
    }

    const [data, setData] = useState(dataFromProps)
    const [smoothing, setSmoothing] = useState({
        level: smoothingLevel ?? 0,
        smoothedPoints,
        smoothedElevation,
        smoothedGradient
    })
    const [pendingLevel, setPendingLevel] = useState(null)

    const logger = new EventLogger('Incyclist')

    useEffect(() => {
        if (initialized) return
        setInitialized(true)
        setData(dataFromProps)
    }, [dataFromProps, initialized])

    useEffect(() => {
        setData(prev => ({ ...prev, showPrev, prevRides }))
    }, [showPrev, prevRides])

    useEffect(() => {
        if (pendingLevel === null) return

        const level = pendingLevel
        let preview = {}

        try {
            if (level > 0 && typeof onSmoothingPreview === 'function')
                preview = onSmoothingPreview(level) ?? {}
        } catch (err) {
            new EventLogger('Incyclist').logEvent({ message: 'error', fn: 'smoothingPreview', error: err.message, stack: err.stack })
        }

        setPendingLevel(null)
        setSmoothing({
            level,
            smoothedPoints: preview.smoothedPoints,
            smoothedElevation: preview.smoothedElevation,
            smoothedGradient: preview.smoothedGradient
        })
    }, [pendingLevel, onSmoothingPreview])

    const close = async () => {
        setInitialized(false)
        await new Promise(done => process.nextTick(() => { done() }))
    }

    const onStartClicked = async () => {
        if (onStart) {
            onStart(data)
            await close()
        }
    }

    const onCancelClicked = async () => {
        if (onCancel) {
            await close()
            onCancel(data)
        }
    }

    const onDownloadClicked = async () => { onDownload?.() }
    const onAddWorkoutClicked = async () => { onAddWorkout?.(data) }
    const onConvertClicked = async () => { onConvert?.() }
    const onStopDownloadClicked = async () => { onCancelDownload?.() }
    const onStopConvertClicked = async () => { onCancelConvert?.() }

    const checkPrevRides = (updated) => {
        if (onRefresh) {
            onRefresh(updated).then(({ prevRides: nextPrev, showPrev: nextShow }) => {
                setData({ ...updated, prevRides: nextPrev, showPrev: nextShow })
            })
        }
    }

    const onStartPosChanged = (update) => {
        try {
            if (!updateStartPos || typeof updateStartPos !== 'function') return
            const updated = updateStartPos(update, data)
            if (!updated) return

            setData(prev => {
                try {
                    const { startPos: nextStart, endPos: nextEnd, segment: nextSeg } = updated
                    let nextMarkers = prev.markers
                    if (updateMarkers) {
                        nextMarkers = updateMarkers(nextStart)
                        if (nextMarkers.length === 0) nextMarkers = prev.markers
                    }
                    const newData = { ...prev, startPos: nextStart, endPos: nextEnd, segment: nextSeg, markers: nextMarkers }
                    checkPrevRides(newData)
                    return newData
                } catch {
                    return prev
                }
            })
        } catch (err) {
            logger.logEvent({ message: 'error', fn: 'onStartPosChanged', error: err.message, stack: err.stack })
        }
    }

    const onSegmentChanged = (value) => {
        const converter = useUnitConverter()
        try {
            const prev = data.segment || 'Please select ...'
            if (value !== prev) {
                data.segment = value
                const segmentDefs = routeDescr?.segments ?? []
                const seg = segmentDefs.find(s => s.name === value)
                if (!seg) return

                const nextStart = {
                    value: converter.convert(seg.start, 'distance', { from: 'm', to: data.startPos?.unit ?? 'km' }),
                    unit: data.startPos?.unit ?? 'km'
                }
                const nextEnd = seg.end ? {
                    value: converter.convert(seg.end, 'distance', { from: 'm', to: data.startPos?.unit ?? 'km' }),
                    unit: data.startPos?.unit ?? 'km'
                } : undefined

                if (nextStart?.value !== undefined && (nextStart.value !== data.startPos?.value || nextEnd !== data.endPos?.value)) {
                    setData(curr => {
                        const updated = { ...curr, startPos: nextStart, endPos: nextEnd }
                        if (updateMarkers) updated.markers = updateMarkers(updated)
                        checkPrevRides(updated)
                        return updated
                    })
                }
            }
        } catch (err) {
            logger.logEvent({ message: 'error', fn: 'onSegmentChanged', error: err.message, stack: err.stack })
        }
    }

    const onRealityFactorChanged = (value) => {
        if (value === data.realityFactor) return
        try {
            setData(prev => {
                const updated = { ...prev, realityFactor: value }
                checkPrevRides(updated)
                return updated
            })
        } catch (err) {
            logger.logEvent({ message: 'error', fn: 'onRealityFactorChanged', error: err.message, stack: err.stack })
        }
    }

    const onSmoothingLevelChanged = (value) => {
        const level = Number(value)
        if (level === (pendingLevel ?? smoothing.level)) return

        setData(prev => {
            const updated = { ...prev, smoothingLevel: level }
            checkPrevRides(updated)
            return updated
        })
        setPendingLevel(level)
    }

    const onLoopOverwriteChanged = (value) => { setData(prev => ({ ...prev, loopOverwrite: value })) }
    const onNextOverwriteChanged = (value) => { setData(prev => ({ ...prev, nextOverwrite: value })) }
    const onCompareRidesChanged = (value) => {
        if (typeof onPrevRidesClicked === 'function') onPrevRidesClicked(value)
        setData(prev => ({ ...prev, showPrev: value }))
    }

    const getRouteTypeShort = () => (routeDescr?.isLoop ? 'Loop' : 'Point to Point')
    const getRouteMediaSubtitle = () => [hasVideo ? 'Video' : 'GPX', videoFormat ? videoFormat.toUpperCase() : null].filter(Boolean).join(' · ')

    const parseConvertError = (error) => {
        const parts = String(error ?? '').split(':')
        return parts.filter(p => !p.startsWith('ffmpeg')).join(':')
    }

    const getSegments = (r) => {
        try { return r?.segments?.map(s => s.name) } catch { return [] }
    }

    const distanceVal = totalDistance?.value ?? (routeDescr?.distance ? (routeDescr.distance / 1000).toFixed(1) : undefined)
    const distanceUnit = totalDistance?.unit ?? 'km'
    const elevationVal = totalElevation?.value ?? (routeDescr?.elevation ? (routeDescr.elevation).toFixed(0) : undefined)
    const elevationUnit = smoothing.smoothedElevation?.unit ?? totalElevation?.unit ?? 'm'

    const selectedSmoothingLevel = pendingLevel ?? smoothing.level ?? 0
    const smoothingOptions = buildSmoothingOptions(smoothingMaxLevel)
    const smoothingComputing = pendingLevel !== null
    const smoothingOn = smoothingAvailable && selectedSmoothingLevel > 0
    const smoothedProfile = smoothingOn && smoothing.smoothedPoints?.length > 0 ? smoothing.smoothedPoints : undefined
    const routeElevation = Number(elevationVal)
    const smoothedElevationValue = smoothingOn ? smoothing.smoothedElevation?.value : undefined
    const showSmoothedElevation = Number.isFinite(smoothedElevationValue) && Number.isFinite(routeElevation)

    const profileRouteData = smoothedProfile ? { ...routeData, points: smoothedProfile } : routeData
    const profileVersion = smoothedProfile ? `smoothed-${smoothing.level}` : 'route'

    const gradient = smoothingOn ? smoothing.smoothedGradient : undefined
    const smoothingBarelyVisible = gradient?.hasVisibleEffect === false
    const maxGradientText = useMemo(() => computeMaxGradient(routeDescr, points), [routeDescr, points])

    const buildSmoothingDetail = () => {
        if (!smoothingOn) return '\u00A0'
        if (smoothingBarelyVisible) return 'This level changes very little on this route — try a higher one.'

        const routeSteepest = Number.isFinite(gradient?.routeSteepest) ? Math.round(gradient.routeSteepest) : undefined
        const smoothedSteepest = Number.isFinite(gradient?.smoothedSteepest) ? Math.round(gradient.smoothedSteepest) : undefined
        const gradientPart = (routeSteepest !== undefined && smoothedSteepest !== undefined)
            ? `Steepest gradient ${routeSteepest}% → ${smoothedSteepest}%. ` : ''

        if (!showSmoothedElevation) return gradientPart || '\u00A0'
        return `${gradientPart}This ride records ${smoothedElevationValue} ${elevationUnit} elevation gain instead of ${routeElevation} ${elevationUnit}.`
    }

    const localVideoFile = hasVideo && (isLocal && !videoUrl?.startsWith('http'))

    const showStopDownload = downloadOngoing && !requestVideoDir && (downloadProgress !== 100 && downloadError === undefined)
    const showRetryDownload = downloadError !== undefined
    const showDownloadButton = !downloadOngoing && hasVideo && (requiresDownload || !localVideoFile) && !isDownloaded && !showStopDownload && !showRetryDownload

    const showVideoDir = downloadOngoing
    const showRetryConvert = convertError !== undefined
    const showStopConvert = convertOngoing && (convertProgress !== 100 && convertError === undefined)
    const showConvert = !convertOngoing && convertSupported && hasVideo && isLocal && videoFormat === 'avi' && !showStopConvert && !showRetryConvert

    const showSettings = !showStopConvert && !showStopDownload && !showRetryConvert && !showRetryDownload && !showVideoDir
    const showStart = !showStopConvert && showSettings && (!requiresDownload || isDownloaded)
    const canChangeStartpos = (!hasVideo || videoFormat === 'mp4')

    const segments = getSegments(routeDescr)
    const startMarker = (data.markers ?? [])[0]

    let videoPath
    let onDrop = () => {}
    const filters = [{ name: 'Video files', extensions: ['mp4', 'avi'] }]

    if (hasVideo && videoMissing && videoUrl) {
        videoPath = videoUrl.replace('file:///', '').replace('video:///', '')
        try { videoPath = decodeURIComponent(videoPath) } catch { /* literal '%' in the name */ }
        if (onVideoSelected) onDrop = onVideoSelected
    }

    const resolvedMedia = dualMedia ? activeMedia : (hasVideoPanel ? 'video' : 'map')
    const titleText = route?.title ?? routeDescr?.title ?? 'Route Details'
    const subtitleText = [getRouteMediaSubtitle(), getRouteTypeShort()].filter(Boolean).join(' · ')

    const renderMapContent = (interactive) => (
        !isOnline ? (
            <OfflineCard>
                <strong>You are offline (no network)</strong>
                <span>Map cannot be displayed</span>
            </OfflineCard>
        ) : (
            <FreeMap
                zoomControl={interactive}
                points={points}
                startPos={0}
                draggable={interactive && canChangeStartpos}
                marker={startMarker}
                onPositionChanged={interactive ? onStartPosChanged : undefined}
            />
        )
    )

    const renderVideoContent = () => (
        <>
            {previewUrl && !videoMissing && hasVideo ? (
                <Image width="100%" height="100%" src={previewUrl} />
            ) : null}

            {!previewUrl && videoUrl && !videoChecking && !videoMissing ? (
                <VideoPreview url={videoUrl} background="none" autoPlay={false} />
            ) : null}

            {videoChecking ? <Center><Loader /></Center> : null}

            {videoMissing ? (
                <MissingVideoCard>
                    <div>
                        <ErrorText size="14px">
                            <b>Video file could not be opened:</b>
                            <ErrorPath title={videoPath}>{videoPath}</ErrorPath>
                        </ErrorText>
                        <Text size="13px">Please select the correct video file</Text>
                    </div>
                    <DropSlot>
                        <Dropzone label="Upload Video" onDrop={onDrop} multiple={false} filters={filters} />
                    </DropSlot>
                </MissingVideoCard>
            ) : null}
        </>
    )

    const wrap = (inner) => {
        if (inShell) {
            return (
                <AppShell
                    selected={shellSelected}
                    title={titleText}
                    subtitle={subtitleText}
                    detailMode
                    backLabel={backLabel}
                    onBack={onCancelClicked}
                    closePage={closePage}
                >
                    {inner}
                </AppShell>
            )
        }
        return (
            <AppThemeProvider>
                <StandaloneFrame id="RouteDetails">
                    <StandaloneHeader>
                        <h1>{titleText}</h1>
                    </StandaloneHeader>
                    {inner}
                </StandaloneFrame>
            </AppThemeProvider>
        )
    }

    if (loading) {
        return (
            <ErrorBoundary>
                {wrap(
                    <DetailLayout
                        onEscape={onCancelClicked}
                        footerRight={!inShell ? (
                            <Button
                                text="Cancel"
                                responsive
                                shape="rounded"
                                size="large"
                                primary={!canStart && !isOnline}
                                ghost={canStart || isOnline}
                                no3D
                                onClick={onCancelClicked}
                            />
                        ) : null}
                    >
                        <Center style={{ minHeight: '320px' }}><Loader /></Center>
                    </DetailLayout>
                )}
            </ErrorBoundary>
        )
    }

    if (!initialized) return false

    // Rule 2: Pages have no Cancel (← Back does that); standalone/dialog keeps Cancel left of forward actions.
    // Primary action is always last on the bottom right.
    const footerRight = (
        <>
            {!inShell ? (
                <Button
                    text="Cancel"
                    responsive
                    shape="rounded"
                    size="large"
                    ghost
                    no3D
                    primary={!canStart && !isOnline}
                    onClick={onCancelClicked}
                />
            ) : null}
            {showConvert ? (
                <Button
                    text="Convert"
                    responsive
                    shape="rounded"
                    size="large"
                    ghost
                    no3D
                    onClick={onConvertClicked}
                />
            ) : null}
            {showDownloadButton ? (
                <Button
                    text="Download"
                    responsive
                    shape="rounded"
                    size="large"
                    primary={!showStart && isOnline}
                    ghost={showStart || !isOnline}
                    disabled={!isOnline}
                    no3D
                    onClick={onDownloadClicked}
                />
            ) : null}
            {showStart && !attachedWorkout ? (
                <Button
                    text="Add Workout"
                    responsive
                    shape="rounded"
                    size="large"
                    ghost
                    disabled={!canStart}
                    no3D
                    onClick={onAddWorkoutClicked}
                />
            ) : null}
            {showStart ? (
                <Button
                    text="Start"
                    responsive
                    shape="rounded"
                    size="large"
                    primary={canStart}
                    disabled={!canStart}
                    no3D
                    onClick={onStartClicked}
                />
            ) : null}
        </>
    )

    return (
        <ErrorBoundary>
            {wrap(
                <>
                    {hasVideo && videoUrl && !videoMissing && videoFormat !== 'avi' ? (
                        <VideoProbe url={videoUrl} routeId={routeDescr?.id} extension={videoFormat} />
                    ) : null}

                    <DetailLayout
                        onEscape={onCancelClicked}
                        attachment={attachedWorkout ? (
                            <AttachmentChip label="Workout" name={attachedWorkout.title} onClear={onClearWorkout} />
                        ) : null}
                        footerRight={footerRight}
                    >
                        {/* Zone 1: Key figures across the top */}
                        <KeyFiguresStrip aria-label="Route summary">
                            <KeyFigure>
                                <strong id="Distance">{distanceVal !== undefined ? `${distanceVal} ${distanceUnit}` : '—'}</strong>
                                <small>Distance</small>
                            </KeyFigure>
                            <KeyFigure>
                                <strong id="Elevation">{elevationVal !== undefined ? `${elevationVal} ${elevationUnit}` : '—'}</strong>
                                <small>Ascent</small>
                                {showSmoothedElevation ? (
                                    <span id="Smoothed" className="delta" style={{ opacity: smoothingComputing ? 0.6 : 1 }}>
                                        {`${smoothedElevationValue} ${elevationUnit} (${formatDelta(smoothedElevationValue, routeElevation)} ${elevationUnit})`}
                                    </span>
                                ) : null}
                            </KeyFigure>
                            {maxGradientText ? (
                                <KeyFigure>
                                    <strong>{maxGradientText}</strong>
                                    <small>Max. gradient</small>
                                </KeyFigure>
                            ) : null}
                            <KeyFigure>
                                <strong>{getRouteTypeShort()}</strong>
                                <small>{getRouteMediaSubtitle()}</small>
                            </KeyFigure>
                        </KeyFiguresStrip>

                        {/* Zones 2–4: Main visual + Elevation profile on left, Ride settings column on right */}
                        <DetailGrid>
                            <DetailStageColumn>
                                {(hasMapPanel || hasVideoPanel) ? (
                                    <MainVisualStage>
                                        {dualMedia ? (
                                            <MediaToggleBar role="group" aria-label="Route visual view">
                                                <MediaToggleButton
                                                    type="button"
                                                    aria-pressed={resolvedMedia === 'video'}
                                                    $active={resolvedMedia === 'video'}
                                                    onClick={() => setActiveMedia('video')}
                                                >
                                                    Video
                                                </MediaToggleButton>
                                                <MediaToggleButton
                                                    type="button"
                                                    aria-pressed={resolvedMedia === 'map'}
                                                    $active={resolvedMedia === 'map'}
                                                    onClick={() => setActiveMedia('map')}
                                                >
                                                    Map
                                                </MediaToggleButton>
                                            </MediaToggleBar>
                                        ) : null}

                                        {resolvedMedia === 'video' ? renderVideoContent() : renderMapContent(true)}

                                        {dualMedia ? (
                                            <MediaInsetButton
                                                type="button"
                                                aria-label={resolvedMedia === 'video' ? 'Switch to map view' : 'Switch to video view'}
                                                title={resolvedMedia === 'video' ? 'Switch to map view' : 'Switch to video view'}
                                                onClick={() => setActiveMedia(resolvedMedia === 'video' ? 'map' : 'video')}
                                            >
                                                <InsetInner>
                                                    {resolvedMedia === 'video' ? renderMapContent(false) : renderVideoContent()}
                                                </InsetInner>
                                            </MediaInsetButton>
                                        ) : null}
                                    </MainVisualStage>
                                ) : null}

                                {points ? (
                                    <ElevationStage $dimmed={smoothingComputing}>
                                        <StageLabel>Elevation profile</StageLabel>
                                        <GraphSlot>
                                            <ElevationGraph
                                                zoneCalc={{ speed: 20, weight: 85, ftp: 226, realityFactor: data?.realityFactor }}
                                                position={data.startPos}
                                                routeData={profileRouteData}
                                                dataVersion={profileVersion}
                                                xScale={xScale}
                                                yScale={yScale}
                                                line={PROFILE_LINE}
                                                showYAxis={false}
                                                showXAxis={true}
                                                backgroundColor="transparent"
                                                pctReality={data?.realityFactor}
                                            />
                                        </GraphSlot>
                                    </ElevationStage>
                                ) : null}
                            </DetailStageColumn>

                            <ConfigPanel>
                                <PanelHeading>Ride settings</PanelHeading>

                                {showSettings ? (
                                    <ControlGroup>
                                        {routeDescr?.segments?.length ? (
                                            <SingleSelect
                                                modern
                                                label="Segment"
                                                disabled={videoFormat === 'avi'}
                                                selected={data.segment ?? null}
                                                options={segments}
                                                onValueChange={onSegmentChanged}
                                            />
                                        ) : null}

                                        <EditNumber
                                            modern
                                            label="Start at"
                                            unit={data.startPos?.unit ?? distanceUnit}
                                            min={0}
                                            max={totalDistance?.value ?? (routeDescr.distance ? routeDescr.distance / 1000 : undefined)}
                                            digits={1}
                                            value={data.startPos?.value}
                                            maxLength={5}
                                            disabled={videoFormat === 'avi'}
                                            align="right"
                                            onValueChange={onStartPosChanged}
                                        />

                                        <EditNumber
                                            modern
                                            label="Reality Factor"
                                            unit="%"
                                            min={0}
                                            max={100}
                                            digits={0}
                                            value={data.realityFactor}
                                            maxLength={5}
                                            align="right"
                                            onValueChange={onRealityFactorChanged}
                                        />

                                        {smoothingAvailable ? (
                                            <>
                                                <SectionDivider />
                                                <SegmentedControl
                                                    modern
                                                    stacked
                                                    fullWidth
                                                    label="Terrain Smoothing"
                                                    options={smoothingOptions}
                                                    value={selectedSmoothingLevel}
                                                    onValueChange={onSmoothingLevelChanged}
                                                />
                                                <SmoothingCopy $dimmed={smoothingComputing}>
                                                    {smoothingOn ? (
                                                        <SmoothingNote>Riding a smoothed profile. Your saved route is unchanged.</SmoothingNote>
                                                    ) : (
                                                        <SmoothingNote>Softens sharp gradient changes for steadier trainer resistance.</SmoothingNote>
                                                    )}
                                                    <SmoothingDetail>{buildSmoothingDetail()}</SmoothingDetail>
                                                </SmoothingCopy>
                                            </>
                                        ) : null}

                                        {(showLoopOverwrite || showNextOverwrite || data.prevRides) ? <SectionDivider /> : null}

                                        {showLoopOverwrite ? (
                                            <ToggleSwitch
                                                label="Stop at end of loop"
                                                value={data.loopOverwrite}
                                                onValueChange={onLoopOverwriteChanged}
                                            />
                                        ) : null}
                                        {showNextOverwrite ? (
                                            <ToggleSwitch
                                                label="Stop at end of current movie"
                                                value={data.nextOverwrite}
                                                onValueChange={onNextOverwriteChanged}
                                            />
                                        ) : null}
                                        {data.prevRides ? (
                                            <ToggleSwitch
                                                label="Compare against previous rides"
                                                value={data.showPrev}
                                                onValueChange={onCompareRidesChanged}
                                            />
                                        ) : null}

                                        {hasVideo && (isDownloaded || localVideoFile) && !videoMissing ? (
                                            <>
                                                <SectionDivider />
                                                <StatusNote>Video: downloaded, ready offline</StatusNote>
                                            </>
                                        ) : null}
                                    </ControlGroup>
                                ) : null}

                                {showVideoDir ? (
                                    <StatusBanner>
                                        {!videoDir ? <Text size="13px" text="Please specify the directory the videos should be stored:" /> : null}
                                        <StatusRow>
                                            <EditText
                                                modern
                                                stacked
                                                disabled={true}
                                                label="Directory"
                                                value={videoDir || 'click button to select ...'}
                                            />
                                            {!videoDir ? (
                                                <Button responsive shape="rounded" size="small" ghost no3D onClick={onSelectVideoDir} id="select video dir">
                                                    <FileDirectoryIcon />
                                                </Button>
                                            ) : (
                                                <Button responsive shape="rounded" size="small" ghost no3D text="Change" onClick={onChangeVideoDir} />
                                            )}
                                        </StatusRow>
                                    </StatusBanner>
                                ) : null}

                                {showStopDownload ? (
                                    <StatusBanner>
                                        <StatusRow>
                                            <span>Download</span>
                                            <Loader size="28px" progress={downloadProgress} />
                                            <Button responsive shape="rounded" size="small" ghost no3D text="Stop" onClick={onStopDownloadClicked} />
                                        </StatusRow>
                                    </StatusBanner>
                                ) : null}

                                {showRetryDownload ? (
                                    <StatusBanner $error>
                                        <StatusRow>
                                            <ErrorText size="13px">{downloadError}</ErrorText>
                                            <Button responsive shape="rounded" size="small" ghost no3D text="Retry" onClick={onDownloadClicked} />
                                        </StatusRow>
                                    </StatusBanner>
                                ) : null}

                                {showStopConvert ? (
                                    <StatusBanner>
                                        <StatusRow>
                                            <span>Conversion</span>
                                            <Loader size="28px" progress={convertProgress} />
                                            <Button responsive shape="rounded" size="small" ghost no3D text="Stop" onClick={onStopConvertClicked} />
                                        </StatusRow>
                                    </StatusBanner>
                                ) : null}

                                {showRetryConvert ? (
                                    <StatusBanner $error>
                                        <StatusRow>
                                            <ErrorText size="13px">{parseConvertError(convertError)}</ErrorText>
                                            <Button responsive shape="rounded" size="small" ghost no3D text="Retry" onClick={onConvertClicked} />
                                        </StatusRow>
                                    </StatusBanner>
                                ) : null}
                            </ConfigPanel>
                        </DetailGrid>
                    </DetailLayout>
                </>
            )}
        </ErrorBoundary>
    )
}
