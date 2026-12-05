import React, { useEffect, useState } from 'react'
import styled, { css } from 'styled-components'
import { FileDirectoryIcon } from '@primer/octicons-react'
import { useUnitConverter } from 'incyclist-services'
import { EventLogger } from 'gd-eventlog'

import { AppThemeProvider } from '../../../../theme'
import {
    Button, EditNumber, SingleSelect, Column, Row,
    Text, Loader, EditText, ErrorBoundary, Image, Center, ErrorText, SegmentedControl, ToggleSwitch
} from '../../../atoms'
import { Dropzone, FreeMap, ElevationGraph, VideoProbe, AttachmentChip } from '../../../molecules'
import { AppShell } from '../../../molecules/AppShell'
import {
    DetailLayout, DetailGrid, DetailStageColumn, VisualStage, ConfigPanel,
    SectionDivider, MetricStrip, MetricItem
} from '../../../molecules/DetailLayout'
import { VideoPreview } from '../../video'

const MediaGrid = styled.div`
    display: grid;
    grid-template-columns: ${p => p.$dual ? 'minmax(0, 1fr) minmax(0, 1fr)' : 'minmax(0, 1fr)'};
    gap: 12px;
    width: 100%;

    @media (max-width: 820px) {
        grid-template-columns: minmax(0, 1fr);
    }
`

const MobileMediaSwitch = styled.div`
    display: none;
    @media (max-width: 820px) {
        display: flex;
        justify-content: flex-start;
    }
`

const MediaCard = styled(VisualStage)`
    height: 290px;
    min-height: 240px;

    > img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    @media (max-width: 820px) {
        height: 230px;
        ${p => p.$hideOnMobile && css`
            display: none;
        `}
    }
`

const ElevationStage = styled(VisualStage)`
    height: 168px;
    min-height: 144px;
    padding: 10px 12px 6px 12px;
    display: flex;
    flex-direction: column;
    opacity: ${p => p.$dimmed ? 0.6 : 1};
    transition: opacity 160ms ease;

    @media (max-width: 650px) {
        height: 144px;
        padding: 8px 8px 4px 8px;
    }
`

const StageLabel = styled.div`
    font-size: 12px;
    font-weight: 600;
    color: ${p => p.theme?.detail?.subtleText ?? '#bfb6ce'};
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
    color: ${p => p.theme?.detail?.subtleText ?? '#bfb6ce'};
    font-size: 14px;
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
    background: rgba(24, 16, 28, 0.92);
    border: 1px solid ${p => p.theme?.status?.danger ?? '#e5534b'};
    border-radius: 12px;
`

const ErrorPath = styled.div`
    font-size: 12px;
    color: ${p => p.theme?.detail?.subtleText ?? '#bfb6ce'};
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

const RouteMetaLine = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
    font-size: 13px;
    color: ${p => p.theme?.detail?.subtleText ?? '#bfb6ce'};
`

const ControlGroup = styled.div`
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
`

const SmoothingCopy = styled.div`
    min-height: 38px;
    opacity: ${p => p.$dimmed ? 0.6 : 1};
    transition: opacity 160ms ease;
`

const SmoothingNote = styled.div`
    font-size: 12px;
    line-height: 1.35;
    color: ${p => p.theme?.detail?.text ?? '#f7f5fa'};
`

const SmoothingDetail = styled.div`
    font-size: 12px;
    line-height: 1.35;
    color: ${p => p.theme?.detail?.mutedText ?? '#a99db9'};
    padding-top: 2px;
`

const StatusBanner = styled.div`
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
    border-radius: 10px;
    border: 1px solid ${p => p.$error ? (p.theme?.status?.danger ?? '#e5534b') : (p.theme?.detail?.border ?? '#3a3248')};
    background: rgba(20, 16, 30, 0.72);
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
    background: ${p => p.theme?.overlay?.surface ?? '#161220'};
    color: ${p => p.theme?.detail?.text ?? '#f7f5fa'};
`

const StandaloneHeader = styled.header`
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 56px;
    padding: 0 24px;
    border-bottom: 1px solid ${p => p.theme?.detail?.divider ?? 'rgba(255,255,255,0.1)'};
    h1 {
        margin: 0;
        font-size: 20px;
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
    const [mobileMediaTab, setMobileMediaTab] = useState('map')

    const routeDescr = route?.description ?? {}
    const routeData = route?.details ?? {}
    const points = routeDescr?.points ?? routeData?.points

    if (routeData && !routeData.points) routeData.points = points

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

    const getRouteType = () => {
        const { isLoop, hasVideo: vid } = routeDescr
        return `${vid ? 'Video' : 'GPX'} - ${isLoop ? 'Loop' : 'Point to Point'}`
    }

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

    const { previewUrl, videoUrl, videoFormat, isLocal, requiresDownload, isDownloaded, hasVideo } = routeDescr || {}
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

    const hasMapPanel = Boolean(points && routeDescr?.hasGpx)
    const hasVideoPanel = Boolean(hasVideo || videoMissing || videoChecking || previewUrl || videoUrl)
    const dualMedia = hasMapPanel && hasVideoPanel

    const titleText = route?.title ?? routeDescr?.title ?? 'Route Details'
    const subtitleText = [getRouteType(), videoFormat ? videoFormat.toUpperCase() : null].filter(Boolean).join(' · ')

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
                        footerRight={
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
                        }
                    >
                        <Center style={{ minHeight: '320px' }}><Loader /></Center>
                    </DetailLayout>
                )}
            </ErrorBoundary>
        )
    }

    if (!initialized) return false

    const footerLeft = (
        <>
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
        </>
    )

    const footerRight = (
        <>
            {showConvert ? (
                <Button
                    text="Convert"
                    responsive
                    shape="rounded"
                    size="large"
                    outline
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
                    outline={showStart || !isOnline}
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
                    outline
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
                        footerLeft={footerLeft}
                        footerRight={footerRight}
                    >
                        <DetailGrid>
                            <DetailStageColumn>
                                {dualMedia ? (
                                    <MobileMediaSwitch>
                                        <SegmentedControl
                                            modern
                                            name="route-media-view"
                                            options={[
                                                { value: 'map', label: 'Map' },
                                                { value: 'video', label: 'Video' },
                                            ]}
                                            value={mobileMediaTab}
                                            onValueChange={setMobileMediaTab}
                                        />
                                    </MobileMediaSwitch>
                                ) : null}

                                {(hasMapPanel || hasVideoPanel) ? (
                                    <MediaGrid $dual={dualMedia}>
                                        {hasMapPanel ? (
                                            <MediaCard $hideOnMobile={dualMedia && mobileMediaTab !== 'map'}>
                                                {!isOnline ? (
                                                    <OfflineCard>
                                                        <strong>You are offline (no network)</strong>
                                                        <span>Map cannot be displayed</span>
                                                    </OfflineCard>
                                                ) : (
                                                    <FreeMap
                                                        zoomControl={true}
                                                        points={points}
                                                        startPos={0}
                                                        draggable={canChangeStartpos}
                                                        marker={startMarker}
                                                        onPositionChanged={onStartPosChanged}
                                                    />
                                                )}
                                            </MediaCard>
                                        ) : null}

                                        {hasVideoPanel ? (
                                            <MediaCard $hideOnMobile={dualMedia && mobileMediaTab !== 'video'}>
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
                                            </MediaCard>
                                        ) : null}
                                    </MediaGrid>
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
                                <MetricStrip $cols={2}>
                                    <MetricItem>
                                        <strong id="Distance">{distanceVal !== undefined ? `${distanceVal} ${distanceUnit}` : '—'}</strong>
                                        <small>Distance</small>
                                    </MetricItem>
                                    <MetricItem>
                                        <strong id="Elevation">{elevationVal !== undefined ? `${elevationVal} ${elevationUnit}` : '—'}</strong>
                                        <small>Elevation</small>
                                        {showSmoothedElevation ? (
                                            <span id="Smoothed" className="delta" style={{ opacity: smoothingComputing ? 0.6 : 1 }}>
                                                {`${smoothedElevationValue} ${elevationUnit} (${formatDelta(smoothedElevationValue, routeElevation)} ${elevationUnit})`}
                                            </span>
                                        ) : (
                                            <span className="delta">&nbsp;</span>
                                        )}
                                    </MetricItem>
                                </MetricStrip>

                                <RouteMetaLine>
                                    <span>{getRouteType()}</span>
                                    {videoFormat ? <span>Format: {videoFormat.toUpperCase()}</span> : null}
                                </RouteMetaLine>

                                <SectionDivider />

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
                                                <Button responsive shape="rounded" size="small" outline no3D onClick={onSelectVideoDir} id="select video dir">
                                                    <FileDirectoryIcon />
                                                </Button>
                                            ) : (
                                                <Button responsive shape="rounded" size="small" outline no3D text="Change" onClick={onChangeVideoDir} />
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
                                            <Button responsive shape="rounded" size="small" outline no3D text="Retry" onClick={onDownloadClicked} />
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
                                            <Button responsive shape="rounded" size="small" outline no3D text="Retry" onClick={onConvertClicked} />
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
