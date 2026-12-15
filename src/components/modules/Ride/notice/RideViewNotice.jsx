import React, { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'

const DISMISS_AFTER = 8000

const Container = styled.div`
    position: fixed;
    left: 0;
    right: 0;
    bottom: 8vh;
    display: flex;
    justify-content: center;
    pointer-events: none;
    z-index: 20;
`

const Toast = styled.div`
    background-color: rgba(25,25,25,0.85);
    border: 1.5px solid rgba(255,255,255,0.45);
    border-radius: 12px;
    padding: 10px 20px;
    max-width: 90%;
    color: white;
    font-size: 16px;
    text-align: center;
`

/**
 * One-line, self-dismissing in-ride notice (same props and behaviour as the RideViewNotice of the mobile app).
 *
 * `notice` is a one-shot prop - the service sets it once and clears it on the next read, so its presence is
 * captured into local state here to survive that prop going back to undefined on the very next update.
 *
 * @param {object} [props.notice]    one-shot trigger; a new value shows the message again
 * @param {string} props.message     text to be shown
 * @param {boolean} [props.hidden]   suppresses the notice (e.g. while a dialog is open)
 */
export const RideViewNotice = ({ notice, message, hidden }) => {
    const [visible, setVisible] = useState(false)
    const timer = useRef(null)

    useEffect(() => {
        if (!notice)
            return

        clearTimeout(timer.current)
        setVisible(true)
        timer.current = setTimeout(() => setVisible(false), DISMISS_AFTER)
    }, [notice])

    // the timer must survive `notice` going back to undefined, but not the component
    useEffect(() => () => clearTimeout(timer.current), [])

    if (!visible || hidden)
        return null

    return <Container>
        <Toast role='status'>{message}</Toast>
    </Container>
}
