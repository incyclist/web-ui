import React from "react";
import styled from "styled-components";

import Loader from "react-spinners/BounceLoader";
import { CheckIcon, XCircleFillIcon } from "@primer/octicons-react";
import { getTheme } from "../../../../theme";

// Green = on/working with dark thumb; grey = off with light thumb (unified across desktop & mobile)
const Toggle = styled.button`
    position: absolute;
    right: 1vw;
    top: 50%;
    transform: translateY(-50%);
    width: 3.9vh;
    min-width: 36px;
    height: 2.2vh;
    min-height: 20px;
    padding: 0;
    border: none;
    border-radius: ${props => getTheme(props).radius.pill};
    cursor: pointer;
    background: ${props => props.$on ? getTheme(props).status.connected : getTheme(props).status.idle};
    &::after {
        content: '';
        position: absolute;
        top: 2px;
        left: ${props => props.$on ? 'calc(100% - 18px)' : '2px'};
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: ${props => props.$on ? getTheme(props).colors.primaryButtonInk : getTheme(props).detail.text};
        transition: left 0.15s;
    }
    &:focus-visible {
        outline: 2px solid ${props => getTheme(props).colors.focus};
        outline-offset: 2px;
    }
    @media (prefers-reduced-motion: reduce) {
        &::after { transition: none; }
    }
`

// the right padding keeps the centred icon and state text clear of the toggle on narrow tiles:
// the toggle's width, its right offset and a small gap. Without a toggle, the text stays centred.
const Status = styled.div`
    position: absolute;
    box-sizing: border-box;
    ${props => props.$noToggle ? 'padding: 0 1vw;' : 'padding-right: calc(3.9vh + 1.5vw); padding-left: 0.8vw;'}
    overflow: hidden;
    white-space: nowrap;
    background: ${props => getTheme(props).shell.surface};
    border-top: 1px solid ${props => getTheme(props).detail.border};
    height: 20%;
    min-height: 20%;
    display: flex;
    flex-direction: row;
    font-size: ${props => getTheme(props).typography.label};
    font-weight: 600;
    justify-content: center;
    align-items: center;
    text-align: center;

    width: 100%;
    top: 80%;
    left:0;
    color: ${props => getTheme(props).detail.text};
`

// one line only; min-width: 0 lets the flex item shrink below its text so the ellipsis can show
// as a last resort on a very narrow tile
const Text = styled.div`
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
    text-transform: ${props => props.$asIs ? 'none' : 'capitalize'};
    margin-left: 0.3vw;
    color: ${props => {
        const t = getTheme(props)
        if (props.$searching) return t.status.searchingText
        if (props.$connected) return t.status.connectedText
        if (props.$failed) return t.status.dangerText
        if (props.$muted) return t.detail.subtleText
        return 'inherit'
    }};
`

// the page service's own footer copy is shown as written; otherwise the state text ('Found', shown
// amber while a search runs) or the connect state
const getActiveText = (footerText, stateText, state) => {
    if (footerText)
        return { text: footerText, asIs: true, searching: false }
    return { text: stateText ?? state, asIs: false, searching: Boolean(stateText) }
}

export const LaunchStatusIcon = ( {status}) => {
    const theme = getTheme()

    switch (status) {
        case 'failed': return <XCircleFillIcon fill={theme.status.danger} size={18} />
        case 'connected': return <CheckIcon fill={theme.status.connected} size={18} />
        case 'connecting': return <div><Loader size={18} color={theme.detail.text}/></div>
        default: 
            return <Loader size={18} color={theme.status.searching}/>
            
    }
}


export const ConnectionStatus = ({state,disabled,dimmed,footer,footerText,stateText,compact,onUnselect,onUse})=>{

    // dimmed: the device is kept but not used while the ride falls back to another device. There is
    // no switch to flip - the tile itself is what takes the device back into use - and the footer
    // shows the page service's copy as written
    if (dimmed) {
        return (
            <Status $noToggle>
                <Text $asIs $muted>{footerText ?? footer}</Text>
            </Status>
        )
    }

    // the toggle is on while the capability is used; switching it off unselects the capability.
    // On a switched-off (T16) tile the toggle is off; switching it on restores the remembered
    // device with no new scan (onUse). stopPropagation keeps the click from also opening the
    // device list on the tile.
    const onToggleClicked = (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (disabled) {
            if (onUse)
                onUse()
        }
        else if (onUnselect)
            onUnselect()
    }

    const active = getActiveText(footerText, stateText, state)

    // the footer copy already says how the tile stands (an icon could contradict it, e.g. a red
    // cross next to "waiting"), and while the helper is open the strip needs the room for the text
    const showIcon = !disabled && !footerText && !compact
    const isConnected = !disabled && state === 'connected' && !active.searching
    const isFailed = !disabled && state === 'failed' && !active.searching

    return (
        <Status>
            {showIcon && <LaunchStatusIcon status={state}/>}
            {disabled ?
                <Text $asIs $muted>{footerText ?? footer ?? 'Not used'}</Text> :
                <Text $asIs={active.asIs} $searching={active.searching} $connected={isConnected} $failed={isFailed}>{active.text}</Text>
            }
            <Toggle
                type="button"
                role="switch"
                aria-checked={disabled ? "false" : "true"}
                aria-label="Use device"
                $on={!disabled}
                onClick={onToggleClicked}
            />

        </Status>
    )
}
