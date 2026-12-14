// Shared sizing and outline of the Pairing page's capability tiles.

import styled from 'styled-components'
import AppTheme, { getTheme } from '../../../theme'

export const AWAITED_COLOR = AppTheme.get().status.searching

/**
 * A tile's size. Tiles have a fixed width; while the helper panel takes part of the page (`compact`),
 * they share the row's remaining width instead, up to that same width.
 */
export const tileSize = (compact) => compact
    ? `
    flex: 1 1 0;
    width: auto;
    min-width: 0;
    max-width: 20vw;
    height: 22vh;
    min-height: 22vh;
    max-height: 22vh;
    `
    : `
    width: 20vw;
    min-width: 20vw;
    max-width: 20vw;
    height: 25vh;
    min-height: 25vh;
    max-height: 25vh;
    `

/**
 * The subtle lighter frame of a hovered tile. Drawn on an overlay rather than as the tile's border
 * so the tile's content box and footer strip keep their exact size on hover, without borrowing
 * another state colour (amber or green).
 */
export const hoverFrame = `
    &:hover::after {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        box-sizing: border-box;
        border: 2px solid ${AppTheme.get().colors.controlBorderHover};
        border-radius: ${AppTheme.get().radius.panel};
        pointer-events: none;
    }
`

/**
 * The amber frame of a tile the page is waiting for. Rendered as the tile's last child (after the
 * footer strip), following the tile's 12px radius so it paints cleanly above the footer strip.
 */
export const AwaitedFrame = styled.div`
    position: absolute;
    inset: 0;
    box-sizing: border-box;
    border: 3px solid ${p => getTheme(p).status.searching};
    border-radius: ${p => getTheme(p).radius.panel};
    pointer-events: none;
`
