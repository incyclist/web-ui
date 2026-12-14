import React, { useRef, useState, useEffect,useCallback } from "react"
import MainPage from "../../components/molecules/MainPage"
import { Center, GroupTitle, Loader, PageTitle } from "../../components/atoms"
import styled from "styled-components"
import { Column, Row } from "../../components/atoms/layout/View"
import { AppShell } from "../../components/molecules/AppShell"
import { ActivitiesTable } from "../../components/modules/activities"
import { getActivitiesPageService, useActivityList, useDevicePairing } from "incyclist-services"
import { usePageLogger, useUnmountEffect } from "../../hooks"
import { DialogLauncher } from "../../components/molecules"
import { ActivityDetailsDialog } from "../../components/modules/activities/ActivityDetails"
import { RouteDetailsDialog } from "../../components/modules/routeSelection/RouteDetails"
import { useNavigate } from "react-router"
import { ScheduledWorkoutPrompt } from "../../components/modules/workout/ScheduledWorkoutPrompt"


/** id of the workout currently attached (the selection is global), if any (never throws) */
const readAttachedWorkoutId = (id) => {
    try {
        return getActivitiesPageService().getActivityDetailsProps(id)?.attachedWorkout?.id
    }
    catch {
        return undefined
    }
}

const View = styled(Row)`
   
    width: 100%;
    height: 100%;
    overflow-y: hidden;
`

const ContentArea = styled(Column)`
    width: ${props => props.width || '100%'};
    min-width: 0;
    user-select: none;
    height: 100%;
    padding: 12px 20px 0 20px;
    box-sizing: border-box;
    overflow: hidden;
    @media (max-width: 650px) { padding: 8px 12px 0 12px; }
`

const ListArea = styled.div`
    flex: 1 1 0;
    min-height: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
`

const NoActivitiesArea = styled(Row)`    
    height: 100%;
    width:100%;
    
    justify-content: center;
    align-items: center;
    text-align: center;
    vertical-align: middle;
`


export const ActivitiesScreen =
    ({ activities, onSelect, onDelete, closePage, loading }) => {

    const renderList = () => {
        if (!loading && activities?.length>0)
            return <ActivitiesTable activities={activities} onSelect={onSelect} onDelete={onDelete}/>

        if (!loading && activities?.length===0)
            return (
            <NoActivitiesArea >
                <Column>
                    <GroupTitle>No Activities found</GroupTitle>
                </Column>
            </NoActivitiesArea>
            )
        if (loading)
            return <Center><Loader/></Center>

        return null

    }

    return (
        <AppShell selected='activities' title='Activities' closePage={closePage} hotkeysDisabled={true}>
            <ContentArea width={'100%'} height='100%'>
                <ListArea>{renderList()}</ListArea>
            </ContentArea>
        </AppShell>
    )
}

const PAGE_ID = 'Activities'

export const ActivitiesPage = () => {

    const [initialized, setInitialized] = useState(false)
    const [pageState,setPageState] = useState(null)

    const [ activities, setActivities ] = useState({})
    // TODO Filtering:  const [ filter, setFilter ] = useState({})
    const [ loading, setLoading  ] = useState(true)
    const [ detailView, setDetailView ] = useState(null)
    const service = useActivityList()
    const [logger,closePageLogger] = usePageLogger(PAGE_ID,pageState)
    const observerRef = useRef(null)
    const dialogRef = useRef(null)
    const pairing = useDevicePairing()
    const navigate = useNavigate()
    const refStarting = useRef(false)

    const nop = (fn) => { 
        return ()=>{
            logger.logEvent( {message:'error',error:'missing event handler',missing:fn})
        }        
    }

    const updateState = useCallback( (displayProps)=>{

        try {
            //const A = (activities)=>(activities??[]).map(a=>a.summary?.id).join(',')

            setActivities( displayProps.activities)
    
            if (loading && displayProps.activities) {            
                setLoading(false)
            }
    
        }
        catch(err) {
            logger.logEvent({message:'error',fn:'updateState', error:err.message, stack:err.stack})
        }

    },[loading, logger])

    const init = useCallback( async ()=>{
        
        // setState( service.openList())
        const displayProps = service.openList()


        setActivities(displayProps?.activities)

        setLoading(false)
        observerRef.current = service.getObserver()        
        observerRef.current.on('updated',updateState)
    },[service, updateState])


    const openDialog = ( Dialog,props)=> {
        dialogRef.current.openDialog(Dialog,props??{})
    }



    const onDeleteHandler = async (id)=>{
        service.delete(id)
    }

    const onSelectHandler = async (id)=>{
        const activity = activities.find( a=> a.summary.id===id).summary
        logger.logEvent({message:'item selected', id, title:activity?.title, eventSource:'user' })


        service.select(id)
        setDetailView({ type: 'activity', id })
    }


    const onStart =  async (route) => {
        if (refStarting.current)
            return;
        
        const {id,title,videoUrl} = route??{}
        const workoutId = readAttachedWorkoutId(id)
        logger.logEvent( {message:'Attempting to start a ride',id,title,videoUrl,readyToStart:pairing.isReadyToStart(), ...(workoutId ? {workoutId} : {}) } )

        const next =  pairing.isReadyToStart() ? '/rideOK'  : '/pairingStart'
        navigate( next, { state: { source:'/activities' } })
            .then( ()=>{closePage()})
    }

    const onAddWorkout =  async (settings) => {        
        navigate('/workouts')
        closePage()
    }


    const onOpenHandler =  ()=>{
        const card = service.openRoute()
        if (card)
            setDetailView(prev => ({ type: 'route', card, prevActivityId: prev?.id }))
    }

    useEffect( ()=> {
        if (initialized)
            return;

        if (service.isStillLoading()) {
            setLoading(true)

            service.preload().wait().then( () => {
                init()
            })
        }
        else {
            setLoading(true)
            init()
        }       
        setPageState('opened')
        setInitialized(true)

    }, [initialized, service, init])

    useUnmountEffect( ()=> {
        //console.log('# activities page unmounted')
        refStarting.current = false
    })

    const closePage = useCallback(async ()=> {
        service.closeList()
        closePageLogger()
    },[closePageLogger, service])

    //const {activities} = state??{}

    return <>
        {detailView?.type === 'route' ? (
            <RouteDetailsDialog
                inShell
                shellSelected='activities'
                backLabel='Activity'
                closePage={closePage}
                card={detailView.card}
                onStart={onStart}
                onAddWorkout={onAddWorkout}
                onCancel={() => {
                    if (detailView.prevActivityId) {
                        service.select(detailView.prevActivityId)
                        setDetailView({ type: 'activity', id: detailView.prevActivityId })
                    } else {
                        setDetailView(null)
                    }
                }}
            />
        ) : detailView?.type === 'activity' ? (
            <ActivityDetailsDialog
                inShell
                closePage={closePage}
                onOpen={onOpenHandler}
                onStart={onStart}
                onAddWorkout={onAddWorkout}
                onCancel={() => setDetailView(null)}
            />
        ) : (
            <ActivitiesScreen
                loading={loading}
                activities={activities}
                onSelect={onSelectHandler}
                onDelete={onDeleteHandler}
                onChangeFilter={service.onChangeFilter??nop('onChangeFilter')}
                closePage={closePage}
            />
        )}
        <DialogLauncher ref={dialogRef}/>
        {!detailView ? <ScheduledWorkoutPrompt /> : null}
    </>

}
