import React, { useEffect, useState } from 'react';
import { Route,Routes, MemoryRouter} from "react-router";
import { useIncyclist, useLocalLink, useRouteHandover } from 'incyclist-services';
import {version} from '../package.json'
import { EventLogger } from 'gd-eventlog';

import {AppLoadingPage,ActivitiesPage,RidePage, PairingPage,RouteListPage,ExitPage,WorkoutsPage} from './pages';
import { UpdateChecker, FirewallUpdateNotice } from './components/modules';
import { MapsApiLoader,MessageBox,MonitorOnlineStatus,MainPage } from './components/molecules';
import { NavigationBridge } from './components/modules';
import { SaveFailureWarning } from './components/modules/SaveFailureWarning';
import { ErrorBoundary } from './components/atoms';
import { useInitAppTheme, usePlatformIntegration } from './hooks';
import NativeUiService from './bindings/native-ui';
import { api, hasFeature, sleep } from './utils';


export const App = ()=> {

    const service = useIncyclist()
    useInitAppTheme()
    const {platform} = usePlatformIntegration()

    const [initialized, setInitialized] = useState(false)
    const [terminating, setTerminating] = useState(false)

    const features = {
        interfaces: '*',
        ble: '*',
        wifi: '*'
    }

    useEffect( ()=> {
        if (initialized)
            return

        if (hasFeature('ui.confirmExit')) {

            const handleAppMessage = async (event) => {
                const {closing,component} = event??{}
                if (component==='app' && closing) {
                    setTerminating(true)
                    await service.onAppExit()
                    api.ui.confirmExit()
                }
            }

            api.ipc.onMessage(handleAppMessage)

        }
        else {
            const handleBeforeUnload = (event) => {

                // Standard way to trigger the confirmation dialog
                event.preventDefault();
                // Legacy support for older browsers
                event.returnValue = ''; 

                const wasTerminating = terminating
                setTimeout( ()=> {
                    NativeUiService.getInstance().quit();
                    window.removeEventListener('beforeunload', handleBeforeUnload);
                }, 5000 )

                setTerminating(true)

                if (!wasTerminating) {
                    service.onAppExit()
                        .then( (ok)=>{
                            if (ok) {
                                window.removeEventListener('beforeunload', handleBeforeUnload);
                            }
                        })            
                }
            };

            window.addEventListener('beforeunload', handleBeforeUnload);

        }

        
        service.onAppLaunch(platform,version,features).then( ()=> {
            // user settings are loaded now: starts Route Sharing if a phone is connected and it is not switched off
            try {
                // init() may be async: a rejection must not become unhandled
                Promise.resolve(useLocalLink().init()).catch( err => {
                    new EventLogger('App').logEvent({ message: 'error', fn: 'localLink.init', error: err?.message })
                })
            }
            catch (err) {
                try { new EventLogger('App').logEvent({ message: 'error', fn: 'localLink.init', error: err?.message }) } catch { /* ignore */ }
            }
            setInitialized(true)
        }) 


    },[service])

    // the user comes back to the app, maybe from Video Studio: look for new routes now
    useEffect( ()=> {
        const onFocus = ()=> { useRouteHandover().check({focus:true}) }
        window.addEventListener('focus', onFocus)
        return ()=> window.removeEventListener('focus', onFocus)
    },[])

    if (!initialized) {
        return <AppLoadingPage/>
    }
    if (terminating) {
        return <MainPage>
            <MessageBox noYes noNo title='Incyclist' text='Disconnecting ...' center />
        </MainPage>
    }

    return (
        <ErrorBoundary debug>
            <MonitorOnlineStatus loading={<AppLoadingPage/>}> 
                <MapsApiLoader/>
                <UpdateChecker/>
                <FirewallUpdateNotice/>
                <MemoryRouter>
                    <NavigationBridge/>
                    <SaveFailureWarning/>
                    <Routes>

                        <Route path="/rideDeviceOK" element={<RidePage rideOnly={true} />} />
                        <Route path="/rideSimulate" element={<RidePage rideOnly={true} simulate={true} />}/>
                        <Route path="/rideOK" element={<RidePage rideOnly={true} routeSelected={true} />}/>
                        <Route path="/rideSkipped" element={<RidePage rideOnly={true} gearSkipped={true} />}/>
                        <Route path="/pairingStart" element={<PairingPage  mode='start'/>} />
                        <Route path="/devices" element={<PairingPage/>} />
                        <Route path="/routes" element={<RouteListPage/>} />
                        <Route path="/search" element={<RouteListPage  />} />
                        <Route path="/workouts" element={<WorkoutsPage  />} />
                        <Route path="/activities" element={<ActivitiesPage  />} />
                        <Route path="/start" element={<PairingPage  />} />
                        <Route path="/exit" element= {<ExitPage  />} />
                        <Route path="/" element={<PairingPage  />} >
                        
                        </Route>
                    </Routes>
                </MemoryRouter>            
            </MonitorOnlineStatus>
        </ErrorBoundary>
    
    )

}
