import React, { useEffect, useState } from "react"
import { useUserSettings } from "incyclist-services";

import { DynamicRideDashboard, MapOverlay, NearbyRiders, StartRideOverlay, TotalElevationOverlay, UpcomingElevationOverlay,
         SideViewOverlay, RouteOptions,RidePageItems  } from "../../../components/modules/Ride";
import { DynamicWorkoutDashboard } from "../../../components/modules/workout/dashboard/wrapper";
import { Center, ErrorBoundary, Loader } from "../../../components/atoms";
import { InfoText } from "../../../components/molecules";
import { RideViewNotice } from "../../../components/modules/Ride/notice";
import { RideViewRestrictionNotice } from "../../../components/modules/Ride/restriction";
import { MainArea } from "../atoms/MainArea";
import { WorkoutControl } from "../../../components/modules/workout/control";
import { GpxRideView } from "../../../components/modules/Ride/views/gpx/GpxRideView";
import { PrevRides } from "../../../components/modules/Ride/lists/PreviousRides";
import { ShiftingControl } from "../../../components/modules/shifting/control";


export const PAGE_ID = 'Ride'
const CAMERA_SOUND = 'sounds/camera-shutter.mp3';
/** how long the credits of a 3D world stay on screen */
const WORLD_CREDITS_TIMEOUT = 5000;
export const cameraSound = new Audio(CAMERA_SOUND);


export const FollowRouteRidePage = ( { workout, activity, route, state,initialized,startOverlayProps= {},
                                       position, markers, hideAll,rideView,world,worldNotice,realityFactor,startPos, endPos,
                                       displayObserver, onDisplayEvent,displayPosition, sideViews, svInitAllowed, rideViewNotice, svCoverageNotice, svHasCoverage, rideViewRestrictionNotice, onRideViewNoticeAction, onRideViewNoticeClosed, onHideWorldCredits,
                                       map,upcomingElevation,totalElevation,dbColumns,xScale, yScale,
                                       prevRides,nearbyRides, showShiftingButtons, showDashboard, showWorkout,
                                       screenshotRequested, onScreenshot, onSettings,
                                       onStartRetry, onStartIgnore, onStartCancel, onStartWithMap, onStartRetryDevice, onStartIgnoreDevice, onToggleCyclingMode
                                    } ) => {


    // time, distance, speed, power, slope, heartrate, cadence
    const dbWidth = 50/7*(dbColumns??7)
    const isStarting = state==='Starting' || state==='Idle'
    const lapMode = route?.description?.isLoop

    const settings = useUserSettings()
    // optional, only set in the settings file. Without it the preview stays as it was
    const configuredSlopeRange = Number(settings.get('preferences.slopeRange',0))
    const slopeRange = configuredSlopeRange>0 ? configuredSlopeRange : 2000
    const minSpanRatio = configuredSlopeRange>0 ? 0.05 : undefined
    const deltaX = settings.get('preferences.rideListDeltaX',0)
    // .... STOP TODO

    // the service clears rideViewNotice/svCoverageNotice right after this render, so the key is
    // captured here to keep InfoText showing for its own timeout instead of disappearing on the
    // very next page update
    const [fallbackNoticeKey, setFallbackNoticeKey] = useState(undefined)
    useEffect( ()=> { if (rideViewNotice) setFallbackNoticeKey(Date.now()) }, [rideViewNotice])
    const [coverageNoticeKey, setCoverageNoticeKey] = useState(undefined)
    useEffect( ()=> { if (svCoverageNotice) setCoverageNoticeKey(svCoverageNotice.ts) }, [svCoverageNotice])

    // worldNotice is read-once, so it is captured here (errors while starting are reported by the start overlay, a world that is gone ends the ride)
    const [worldToast, setWorldToast] = useState(undefined)
    useEffect( ()=> { if (worldNotice) setWorldToast({ ts: worldNotice.ts, text: worldNotice.text, canHide: worldNotice.canHide }) }, [worldNotice])

    const opacity = rideView==='map' ? 1 : 0.6

    const egPos = {
        top:'88vh',
        left:0,
        height:'12vh',
    }

    const nbPos = {
        top: '22vh',
        left: `${74+deltaX}vw`,
    }

    const prPos = {
        top: '22vh',
        left: `${74+deltaX}vw`,
    }

    const nearbyLeft = nearbyRides?.show && prevRides?.show 

    if (nearbyLeft) {
        prPos.top = map?.show ? '32vh' : '22vh'
        prPos.left = '1vw'
    }

    const svl = {
        top: nearbyRides?.show || prevRides?.show ? '65vh' : '53vh' ,
        left: '0px' ,
        height: nearbyRides?.show || prevRides?.show ? '23vh' : '35vh',
        width: '25vw'
    }
    const svr = { ...svl,
        left: '75vw' ,
    }

    let View = ()=><Center><Loader/></Center>


    if (initialized && isStarting) {
        const childProps = {...startOverlayProps, onRetry:onStartRetry, onIgnore:onStartIgnore, onCancel:onStartCancel, onStartWithMap:onStartWithMap, onRetryDevice:onStartRetryDevice, onIgnoreDevice:onStartIgnoreDevice}
        View = ()=><StartRideOverlay {...childProps} />
    }

    const sideViewProps = { stateKey:'sideViews',persistState:true, fold:'top-right', transparent:false, opacity:opacity}
    const isReady = initialized && !isStarting
    const showMap = map?.show && rideView!=='map'

    
    return <MainArea>
                <ErrorBoundary hideOnError>
                        {!isReady ? <View/> : null}

                        <RideViewNotice notice={worldToast} message={worldToast?.text}
                            dismissAfter={worldToast?.canHide ? WORLD_CREDITS_TIMEOUT : undefined}
                            actionLabel={worldToast?.canHide ? "Don't show again" : undefined} onAction={onHideWorldCredits} />
                        {fallbackNoticeKey ? <InfoText text="Street View isn't available right now. Showing the Map instead." routeDistance={fallbackNoticeKey} timeout={8000} /> : null}
                        {coverageNoticeKey && svHasCoverage!==true ? <InfoText text="No Street View imagery at this location." routeDistance={coverageNoticeKey} timeout={8000} /> : null}
                        <RideViewRestrictionNotice notice={rideViewRestrictionNotice} onAction={onRideViewNoticeAction} onClose={onRideViewNoticeClosed} />

                        <RidePageItems visible={true} width='100%' height='100%' zIndex={1}  >
                            {/* ride view */}
                            <GpxRideView visible={true} isMain={true} position={displayPosition} route={route} rideView={rideView} world={world} svInitAllowed={svInitAllowed} onEvent={onDisplayEvent} observer={displayObserver} />

                            {/* dashboards and controls */}
                            <DynamicRideDashboard visible={showDashboard} scheme='light' fold='top-right' foldId='gpx-ride-dashboard' opacity={1.0}  height={'10vh'} top={0} left={`${(100-dbWidth)/2}vw`} width={`${dbWidth}vw`}  />
                            <ShiftingControl visible={showShiftingButtons&& !screenshotRequested} background='none' top={'calc(10vh + 10px);'}  justify='center' onToggleMode={ onToggleCyclingMode} />

                            <DynamicWorkoutDashboard visible={showWorkout} showSlope={false} background='none' scheme='light' opacity={1.0}  height={'10vh'} top={'10vh'} left={`${(100-dbWidth)/2}vw`} width={`${dbWidth}vw`} />                            
                            <WorkoutControl visible={showWorkout&& !screenshotRequested} background='none' top={'calc(20vh + 10px);'} left={`${(100-dbWidth)/2}vw`} onToggleMode={ onToggleCyclingMode}/>
                            <RouteOptions visible={!isStarting&& !screenshotRequested} top='65vh' left='26vw' height='35vh' width='48vw'
                                transparent={true} pinned={false} settings={true} screenshot={true}
                                onScreenshot={onScreenshot} onSettings={onSettings}/>           

                            {/* overlays */}
                            {showMap ? <MapOverlay foldId='map' fold={'top-right'}  opacity={1.0} markers = {markers} preview={false} freeRide={false} 
                                minimized = {map?.minimized}
                                top = {0} left={0} height={'30vh'} width={'20vw'}
                                routeData={route.details} position={position} startPos={startPos} endPos={endPos} 
                                /> : null}
                            {upcomingElevation?.show ? <UpcomingElevationOverlay {...sideViewProps} foldId={'slope'} top={0} left={'85vw'} width={'15vw'} height={'20vh'}
                                minimized={upcomingElevation?.minimized} 
                                routeData={route.details} lapMode={lapMode} pctReality={realityFactor}
                                showXAxis={true} showYAxis={true} xScale={xScale} yScale={yScale} line={{color:'white'}} range={slopeRange} minSpanRatio={minSpanRatio}
                                markers = { []}
                                position={position} /> : null}

                            {totalElevation?.show ? <TotalElevationOverlay {...sideViewProps} foldId={'elevation'} transparent={true} opacity={rideView==='map' ? 1 : opacity}   
                                top={egPos.top} left={egPos.left} width={egPos.width} height={egPos.height} 
                                minimized={totalElevation?.minimized} 
                                addPosition={true}
                                routeData={route.details} lapMode={lapMode}
                                showXAxis={false} showYAxis={false} line={{color:'white'}}  pctReality={realityFactor} 
                                position={position}
                                /> : null }

                            {sideViews?.enabled ? 
                                <SideViewOverlay {...sideViewProps} {...svl} foldId='sv-left' hidden={sideViews.hide}
                                useMinimizeProp
                                direction='left'  position={displayPosition}  observer={displayObserver} svInitAllowed={svInitAllowed}
                                minimized={!sideViews?.left} transparent={false} opacity={1}
                                />                            
                            : null}
                            {sideViews?.enabled ? 
                                <SideViewOverlay {...sideViewProps} {...svr} foldId='sv-right'  hidden={sideViews.hide}
                                useMinimizeProp
                                direction='right' position={displayPosition} observer={displayObserver} svInitAllowed={svInitAllowed}
                                minimized={!sideViews?.right} transparent={false} opacity={1}
                                />                            
                            : null}


                            { prevRides?.show?
                                <PrevRides rides={prevRides.list} foldId={'prev-rides'} fold={'top-right'}  persistState={true} transparent={true}  opacity={opacity}   
                                minimized={prevRides.minimized}
                                top={prPos.top} left={prPos.left} width={'25vw'} height={'43vh'} />
                                : null }                                

                            { nearbyRides?.show ?
                                <NearbyRiders observer={nearbyRides?.observer} foldId={'nearby-rides'} fold={'top-right'} persistState={true} transparent={true} opacity={opacity} 
                                minimized={nearbyRides?.minimized}  
                                top={nbPos.top} left={nbPos.left} width={'25vw'} height={'43vh'} />
                                : null } 


                        </RidePageItems>

                    <View/>
                </ErrorBoundary>
            </MainArea>

}