import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import styled from 'styled-components'
import { TrashIcon } from '@primer/octicons-react'
import { formatDateTime, getActivitiesPageService, useActivityList } from 'incyclist-services'
import { EventLogger } from 'gd-eventlog'
import { Marker } from 'react-leaflet'
import L from 'leaflet'

import { AppThemeProvider } from '../../../../theme'
import { Button, Center, ErrorBoundary, Loader, SegmentedControl } from '../../../atoms'
import { FreeMap, AttachmentChip } from '../../../molecules'
import { AppShell } from '../../../molecules/AppShell'
import {
    DetailLayout, VisualStage, ConfigPanel, SectionDivider, MetricStrip, MetricItem
} from '../../../molecules/DetailLayout'
import { ActivityGraph, FilePill, UploadPill, ScreenshotPopup } from '../../../molecules/Activity'
import { useAppUI } from '../../../../bindings/native-ui'

const TopBand = styled.div`
    display: grid;
    grid-template-columns: ${p => p.$hasMap ? 'minmax(0, 1.15fr) minmax(320px, 1fr)' : 'minmax(0, 1fr)'};
    gap: 16px;
    width: 100%;
    align-items: stretch;

    @media (max-width: 960px) {
        grid-template-columns: minmax(0, 1fr);
    }
`

const MapCard = styled(VisualStage)`
    min-height: 250px;
    height: 100%;

    @media (max-width: 650px) {
        min-height: 220px;
        height: 220px;
    }
`

const TelemetryStage = styled(VisualStage)`
    height: 340px;
    min-height: 240px;
    padding: 14px 16px 12px 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;

    @media (max-width: 650px) {
        height: 260px;
        padding: 10px 10px 8px 10px;
    }
`

const TelemetryHeader = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    flex-shrink: 0;
`

const StageTitle = styled.h2`
    margin: 0;
    font-size: 14px;
    font-weight: 600;
    color: ${p => p.theme?.detail?.text ?? '#f7f5fa'};
`

const GraphSlot = styled.div`
    flex: 1 1 auto;
    min-height: 0;
    width: 100%;
    position: relative;
`

const MetaLine = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    font-size: 13px;
    color: ${p => p.theme?.detail?.subtleText ?? '#bfb6ce'};
`

const PillGroup = styled.div`
    display: flex;
    flex-direction: column;
    gap: 6px;
`

const PillLabel = styled.span`
    font-size: 12px;
    font-weight: 600;
    color: ${p => p.theme?.detail?.subtleText ?? '#bfb6ce'};
`

const PillRow = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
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
    min-height: 56px;
    padding: 0 24px;
    border-bottom: 1px solid ${p => p.theme?.detail?.divider ?? 'rgba(255,255,255,0.1)'};
    h1 {
        margin: 0;
        font-size: 20px;
        font-weight: 650;
    }
`

export const ActivityDetails = ({
    activity, units, title, started, duration, distance, elevation, logs, points,
    showMap, startPos, segment, loading,
    canStart, canOpen, exports, uploads, attachedWorkout,
    onCancel, onStart, onAddWorkout, onClearWorkout, onOpen, onOpenUpload, onOpenExport, onDelete, onExport, onUpload,
    inShell = false, closePage
}) => {
    const logger = useRef(new EventLogger('ActivityDetails')).current
    const [markerSize, setMarkerSize] = useState()
    const [channel, setChannel] = useState('all')

    const screenshots = activity?.screenshots ?? []
    const myIcon = useMemo(() => {
        let size = Number(markerSize)
        if (Number.isNaN(size)) size = 24
        return new L.Icon({
            iconUrl: 'images/camera.svg',
            iconRetinaUrl: 'images/camera.svg',
            popupAnchor: [-0, -0],
            iconSize: [size, size],
        })
    }, [markerSize])

    const onViewportChanged = (v) => {
        if (!v?.zoom) return
        setMarkerSize(Number(24 / 20 * v.zoom).toFixed(0))
    }

    const close = async () => {
        await new Promise(done => process.nextTick(() => { done() }))
    }

    const onCancelClicked = async () => {
        await close()
        if (typeof onCancel === 'function') onCancel()
    }

    const onStartClicked = async () => {
        await close()
        if (typeof onStart === 'function') onStart()
    }

    const onAddWorkoutClicked = async () => {
        await close()
        if (typeof onAddWorkout === 'function') onAddWorkout()
    }

    const onDeleteClicked = async () => {
        await close()
        if (typeof onDelete === 'function') onDelete()
    }

    const onOpenClicked = async () => {
        await close()
        if (typeof onOpen === 'function') onOpen()
    }

    const getDateTime = (start) => {
        try {
            return start ? formatDateTime(start, '%d.%m.%Y %H:%M') : ''
        } catch (err) {
            logger.logEvent({ message: 'error', fn: 'getDateTime', error: err.message, stack: err.stack, start })
            return ''
        }
    }

    const getDuration = (rideTime) => {
        try {
            if (!rideTime) return ''
            const hours = Math.floor(rideTime / 3600)
            const minutes = Math.floor((rideTime % 3600) / 60)
            return hours > 0 ? `${hours}h ${minutes}min` : `${minutes}min`
        } catch (err) {
            logger.logEvent({ message: 'error', fn: 'getDuration', error: err.message, stack: err.stack, rideTime })
            return ''
        }
    }

    const formatted = (v, digits) => {
        const { value, unit } = v
        if (digits === undefined) return `${value} ${unit}`
        return `${value.toFixed(digits)} ${unit}`
    }

    const getElevation = () => {
        try {
            if (elevation === undefined || elevation === null) return ''
            if (typeof elevation === 'number') return `${elevation.toFixed(0)} m`
            if (elevation.value !== undefined && elevation.unit) return formatted(elevation)
            return ''
        } catch (err) {
            logger.logEvent({ message: 'error', fn: 'getElevation', error: err.message, stack: err.stack, elevation })
            return ''
        }
    }

    const getDistance = (dist) => {
        try {
            if (dist === undefined || dist === null) return ''
            if (typeof dist === 'number') return `${(dist / 1000).toFixed(1)} km`
            if (dist.value !== undefined && dist.unit) return formatted(dist, 1)
            return ''
        } catch (error) {
            logger.logEvent({ message: 'error', fn: 'getDistance', error: error.message, stack: error.stack, meters: dist })
            return ''
        }
    }

    const getFiles = () => (exports ?? []).map(e => ({
        text: e?.type,
        size: 'large',
        color: e?.file ? '#2e7d32' : '#2c2638',
        textColor: '#f7f5fa',
        canOpen: e?.file !== undefined && e?.file !== null,
        canCreate: e?.file === undefined,
        loading: e?.creating,
    }))

    const getUploads = () => {
        try {
            return (uploads ?? []).map(e => {
                const failed = e?.status === 'failed'
                const success = e?.status === 'success'
                const stillLoading = e?.status === 'loading'
                const canOpenUpload = success
                const canSynchronize = !success && !stillLoading
                const isSyncing = e?.synchronizing || stillLoading

                let color = '#2c2638'
                if (failed) color = '#b8322b'
                else if (success) color = '#2e7d32'

                return {
                    size: 'large',
                    color,
                    textColor: '#f7f5fa',
                    text: e?.text ?? e?.type,
                    canOpen: canOpenUpload,
                    canSynchronize,
                    type: e?.type,
                    loading: isSyncing,
                }
            })
        } catch (error) {
            logger.logEvent({ message: 'error', fn: 'getUploads', error: error.message, stack: error.stack, uploads })
            return []
        }
    }

    const resolvedTitle = title ?? 'Activity'
    const startedStr = getDateTime(started)

    const wrap = (inner) => {
        if (inShell) {
            return (
                <AppShell
                    selected="activities"
                    title={resolvedTitle}
                    subtitle={startedStr || undefined}
                    detailMode
                    backLabel="Activities"
                    onBack={onCancelClicked}
                    closePage={closePage}
                >
                    {inner}
                </AppShell>
            )
        }
        return (
            <AppThemeProvider>
                <StandaloneFrame id="ActivityDetails">
                    <StandaloneHeader>
                        <h1>{resolvedTitle}</h1>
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
                            <Button text="Close" responsive shape="rounded" size="large" ghost no3D onClick={onCancelClicked} />
                        }
                    >
                        <Center style={{ minHeight: '320px' }}><Loader /></Center>
                    </DetailLayout>
                )}
            </ErrorBoundary>
        )
    }

    const filesList = getFiles()
    const uploadsList = getUploads()

    const footerLeft = (
        <>
            <Button text="Close" responsive shape="rounded" size="large" ghost no3D onClick={onCancelClicked} />
            <Button responsive shape="rounded" size="large" danger no3D onClick={onDeleteClicked}>
                <TrashIcon size={16} /> Delete
            </Button>
        </>
    )

    const footerRight = (
        <>
            <Button text="Open" responsive shape="rounded" size="large" outline no3D onClick={onOpenClicked} disabled={!canOpen} />
            <Button text="Ride Again" responsive shape="rounded" size="large" primary no3D onClick={onStartClicked} disabled={!canStart} />
            {canStart && !attachedWorkout ? (
                <Button text="Add Workout" responsive shape="rounded" size="large" outline no3D onClick={onAddWorkoutClicked} />
            ) : null}
        </>
    )

    return (
        <ErrorBoundary>
            {wrap(
                <DetailLayout
                    onEscape={onCancelClicked}
                    attachment={canStart && attachedWorkout ? (
                        <AttachmentChip label="Workout" name={attachedWorkout.title} onClear={onClearWorkout} />
                    ) : null}
                    footerLeft={footerLeft}
                    footerRight={footerRight}
                >
                    <TopBand $hasMap={Boolean(showMap)}>
                        {showMap ? (
                            <MapCard>
                                <FreeMap
                                    zoomControl={true}
                                    points={points}
                                    startPos={0}
                                    draggable={false}
                                    onViewportChanged={onViewportChanged}
                                >
                                    {(screenshots?.length > 0) && screenshots.filter(s => !!s.position).map((s) => (
                                        <ErrorBoundary hideOnError key={`${s.position?.lat}-${s.position?.lng}`}>
                                            <Marker
                                                icon={myIcon}
                                                draggable={false}
                                                position={[s.position.lat, s.position.lng]}
                                            >
                                                <ScreenshotPopup screenshot={s} />
                                            </Marker>
                                        </ErrorBoundary>
                                    ))}
                                </FreeMap>
                            </MapCard>
                        ) : null}

                        <ConfigPanel>
                            <MetricStrip $cols={3}>
                                <MetricItem>
                                    <strong>{getDistance(distance) || '—'}</strong>
                                    <small>Distance</small>
                                </MetricItem>
                                <MetricItem>
                                    <strong>{getDuration(duration) || '—'}</strong>
                                    <small>Duration</small>
                                </MetricItem>
                                <MetricItem>
                                    <strong>{getElevation() || '—'}</strong>
                                    <small>Elevation</small>
                                </MetricItem>
                            </MetricStrip>

                            {(startedStr || startPos || segment) ? (
                                <MetaLine>
                                    {startedStr ? <span>Started: {startedStr}</span> : null}
                                    {startPos ? <span>Start At: {getDistance(startPos)}</span> : null}
                                    {segment ? <span>Segment: {segment}</span> : null}
                                </MetaLine>
                            ) : null}

                            {(filesList.length > 0 || uploadsList.length > 0) ? <SectionDivider /> : null}

                            {filesList.length > 0 ? (
                                <PillGroup>
                                    <PillLabel>Files</PillLabel>
                                    <PillRow>
                                        {filesList.map((e, i) => (
                                            <FilePill
                                                margin="0"
                                                key={e.text}
                                                {...e}
                                                onOpen={() => onOpenExport(exports[i])}
                                                onCreate={() => onExport(exports[i])}
                                            />
                                        ))}
                                    </PillRow>
                                </PillGroup>
                            ) : null}

                            {uploadsList.length > 0 ? (
                                <PillGroup>
                                    <PillLabel>Uploads</PillLabel>
                                    <PillRow>
                                        {uploadsList.map((e, i) => (
                                            <UploadPill
                                                key={e.text}
                                                {...e}
                                                onOpen={() => onOpenUpload(uploads[i])}
                                                onSynchronize={() => onUpload(uploads[i])}
                                            />
                                        ))}
                                    </PillRow>
                                </PillGroup>
                            ) : null}
                        </ConfigPanel>
                    </TopBand>

                    <TelemetryStage>
                        <TelemetryHeader>
                            <StageTitle>Telemetry</StageTitle>
                            <SegmentedControl
                                modern
                                name="activity-telemetry-channel"
                                options={[
                                    { value: 'all', label: 'All' },
                                    { value: 'power', label: 'Power' },
                                    { value: 'heartrate', label: 'HR' },
                                ]}
                                value={channel}
                                onValueChange={setChannel}
                            />
                        </TelemetryHeader>
                        <GraphSlot className="ActivityGraphRow">
                            <ActivityGraph activity={activity} units={units} channel={channel} />
                        </GraphSlot>
                    </TelemetryStage>
                </DetailLayout>
            )}
        </ErrorBoundary>
    )
}

export const ActivityDetailsDialog = ({ onOpen, onStart, onAddWorkout, onCancel: onCancelProp, inShell = false, closePage }) => {
    const service = useActivityList()
    const ui = useAppUI()

    const [state, setState] = useState(null)
    const [loading, setLoading] = useState(false)
    const [attachedWorkout, setAttachedWorkout] = useState(null)
    const mountedRef = useRef()
    const observerRef = useRef()

    const logger = new EventLogger('ActivityDetails')

    const logError = useCallback((err, fn, details = {}) => {
        logger.logEvent({ message: 'error', fn, error: err.message, stack: err.stack, ...details })
    }, [logger])

    const readAttachedWorkout = useCallback(() => {
        try {
            const activityId = service.getSelected()?.id
            return getActivitiesPageService().getActivityDetailsProps(activityId)?.attachedWorkout ?? null
        } catch (err) {
            logError(err, 'readAttachedWorkout')
            return null
        }
    }, [logError, service])

    const init = useCallback(() => {
        try {
            setAttachedWorkout(readAttachedWorkout())
            setState(service.openSelected())
            observerRef.current = service.getObserver()
            observerRef.current.on('updated', (update) => {
                setState(update)
            })
        } catch (err) {
            logError(err, 'init')
        }
    }, [logError, readAttachedWorkout, service])

    useEffect(() => {
        if (mountedRef.current) return
        mountedRef.current = true
        try {
            const activity = service.getSelected()
            if (!activity) return

            const loaded = activity.isComplete()
            if (!loaded) {
                setLoading(true)
                activity.load().then(() => {
                    init()
                    setLoading(false)
                })
                return
            }
            init()
        } catch (err) {
            logError(err, 'useEffect')
        }
    }, [init, logError, service])

    const onCancel = () => {
        try {
            service.closeSelected()
            setState(null)
            onCancelProp?.()
        } catch (err) {
            logError(err, 'onCancel')
        }
    }

    const onDelete = async () => {
        try {
            const activity = service.getSelected()
            service.closeSelected()
            await service.delete(activity.id)
            setState(null)
            onCancelProp?.()
        } catch (err) {
            logError(err, 'onDelete')
        }
    }

    const onStartHandler = async () => {
        try {
            const { canStart, route } = await service.rideAgain()
            if (canStart) {
                setState(null)
                if (typeof onStart === 'function') onStart(route)
            }
        } catch (err) {
            logError(err, 'onStart')
        }
    }

    const onAddWorkoutHandler = () => {
        try {
            const card = service.openRoute()
            if (!card) {
                logError(new Error('no route card for selected activity'), 'onAddWorkout')
                return
            }
            logger.logEvent({ message: 'attachment changed', action: 'attach', side: 'route', surface: 'activity-details', eventSource: 'user' })
            card.addWorkout()
            service.closeSelected()
            setState(null)
            if (typeof onAddWorkout === 'function') onAddWorkout()
        } catch (err) {
            logError(err, 'onAddWorkout')
        }
    }

    const onClearWorkoutHandler = () => {
        try {
            logger.logEvent({ message: 'attachment changed', action: 'clear', side: 'workout', surface: 'activity-details', workoutId: attachedWorkout?.id, eventSource: 'user' })
            getActivitiesPageService().onClearWorkoutSelection()
            setAttachedWorkout(readAttachedWorkout())
        } catch (err) {
            logError(err, 'onClearWorkout')
        }
    }

    const onOpenUpload = (upload) => {
        try { ui.openBrowserWindow(upload.url) } catch (err) { logError(err, 'onOpenUpload') }
    }

    const onOpenFile = (fileDef) => {
        try { ui.showItemInFolder(fileDef.file) } catch (err) { logError(err, 'onOpenUpload') }
    }

    const onExport = async (fileDef) => { service.export(fileDef.type) }
    const onUpload = async (upload) => { service.upload(upload.type) }

    if (loading) {
        const activity = service.getSelected()
        return <ActivityDetails loading inShell={inShell} closePage={closePage} title={activity?.title} activity={activity} onCancel={onCancel} />
    }

    if (state) {
        return (
            <ActivityDetails
                {...state}
                inShell={inShell}
                closePage={closePage}
                onCancel={onCancel}
                onStart={onStartHandler}
                onDelete={onDelete}
                onOpen={onOpen}
                attachedWorkout={attachedWorkout}
                onAddWorkout={onAddWorkoutHandler}
                onClearWorkout={onClearWorkoutHandler}
                onExport={onExport}
                onOpenExport={onOpenFile}
                onUpload={onUpload}
                onOpenUpload={onOpenUpload}
            />
        )
    }

    return null
}
