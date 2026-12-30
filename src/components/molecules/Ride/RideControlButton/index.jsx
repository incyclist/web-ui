import React from 'react'
import styled from 'styled-components'
import { legacyButtonStyle } from '../../../atoms/Buttons/Button'
import { useButtonClick } from '../../../atoms/Buttons/useButtonClick'
import { copyPropsExcluding } from '../../../../utils/props'

const Btn = styled.button`
    ${legacyButtonStyle}
`

/**
 * Button of the ride screen's own controls (route options, workout and shifting controls).
 *
 * The ride screen keeps its look, so this does not follow the redesign (it never calls useNewUI()).
 * Callers style it with `styled(RideControlButton)`.
 */
export const RideControlButton = (props) => {
    const { text, id, onClick, no3D, className = 'btn', type = 'button', longPressDelay, children, logContext, propagate = false } = props
    const { onClicked, onMouseDown, onMouseUp, onMouseLeave } = useButtonClick({ text, id, children, onClick, longPressDelay, logContext, propagate })

    const filtered = copyPropsExcluding(props, ['type', 'className', 'style', 'onClick', 'text', 'children', 'longPressDelay'])
    const primary = (props.primary ?? false).toString()
    const secondary = (props.secondary ?? false).toString()

    return (
        <Btn className={className} type={type} no3D={no3D}
            onClick={onClicked} onMouseDown={onMouseDown} onMouseUp={onMouseUp} onMouseLeave={onMouseLeave}
            {...filtered} primary={primary} secondary={secondary}>
            {text}
            {children}
        </Btn>
    )
}
