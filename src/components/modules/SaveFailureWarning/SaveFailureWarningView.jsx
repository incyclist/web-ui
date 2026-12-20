import React from 'react'
import styled from 'styled-components'
import { Dialog } from '../../molecules/Dialog'
import { Button, ButtonBar } from '../../atoms'

const Content = styled.div`
    display: flex;
    flex-direction: column;
    height: 100%;
`

const Body = styled.div`
    flex: 1;
    overflow-y: auto;
    padding: 1vh 2vw;
    font-size: 2.2vh;
    line-height: 1.4;
`

const Folder = styled.div`
    margin: 1vh 0;
    font-family: monospace;
    word-break: break-all;
    user-select: text;
`

const Footnote = styled.div`
    text-align: center;
    font-size: 1.7vh;
    opacity: 0.8;
    padding-bottom: 1vh;
`

/** Pure view: tells the user that the app cannot save its data, what that means and what can be done */
export const SaveFailureWarningView = ({ folder, isWindows, onOpenFolder, onContactSupport, onContinue }) => (
    <Dialog id='SaveFailureWarning' title="Incyclist can't save your data" width='64vw' height='76vh' level={12} onESC={onContinue}>
        <Content>
            <Body>
                <div>Your computer is blocking Incyclist from saving files in its data folder:</div>
                <Folder>{folder}</Folder>
                <p><b>What this means:</b> Changes to routes, rides, workouts and imported libraries work for now,
                    but may be lost when you close Incyclist.</p>
                <p><b>Why this happens:</b> Incyclist can't find out why on its own. Common causes:</p>
                <ul>
                    <li>{isWindows
                        ? 'Antivirus or ransomware protection (for example Windows "Controlled folder access") blocks Incyclist'
                        : 'Antivirus or security software blocks Incyclist'}</li>
                    <li>A sync or backup tool (OneDrive, Dropbox, ...) is locking the files</li>
                    <li>The folder or its files are set to read-only</li>
                </ul>
                <p><b>What you can do:</b> Allow Incyclist in your security software, or pause the sync tool, or remove
                    the read-only setting from the folder. Then restart Incyclist. If that does not help, contact us
                    via Settings &gt; Support.</p>
            </Body>

            <ButtonBar justify='center'>
                {onOpenFolder ? <Button text='Open folder' height='6vh' onClick={onOpenFolder} /> : null}
                <Button text='Contact support' height='6vh' onClick={onContactSupport} />
                <Button text='Continue anyway' height='6vh' minWidth='18vw' primary autoFocus onClick={onContinue} />
            </ButtonBar>
            <Footnote>This message appears once each time you start Incyclist.</Footnote>
        </Content>
    </Dialog>
)
