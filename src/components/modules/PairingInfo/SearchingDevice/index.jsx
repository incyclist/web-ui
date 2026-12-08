import React from 'react';
import styled from 'styled-components';
import { getTheme } from '../../../../theme';
import { ContainerTitle } from '../../../atoms/Title';
import { AwaitedFrame, hoverFrame, tileSize } from '../tile';

const Container = styled.div`
    display: flex;
    position: relative;
    flex-direction: column;
    box-sizing: border-box;
    background: ${props => getTheme(props).status.idleTileBackground};
    border: 1px solid ${props => getTheme(props).detail.border};
    border-radius: ${props => getTheme(props).radius.panel};
    ${props => tileSize(props.$compact)}
    top: 0;
    left: 0;
    bottom: 0;
    right: 0;
    padding: 0;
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
    position: absolute;
    height: 20%;
    min-height: 20%;
    display: flex;
    flex-direction: row;
    font-size: ${props => getTheme(props).typography.label};
    font-weight: 600;
    justify-content: center;
    align-items: center;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;

    width: 100%;
    top: 80%;
    left:0;
    padding: 0 8px;
    box-sizing: border-box;
    color: ${props => getTheme(props).detail.subtleText};
`

const HelpText = styled.div`
    position: absolute;
    top: 38%;
    left: 0;
    width: 100%;
    padding: 0 10px;
    box-sizing: border-box;
    text-align: center;
    color: ${props => getTheme(props).detail.subtleText};
    font-size: ${props => getTheme(props).typography.label};
    line-height: 1.3;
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
