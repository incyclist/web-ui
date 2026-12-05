import React from 'react';
import styled from 'styled-components';
import AppTheme from '../../../../theme';
import { ContainerTitle } from '../../../atoms/Title';
import { AwaitedFrame, hoverFrame, tileSize } from '../tile';

const style  = AppTheme.get().devices;

const Container = styled.div`
    display: flex;
    position: relative;
    flex-direction: column;
    box-sizing: border-box;
    background: rgba(28, 24, 36, 0.84);
    border: 1px solid #3a3248;
    border-radius: 12px;
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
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
        border-color: #dd9933;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
    }
    ${hoverFrame}
    @media (prefers-reduced-motion: reduce) { transition: none; }
`
const Status = styled.div`
    position: absolute;
    height: 20%;
    min-heigt: 20%
    display: flex;
    flex-direction: row;
    font-size: 2vh;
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
    color: white;
`



const HelpText = styled.div`
    position: absolute;
    top: 40%;
    left: 0;
    width: 100%;
    text-align: center;
    color: white;
    font-size: 2vh;
`

export const SearchingDevice = ( {title, capability, awaited, helpText, footer, compact, onClick }) => {

    const onContainerClicked = () =>{
        if (onClick)
            onClick(capability)
    }

    return (
        <Container onClick={ onContainerClicked} $compact={compact}>
            <ContainerTitle size='2.5vh' bold={true}>{title ?? capability} </ContainerTitle>

            <HelpText>{helpText}</HelpText>
            <Status>{footer}</Status>
            {awaited && <AwaitedFrame data-testid="awaited-frame" />}
        </Container>
    )
}

