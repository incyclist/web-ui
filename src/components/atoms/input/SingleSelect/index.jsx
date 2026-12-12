import React, { useEffect, useState } from "react"
import styled, { css } from "styled-components"
import { Row } from "../../layout"
import { Label } from "../base/EditField"
import { EventLogger } from "gd-eventlog"
import { copyPropsExcluding } from "../../../../utils/props"
import { getTheme } from "../../../../theme"

const View = styled(Row)`
    padding-bottom: ${props => props.$modern ? '0' : '1vh'};
    ${props => props.$modern && css`
        && {
            display: flex;
            width: 100%;
            min-height: 44px;
            justify-content: space-between;
            gap: 12px;
            flex-direction: ${props.$stacked ? 'column' : 'row'};
            align-items: ${props.$stacked ? 'stretch' : 'center'};
            padding: 0;
        }
    `}
`

const Select = styled.select`
    width:${props => props.width || '10vw'};
    ${props => props.$modern && css`
        box-sizing: border-box;
        width: ${props.$selectWidth || '164px'};
        max-width: 100%;
        min-width: 0;
        height: auto;
        min-height: 0;
        line-height: 1.35;
        padding: 8px 12px;
        border-radius: ${getTheme(props).radius.control};
        border: 1px solid ${getTheme(props).input.border};
        background-color: ${getTheme(props).input.background};
        color: ${getTheme(props).input.text};
        font-family: inherit;
        font-size: ${getTheme(props).typography.body};
        cursor: pointer;
        option {
            background: ${getTheme(props).input.optionBackground};
            color: ${getTheme(props).input.text};
        }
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

export const SingleSelect = (props) => {
    const { name,label, options,selected,disabled=false,labelPosition='after',labelWidth, innerMargin='0.4vw',
            selectText, optionLabels, modern=false, stacked=false, selectWidth,
            onValueChange} = props

    const [value,setValue] = useState(props.value??selected)

    useEffect( ()=> {
        setValue(props.value??selected)
    },[props.value,selected])

    const childProps = copyPropsExcluding(props,['label','onClick','onValueChange','value','optionLabels','modern','stacked','selectWidth'])
    if (props.value)
        childProps.selected = props.value
    else
        childProps.selected = '#none#'
    const id = props.id || `check-${label}`
    const logger = new EventLogger('Incyclist')
    
    const pleaseSelect = selectText || 'Please select ..'
    const selectedValue = value??'#none#'

    const onChangeHandler = (updated) => {
        logger.logEvent( {message: 'option selected',field:label||name,value: updated, eventSource:'user' })
        if (updated!=='#none#') {
            setValue(updated)
            if (onValueChange)
                onValueChange(updated)
        }

    }

    return (
    <View {...childProps} $modern={modern} $stacked={stacked}>
        { (labelPosition ==='before' || modern) ? <Label $modern={modern} labelPosition={labelPosition} labelWidth={modern && stacked ? 'auto' : labelWidth} innerMargin={innerMargin} htmlFor={id} >{label}</Label>:null }

        <Select id={id} $modern={modern} $selectWidth={selectWidth || (stacked ? '100%' : '180px')} value={selectedValue} disabled={disabled} autoFocus={!modern}
            onChange={(e)=>{onChangeHandler(e.target.value)}}
            
            >
            { options && !value ? <option key={-1} value={'#none#'}>{pleaseSelect}</option>:null}
            {options ? options.map((option, index) => <option key={index} value={option}>{optionLabels?.[option] ?? option}</option>):null}
        </Select>

        { (!modern && labelPosition ==='after') ? <Label labelPosition={labelPosition} labelWidth={labelWidth} innerMargin={innerMargin}  htmlFor={id} >{label}</Label>:null }


    </View>)

}