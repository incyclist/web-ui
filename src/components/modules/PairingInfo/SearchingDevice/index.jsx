import React from 'react';
import styled from 'styled-components';
import { getTheme } from '../../../../theme';
import { ContainerTitle } from '../../../atoms/Title';
import { AwaitedFrame, hoverFrame, tileSize } from '../tile';

const Container = styled.div`
    display: flex;
    position: relative;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    box-sizing: border-box;
    background: ${props => getTheme(props).status.idleTileBackground};
    border: 1px solid ${props => getTheme(props).detail.border};
    border-radius: ${props => getTheme(props).radius.panel};
    ${props => tileSize(props.$compact)}
    top: 0;
    left: 0;
    bottom: 0;
    right: 0;
    padding: clamp(14px, 2vh, 24px) clamp(16px, 1.5vw, 24px);
    margin: 0;
    overflow: hidden;
    cursor: pointer;
    transition: border-color 160ms ease, box-shadow 160ms ease, background-color 160ms ease;
    &:hover {
        background: ${props => getTheme(props).status.idleTileHoverBackground};
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
    }
    &:focus-visible {
        outline: 3px solid ${props => getTheme(props).colors.focus};
        outline-offset: 2px;
    }
    ${hoverFrame}
    @media (prefers-reduced-motion: reduce) { transition: none; }
`
const Status = styled.div`
    width: 100%;
    flex-shrink: 0;
    font-size: ${props => getTheme(props).typography.label};
    font-weight: 600;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
    padding-top: 4px;
    box-sizing: border-box;
    color: ${props => getTheme(props).detail.subtleText};
`

const HelpText = styled.div`
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1 1 auto;
    width: 100%;
    padding: 6px 4px;
    box-sizing: border-box;
    text-align: center;
    color: ${props => getTheme(props).detail.subtleText};
    font-size: ${props => getTheme(props).typography.label};
    line-height: 1.35;
`

export const SearchingDevice = ( {title, capability, awaited, helpText, footer, compact, onClick }) => {

    const onContainerClicked = () =>{
        if (onClick)
            onClick(capability)
    }

    return (
        <Container onClick={ onContainerClicked} $compact={compact}>
            <ContainerTitle size='clamp(14px, 2vh, 24px)' bold={true}>{title ?? capability} </ContainerTitle>

            <HelpText>{helpText}</HelpText>
            <Status>{footer}</Status>
            {awaited && <AwaitedFrame data-testid="awaited-frame" />}
        </Container>
    )
}
