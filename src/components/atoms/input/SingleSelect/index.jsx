import React, { useEffect, useState } from "react"
import styled, { css } from "styled-components"
import { Row } from "../../layout"
import { Label } from "../base/EditField"
import { EventLogger } from "gd-eventlog"
import { copyPropsExcluding } from "../../../../utils/props"

const View = styled(Row)`
    padding-bottom: ${props => props.$modern ? '0' : '1vh'};
    ${props => props.$modern && css`
        width: 100%;
        min-height: 44px;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-direction: ${props.$stacked ? 'column' : 'row'};
        align-items: ${props.$stacked ? 'stretch' : 'center'};
    `}
`

const Select = styled.select`
    width:${props => props.width || '10vw'};
    ${props => props.$modern && css`
        box-sizing: border-box;
        width: ${props.$selectWidth || '180px'};
        max-width: 100%;
        min-width: 0;
        height: 40px;
        line-height: 38px;
        padding: 0 32px 0 12px;
        border-radius: 8px;
        border: 1px solid ${props.theme?.input?.border ?? '#5c506a'};
        background-color: ${props.theme?.input?.background ?? '#16131d'};
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23bfb6ce' d='M2.5 4.25L6 7.75l3.5-3.5z'/%3E%3C/svg%3E");
        background-repeat: no-repeat;
        background-position: right 10px center;
        appearance: none;
        -webkit-appearance: none;
        color: ${props.theme?.input?.text ?? '#f7f5fa'};
        font-family: inherit;
        font-size: 14px;
        cursor: pointer;
        option {
            background: #1c1824;
            color: #f7f5fa;
        }
        &:focus {
            outline: none;
            border-color: ${props.theme?.input?.focusBorder ?? '#8dc100'};
            box-shadow: 0 0 0 2px rgba(141, 193, 0, 0.25);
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