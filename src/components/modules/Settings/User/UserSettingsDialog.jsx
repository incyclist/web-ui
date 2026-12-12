import React from "react"
import {UserSettings} from "./UserSettings"
import { ButtonBar,Button } from "../../../atoms"
import { Dialog } from "../../../molecules"



export const UserSettingsDialog = ({onOK})=> {

    return <Dialog id='UserSettings' title='User' width='min(680px, 85vw)' height='min(560px, 80vh)' scrim onESC={onOK}>

        <UserSettings height={'calc(100% - 64px)'} />
        <ButtonBar justify='flex-end' height='64px' padding='0 20px'>
            <Button responsive shape='rounded' size='large' primary no3D text='OK' onClick={onOK}/>
        </ButtonBar>
    </Dialog>

}