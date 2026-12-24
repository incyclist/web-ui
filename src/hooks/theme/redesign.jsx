import { css } from 'styled-components'
import AppTheme from '../../theme'
import { useNewUI } from './app'

/**
 * The redesign theme while NEW_UI is on, otherwise `null`.
 * Shared controls pass it to their styled parts as `$rd` and only add the new style when it is set.
 */
export const useRedesignTheme = () => {
    const enabled = useNewUI()
    return enabled ? AppTheme.get() : null
}

export const focusRing = css`
    &:focus-visible {
        outline: 3px solid ${props => props.$rd.palette.focus};
        outline-offset: 2px;
    }
`

// text inputs and selects: input background, grey edge (>= 3:1), 8px corners
export const fieldStyle = css`
    background: ${props => props.$rd.surface.input};
    color: ${props => props.$rd.palette.text};
    border: 1px solid ${props => props.$rd.palette.grey};
    border-radius: ${props => props.$rd.radius.control};
    font-size: ${props => props.$rd.fontSize.body};
    font-family: inherit;
    padding: 0.35em 0.6em;
    box-sizing: border-box;

    &:hover:not(:disabled) {
        filter: brightness(1.25);
        border-color: ${props => props.$rd.palette.greyHover};
    }
    /* a problem is also written out by ErrorText, the edge is only the second cue */
    &[aria-invalid='true'] {
        border-color: ${props => props.$rd.palette.red};
    }
    &:disabled {
        opacity: 0.5;
    }
    ${focusRing}
`
