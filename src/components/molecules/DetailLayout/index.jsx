import React, { useEffect } from 'react'
import styled, { css } from 'styled-components'
import { scrollbar } from '../../../utils/scrollbar'

const ScrollContainer = styled.div`
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    min-height: 0;
    width: 100%;
    overflow-y: auto;
    overflow-x: hidden;
    box-sizing: border-box;
    padding: 20px 24px 24px 24px;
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
    max-width: ${p => p.$maxWidth || '1360px'};
    margin: 0 auto;
    box-sizing: border-box;
    flex: 1 0 auto;
`

export const DetailGrid = styled.div`
    display: grid;
    grid-template-columns: ${p => p.$singleColumn ? 'minmax(0, 1fr)' : 'minmax(0, 1.55fr) minmax(340px, 400px)'};
    gap: 20px;
    align-items: start;
    width: 100%;
    box-sizing: border-box;

    @media (max-width: 1120px) {
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
    }
`

export const DetailStageColumn = styled.div`
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
`

export const VisualStage = styled.div`
    position: relative;
    width: 100%;
    min-height: ${p => p.$minHeight || '280px'};
    border-radius: 12px;
    border: 1px solid ${p => p.theme?.detail?.border ?? '#3a3248'};
    background: ${p => p.theme?.detail?.stageBackground ?? '#252330'};
    overflow: hidden;
    box-sizing: border-box;
`

export const ConfigPanel = styled.section`
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
    padding: 18px;
    border-radius: 12px;
    border: 1px solid ${p => p.theme?.detail?.border ?? '#3a3248'};
    background: ${p => p.theme?.detail?.panelBackground ?? 'linear-gradient(180deg, rgba(44, 14, 38, 0.62) 0%, rgba(24, 16, 48, 0.72) 100%)'};
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    color: ${p => p.theme?.detail?.text ?? '#f7f5fa'};
    box-sizing: border-box;

    @media (max-width: 650px) {
        padding: 14px;
        gap: 12px;
    }
`

export const SectionDivider = styled.hr`
    width: 100%;
    height: 1px;
    margin: 2px 0;
    border: none;
    background: ${p => p.theme?.detail?.divider ?? 'rgba(255, 255, 255, 0.10)'};
`

export const MetricStrip = styled.div`
    display: grid;
    grid-template-columns: repeat(${p => p.$cols || 2}, minmax(0, 1fr));
    gap: 12px 16px;
    width: 100%;
`

export const MetricItem = styled.div`
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;

    strong {
        font-size: 20px;
        font-weight: 650;
        letter-spacing: -0.02em;
        line-height: 1.2;
        color: ${p => p.theme?.detail?.text ?? '#f7f5fa'};
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    small {
        font-size: 12px;
        color: ${p => p.theme?.detail?.subtleText ?? '#bfb6ce'};
        line-height: 1.3;
    }

    span.delta {
        font-size: 12px;
        color: ${p => p.theme?.detail?.mutedText ?? '#a99db9'};
        font-variant-numeric: tabular-nums;
    }

    @media (max-width: 650px) {
        strong {
            font-size: 18px;
        }
    }
`

export const DetailProse = styled.p`
    margin: 0;
    max-width: 65ch;
    font-size: 15px;
    line-height: 1.55;
    color: ${p => p.theme?.detail?.subtleText ?? '#bfb6ce'};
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
    background: ${p => p.theme?.shell?.surface ?? 'rgba(20, 16, 30, 0.88)'};
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-top: 1px solid ${p => p.theme?.shell?.border ?? '#3a3248'};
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
