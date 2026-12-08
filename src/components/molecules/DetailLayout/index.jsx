import React, { useEffect } from 'react'
import styled, { css } from 'styled-components'
import { scrollbar } from '../../../utils/scrollbar'
import { getTheme } from '../../../theme'

const ScrollContainer = styled.div`
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    min-height: 0;
    width: 100%;
    overflow-y: auto;
    overflow-x: hidden;
    box-sizing: border-box;
    padding: 18px 24px 20px 24px;
    ${scrollbar}

    @media (max-width: 650px) {
        padding: 12px 14px 16px 14px;
    }
`

const Inner = styled.div`
    display: flex;
    flex-direction: column;
    gap: 16px;
    width: 100%;
    max-width: ${p => p.$maxWidth || '1440px'};
    margin: 0 auto;
    box-sizing: border-box;
    flex: 1 0 auto;
`

/**
 * Zone 1: Full-width solid key figures strip across the top of every details page.
 */
export const KeyFiguresStrip = styled.section`
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 14px 36px;
    width: 100%;
    padding: 14px 20px;
    box-sizing: border-box;
    border-radius: ${p => getTheme(p).radius.panel};
    border: 1px solid ${p => getTheme(p).detail.border};
    background: ${p => getTheme(p).detail.panelBackground};
    color: ${p => getTheme(p).detail.text};

    @media (max-width: 650px) {
        gap: 12px 24px;
        padding: 12px 14px;
    }
`

export const KeyFigure = styled.div`
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;

    strong {
        font-size: ${p => getTheme(p).typography.keyFigure};
        font-weight: 700;
        letter-spacing: -0.02em;
        line-height: 1.15;
        color: ${p => getTheme(p).detail.text};
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
    }

    small {
        font-size: ${p => getTheme(p).typography.label};
        color: ${p => getTheme(p).detail.subtleText};
        line-height: 1.3;
    }

    span.delta {
        font-size: ${p => getTheme(p).typography.label};
        color: ${p => getTheme(p).detail.mutedText};
        font-variant-numeric: tabular-nums;
    }
`

/**
 * Zones 2–4: Main visual + secondary content stacked on the left, solid settings/metadata column on the right.
 */
export const DetailGrid = styled.div`
    display: grid;
    grid-template-columns: ${p => p.$singleColumn ? 'minmax(0, 1fr)' : 'minmax(0, 1.65fr) minmax(320px, 390px)'};
    gap: 16px;
    align-items: stretch;
    width: 100%;
    flex: 1 0 auto;
    box-sizing: border-box;

    @media (max-width: 1180px) {
        grid-template-columns: ${p => p.$singleColumn ? 'minmax(0, 1fr)' : 'minmax(0, 1.35fr) minmax(270px, 330px)'};
    }

    @media (max-width: 860px) {
        grid-template-columns: minmax(0, 1fr);
        align-items: start;
        gap: 16px;
    }
`

export const DetailStageColumn = styled.div`
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
    min-height: 0;
`

export const VisualStage = styled.div`
    position: relative;
    width: 100%;
    min-height: ${p => p.$minHeight || '280px'};
    border-radius: ${p => getTheme(p).radius.panel};
    border: 1px solid ${p => getTheme(p).detail.border};
    background: ${p => getTheme(p).detail.stageBackground};
    overflow: hidden;
    box-sizing: border-box;
`

/**
 * Solid (>= 92% opaque) surface panel for settings, descriptions, and secondary blocks.
 */
export const ConfigPanel = styled.section`
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
    padding: 18px 20px;
    border-radius: ${p => getTheme(p).radius.panel};
    border: 1px solid ${p => getTheme(p).detail.border};
    background: ${p => getTheme(p).detail.panelBackground};
    color: ${p => getTheme(p).detail.text};
    box-sizing: border-box;

    @media (max-width: 650px) {
        padding: 14px;
        gap: 12px;
    }
`

export const PanelHeading = styled.h2`
    margin: 0;
    font-size: ${p => getTheme(p).typography.body};
    font-weight: 650;
    color: ${p => getTheme(p).detail.text};
`

export const SectionDivider = styled.hr`
    width: 100%;
    height: 1px;
    margin: 2px 0;
    border: none;
    background: ${p => getTheme(p).detail.divider};
`

export const MetricStrip = styled.div`
    display: grid;
    grid-template-columns: repeat(${p => p.$cols || 2}, minmax(0, 1fr));
    gap: 12px 16px;
    width: 100%;
`

export const MetricItem = KeyFigure

export const DetailProse = styled.p`
    margin: 0;
    max-width: 65ch;
    font-size: ${p => getTheme(p).typography.body};
    line-height: 1.55;
    color: ${p => getTheme(p).detail.subtleText};
`

export const StickyActionBar = styled.footer`
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    flex: 0 0 auto;
    width: 100%;
    padding: 12px 24px;
    box-sizing: border-box;
    background: ${p => getTheme(p).shell.barSurface};
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-top: 1px solid ${p => getTheme(p).shell.border};
    z-index: 12;

    @media (max-width: 650px) {
        padding: 10px 14px calc(10px + env(safe-area-inset-bottom, 0px)) 14px;
        gap: 8px;
    }
`

export const ActionGroup = styled.div`
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    ${p => p.$grow && css`
        flex: 1 1 auto;
        justify-content: flex-end;
    `}

    @media (max-width: 650px) {
        gap: 8px;
    }
`

export const DetailLayout = ({
    attachment,
    footerLeft,
    footerRight,
    onEscape,
    maxWidth,
    children,
}) => {
    useEffect(() => {
        if (!onEscape) return
        const onKeyDown = (e) => {
            if (e.key !== 'Escape') return
            // If a modal dialog (e.g. Delete confirmation MessageBox) is open on top, let it handle Esc
            if (window.activeDialog) return
            e.preventDefault()
            onEscape()
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [onEscape])

    return (
        <>
            <ScrollContainer>
                <Inner $maxWidth={maxWidth}>
                    {attachment || null}
                    {children}
                </Inner>
            </ScrollContainer>
            {(footerLeft || footerRight) ? (
                <StickyActionBar>
                    <ActionGroup>{footerLeft}</ActionGroup>
                    <ActionGroup $grow>{footerRight}</ActionGroup>
                </StickyActionBar>
            ) : null}
        </>
    )
}

export default DetailLayout
