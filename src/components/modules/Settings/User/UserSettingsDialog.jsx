import React from "react"
import {UserSettings} from "./UserSettings"
import { ButtonBar,Button } from "../../../atoms"
import { Dialog } from "../../../molecules"



export const UserSettingsDialog = ({onOK})=> {

    return <Dialog id='UserSettings' title='User' width='min(680px, 85vw)' height='min(560px, 80vh)' onESC={onOK}>

        <UserSettings height={'calc(100% - 64px)'} />
        <ButtonBar justify='center' height='64px'>
            <Button responsive shape='rounded' size='large' primary no3D text='OK' onClick={onOK}/>
        </ButtonBar>
    </Dialog>

}