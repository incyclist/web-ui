import React from 'react';
import styled from 'styled-components';
import { getTheme } from '../../../../theme';
import { ContainerTitle } from '../../../atoms/Title';
import { ConnectionStatus } from '../ConnectionStatus';
import { AwaitedFrame, hoverFrame, tileSize } from '../tile';

const Container = styled.div`
    display: flex;
    position: relative;
    flex-direction: column;
    box-sizing: border-box;
    background: ${props => props.$background};
    border: ${props => props.$borderWidth || '1px'} solid ${props => props.$borderColor};
    border-radius: ${props => getTheme(props).radius.panel};
    ${props => tileSize(props.$compact)}
    top: 0;
    left: 0;
    bottom: 0;
    right: 0;
    padding: clamp(12px, 1.8vh, 22px) clamp(14px, 1.4vw, 22px) 0 clamp(14px, 1.4vw, 22px);
    margin: 0;
    overflow: hidden;
    cursor: pointer;
    transition: border-color 160ms ease, box-shadow 160ms ease, background-color 160ms ease;
    &:hover {
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
    }
    &:focus-visible {
        outline: 3px solid ${props => getTheme(props).colors.focus};
        outline-offset: 2px;
    }
    ${hoverFrame}
    @media (prefers-reduced-motion: reduce) { transition: none; }
`
const DeviceName = styled.div`
    position: absolute;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    font-size: ${props => getTheme(props).typography.body};
    font-weight: 500;
    
    width: 100%;
    height: 36%;
    top: 22%;
    left:0;
    padding: 0 16px;
    box-sizing: border-box;
    color: ${props => getTheme(props).detail.text};
`

const Info = styled.div`
    position: absolute;
    height: 28%;
    min-height: 28%;
    display: flex;
    flex-direction: row;
    font-size: ${props => getTheme(props).typography.keyFigure};
    justify-content: center;
    align-items: baseline;
    text-align: center;

    width: 100%;
    top: 50%;
    left:0;
    padding: 0 16px;
    box-sizing: border-box;
    color: ${props => getTheme(props).detail.text};
`

const RoleLabel = styled.div`
    font-size: ${props => getTheme(props).typography.label};
    font-style: italic;
    color: ${props => getTheme(props).detail.subtleText};
    margin: 0.3vh 0;
`

const Unit = styled.div`
    font-size: ${props => getTheme(props).typography.body};
    color: ${props => getTheme(props).detail.subtleText};
    margin-left: 0.4vw;
`

const Value = styled.div`
    font-size: ${props => getTheme(props).typography.keyFigure};
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: ${props => getTheme(props).detail.text};
`


// The line that says how the tile relates to the trainer sits above the device name on the
// trainer's own tile ("Your trainer"), below it on a tile the trainer fills ("via your trainer")
export const SelectedDevice = ( {title, capability, value, unit, deviceName, imageUrl, connectState, disabled, dimmed, footer, footerText, stateText, roleLabel, trainerRole, awaited, compact, onClick,onUnselect, onUse }) => {

    const onContainerClicked = (e) =>{
        if (onClick)
            onClick(capability)
    }

    const onUnselectClicked = (e) =>{
        if (onUnselect)
            onUnselect(capability)
    }

    const onUseClicked = (e) =>{
        if (onUse)
            onUse(capability)
    }

    // Tile state semantics:
    // - Muted (disabled/dimmed): solid dark idle surface, grey border
    // - Failed: red tint + red border
    // - Connected: green tint + green border (clearly distinct from amber "waiting")
    // - Connecting/other active: dark solid surface + amber border
    const theme = getTheme()
    const muted = disabled || dimmed
    const failed = connectState === 'failed'
    const connected = connectState === 'connected'

    let background = theme.status.idleTileBackground
    let borderColor = theme.detail.border
    let borderWidth = '1px'

    if (!muted) {
        if (failed) {
            background = theme.status.dangerTileBackground
            borderColor = theme.status.danger
            borderWidth = '2px'
        } else if (connected) {
            background = theme.status.connectedTileBackground
            borderColor = theme.status.connected
            borderWidth = '2px'
        } else {
            background = theme.status.idleTileBackground
            borderColor = theme.status.searching
            borderWidth = '2px'
        }
    }

    const role = roleLabel ? <RoleLabel>{roleLabel}</RoleLabel> : null
    const roleFirst = trainerRole==='trainer'

    return (
        <Container $background={background} $borderColor={borderColor} $borderWidth={borderWidth} $compact={compact} onClick={ onContainerClicked}>
            <ContainerTitle size='clamp(14px, 2vh, 24px)' bold={true}>{title??capability} </ContainerTitle>
            <DeviceName>
                {roleFirst ? role : null}
                <div>{deviceName}</div>
                {roleFirst ? null : role}
            </DeviceName>
            {!muted && value!==undefined && value!==null && !isNaN(value)?
            <Info>
                <Value>{value}</Value>
                <Unit>{unit}</Unit>
            </Info>
            : null}


            <ConnectionStatus state={connectState} disabled={disabled} dimmed={dimmed} footer={footer} footerText={footerText} stateText={stateText} compact={compact} onUnselect={onUnselectClicked} onUse={onUseClicked} />
            {awaited && <AwaitedFrame data-testid="awaited-frame" />}
        </Container>
    )
}
