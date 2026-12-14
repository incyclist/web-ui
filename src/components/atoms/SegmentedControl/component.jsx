import React from "react"
import styled, { css } from "styled-components"
import { EventLogger } from "gd-eventlog"
import { Row } from "../layout"
import { Label } from "../input/base/EditField"
import { getTheme } from "../../../theme"

const Container = styled(Row)`
    text-align: ${props=> props.textAlign||'left'};
    align-items: center;
    padding-bottom: ${props => props.$modern ? '0' : '1vh'};
    font-size: ${props=>props.fontSize};
    ${props => props.$modern && css`
        width: 100%;
        flex-direction: ${props.$stacked ? 'column' : 'row'};
        align-items: ${props.$stacked ? 'stretch' : 'center'};
        justify-content: space-between;
        gap: ${props.$stacked ? '8px' : '12px'};
    `}
`

const Options = styled.div`
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4vw;
    ${props => props.$modern && css`
        display: inline-flex;
        flex-wrap: nowrap;
        width: ${props.$fullWidth ? '100%' : 'auto'};
        gap: 3px;
        padding: 3px;
        border-radius: ${getTheme(props).radius.control};
        border: 1px solid ${getTheme(props).input.border};
        background: ${getTheme(props).input.background};
        box-sizing: border-box;
    `}
`

const Option = styled.button`
    border: none;
    cursor: ${props => props.disabled ? 'default' : 'pointer'};
    border-radius: 16px;
    padding: 0.4vh 1.2ch 0.4vh 1.2ch;
    min-width: 3ch;
    font-size: ${props => props.$fontSize || '1.3vh'};
    font-family: inherit;
    line-height: 1.4;
    background: ${props => props.$selected ? getTheme(props).colors.primaryButton : 'rgba(255,255,255,0.1)'};
    color: ${props => props.$selected ? 'white' : '#EEEEEE'};
    ${props => props.$modern && css`
        flex: ${props.$fullWidth ? '1 1 0' : '0 0 auto'};
        min-height: 36px;
        min-width: 36px;
        padding: 0 10px;
        border-radius: calc(${getTheme(props).radius.control} - 2px);
        font-size: ${getTheme(props).typography.label};
        font-weight: ${props.$selected ? 650 : 500};
        background: ${props.$selected ? getTheme(props).colors.primaryButton : 'transparent'};
        color: ${props.$selected ? getTheme(props).colors.primaryButtonInk : getTheme(props).detail.text};
        transition: background-color 140ms ease, color 140ms ease;
        &:hover:not(:disabled) {
            background: ${props.$selected ? getTheme(props).colors.primaryButtonHover : getTheme(props).shell.hoverBackground};
        }
        &:focus-visible {
            outline: 2px solid ${getTheme(props).colors.focus};
            outline-offset: 1px;
        }
        @media (prefers-reduced-motion: reduce) { transition: none; }
    `}
`

/**
 * A single row of mutually exclusive options, rendered as chips.
 *
 * Styled to match the Pill atom (16px radius, translucent white when unselected, #dd9933 with
 * white text when selected) so that both read as one family.
 *
 * Options are given as `[{value, label}]` or as bare values; `value` identifies the selected one.
 */
export const SegmentedControl = (props) => {

    const {name, label, labelPosition='before', labelWidth, innerMargin='0.4vw', fontSize,
           options=[], value, disabled=false, modern=false, stacked=false, fullWidth=false, onValueChange} = props

    const logger = new EventLogger('Incyclist')

    const id = name || `segmented-${String(label??'').trim().replace(/\s+/g,'-').toLowerCase()}`

    const normalized = options.map( o => (o!==null && typeof o === 'object') ? o : {value:o, label:String(o)} )

    const onClick = (option) => {
        if (disabled || option.value===value)
            return

        logger.logEvent({message:'option selected', field:label, value:option.value, eventSource:'user'})

        if (onValueChange)
            onValueChange(option.value)
    }

    return <Container fontSize={fontSize} textAlign={props.textAlign} $modern={modern} $stacked={stacked}>
        { (label && (labelPosition==='before' || modern)) ?
            <Label $modern={modern} labelPosition={labelPosition} labelWidth={modern && stacked ? 'auto' : labelWidth} innerMargin={innerMargin} htmlFor={id}>{label}</Label>
        : null }

        <Options id={id} role='radiogroup' aria-label={label} $modern={modern} $fullWidth={fullWidth}>
            { normalized.map( option => (
                <Option key={option.value} type='button' role='radio'
                        aria-checked={option.value===value}
                        disabled={disabled}
                        $selected={option.value===value} $fontSize={fontSize}
                        $modern={modern} $fullWidth={fullWidth}
                        onClick={ ()=>onClick(option) }>
                    {option.label}
                </Option>
            ))}
        </Options>

        { (!modern && label && labelPosition==='after') ?
            <Label labelPosition={labelPosition} labelWidth={labelWidth} innerMargin={innerMargin} htmlFor={id}>{label}</Label>
        : null }
    </Container>
}
