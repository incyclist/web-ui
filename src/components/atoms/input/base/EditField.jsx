import React,{useEffect, useRef, useState} from "react"
import styled, { css } from "styled-components"
import { EventLogger } from "gd-eventlog"
import { Column, Row } from "../../layout/View"
import { ErrorText } from "../../ErrorText";
import { copyPropsExcluding } from "../../../../utils/props";
import { getTheme } from "../../../../theme";

export const innerMargin = (position,{labelPosition,innerMargin='0.4vw'}) => {
    
    if (position==='right' && labelPosition==='before') {        
        return innerMargin
    }
    if (position==='left' && labelPosition==='after') {
        return innerMargin
    }
}

const View = styled(Column)`
    padding-bottom: ${props => props.$modern ? '0' : '1vh'};
    width: ${props => props.$modern ? '100%' : undefined};
    box-sizing: border-box;
`

const Input = styled.input`
    display: inline-block;
    align-items: center;
    font-size: inherit;
    text-align: ${props => props.align};
    width:${ props=>props.fontSize};
    height:${ props=>props.fontSize};
    ${props => props.$modern && css`
        box-sizing: border-box;
        width: ${props.$inputWidth || '100%'};
        min-width: 0;
        min-height: 40px;
        height: auto;
        padding: 8px 12px;
        border-radius: ${getTheme(props).radius.control};
        border: 1px solid ${getTheme(props).input.border};
        background: ${props.disabled ? getTheme(props).input.disabledBackground : getTheme(props).input.background};
        color: ${getTheme(props).input.text};
        font-family: inherit;
        font-size: ${getTheme(props).typography.body};
        line-height: 1.3;
        font-variant-numeric: tabular-nums;
        transition: border-color 160ms ease;
        &:hover:not(:disabled) {
            border-color: ${getTheme(props).input.hoverBorder};
        }
        &:focus {
            outline: none;
            border-color: ${getTheme(props).input.focusBorder};
            box-shadow: 0 0 0 2px ${getTheme(props).input.focusRing};
        }
        &:disabled {
            opacity: 0.6;
            cursor: default;
        }
    `}
`

const ModernInputWrap = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1 1 auto;
    min-width: 0;
    justify-content: ${p => p.$alignEnd ? 'flex-end' : 'flex-start'};
`

const UnitSuffix = styled.span`
    color: ${p => getTheme(p).detail.subtleText};
    font-size: ${p => getTheme(p).typography.label};
    flex-shrink: 0;
`

//     margin-left: 1vw
export const Label = styled.label`
    display: inline-block;
    align-items: center;
    width: ${props=>props.labelWidth};
    margin-right: ${ props=> innerMargin('right',props)};
    margin-left: ${ props=> innerMargin('left',props)};
    ${props => props.$modern && css`
        width: ${props.labelWidth || 'auto'};
        margin: 0;
        color: ${getTheme(props).detail.text};
        font-size: ${getTheme(props).typography.body};
        font-weight: 500;
        flex-shrink: 0;
    `}
`

const Container = styled(Row)`
    text-align: ${props=> props.textAlign||'left'};
    align-items: center;
    font-size: ${ props=>props.fontSize};
    ${props => props.$modern && css`
        width: 100%;
        justify-content: space-between;
        gap: 12px;
        min-height: 44px;
        flex-direction: ${props.$stacked ? 'column' : 'row'};
        align-items: ${props.$stacked ? 'stretch' : 'center'};
    `}
`

const EditField = ( props) => {

    const {name,timeout, label,type,disabled=false, maxLength, value: valueProp, onChange,onTimeout,validate,checkInput,align='left',
            labelPosition='after',labelWidth, innerMargin='0.4vw', unit, noLog, autoFocus, mask, modern=false, stacked=false, inputWidth
        } =props

    const [errorText,setErrorText] = useState()
    const [focused,setFocused] = useState(false)
    const [value,setValue] = useState(valueProp===undefined?'':valueProp)
    const childProps = copyPropsExcluding(props,['onTimeout','onValueChange','autoFocus','mask','modern','stacked','inputWidth'])
    delete childProps.label
    delete childProps.onChange

    const id = name || `textedit-${label}`
    const logger = new EventLogger('Incyclist')
    const to = useRef()

    useEffect( ()=>{
        setValue(valueProp)
    },[valueProp])
    const onError = (error) =>{
        setErrorText(error)
    }

    const clearError = ()=>{
        setErrorText(null)
    }

    const onTimeoutHandler = (val)=>{
        if (onTimeout)
            onTimeout(val)
    }

    const onChangeHandler = (userInput,focusLost)=> {
        let updated = userInput

        if (timeout && onTimeout) {
            if (to.current)
                clearTimeout(to.current)

            to.current = setTimeout(()=>{
                onTimeoutHandler(userInput)
            } ,timeout)
        }
        
        if (checkInput) {
            updated = checkInput(userInput)
            if (updated===null) {
                if (value===null)
                    setValue('')
                return;
            }
        }

        if (focusLost) {
            if (to.current)
                clearTimeout(to.current)
            if (validate) {
                const error = validate(userInput)
                if (error) {
                    onError(error)        
                    return;
                }
            }

            const logValue = type === 'password'||type==='noLog'||noLog ? '***' : updated

            if ((updated??'')!==(props.value??''))
                logger.logEvent( {message: 'text entered',field:label,value: logValue, eventSource:'user' })

            if (onChange){  
                onChange(updated)        
            }
    
        }

        setValue(updated)

        if (errorText) {
            clearError()
        }

    }
    
    if (modern) {
        return (
            <View $modern>
                <Container {...childProps} $modern $stacked={stacked}>
                    {label ? <Label $modern labelPosition={labelPosition} labelWidth={stacked ? 'auto' : labelWidth} htmlFor={id}>{label}</Label> : null}
                    <ModernInputWrap $alignEnd={!stacked}>
                        <Input
                            id={id}
                            $modern
                            $inputWidth={inputWidth || (stacked ? '100%' : '110px')}
                            type={type}
                            align={align}
                            disabled={disabled}
                            size={maxLength}
                            autoFocus={autoFocus}
                            value={mask && !focused && value ? mask(value) : (value ?? '')}
                            onFocus={() => { setFocused(true) }}
                            onBlur={(e) => { setFocused(false); onChangeHandler(e.target.value, true) }}
                            onChange={(e) => { onChangeHandler(e.target.value, false) }}
                        />
                        {unit ? <UnitSuffix>{unit}</UnitSuffix> : null}
                    </ModernInputWrap>
                </Container>
                {errorText ? <ErrorText text={errorText} /> : null}
            </View>
        )
    }

    return (
        <View>
            <Container {...childProps}> 
            { (labelPosition ==='before') ? <Label labelPosition={labelPosition} labelWidth={labelWidth} innerMargin={innerMargin} htmlFor={id} >{label}</Label>:null }
    
            <Input type={type} align={align} disabled={disabled} size={maxLength} autoFocus={autoFocus}
                // `mask` hides all but the edges of the value while the field is not being edited
                value={mask && !focused && value ? mask(value) : value} 
                onFocus={ ()=> { setFocused(true) }}
                onBlur={ (e)=> { setFocused(false); onChangeHandler( e.target.value, true) }} 
                onChange={(e)=> { onChangeHandler( e.target.value, false) }} />

            { (labelPosition ==='after') ? <Label labelPosition={labelPosition} labelWidth={labelWidth} innerMargin={innerMargin}  htmlFor={id} >{label}</Label>:null }
            { unit ? <Label labelPosition='after' innerMargin={innerMargin}  htmlFor={id} >{unit}</Label>:null }

            </Container>

            {errorText ? <ErrorText text={errorText} />: null}
        </View>
    )

}


export default EditField