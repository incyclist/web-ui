import React from 'react'
import styled from 'styled-components'
import { EventLogger } from 'gd-eventlog'
import { useRedesignTheme } from '../../../hooks/theme'
import { redesignTheme } from '../../../themes/redesign'

const Row = styled.label`
    display: inline-flex;
    align-items: center;
    gap: 0.8em;
    opacity: ${p => p.$disabled ? 0.5 : 1};
    cursor: ${p => p.$disabled ? 'default' : 'pointer'};
    font-size: ${p => p.$rd.fontSize.body};
    color: ${p => p.$rd.palette.text};
`

// green = on (working), grey = off; the edge is grey in both states (>= 3:1)
const Track = styled.span`
    position: relative;
    flex-shrink: 0;
    width: 2.6em;
    height: max(24px, 1.5em);
    border-radius: 999px;
    box-sizing: border-box;
    border: 1px solid ${p => p.$checked ? p.$rd.palette.green : p.$rd.palette.grey};
    background: ${p => p.$checked ? p.$rd.palette.green : p.$rd.surface.input};
    transition: filter 0.15s;

    @media (forced-colors: active) {
        border-color: CanvasText;
    }

    ${p => p.$disabled ? '' : '&:hover { filter: brightness(1.2); }'}
    &:has(input:focus-visible) {
        outline: 3px solid ${p => p.$rd.palette.focus};
        outline-offset: 2px;
    }
`

const Thumb = styled.span`
    position: absolute;
    top: 50%;
    left: 0.15em;
    width: 1.1em;
    height: 1.1em;
    border-radius: 50%;
    pointer-events: none;
    background: ${p => p.$checked ? p.$rd.palette.onPrimary : p.$rd.palette.subtleText};
    transform: translate(${p => p.$checked ? '1.1em' : '0'}, -50%);
    transition: transform 0.15s;
`

const Input = styled.input`
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: inherit;

    @media (forced-colors: active) {
        &:focus-visible { outline: 3px solid Highlight; }
    }
`

/**
 * On/off switch of the redesigned UI. State is also exposed to assistive technology (role switch),
 * and the label tells the state in words, so colour is not the only cue.
 */
export const ToggleSwitch = ({ id, name, label, value = false, disabled = false, onValueChange }) => {
    const rd = useRedesignTheme() ?? redesignTheme
    const checked = Boolean(value)
    const logger = new EventLogger('Incyclist')

    const onChange = (e) => {
        if (disabled) return
        const next = e.target.checked
        logger.logEvent({ message: 'checkbox clicked', checkbox: label || name, checked: next, eventSource: 'user' })
        onValueChange?.(next)
    }

    return (
        <Row $rd={rd} $disabled={disabled} htmlFor={id}>
            <Track $rd={rd} $checked={checked} $disabled={disabled}>
                <Input id={id} name={name} type='checkbox' role='switch' aria-checked={checked}
                    checked={checked} disabled={disabled} onChange={onChange} />
                <Thumb $rd={rd} $checked={checked} />
            </Track>
            {label ? <span>{label}</span> : null}
        </Row>
    )
}
