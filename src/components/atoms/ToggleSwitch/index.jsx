import React from 'react'
import styled from 'styled-components'
import { EventLogger } from 'gd-eventlog'
import { getTheme } from '../../../theme'

const RowButton = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 44px;
    width: 100%;
    box-sizing: border-box;
    padding: 4px 0;
    opacity: ${p => p.$disabled ? 0.5 : 1};
`

const LabelCol = styled.div`
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    flex: 1 1 auto;
`

const LabelText = styled.label`
    color: ${p => getTheme(p).detail.text};
    font-size: ${p => getTheme(p).typography.body};
    font-weight: 500;
    line-height: 1.3;
    cursor: ${p => p.$disabled ? 'default' : 'pointer'};
`

const Description = styled.span`
    color: ${p => getTheme(p).detail.subtleText};
    font-size: ${p => getTheme(p).typography.label};
    line-height: 1.35;
`

const HiddenInput = styled.input`
    position: absolute;
    opacity: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    inset: 0;
    cursor: ${p => p.disabled ? 'default' : 'pointer'};
`

const Track = styled.span`
    position: relative;
    display: inline-flex;
    flex-shrink: 0;
    width: 44px;
    height: 24px;
    padding: 0;
    border-radius: ${p => getTheme(p).radius.pill};
    border: 1px solid ${p => p.$checked ? getTheme(p).status.connected : getTheme(p).input.border};
    background: ${p => p.$checked ? getTheme(p).status.connected : getTheme(p).detail.border};
    transition: background-color 160ms cubic-bezier(0.22, 1, 0.36, 1), border-color 160ms cubic-bezier(0.22, 1, 0.36, 1);

    &:has(input:focus-visible) {
        outline: 3px solid ${p => getTheme(p).colors.focus};
        outline-offset: 2px;
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
`

const Thumb = styled.span`
    position: absolute;
    top: 2px;
    left: 2px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    pointer-events: none;
    background: ${p => p.$checked ? getTheme(p).colors.primaryButtonInk : getTheme(p).detail.text};
    transform: translateX(${p => p.$checked ? '20px' : '0px'});
    transition: transform 160ms cubic-bezier(0.22, 1, 0.36, 1), background-color 160ms ease;

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
`

export const ToggleSwitch = ({ id, name, label, description, value = false, disabled = false, role = 'switch', onValueChange }) => {
    const logger = new EventLogger('Incyclist')
    const controlId = id || name || `switch-${String(label ?? '').trim().replace(/\s+/g, '-').toLowerCase()}`
    const checked = Boolean(value)

    const onChange = (e) => {
        if (disabled) return
        const next = e.target.checked
        logger.logEvent({ message: 'checkbox clicked', field: label || name, value: next, eventSource: 'user' })
        onValueChange?.(next)
    }

    return (
        <RowButton $disabled={disabled}>
            <LabelCol>
                {label ? <LabelText htmlFor={controlId} $disabled={disabled}>{label}</LabelText> : null}
                {description ? <Description>{description}</Description> : null}
            </LabelCol>
            <Track $checked={checked}>
                <HiddenInput
                    id={controlId}
                    type="checkbox"
                    role={role}
                    aria-checked={checked}
                    aria-label={label || name}
                    checked={checked}
                    disabled={disabled}
                    onChange={onChange}
                />
                <Thumb $checked={checked} />
            </Track>
        </RowButton>
    )
}

export default ToggleSwitch
