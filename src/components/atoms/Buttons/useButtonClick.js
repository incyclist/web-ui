import { useEffect, useRef } from 'react'
import { EventLogger } from 'gd-eventlog'

/**
 * Click behaviour shared by all button-like controls: interaction logging, stopPropagation
 * (unless `propagate`) and repeated clicks while the button is held (`longPressDelay`).
 */
export const useButtonClick = ({ text, id, children, onClick, longPressDelay, logContext, propagate = false }) => {

    const logger = new EventLogger('Incyclist')
    const isPressedRef = useRef(false)
    const toPressedRef = useRef(null)

    const onClicked = (e) => {
        if (!propagate)
            e.stopPropagation()
        let button = text || id
        if (!button && typeof children === 'string')
            button = children
        logger.logEvent({ message: 'button clicked', button, ...logContext, eventSource: 'user' })
        if (toPressedRef.current) {
            clearTimeout(toPressedRef.current)
            toPressedRef.current = null
        }

        if (onClick)
            onClick(e)
    }

    const onMousePressExpired = (e) => {
        if (isPressedRef.current) {
            toPressedRef.current = null
            if (onClick)
                onClick(e)
            toPressedRef.current = setTimeout(() => { onMousePressExpired(e) }, longPressDelay)
        }
    }

    const onMouseDown = (e) => {
        if (!longPressDelay)
            return

        isPressedRef.current = true
        if (!toPressedRef.current) {
            toPressedRef.current = setTimeout(() => { onMousePressExpired(e) }, longPressDelay)
        }
    }

    const onMouseUp = () => {
        if (!longPressDelay)
            return

        isPressedRef.current = false
        if (toPressedRef.current) {
            clearTimeout(toPressedRef.current)
            toPressedRef.current = null
        }
    }

    const onMouseLeave = () => { onMouseUp() }

    useEffect(() => {
        return () => {
            if (toPressedRef.current) {
                clearTimeout(toPressedRef.current)
                toPressedRef.current = null
            }
            isPressedRef.current = false
        }
    }, [])

    return { onClicked, onMouseDown, onMouseUp, onMouseLeave }
}
