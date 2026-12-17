import React from "react"

import styled, { css } from 'styled-components';
import AppTheme from "../../../../theme";
import {copyPropsExcluding} from "../../../../utils/props"
import { useNewUI } from "../../../../hooks/theme";
import { useButtonClick } from "../useButtonClick";
const buttonTheme  = AppTheme.get().button;

const getButtonColor = ( props) => {
    const theme = props.theme?.button ?? buttonTheme
    //if (props.disabled) 
    //    return buttonTheme.disabled.background;
    if (props.background)
        return props.background

    if (props.primary==='true') return theme.primary.background
    if (props.secondary==='true') return theme.secondary.background
    return theme.normal.background;
}

const getTextColor = ( props) => {
    const theme = props.theme?.button ?? buttonTheme
    //if (props.disabled) 
    //    return buttonTheme.disabled.background;
    if (props.textColor)
        return props.textColor

    if (props.$responsive && props.primary==='true')
        return props.theme?.colors?.text ?? AppTheme.get().colors?.text ?? theme.primary.text

    if (props.primary==='true') return theme.primary.text
    if (props.secondary==='true') return theme.secondary.text
    return theme.normal.text;
}

const getVerticalMargin =( props) => {
    const h = getHeight(props) || getHeight(props);
    return `calc((7.7vh - ${h}) / 2)`
}

const getHeight = (props) => {
    let height = '4.4vh'
    if (props.size==='small')
        height = '3.3vh'
    return props.height!==undefined ? props.height : height
}

const getFontSize = (props) => {

    
    let fontSize = '2.2vh'
    if (props.size==='small')
        fontSize = '1.6vh'
    return props.fontSize!==undefined ? props.fontSize : fontSize
}

// Outline variant (same look as the mobile header actions): orange border and text on a light dark
// tint (the tint keeps it legible on the blurred photo backgrounds). Hover turns green with white
// text and, deliberately, never grows the border, so the button's size stays stable.
const outlineStyle = css`
    background: rgba(0,0,0,0.25);
    color: #dd9933;
    border: 1px solid #dd9933;
    font-weight: 500;
    padding: ${props => props.padding!==undefined ? props.padding : '0 0.75em'};

    &:hover {
        background: ${props => props.disabled ? 'rgba(0,0,0,0.25)' : '#8dc100'};
        border: 1px solid ${props => props.disabled ? '#dd9933' : '#8dc100'};
        color: ${props => props.disabled ? '#dd9933' : 'white'};
        box-shadow: none;
    }

    &:focus-visible {
        outline: 2px solid white;
        outline-offset: 2px;
    }
`

// Redesign (NEW_UI): own colours from the theme, hover lightens the button's own colour, visible keyboard
// focus, 8px corners. Edges of non-primary buttons use the grey of the design language (>= 3:1 on the input background).
const minFont = (size) => `max(13px, ${size})`

// Size steps of the redesign. The size is chosen with `size` (small | large), never guessed from a caller's
// vh height: those heights are tuning of the old UI and are ignored with NEW_UI on.
const SIZES = {
    small:   { font: 'max(13px, 1.3vh)', minHeight: 'max(28px, 3.3vh)' },
    default: { font: 'clamp(15px, 1.6vh, 26px)', minHeight: 'max(32px, 4.4vh)' },
    large:   { font: 'clamp(17px, 2vh, 30px)', minHeight: 'max(40px, 5.5vh)' },
}

const getSizeStep = (props) => SIZES[props.size] ?? SIZES.default

const redesignStyle = css`
    border-radius: ${props => props.theme?.radius?.control ?? '8px'};
    border: 1px solid ${props => props.primary==='true' ? 'transparent' : props.theme?.palette?.grey};
    /* a caller's fontSize is only a lower bound */
    font-size: ${props => props.fontSize ? `max(${getSizeStep(props).font}, ${props.fontSize})` : getSizeStep(props).font};
    font-weight: 600;
    line-height: 1.2;
    height: auto;
    min-height: ${props => getSizeStep(props).minHeight};
    align-self: center;
    margin: ${props => props.margin ?? '0 1vw'};
    padding: ${props => props.padding ?? '0 max(16px, 1.5vw)'};
    max-width: none;
    transition: filter 0.15s, border-color 0.15s;

    &:hover {
        background: ${props => getButtonColor(props)};
        border-style: solid;
        border-width: 1px;
        border-color: ${props => props.primary==='true' ? 'transparent' : props.theme?.palette?.greyHover};
        box-shadow: none;
        filter: ${props => props.disabled ? 'none' : 'brightness(1.2)'};
    }

    &:focus-visible {
        outline: 3px solid ${props => props.theme?.palette?.focus};
        outline-offset: 2px;
    }

    ${props => props.danger ? css`
        color: ${props.theme?.palette?.red};
        border-color: ${props.theme?.palette?.red};
        &:hover { border-color: ${props.theme?.palette?.redHover}; color: ${props.theme?.palette?.redHover}; }
    ` : ''}

    /* disabled: the theme's disabled colours, not a second dimming */
    &:disabled, &:disabled:hover {
        background: ${props => props.theme?.button?.disabled?.background};
        color: ${props => props.theme?.button?.disabled?.text};
        border-color: ${props => props.theme?.palette?.grey};
        opacity: 1;
        cursor: default;
        filter: none;
    }
`

// Redesign outline button: amber edge and text, hover lightens its own colour (never turns green)
// Redesign outline button: amber edge and text, hover lightens its own colour (never turns green)
// Redesign icon-only button (Icon atom): no edge or fill, the glyph is the control. A hover tint shows the
// hit area, which is at least 24px.
const redesignIconStyle = css`
    border: none;
    background: transparent;
    border-radius: ${props => props.theme?.radius?.control ?? '8px'};
    min-width: 24px;
    min-height: 24px;
    height: auto;
    margin: 0;
    padding: 4px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transition: filter 0.15s, background 0.15s;

    &:hover {
        border: none;
        box-shadow: none;
        filter: ${props => props.disabled ? 'none' : 'brightness(1.2)'};
    }
    &:focus-visible {
        outline: 3px solid ${props => props.theme?.palette?.focus};
        outline-offset: 2px;
    }
    &:disabled { opacity: 0.5; cursor: default; }
`

const redesignOutlineStyle = css`
    min-height: ${props => props.size==='small' ? 'max(28px, 3.3vh)' : 'max(32px, 4.4vh)'};
    background: ${props => props.theme?.surface?.input};
    color: ${props => props.theme?.palette?.amber};
    border: 1px solid ${props => props.theme?.palette?.amber};
    border-radius: ${props => props.theme?.radius?.control ?? '8px'};
    font-size: ${props => minFont(props.fontSize ?? props.theme?.fontSize?.body)};

    &:hover {
        background: ${props => props.theme?.surface?.input};
        border: 1px solid ${props => props.theme?.palette?.amber};
        color: ${props => props.theme?.palette?.amber};
        filter: ${props => props.disabled ? 'none' : 'brightness(1.2)'};
        box-shadow: none;
    }
    &:focus-visible {
        outline: 3px solid ${props => props.theme?.palette?.focus};
        outline-offset: 2px;
    }
    &:disabled, &:disabled:hover {
        color: ${props => props.theme?.button?.disabled?.text};
        border-color: ${props => props.theme?.palette?.grey};
        opacity: 1;
        cursor: default;
        filter: none;
    }
`

// The look of a Button before the redesign. Also the base of the ride screen's own controls.
export const legacyButtonStyle = css`
    background: ${props => getButtonColor(props)} ;
    position: relative;
    float: left;
    display: ${props => props.hidden ? 'hidden' : 'inline-block'};
    margin-bottom: 0;
    font-weight: normal;
    text-align: center;
    vertical-align: middle;
    -ms-touch-action: manipulation;
    touch-action: manipulation;    
    cursor: pointer;
    width: ${props => props.width ? props.width : undefined};
    min-width: ${props => props.minWidth ? props.minWidth : props.width ? props.width : undefined};
    max-width: ${props => props.width ? props.width : undefined};
    background-image: ${props => props.img ? props.img : undefined};
    border: ${props => props.noBorder ? undefined: '1px solid transparent'};
    border-style: ${props => props.noBorder ? 'none': undefined};
    border-color: #2c3e50;
    border-radius: 4px;
    white-space: nowrap;
    padding: ${props => props.padding!==undefined ? props.padding : undefined};
    font-size: ${props => getFontSize(props)};
    -webkit-user-select: none;
    -moz-user-select: none;
    -ms-user-select: none;
    user-select: none;
    margin: ${props => props.margin!==undefined ? props.margin :  `${getVerticalMargin(props)} 1vw`};
    color: ${props => getTextColor(props)};
    height: ${props => getHeight(props)};
    opacity: ${props => props.disabled ? '0.5' : '1'};
    transition: all 0.2s;

    &:hover {
        background: ${props => (props.disabled ? getButtonColor(props) : props.theme?.button?.hover?.background ?? buttonTheme.hover.background)};
        border-style: ${props => !props.no3D ? 'solid':undefined};
        border-width: ${props => !props.no3D ? '3px':undefined};
        border-color: ${props => !props.no3D ? 'white':undefined};

        box-shadow: ${props => !props.no3D ? '0px 15px 10px 0px rgba(0, 0, 0, 1)' : undefined}

    }
`

const Btn = styled.button`
    ${legacyButtonStyle}
    ${props => props.outline ? outlineStyle : ''}
    ${props => props.$redesign ? (props.outline ? redesignOutlineStyle : redesignStyle) : ''}
    ${props => props.$responsive && css`
        display: inline-flex;
        float: none;
        align-items: center;
        justify-content: center;
        gap: 10px;
        box-sizing: border-box;
        height: ${props.size === 'small' ? '32px' : '38px'};
        min-height: ${props.size === 'small' ? '32px' : '38px'};
        margin: 0;
        padding: 0 12px;
        border-radius: ${props.$shape === 'pill' ? '999px' : props.$shape === 'rounded' ? '8px' : '4px'};
        font-size: ${props.size === 'small' ? '12px' : '13px'};
        font-weight: 650;
        line-height: 1;
        &:hover { border-width: 1px; border-color: transparent; box-shadow: none; }
        &:focus-visible { outline: 3px solid ${props.theme?.button?.hover?.background ?? buttonTheme.hover.background}; outline-offset: 2px; }
    `}
`

export const Button = ( props )=>{ 

    const { text,id,onClick,
        // width, height, img, noBorder, padding, margin, fontSize,primary,disabled, 
        no3D,
        className='btn', type='button',longPressDelay,
        children, logContext, propagate=false
      } = props;

    const redesign = useNewUI()
    const { onClicked, onMouseDown, onMouseUp, onMouseLeave } = useButtonClick({ text, id, children, onClick, longPressDelay, logContext, propagate })

    const reserved = ['danger','type','className','style','onClick','text','children','longPressDelay','primary','secondary','responsive','shape'];
    const filtered = copyPropsExcluding( props, reserved)

    const primary = (props.primary??false).toString()
    const secondary = (props.secondary??false).toString()
    const elementProps = {...filtered,primary,secondary}

    return (
        <Btn 
            className={className}
            type={type}
            onClick={ onClicked}
            onMouseDown={ onMouseDown}
            onMouseUp={ onMouseUp}
            onMouseLeave={ onMouseLeave}
            no3D={no3D}
            $redesign={redesign}
            danger={props.danger ? true : undefined}
            theme={redesign ? AppTheme.get() : undefined}
            $responsive={props.responsive}
            $shape={props.shape}
            {...elementProps}
            >
            {text}
            {children}
        </Btn>

    );
}
