import React, { useEffect, useRef } from 'react';
import styled, { css } from 'styled-components';
import { AppThemeProvider, getTheme } from '../../../theme';
import { scrollbarVars } from '../../../utils/scrollbar';
import { useKey } from '../../../hooks';
import { EventLogger } from 'gd-eventlog';
import { useUnmountEffect } from '../../../hooks';

const Container = styled.div`
    position: fixed;
    z-index: ${props => props.$zIndex};
    top:0;
    bottom:0;
    left:0;
    right:0;
    width: 100%;
    height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    text-align: center;
    padding: 12px;
    box-sizing: border-box;
    ${props => props.$scrim && css`
        background: ${getTheme(props).overlay.scrim};
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
    `}
`

const ModalDialog = styled.div`
    text-align: left;
    padding: 0;
    margin: 0;
    box-sizing: border-box;
    height: ${props=> props.height};
    min-height: min(${props=> props.height}, calc(100dvh - 24px));
    max-height: calc(100dvh - 24px);

    width: ${props=> props.width};
    min-width: min(${props=> props.width}, calc(100vw - 24px));
    max-width: calc(100vw - 24px);
    border: 1px solid ${props => getTheme(props).card.border};
    border-radius: ${props => getTheme(props).radius.dialog};
    overflow: hidden;
    
    box-shadow: ${props => getTheme(props).overlay.shadow};
    background: ${props => getTheme(props).overlay.surface};
    color: ${props => props.theme.dialog.text};
    ${props => scrollbarVars(props.$scrollbar)}

    @media (max-width: 650px) {
        width: calc(100vw - 24px);
        min-width: calc(100vw - 24px);
        max-height: calc(100dvh - 24px);
    }
`;

export const TitleBar = styled.div`
    text-align: center;
    font-family: inherit;
    font-size: ${props => getTheme(props).typography.title};
    font-weight: 650;
    letter-spacing: -0.01em;
    width: 100%;
    height: 6.66vh;
    min-height: 48px;
    background-color: ${props => props.theme.title.background};
    color: ${props=>props.theme.title.text};
    border-bottom: 1px solid ${props => getTheme(props).detail.divider};
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 16px;
    box-sizing: border-box;
`;

const ContainerArea = styled.div`
    width: 100%;
    height: ${props => props.$fullsize ? '100%' : 'calc(100% - max(48px, 6.66vh))'};
    padding: 0;
`;

const Text = styled.span`
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

export function Title(props) {
    return <TitleBar><Text>{props.title}</Text></TitleBar>
} 

const ESC=27

// Open dialogs, topmost last. `window.activeDialog` always mirrors the topmost one (hooks like useKey
// and useScheduledWorkoutPrompt read it). Tracking a stack - instead of every dialog restoring "the
// value it saw" on each re-render - keeps a lower dialog from losing (or stealing back) the active
// state when another dialog re-renders or closes.
const dialogStack = []
let dialogCounter = 0

const updateActiveDialog = () => {
    window.activeDialog = dialogStack.length>0 ? dialogStack[dialogStack.length-1] : undefined
}

export const Dialog = (props) => {

    const logger = new EventLogger('Incyclist')

    // stable for the lifetime of the dialog instance
    const keyRef = useRef(null)
    if (keyRef.current===null)
        keyRef.current = `${props.id??props.title}${Date.now()}-${++dialogCounter}`
    const key = keyRef.current
    const mounted = useRef(false)

    const onOutsideClicked = () => {
        const {onOutsideClicked} = props
        if (onOutsideClicked)            
            onOutsideClicked()
    }

    const onEscapePressed = () => {
        const {onESC} = props
        
        if (!onESC)
            return;

        logger.logEvent({message:'key pressed', key:'Escape', eventSource: 'user' })

        return onESC()
    }


    useEffect( ()=>{

        if (!mounted.current) {
            let dialog = props.id??props.title
            const additionalLogs = props.log || {}
        
            if (dialog) {
                logger.logEvent({message:'Dialog shown',dialog, ...additionalLogs})
                logger.set({dialog})
            }
        }

        mounted.current = true
    })

    useEffect( ()=>{
        dialogStack.push(key)
        updateActiveDialog()
        return ()=> {
            const idx = dialogStack.lastIndexOf(key)
            if (idx!==-1)
                dialogStack.splice(idx,1)
            updateActiveDialog()
        }
    },[key])

    useUnmountEffect( ()=>{

        let dialog = props.id??props.title
        const additionalLogs = props.log || {}
        if (dialog) {
            logger.logEvent({message:'Dialog closed',dialog, ...additionalLogs})
            logger.set({dialog:null})
        }

        // lets hooks that wait for "no dialog open" (e.g. the scheduled workout prompt) know that a dialog went away
        try {
            window.dispatchEvent(new CustomEvent('incyclist-dialog-closed'))
        }
        catch { /* not critical */ }
    },[])

    useKey(ESC,onEscapePressed,{propagate:false,enableDialog:props.onESC!==undefined, dialog:key})

    const zIndex = props.level!==undefined ?  (props.level+1)*10: props.zIndex || 10;
    const level = (props.level || zIndex/10)-1;       
    const height = props.height || `${80-4*level}%`;
    const width = props.width ||  `${80-4*level}%`
    // dialogs are used at the PC, so they get the compact scrollbar - unless they are opened while
    // the user is on the bike
    const scrollbarVariant = props.scrollbar ?? 'compact'

    // Scrim and blur are opt-in so in-ride dialogs (ride settings, messages, prompts) keep the road visible
    // and avoid blurring a playing video on older hardware.
    const scrim = Boolean(props.scrim)

    if ( !props.flex) {
        return (
            <AppThemeProvider>
                <Container $zIndex={zIndex} $scrim={scrim} onClick={onOutsideClicked}>
                <ModalDialog className='dialog'  onClick={(e)=>e.stopPropagation()}
                    width={width} height={height} $scrollbar={scrollbarVariant}>
    
                    {props.title && <TitleBar  className='title-bar'><Text>{props.title}</Text></TitleBar>}
                    
                    <ContainerArea $fullsize={props.fullsize || !props.title} className='dialog-content'>
                        {props.children}
                    </ContainerArea>
                </ModalDialog>
                </Container>
            </AppThemeProvider>
        )    
    }
    else {
        return ( 
            <AppThemeProvider>
                <Container $zIndex={zIndex} $scrim={scrim} onClick={onOutsideClicked}>
                <ModalDialog  className='dialog flex' onClick={(e)=>e.stopPropagation()}
                    width={width} height={height} $scrollbar={scrollbarVariant}>
                
                    <ContainerArea  $fullsize={!props.title} className='dialog-content'>
                        {props.title && <TitleBar><Text>{props.title}</Text></TitleBar>}
                        {props.children}
                    </ContainerArea>
                </ModalDialog>                
                </Container>
            </AppThemeProvider>
        )
    }

}

