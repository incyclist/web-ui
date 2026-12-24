import React from "react"
import styled, { css } from "styled-components"
import { EventLogger } from "gd-eventlog"
import { Row } from "../layout"
import { Label } from "../input/base/EditField"
import { focusRing, useRedesignTheme } from "../../../hooks/theme"

const Container = styled(Row)`
    text-align: ${props=> props.textAlign||'left'};
    align-items: center;
    padding-bottom: 1vh;
    font-size: ${props=>props.fontSize};
`

const Options = styled.div`
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4vw;

    /* redesign: the options are one group with one edge and dividers between them */
    ${props => props.$rd ? css`
        display: inline-flex;
        flex-wrap: nowrap;
        gap: 0;
        border: 1px solid ${props.$rd.palette.grey};
        border-radius: ${props.$rd.radius.control};
    ` : ''}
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
    background: ${props => props.$selected ? '#dd9933' : 'rgba(255,255,255,0.1)'};
    color: ${props => props.$selected ? 'white' : '#EEEEEE'};

    ${props => props.$rd ? css`
        border: none;
        border-radius: 0;
        &:first-child { border-radius: calc(${props.$rd.radius.control} - 1px) 0 0 calc(${props.$rd.radius.control} - 1px); }
        &:last-child { border-radius: 0 calc(${props.$rd.radius.control} - 1px) calc(${props.$rd.radius.control} - 1px) 0; }
        & + & { border-left: 1px solid ${props.$rd.palette.grey}; }
        padding: 0 12px;
        min-height: ${props.$size==='small' ? 'max(28px, 3.3vh)' : 'max(32px, 4.4vh)'};
        font-weight: ${props.$selected ? 600 : 400};
        font-size: max(13px, ${props.$fontSize ?? props.$rd.fontSize.body});
        /* selected: amber text on a light amber tint, and a check mark, so colour is not the only cue */
        background: ${props.$selected ? 'rgba(221, 153, 51, 0.2)' : props.$rd.surface.input};
        color: ${props.$selected ? props.$rd.palette.amber : props.$rd.palette.text};
        &:hover:not(:disabled) { filter: brightness(1.2); }
        &:focus-visible {
            outline: 3px solid ${props.$rd.palette.focus};
            outline-offset: 2px;
            position: relative;
            z-index: 1;
        }
    ` : ''}
`

/**
 * A single row of mutually exclusive options, rendered as chips.
 *
 * Styled to match the Pill atom (16px radius, translucent white when unselected, #dd9933 with
 * white text when selected) so that both read as one family. With NEW_UI on it is one bordered group
 * (8px outer corners, dividers) and `size='small'` gives the dense variant used next to compact inputs.
 *
 * Options are given as `[{value, label, icon}]` (an `icon` replaces the visible label, `label` is then the
 * accessible name) or as bare values; `value` identifies the selected one.
 */
export const SegmentedControl = (props) => {

    const {name, label, labelPosition='before', labelWidth, innerMargin='0.4vw', fontSize,
           options=[], value, disabled=false, onValueChange} = props

    const logger = new EventLogger('Incyclist')
    const rd = useRedesignTheme()

    const id = name || `segmented-${String(label??'').trim().replace(/\s+/g,'-').toLowerCase()}`

    const normalized = options.map( o => (o!==null && typeof o === 'object') ? o : {value:o, label:String(o)} )

    const onClick = (option) => {
        if (disabled || option.value===value)
            return

        logger.logEvent({message:'option selected', field:label??name, value:option.value, eventSource:'user'})

        if (onValueChange)
            onValueChange(option.value)
    }

    // radio group keyboard behaviour: one tab stop, arrows move and select
    const selectedIdx = normalized.findIndex( o => o.value===value )
    const onKeyDown = (e) => {
        const step = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1}[e.key]
        const edge = {Home:0, End:normalized.length-1}[e.key]
        if ((!step && edge===undefined) || disabled || normalized.length===0)
            return
        e.preventDefault()
        const from = selectedIdx<0 ? 0 : selectedIdx
        const next = edge!==undefined ? normalized[edge] : normalized[(from+step+normalized.length)%normalized.length]
        onClick(next)
        const buttons = e.currentTarget.querySelectorAll('[role=radio]')
        buttons[normalized.indexOf(next)]?.focus()
    }

    return <Container fontSize={fontSize} textAlign={props.textAlign}>
        { labelPosition==='before' ?
            <Label labelPosition={labelPosition} labelWidth={labelWidth} innerMargin={innerMargin} htmlFor={id}>{label}</Label>
        : null }

        <Options $rd={rd} id={id} role='radiogroup' aria-label={label} onKeyDown={onKeyDown}>
            { normalized.map( (option,idx) => (
                <Option $rd={rd} $size={props.size} key={option.value} type='button' role='radio'
                        aria-checked={option.value===value}
                        aria-label={option.icon ? option.label : undefined}
                        title={option.icon ? option.label : undefined}
                        tabIndex={ (selectedIdx<0 ? idx===0 : idx===selectedIdx) ? 0 : -1 }
                        disabled={disabled}
                        $selected={option.value===value} $fontSize={fontSize}
                        onClick={ ()=>onClick(option) }>
                    {rd && !option.icon && option.value===value ? '\u2713 ' : null}{option.icon ?? option.label}
                </Option>
            ))}
        </Options>

        { labelPosition==='after' ?
            <Label labelPosition={labelPosition} labelWidth={labelWidth} innerMargin={innerMargin} htmlFor={id}>{label}</Label>
        : null }
    </Container>
}
