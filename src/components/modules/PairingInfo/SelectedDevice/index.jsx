import React from 'react';
import styled from 'styled-components';
import AppTheme from '../../../../theme';
import { ContainerTitle } from '../../../atoms/Title';
import { ConnectionStatus } from '../ConnectionStatus';
import { AwaitedFrame, hoverFrame, tileSize } from '../tile';

const style  = AppTheme.get().devices;

const Container = styled.div`
    display: flex;
    position: relative;
    flex-direction: column;
    box-sizing: border-box;
    background: ${props => props.background};
    border: 1px solid ${props => props.$borderColor || '#3a3248'};
    border-radius: 12px;
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    ${props => tileSize(props.$compact)}
    top: 0;
    left: 0;
    bottom: 0;
    right: 0;
    padding: 0;
    margin: 0;
    overflow: hidden;
    cursor: pointer;
    transition: border-color 160ms ease, box-shadow 160ms ease;
    &:hover {
        border-color: #8dc100;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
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
    font-size: 3vh;
    
    width: 100%;
    height: 60%;
    top: 0;
    left:0;
    color: white;
`

const Info = styled.div`
    position: absolute;
    height: 33%;
    min-heigt: 33%
    display: flex;
    flex-direction: row;
    font-size: 3vh;
    justify-content: center;
    align-items: center;
    text-align: center;

    width: 100%;
    top: 47%;
    left:0;
    color: white;
`

const RoleLabel = styled.div`
    font-size: 2vh;
    font-style: italic;
    margin: 0.3vh 0;
`

const Unit = styled.div`
    font-size: 2vh;
    color: white;
    margin-left: 0.5vw;
`

const Value = styled.div`
    font-size: 3vh;
    color: white;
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

    // T16: switched off by the rider, but the device is still remembered - shown muted, with no
    // value, and the toggle in the off position (onUse turns it back on, with no new scan).
    // Dimmed: kept, but not used while the ride falls back to another device - the same muted look
    // and no value, but no toggle at all; a click on the tile calls onClick like on any other tile
    const muted = disabled || dimmed
    const failed = connectState==='failed'
    const background = muted
        ? 'rgba(28, 24, 36, 0.78)'
        : failed
            ? 'rgba(66, 22, 30, 0.86)'
            : 'linear-gradient(180deg, rgba(221, 153, 51, 0.34), rgba(28, 24, 36, 0.90))'
    const borderColor = muted ? '#3a3248' : failed ? '#e5534b' : '#dd9933'

    const role = roleLabel ? <RoleLabel>{roleLabel}</RoleLabel> : null
    const roleFirst = trainerRole==='trainer'

    return (
        <Container background={background} $borderColor={borderColor} $compact={compact} onClick={ onContainerClicked}>
            <ContainerTitle size='2.5vh'  bold={true}>{title??capability} </ContainerTitle>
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
