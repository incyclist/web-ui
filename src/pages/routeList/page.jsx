import React, { useCallback, useEffect, useRef, useState } from "react";
import { getRoutesPageService, useDevicePairing, useFreeRideService, useRouteList } from "incyclist-services";
import { useNavigate  } from "react-router";
import { RouteListScreen } from "./screen";
import { usePageLogger, useUnmountEffect } from "../../hooks";
import { DialogLauncher, MessageBox } from "../../components/molecules";
import { RouteDetailsDialog } from "../../components/modules/routeSelection/RouteDetails";
import { FreeRideSettingsDialog } from "../../components/modules/routeSelection/FreeRideSettings";
import { ImportRoutesDialog } from "../../components/modules/routeSelection/ImportRoutesDialog";
import { ErrorBoundary } from "../../components/atoms/ErrorBoundary";
import { ScheduledWorkoutPrompt } from "../../components/modules/workout/ScheduledWorkoutPrompt";
import { clearPanelFilters, countActiveFilters, getNoMatchHint, getRouteCountText, hasActiveFilters, removeFilter } from "./utils";

const PAGE_ID = 'Routes'

/** id of the workout currently attached to the route, if any (never throws) */
const readAttachedWorkoutId = (routeId) => {
    try {
        return getRoutesPageService().getRouteDetailsProps(routeId)?.attachedWorkout?.id
    }
    catch {
        return undefined
    }
}

/** cards of a given type that are not part of the searchable route set (Free Ride, in-flight imports) */
const findSpecialCards = (service, type) => {
    try {
        const cards = []
        service.getLists(false)?.forEach( list => {
            list?.getCards()?.forEach( card => {
                if (card?.getCardType()===type)
                    cards.push(card)
            })
        })
        return cards
    }
    catch {
        return []
    }
}

const countRoutes = (service, filters) => {
    try {
        return service.searchRepo(filters)?.routes?.length ?? 0
    }
    catch {
        return 0
    }
}

const FreeRideNotAvailable = (props) => {

    const onClose = ()=> {
        if (props?.onClose)
            props.onClose()
    }
    
    return <MessageBox center no='OK' noYes title='Free-Ride' id='FreeRideNotAvailable' onNo={onClose} >
        
        <row><center>Could not initialize Free Ride service.</center></row>
        <row><center>Please try again later</center></row>
        
    </MessageBox>
}


/**
 * The merged Routes page: one flat, searchable and sortable list (or tile grid) of all routes,
 * with Free Ride and Import as page actions.
 *
 * Reached via `/routes` and via `/search` (permanent alias).
 */
export const RouteListPage =  () => {

    const service = useRouteList()
    const pairing = useDevicePairing()
    const navigate = useNavigate()

    const [loading,setLoading] = useState(false)
    // initial values are read from the service, so the first render already shows the persisted view
    const [displayType,setDisplayType] = useState( ()=>service.getDisplayType() )
    const [sortOrder,setSortOrder] = useState( ()=>service.getSortOrder() )
    const [filtersExpanded,setFiltersExpanded] = useState( ()=>service.getFiltersExpanded() )
    // whether ImportRoutesDialog is mounted - a plain conditional render (not DialogLauncher,
    // which is shaped for the onStart/onCancel ride-launch dialogs; this dialog's own API is a
    // single onClose). Mounting/unmounting it is also what resets its phase back to
    // Landing on every open - useImportRoutes()'s unmount cleanup calls scanner.done()
    const [importDialogOpen,setImportDialogOpen] = useState(false)
    // changed whenever the result set is re-queried by the user, so the list restarts at the top
    const [listKey,setListKey] = useState(0)

    const [pageState,setPageState] = useState(null)
    const [logger,closePageLogger] = usePageLogger(PAGE_ID,pageState)
    const [state,setState] = useState({})
    const [showFreeRideNA, setShowFreeRideNA] = useState(false)
    const [activeDetail, setActiveDetail] = useState(null)
    const [initialized,setInitialized] = useState(false)

    const ref = useRef()
    const refObserver = useRef(null)
    const refStarting = useRef(false)

    // Every update is applied as it arrives. An earlier version held updates back while a route sync
    // was running (sync-start/sync-done counted); a sync-start without its sync-done then froze the
    // page until it was left and re-entered, so there is no gate here.
    const updateState = useCallback( (displayProps)=> {
        setState( current => ({...current,data:{...displayProps}}))
    },[])

    // the service returns the same observer for every search - subscribe only once
    const subscribe = useCallback( (observer)=>{
        if (!observer || refObserver.current===observer)
            return

        const prev = refObserver.current
        if (prev) {
            prev.off('updated', updateState)
        }

        refObserver.current = observer
        observer.on('updated', updateState)
    },[updateState])

    const runSearch = useCallback( (filters)=>{
        const update = service.search(filters)
        updateState(update)
        subscribe(update?.observer)
    },[service, updateState, subscribe])

    const init = useCallback( ()=>{
        try {
            runSearch(state?.data?.filters)
        }
        catch(err) {
            logger.logEvent({message:'error', fn:'init', error:err.message, stack:err.stack})
        }
        setLoading(false)
    },[runSearch, state, logger])

    useEffect( ()=>{
        if (initialized) {
            return;
        }

        if (service.isStillLoading()) {
            setLoading(true)
            try {
                service.preload().wait().then( () => { init()})
            }
            catch{
                init()
            }
        }
        else {
            init()
        }
        setPageState('opened')
        setInitialized(true)
    },[init, initialized, service] )

    useUnmountEffect( ()=> {
        const observer = refObserver.current
        if (observer) {
            observer.off('updated', updateState)
        }
        refObserver.current = null
    })

    const closePage = useCallback(async ()=> {
        closePageLogger()
    },[closePageLogger])

    const openDialog = ( Dialog,props)=> {
        ref.current?.openDialog(Dialog,props)
    }
    const closeDialog = ( )=> {
        ref.current?.closeDialog()
    }

    const onStart = async (settings) => {
        if (refStarting.current)
            return
        refStarting.current = true

        const {id,title,videoUrl,type} = settings??{}
        const workoutId = readAttachedWorkoutId(id)
        logger.logEvent( {message:'Attempting to start a ride',id,title,videoUrl,type,readyToStart:pairing.isReadyToStart(), ...(workoutId ? {workoutId} : {}) } )

        const next =  pairing.isReadyToStart() ? '/rideOK'  : '/pairingStart'
        navigate( next, { state: { source:'/routes' } })
        closePage()
    }

    const onAddWorkout = useCallback( async () => {
        navigate('/workouts')
        closePage()
    },[closePage, navigate])


    // --- list ---

    const onSelect = (routeId) => {
        const card = service.getCard(routeId)
        if (!card)
            return

        logger.logEvent({message:'item seleced', title:card.getDisplayProperties()?.title, type:card.getCardType(), eventSource:'user' })
        setActiveDetail({ type: 'route', card })
    }

    // single entry point for deleting a route from the list (hover delete icon)
    const onDelete = (routeId) => {
        const card = service.getCard(routeId)
        if (card)
            card.delete()
    }

    const onRetryImport = (card) => {
        card?.retry()
    }

    const onDeleteImport = (card) => {
        card?.delete()
    }

    // --- filters, sort and view ---

    const getCurrentFilters = () => state?.data?.filters ?? {}

    const onChangeFilter = (filters) => {
        runSearch(filters)
        setListKey( k=>k+1 )
    }

    const onRemoveFilter = (key) => {
        onChangeFilter( removeFilter(getCurrentFilters(),key))
    }

    const onClearPanelFilters = () => {
        onChangeFilter( clearPanelFilters(getCurrentFilters()))
    }

    const onClearAllFilters = () => {
        onChangeFilter( {} )
    }

    const onToggleFilters = () => {
        const expanded = !filtersExpanded
        setFiltersExpanded(expanded)
        service.setFiltersExpanded(expanded)
    }

    const onSortOrderChanged = (order) => {
        if (!order || order===sortOrder)
            return

        setSortOrder(order)
        service.setSortOrder(order)

        // a new order starts at the top, in both views
        service.setListTop('list',0)
        service.setListTop('tiles',0)
        runSearch(getCurrentFilters())
        setListKey( k=>k+1 )
    }

    const onDisplayTypeSelected = (type) => {
        setDisplayType(type)    // save in component state
        service.setDisplayType(type) // save in global state/preferences
    }

    // --- page actions ---

    const onFreeRide = () => {

        if (!service.isFreeRideSupported()) {
            // The free ride service is only initialized at startup (if Overpass was reachable then).
            // Trigger a new attempt in the background so that the next click can succeed; we don't wait for it.
            // The service shares a running attempt, so repeated clicks don't start duplicate loads.
            service.ensureFreeRideSupported().catch( ()=>{} )
            setShowFreeRideNA(true)
            return
        }

        const [card] = findSpecialCards(service,'Free-Ride')
        if (!card) {
            logger.logEvent({message:'error', fn:'onFreeRide', error:'free ride card not found'})
            return
        }
        setActiveDetail({ type: 'freeRide', card })
    }

    const onImportRoutes = () => {
        setImportDialogOpen(true)
    }

    const onCloseImportDialog = useCallback(() => {
        setImportDialogOpen(false)
    },[])

    // files dropped anywhere on the page's content area - no dialog, same call the old
    // carousel's UploadCard used; progress reports as pinned ActiveImport rows
    const onImportFiles = (files) => {
        logger.logEvent({message:'files dropped on routes page', count:Array.isArray(files) ? files.length : 1, eventSource:'user'})
        service.import(files)
    }


    // --- render ---

    const {data} = state
    const {routes,cards,filters,units} = data||{};
    const filterOptions = service.getFilterOptions(filters)

    const filtered = hasActiveFilters(filters)
    const shown = routes?.length ?? 0
    const totalCount = filtered ? countRoutes(service, {includeDeleted:filters?.includeDeleted}) : shown

    let noMatchHint
    if (!loading && shown===0 && totalCount>0 && filters?.title && countActiveFilters(filters)>0) {
        const titleOnly = countRoutes(service, {title:filters.title, includeDeleted:filters.includeDeleted})
        noMatchHint = getNoMatchHint(titleOnly, filters.title)
    }

    const activeImports = findSpecialCards(service,'ActiveImport')

    const screenProps = {
        routes, cards, filters, units, ...filterOptions,
        totalCount,
        countText: getRouteCountText(shown,totalCount,filtered),
        noMatchHint,
        activeImports,
        loading: loading || pageState==='closed' || !data,
        displayType, sortOrder, filtersExpanded, listKey
    }

    const closeDetail = useCallback(() => {
        setActiveDetail(null)
    }, [])

    return (
    <ErrorBoundary history>
        {activeDetail?.type === 'route' ? (
            <RouteDetailsDialog
                inShell
                shellSelected='routes'
                backLabel='Routes'
                closePage={closePage}
                card={activeDetail.card}
                onStart={(settings) => { setActiveDetail(null); onStart(settings) }}
                onAddWorkout={(settings) => { setActiveDetail(null); onAddWorkout(settings) }}
                onCancel={closeDetail}
            />
        ) : activeDetail?.type === 'freeRide' ? (
            <FreeRideSettingsDialog
                inShell
                closePage={closePage}
                card={activeDetail.card}
                onStart={(settings) => { setActiveDetail(null); onStart(settings) }}
                onCancel={closeDetail}
            />
        ) : (
            <RouteListScreen {...screenProps}
                onChangeFilter={onChangeFilter}
                onRemoveFilter={onRemoveFilter}
                onClearPanelFilters={onClearPanelFilters}
                onClearAllFilters={onClearAllFilters}
                onToggleFilters={onToggleFilters}
                onSortOrderChanged={onSortOrderChanged}
                onDisplayTypeSelected={onDisplayTypeSelected}
                onSelect={onSelect}
                onDelete={onDelete}
                onRetryImport={onRetryImport}
                onDeleteImport={onDeleteImport}
                onFreeRide={onFreeRide}
                onImportRoutes={onImportRoutes}
                onImportFiles={onImportFiles}
                closePage={closePage}
            />
        )}
        <DialogLauncher ref={ref}/>
        {!activeDetail ? <ScheduledWorkoutPrompt /> : null}
        { showFreeRideNA && <FreeRideNotAvailable onClose={ ()=>{setShowFreeRideNA(false)}} />}
        {importDialogOpen ? <ImportRoutesDialog onClose={onCloseImportDialog}/> : null}
    </ErrorBoundary>)
}
