import React from 'react'
import styled from 'styled-components'
import { useRedesignTheme } from '../../../../hooks/theme'
import { redesignTheme } from '../../../../themes/redesign'
import { useButtonClick } from '../useButtonClick'

// The glyph is the control: no edge or fill. A hover tint shows the hit area (at least 24px).
const Btn = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-width: ${p => p.$size};
    min-height: ${p => p.$size};
    margin: 0;
    padding: 4px;
    border: none;
    border-radius: ${p => p.$rd.radius.control};
    background: transparent;
    color: ${p => p.$danger ? p.$rd.palette.red : p.$rd.palette.subtleText};
    cursor: pointer;
    transition: filter 0.15s, background 0.15s;

    &:hover:not(:disabled) {
        background: ${p => p.$rd.surface.input};
        color: ${p => p.$danger ? p.$rd.palette.redHover : p.$rd.palette.text};
        filter: brightness(1.2);
    }
    &:focus-visible {
        outline: 3px solid ${p => p.$rd.palette.focus};
        outline-offset: 2px;
    }
    &:disabled {
        opacity: 0.5;
        cursor: default;
    }
`

const SIZES = { small: '24px', default: '28px', large: '36px' }

/**
 * Icon-only action (edit, delete, info, close). `label` is required: it is the accessible name and the tooltip.
 * Always drawn in the redesign style, so use it where the redesign applies (the Icon atom picks it with NEW_UI on).
 */
export const IconButton = ({ label, onClick, size = 'default', danger = false, disabled = false, id, logContext, children, ...rest }) => {
    const rd = useRedesignTheme() ?? redesignTheme
    const { onClicked } = useButtonClick({ text: label, id, onClick, logContext })

    return (
        <Btn type='button' id={id} aria-label={label} title={label} disabled={disabled}
            $rd={rd} $size={SIZES[size] ?? SIZES.default} $danger={danger}
            onClick={onClicked} {...rest}>
            {children}
        </Btn>
    )
}
