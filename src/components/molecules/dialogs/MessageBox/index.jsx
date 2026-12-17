import React from 'react'
import styled, { css } from 'styled-components'
import { Dialog } from '../../Dialog'
import { Button, ButtonBar } from '../../../atoms'
import { useRedesignTheme } from '../../../../hooks/theme'

const Text = styled.div`
    ${props => props.$rd ? 'text-align: left;' : ''}
`
const Header = styled.div`
    display: flex;
    flex-direction: column;
    justify-content: center;
    width: 100%;
    height: 3vh;
    text-align: center;
    vertical-align: middle;
    background-color: SlateBlue;

    ${props => props.$rd ? css`
        height: auto;
        padding: 1.2vh 1.2vw 0;
        text-align: left;
        background: none;
    ` : ''}
`

const HeaderText = styled.span`
    color: white;
    text-align:center;
    vertical-align: middle;

    ${props => props.$rd ? css`
        color: ${props.$rd.palette.text};
        font-size: ${props.$rd.fontSize.title};
        font-weight: 600;
    ` : ''}
`

const Body = styled.div`
    display: flex;
    flex-direction: column;
    margin:auto;
    padding: 0.5vh 0.5vw 0.5vw 0.5vw;    
    top:0;
    left:0;
    height: calc(100% - 11.7vh);
    background: ${props => props.$rd ? 'none' : props.theme.title.background??props.background?? 'white'};
    ${props => props.$rd ? css`
        color: ${props.$rd.palette.text};
        font-size: ${props.$rd.fontSize.body};
        padding: 1.2vh 1.2vw;
    ` : ''}
    justify-content:${props => props.$verticallyCentered ? 'center' : undefined};
    text-align: ${props => props.$horizontallyCentered ? 'center' : 'left'};

`;

export const MessageBox = (props) => {

    const { yes='Yes', no='No', defaultButton='Yes', text, children, width, height='25vh',level=12, onYes , onNo, title,id, noYes, noNo, center, scrim, destructive} = props
    const rd = useRedesignTheme()
    const redesign = Boolean(rd)
    // a destructive confirmation names its action instead of Yes / No
    const yesLabel = redesign && destructive && yes==='Yes' ? 'Delete' : yes
    const noLabel = redesign && destructive && no==='No' ? 'Cancel' : no

    const onOKHandler = () => {
        if (onYes)
            onYes()
    }

    const onCancelHandler = () => {
        if (onNo)
            onNo()
    }

    return( 
        <Dialog id={id??title??'MessageBox'} width={width} height={height} level={level} scrim={scrim} onESC={onCancelHandler}>
            <Header $rd={rd} className='message-header'>
                <HeaderText $rd={rd}>{title}</HeaderText>
            </Header>

            <Body $rd={rd} className='message-body' 
                $verticallyCentered={children===undefined || center }
                $horizontallyCentered={children===undefined && center }>
                {text? <Text $rd={rd}>{text}</Text> : null}
                {children}
            </Body>

            <ButtonBar className='message-buttons' justify={redesign ? 'end' : 'center'} background={redesign ? undefined : 'white'}>
                
                    {redesign
                        // Cancel sits directly left of OK, OK is the primary action
                        ? <>
                            {noNo  ? null : <Button text={noLabel} default={defaultButton===no} autoFocus={destructive || defaultButton===no} onClick={onCancelHandler}/>}
                            {noYes ? null : <Button text={yesLabel} primary={!destructive} danger={destructive} default={defaultButton===yes} autoFocus={!destructive && defaultButton!==no} onClick={onOKHandler}/>}
                        </>
                        : <>
                            {noYes ? null : <Button text={yes} default={defaultButton===yes} onClick={onOKHandler}/>}
                            {noNo  ? null : <Button text={no} default={defaultButton===no} onClick={onCancelHandler}/>}
                        </>}
                
            </ButtonBar>
        </Dialog>
    )
}

