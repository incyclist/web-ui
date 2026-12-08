import React, { useEffect, useRef, useState } from 'react';
import MainPage from '../../components/molecules/MainPage';
import { AppShell } from '../../components/molecules/AppShell';
import { PageTitle } from '../../components/atoms/Title';
import styled, { css } from 'styled-components';
import { ConflictStepDialog, PairingHelperPanel, PairingStatusLine, SearchingDevice, SelectedDevice } from '../../components/modules/PairingInfo';
import { InterfaceInfo, getInterfaceDisplayState, getInterfaceLabel } from '../../components/modules/PairingInfo/InterfaceSettings/interface-info';
import { Button } from '../../components/atoms/Buttons/Button';
import { getStatusLinkHandler, isHelperShown } from './utils';
import { getTheme } from '../../theme';

// the helper panel's width: about a third of the page, never narrower than its text needs
const PANEL_WIDTH = 'max(280px, 28vw)'

// a conflict found by the search can pop up while the rider is about to click something else: its
// buttons ignore clicks for this long after it appears (Esc and a click outside never wait)
const CONFLICT_ARM_DELAY = 500

// while the helper is closed, the label is a column left of the row's tiles
const RowLabel = styled.div`
    position: absolute;
    left: 0.5vw;
    top: 0;
    bottom: 0;
    width: 10vw;
    display: flex;
    flex-direction: column;
    justify-content: center;
    text-align: right;
    color: ${p => getTheme(p).detail.text};
    pointer-events: none;
    >div:first-child {
        font-size: ${p => getTheme(p).typography.body};
        font-weight: bold;
    }
    >div:last-child {
        font-size: ${p => getTheme(p).typography.label};
        color: ${p => getTheme(p).detail.subtleText};
    }
`

// while the helper is open, the label is one line above the tiles, inside the row's top padding.
// The bold part is never cut; only the sub-label gives way (with an ellipsis) if the line is too long
const CompactRowLabel = styled.div`
    position: absolute;
    top: 1vh;
    left: 1vw;
    right: 1vw;
    display: flex;
    flex-direction: row;
    align-items: baseline;
    white-space: nowrap;
    overflow: hidden;
    color: ${p => getTheme(p).detail.text};
    font-size: ${p => getTheme(p).typography.label};
    pointer-events: none;
`

const CompactRowLabelText = styled.span`
    flex-shrink: 0;
    font-weight: bold;
`

const CompactRowLabelSubtext = styled.span`
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-left: 0.5vw;
    color: ${p => getTheme(p).detail.subtleText};
`

const renderRowLabel = (label, compact) => {
    if (compact) {
        return (
            <CompactRowLabel>
                <CompactRowLabelText>{label?.text}</CompactRowLabelText>
                {label?.subtext ? <CompactRowLabelSubtext>{label.subtext}</CompactRowLabelSubtext> : null}
            </CompactRowLabel>
        )
    }
    return (
        <RowLabel>
            <div>{label?.text}</div>
            {label?.subtext ? <div>{label.subtext}</div> : null}
        </RowLabel>
    )
}

// while the helper is open the row only has the space left of the panel: the label moves above
// the tiles, and the tiles share the row's width instead of keeping their fixed width
const compactRow = css`
    box-sizing: border-box;
    padding-left: 1vw;
    padding-right: 1vw;
    >* {
        margin-right: 1.5vw;
    }
`

const BottomRow = styled.div`
    min-height: 26vh;
    position: relative;
    display: flex;
    flex-direction: row;
    justify-content: center;
    padding-top: 6vh;
    padding-bottom: 4vh;
    ${props => (!props.$compact && props.$inShell) ? 'padding-left: 11.5vw; padding-right: 1vw; box-sizing: border-box;' : ''}
    >* {
        margin-right: 4vw;
    }
    ${props => props.$compact ? compactRow : ''}
    ${props => props.$compact ? 'min-height: 22vh; padding-top: 4vh; padding-bottom: 3vh;' : ''}
    @media (max-width: 780px) {
        flex-wrap: wrap;
        gap: 12px;
        padding: 36px 12px 16px 12px;
        min-height: auto;
        >* { margin-right: 0; }
    }
`

const TopRow = styled.div`
    min-height: 26vh;
    position: relative;
    display: flex;
    flex-direction: row;
    justify-content: center;
    padding-top: 7vh;
    padding-bottom: 4vh;
    ${props => (!props.$compact && props.$inShell) ? 'padding-left: 11.5vw; padding-right: 1vw; box-sizing: border-box;' : ''}
    >* {
        margin-right: 4vw;
    }
    ${props => props.$compact ? compactRow : ''}
    ${props => props.$compact ? 'min-height: 22vh; padding-top: 5vh; padding-bottom: 3vh;' : ''}
    @media (max-width: 780px) {
        flex-wrap: wrap;
        gap: 12px;
        padding: 36px 12px 16px 12px;
        min-height: auto;
        >* { margin-right: 0; }
    }
`

// the title stays on top; below it, the status line, rows and buttons share the width with the helper
const Body = styled.div`
    position: relative;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: row;
    overflow-y: auto;
    @media (max-width: 900px) {
        flex-direction: column;
    }
`

const Main = styled.div`
    position: relative;
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
`

// from under the status line to above the button bar
const HelperSlot = styled.div`
    flex: none;
    width: ${PANEL_WIDTH};
    margin-top: 5vh;
    margin-bottom: 11vh;
    @media (max-width: 900px) {
        width: calc(100% - 24px);
        margin: 12px;
    }
`

const FooterBar = styled.footer`
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    padding: 12px 24px;
    box-sizing: border-box;
    flex-shrink: 0;
    background: ${p => getTheme(p).shell.barSurface};
    border-top: 1px solid ${p => getTheme(p).shell.border};

    @media (max-width: 780px) {
        flex-direction: column-reverse;
        align-items: stretch;
        padding: 12px 14px;
    }
`

const Buttons = styled.div`
    display: flex;
    flex-direction: row;
    justify-content: flex-end;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    flex: 0 0 auto;

    @media (max-width: 780px) {
        justify-content: flex-end;
    }
`

const ConnectionsLine = styled.div`
    position: relative;
    display: flex;
    flex-direction: row;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 8px;
    min-width: 0;
`

const ConnectionsPopover = styled.div`
    position: absolute;
    left: 0;
    bottom: calc(100% + 10px);
    min-width: 240px;
    padding: 8px;
    border-radius: ${p => getTheme(p).radius.panel};
    border: 1px solid ${p => getTheme(p).detail.border};
    background: ${p => getTheme(p).overlay.surface};
    box-shadow: ${p => getTheme(p).overlay.shadow};
    display: flex;
    flex-direction: column;
    gap: 4px;
    z-index: 40;
`

const PopoverTitle = styled.div`
    padding: 4px 10px 6px 10px;
    font-size: ${p => getTheme(p).typography.label};
    font-weight: 600;
    color: ${p => getTheme(p).detail.subtleText};
    border-bottom: 1px solid ${p => getTheme(p).detail.divider};
`

const PopoverRow = styled.button`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    min-height: 40px;
    padding: 6px 10px;
    border: none;
    border-radius: ${p => getTheme(p).radius.control};
    background: transparent;
    color: ${p => getTheme(p).detail.text};
    font-family: inherit;
    font-size: ${p => getTheme(p).typography.body};
    text-align: left;
    cursor: ${p => p.disabled ? 'default' : 'pointer'};
    transition: background-color 140ms ease;

    &:hover:not(:disabled) {
        background: ${p => getTheme(p).shell.hoverBackground};
    }
    &:focus-visible {
        outline: 2px solid ${p => getTheme(p).colors.focus};
        outline-offset: -2px;
    }
`

const PopoverLeft = styled.span`
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
`

const PopoverDot = styled.span`
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: ${p => getTheme(p).radius.pill};
    background: ${p => p.$color};
    flex-shrink: 0;
`

const PopoverState = styled.span`
    font-size: ${p => getTheme(p).typography.label};
    color: ${p => p.$failed ? getTheme(p).status.dangerText : getTheme(p).detail.subtleText};
`

// Purely a renderer of the page service's display props: tile order/role, row labels, status, helper,
// conflict and button layout all come from the props - nothing is derived here beyond what depends on
// the page's own size (the resize listener and the narrower layout while the helper is shown).
// Tile, interface, link, helper and conflict clicks call each item's own bound handler (the service
// already logs them), the same way a selected tile's onUnselect/onUse come straight from its own props.
//
// The panel beside the tiles only ever holds the helper. A conflict found by the search is shown in
// the same modal dialog a pick in the Resistance list uses for its conflicts, whenever the service
// hands one over - the service already holds it back while the helper or a device list is open.
export const PairingScreen = ({ capabilities, interfaces, connectRetry, status, buttons, helper, pendingConflict, inShell = false }) => {

    const ref = useRef(null);
    const connectionsRef = useRef(null);

    const [, setWidth] = useState()
    const [, setHeight] = useState()
    const [connectionsOpen, setConnectionsOpen] = useState(false)

    useEffect(() => {
        const div = ref.current;
        if (div) {
            window.addEventListener("resize", onResize);
        }
        onResize()
        return () => {
            if (div) {
                window.removeEventListener("resize", onResize);
            }
        }
    }, [])

    useEffect(() => {
        if (!connectionsOpen) return
        const onDocClick = (e) => {
            if (connectionsRef.current && !connectionsRef.current.contains(e.target)) {
                setConnectionsOpen(false)
            }
        }
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setConnectionsOpen(false)
        }
        document.addEventListener('mousedown', onDocClick)
        window.addEventListener('keydown', onKeyDown)
        return () => {
            document.removeEventListener('mousedown', onDocClick)
            window.removeEventListener('keydown', onKeyDown)
        }
    }, [connectionsOpen])

    const top = capabilities?.top ?? []
    const bottom = capabilities?.bottom ?? []
    const rowLabels = capabilities?.rowLabels
    const panelShown = isHelperShown(helper)
    const onStatusLink = getStatusLinkHandler(status, helper)

    const onResize = () => {
        setWidth(window.innerWidth)
        setHeight(window.innerHeight)
    }

    const orderedButtons = buttons?.length
        ? [...buttons.filter(b => !b.primary), ...buttons.filter(b => b.primary)]
        : []

    const renderTile = (c, idx) => {
        return c.deviceName ?
            <SelectedDevice key={idx} title={c.title} capability={c.capability} deviceName={c.deviceName} connectState={c.connectState} value={c.value} unit={c.unit} disabled={c.disabled} dimmed={c.dimmed}
                footer={c.emptyFooter} footerText={c.footerText?.full} stateText={c.stateText} roleLabel={c.roleLabel} trainerRole={c.trainerRole} awaited={c.awaited} compact={panelShown}
                onClick={c.onClick} onUnselect={c.onUnselect} onUse={c.onUse} /> :
            <SearchingDevice key={idx} title={c.title} capability={c.capability} awaited={c.awaited} helpText={c.helpText?.full} footer={c.footerText?.full ?? c.emptyFooter} compact={panelShown} onClick={c.onClick} />
    }

    const content = (
        <>
            <Body>
                <Main>
                    <div>
                        <PairingStatusLine status={status} onLinkClick={onStatusLink} />
                        <TopRow className='top' $compact={panelShown} $inShell={inShell}>
                            {renderRowLabel(rowLabels?.top, panelShown)}
                            {top.map(renderTile)}
                        </TopRow>
                        <BottomRow className='bottom' $compact={panelShown} $inShell={inShell}>
                            {renderRowLabel(rowLabels?.bottom, panelShown)}
                            {bottom.map(renderTile)}
                        </BottomRow>
                    </div>
                    {(interfaces?.length || orderedButtons.length) ? (
                        <FooterBar>
                            {interfaces?.length ? (
                                <ConnectionsLine ref={connectionsRef}>
                                    {interfaces.map((info, idx) =>
                                        <InterfaceInfo
                                            name={info.name}
                                            connectRetry={connectRetry}
                                            isScanning={info.isScanning}
                                            enabled={info.enabled}
                                            protocol={info.protocol}
                                            ifState={info.state}
                                            key={idx}
                                            onClick={info.onClick}
                                        />
                                    )}
                                    <Button
                                        responsive
                                        shape="rounded"
                                        size="small"
                                        ghost
                                        no3D
                                        text="Connections…"
                                        aria-expanded={connectionsOpen}
                                        onClick={() => setConnectionsOpen(prev => !prev)}
                                    />
                                    {connectionsOpen ? (
                                        <ConnectionsPopover role="menu" aria-label="Connections">
                                            <PopoverTitle>Connections</PopoverTitle>
                                            {interfaces.map((info, idx) => {
                                                const label = getInterfaceLabel(info.name)
                                                const { dot, stateText, failed } = getInterfaceDisplayState({
                                                    enabled: info.enabled,
                                                    ifState: info.state,
                                                    isScanning: info.isScanning,
                                                })
                                                const disabled = info.state === 'unavailable'
                                                return (
                                                    <PopoverRow
                                                        key={idx}
                                                        type="button"
                                                        role="menuitem"
                                                        disabled={disabled}
                                                        onClick={() => {
                                                            setConnectionsOpen(false)
                                                            info.onClick?.()
                                                        }}
                                                    >
                                                        <PopoverLeft>
                                                            <PopoverDot $color={dot} aria-hidden="true" />
                                                            <span>{label}</span>
                                                        </PopoverLeft>
                                                        <PopoverState $failed={failed}>{stateText}</PopoverState>
                                                    </PopoverRow>
                                                )
                                            })}
                                        </ConnectionsPopover>
                                    ) : null}
                                </ConnectionsLine>
                            ) : <div />}
                            {orderedButtons.length ? (
                                <Buttons>
                                    {orderedButtons.map((b, idx) => (
                                        <Button
                                            key={idx}
                                            responsive
                                            shape='rounded'
                                            size='large'
                                            no3D
                                            primary={b.primary}
                                            ghost={!b.primary}
                                            text={b.label}
                                            onClick={b.onClick}
                                        />
                                    ))}
                                </Buttons>
                            ) : null}
                        </FooterBar>
                    ) : null}
                </Main>

                {panelShown ? (
                    <HelperSlot>
                        <PairingHelperPanel helper={helper} />
                    </HelperSlot>
                ) : null}
            </Body>

            {pendingConflict ? (
                <ConflictStepDialog conflict={pendingConflict} armDelay={CONFLICT_ARM_DELAY} />
            ) : null}
        </>
    )

    if (inShell) {
        return (
            <div ref={ref} style={{ width: '100%', height: '100%' }}>
                <AppShell selected="devices" title="Devices">
                    {content}
                </AppShell>
            </div>
        )
    }

    return (
        <MainPage ref={ref}>
            <PageTitle>Select Devices</PageTitle>
            {content}
        </MainPage>
    )
}
