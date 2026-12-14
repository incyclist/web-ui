import React, { useEffect, useState } from 'react'
import styled from 'styled-components'
import { TrashIcon } from '@primer/octicons-react'
import { AppThemeProvider, getTheme } from '../../../../../theme'
import { Button, EditNumber, ToggleSwitch } from '../../../../atoms'
import { AttachmentChip, MessageBox, WorkoutGraph } from '../../../../molecules'
import { AppShell } from '../../../../molecules/AppShell'
import {
    DetailLayout, KeyFiguresStrip, KeyFigure, DetailGrid, DetailStageColumn, VisualStage,
    ConfigPanel, PanelHeading, SectionDivider, DetailProse
} from '../../../../molecules/DetailLayout'
import { WorkoutCategorySelect } from '../WorkoutCategorySelect'

const GraphStage = styled(VisualStage)`
    height: clamp(280px, 42vh, 460px);
    min-height: 240px;
    padding: 16px 14px 10px 14px;
    display: flex;
    flex-direction: column;

    @media (max-width: 650px) {
        height: 230px;
        min-height: 210px;
        padding: 10px 8px 6px 8px;
    }
`

const GraphInner = styled.div`
    flex: 1 1 auto;
    min-height: 0;
    width: 100%;
    position: relative;
`

const DescriptionCard = styled(ConfigPanel)`
    flex: 1 0 auto;
    gap: 8px;
`

const CategoryWrap = styled.div`
    width: 100%;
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
    min-height: 56px;
    padding: 0 24px;
    border-bottom: 1px solid ${p => getTheme(p).detail.divider};
    h1 {
        margin: 0;
        font-size: ${p => getTheme(p).typography.title};
        font-weight: 650;
    }
`

const ControlList = styled.div`
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
`

const InfoRow = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 40px;
    font-size: ${p => getTheme(p).typography.body};
    color: ${p => getTheme(p).detail.text};
    span.label {
        color: ${p => getTheme(p).detail.subtleText};
    }
`

/**
 * Pure view of the workout details screen. All data comes in via props, all user actions are
 * reported through callbacks - no service access.
 */
export const WorkoutDetailsDialogView = ({
    title, workout, description, duration, stress,
    ftp, ftpRequired, useErgMode, stepChangeAudioSignal,
    group, groups, isScheduled, date,
    attachedRoute, canDelete, canAddRoute,
    onStart, onCancel, onDelete, onAddRoute, onClearRoute,
    onFtpChange, onErgModeChange, onStepChangeAudioSignalChange, onGroupChange,
    inShell = false, closePage
}) => {
    const [state, setState] = useState({ ftp, useErgMode, stepChangeAudioSignal, confirmDelete: false })

    useEffect(() => { setState(c => ({ ...c, ftp })) }, [ftp])
    useEffect(() => { setState(c => ({ ...c, useErgMode })) }, [useErgMode])
    useEffect(() => { setState(c => ({ ...c, stepChangeAudioSignal })) }, [stepChangeAudioSignal])

    const isScheduledEntry = isScheduled ?? !!date
    const dateStr = date?.toLocaleDateString?.()
    const resolvedTitle = title || workout?.name || 'Workout Details'
    const resolvedDescription = description ?? workout?.description

    const onFtpChanged = (value) => {
        setState(c => ({ ...c, ftp: value }))
        onFtpChange?.(value)
    }
    const onErgModeChanged = (value) => {
        setState(c => ({ ...c, useErgMode: value }))
        onErgModeChange?.(value)
    }
    const onAudioChanged = (value) => {
        setState(c => ({ ...c, stepChangeAudioSignal: value }))
        onStepChangeAudioSignalChange?.(value)
    }
    const onDeleteClicked = () => setState(c => ({ ...c, confirmDelete: true }))
    const onDeleteNo = () => setState(c => ({ ...c, confirmDelete: false }))
    const onDeleteYes = () => {
        setState(c => ({ ...c, confirmDelete: false }))
        onDelete?.()
    }

    // Rule 2: Delete sits bottom left alone. Pages have no Cancel (← Back does that).
    // Dialogs keep Cancel directly left of forward actions, with primary (Start) last on the right.
    const footerLeft = canDelete ? (
        <Button
            responsive
            shape="rounded"
            size="large"
            danger
            no3D
            onClick={onDeleteClicked}
        >
            <TrashIcon size={16} /> Delete
        </Button>
    ) : null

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
                    onClick={onCancel}
                />
            ) : null}
            {canAddRoute ? (
                <Button
                    text="Add Route"
                    responsive
                    shape="rounded"
                    size="large"
                    ghost
                    no3D
                    onClick={onAddRoute}
                />
            ) : null}
            <Button
                text="Start"
                responsive
                shape="rounded"
                size="large"
                primary
                no3D
                onClick={onStart}
            />
        </>
    )

    const body = (
        <DetailLayout
            onEscape={onCancel}
            attachment={attachedRoute ? (
                <AttachmentChip label="Route" name={attachedRoute.title} onClear={onClearRoute} />
            ) : null}
            footerLeft={footerLeft}
            footerRight={footerRight}
        >
            {/* Zone 1: Key figures across the top */}
            <KeyFiguresStrip aria-label="Workout summary">
                <KeyFigure>
                    <strong>{duration || 'unknown'}</strong>
                    <small>Duration</small>
                </KeyFigure>
                {stress !== undefined ? (
                    <KeyFigure>
                        <strong>{stress || 'unknown'}</strong>
                        <small>Stress</small>
                    </KeyFigure>
                ) : null}
                {ftpRequired ? (
                    <KeyFigure>
                        <strong>{`${state.ftp ?? 200} W`}</strong>
                        <small>FTP</small>
                    </KeyFigure>
                ) : null}
                {!isScheduledEntry && group ? (
                    <KeyFigure>
                        <strong>{group}</strong>
                        <small>Collection</small>
                    </KeyFigure>
                ) : null}
                {isScheduledEntry && dateStr ? (
                    <KeyFigure>
                        <strong>{dateStr}</strong>
                        <small>Scheduled</small>
                    </KeyFigure>
                ) : null}
            </KeyFiguresStrip>

            {/* Zones 2–4: Power profile + Description on left, Workout settings on right */}
            <DetailGrid>
                <DetailStageColumn>
                    <GraphStage className="graph">
                        <GraphInner>
                            <WorkoutGraph workout={workout} ftp={state.ftp ?? 200} scheme="dark" />
                        </GraphInner>
                    </GraphStage>

                    {resolvedDescription ? (
                        <DescriptionCard>
                            <PanelHeading>Description</PanelHeading>
                            <DetailProse>{resolvedDescription}</DetailProse>
                        </DescriptionCard>
                    ) : null}
                </DetailStageColumn>

                <ConfigPanel>
                    <PanelHeading>Workout settings</PanelHeading>

                    <ControlList>
                        {ftpRequired ? (
                            <EditNumber
                                modern
                                label="FTP"
                                unit="W"
                                value={state.ftp ?? 200}
                                digits={0}
                                min={0}
                                max={999}
                                align="right"
                                onValueChange={onFtpChanged}
                            />
                        ) : null}

                        {isScheduledEntry ? (
                            <InfoRow>
                                <span className="label">Date</span>
                                <strong>{dateStr}</strong>
                            </InfoRow>
                        ) : (
                            <CategoryWrap>
                                <WorkoutCategorySelect modern labelWidth="auto" labelPosition="before" value={group} groups={groups} onChange={onGroupChange} />
                            </CategoryWrap>
                        )}

                        <SectionDivider />

                        <ToggleSwitch
                            role="checkbox"
                            label="Use ERG Mode"
                            value={state.useErgMode}
                            onValueChange={onErgModeChanged}
                        />
                        <ToggleSwitch
                            role="checkbox"
                            label="Audio Step-Change Signal"
                            value={state.stepChangeAudioSignal}
                            onValueChange={onAudioChanged}
                        />
                    </ControlList>
                </ConfigPanel>
            </DetailGrid>
        </DetailLayout>
    )

    return (
        <>
            {inShell ? (
                <AppShell
                    selected="workouts"
                    title={resolvedTitle}
                    subtitle={duration ? `${duration}${group && !isScheduledEntry ? ` · ${group}` : ''}` : undefined}
                    detailMode
                    backLabel="Workouts"
                    onBack={onCancel}
                    closePage={closePage}
                >
                    {body}
                </AppShell>
            ) : (
                <AppThemeProvider>
                    <StandaloneFrame id="WorkoutDetails">
                        <StandaloneHeader>
                            <h1>{resolvedTitle}</h1>
                        </StandaloneHeader>
                        {body}
                    </StandaloneFrame>
                </AppThemeProvider>
            )}

            {state.confirmDelete ? (
                <MessageBox
                    title="Delete Workout"
                    id="DeleteWorkout"
                    defaultButton="No"
                    text="This will permanently delete this workout. Are you sure?"
                    onYes={onDeleteYes}
                    onNo={onDeleteNo}
                />
            ) : null}
        </>
    )
}
