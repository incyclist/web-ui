import React, { useEffect, useRef, useState } from 'react'
import { useActivityRide } from 'incyclist-services';
import { ActivitySummaryView } from './ActivitySummary';
import { EventLogger } from 'gd-eventlog';

export const DynamicActivitySummary = ({onExit,onNew,onContinue})=> {

    const service = useActivityRide()
    const [showDeleteConfirm,setShowDeleteConfirm] = useState(false)
    const [initialized,setInitialized] = useState(false)
    const [,setRefresh] = useState(0)

    const propsRef = useRef({})

    useEffect( ()=>{
        const refresh = () => {
            getDisplayProperties()
            setRefresh(n => n + 1)
        }

        const followSave = async (observer) => {
            try {
                refresh()
                await observer.wait()
            }
            catch(err) {
                const logger = new EventLogger('ActivitySummary')
                logger.logEvent({message:'error in component', component:'ActivitySummary', error:err.message, stack:err.stack})
            }
            refresh()
        };

        const onSave = () => followSave(service.save())

        const onDelete = () => {
            setShowDeleteConfirm(true)
        };

        const onDeleteConfirm = async () => {
            setShowDeleteConfirm(false)
            try {
                await service.delete()
                // same as "New Ride": leaves the ride and navigates on - there's nothing left to
                // save/continue once the activity has been deleted
                onNew()
            }
            catch(err) {
                const logger = new EventLogger('ActivitySummary')
                logger.logEvent({message:'error in component', component:'ActivitySummary', error:err.message, stack:err.stack})
            }
        };

        const onDeleteCancel = () => {
            setShowDeleteConfirm(false)
        };

        const onChangeTitle = (newTitle) =>{
            service.changeTitle(newTitle)
            getDisplayProperties();
        }

        const getDisplayProperties = ()=>{
            propsRef.current = service.getActivitySummaryDisplayProperties()

            propsRef.current.onSave = onSave
            propsRef.current.onExit = onExit
            propsRef.current.onNew = onNew
            propsRef.current.onContinue = onContinue
            propsRef.current.onDelete = onDelete
            propsRef.current.onDeleteConfirm = onDeleteConfirm
            propsRef.current.onDeleteCancel = onDeleteCancel
            propsRef.current.onTitleChange = onChangeTitle

            if (propsRef.current.donation) {
                propsRef.current.onDonateClicked = (channelId) => {
                    service.onDonateClicked(channelId)
                }
                propsRef.current.onDonateHidden = () => {
                    service.onDonateHidden()
                    refresh()
                }
            }
        }

        if (initialized)
            return

        getDisplayProperties()
        setInitialized(true)

        // opened again (e.g. after a tab change) while the ride is being saved
        const runningSave = service.getSaveObserver?.()
        if (runningSave)
            followSave(runningSave)
    },[initialized, service, onExit, onContinue, onNew])


    return <ActivitySummaryView {...propsRef.current} showDeleteConfirm={showDeleteConfirm} />
}