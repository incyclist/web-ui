import React from 'react';
import styled from 'styled-components';
import {EventLogger} from 'gd-eventlog'
import { getCoachesService, MAPS_KEY_HELP_URL, MAPS_KEY_TEXTS, useGoogleMaps, useRideDisplay, useRideSettingsDisplay, useRouteList, useUserSettings } from 'incyclist-services';

import { AppThemeProvider } from '../../../../theme';
import { EditNumber,Button, Row, CheckBox, EditText, Column,Text, LinkButton, SingleSelect} from '../../../atoms';
import { DynamicCoachList,DynamicCoachEdit } from '../../Coaches';
import { RIDE_MODES, RIDEVIEW } from './consts';
import { isValidGoogleMapsKeyFormat, maskGoogleMapsKey } from './validations';
import { MapsApiKeyInfo } from './MapsApiKeyInfo';

export const ContentArea = styled.div`
    position:relative;
    width: calc(100% - 2vw);
    // height: calc(100% - 2vh);
    text-align: left;
    margin:auto;
    display: flex;
    flex-direction:column;
    padding-left: 1vw;
    padding-right: 1vw;
    padding-top: 1vh;
    padding-bottom: 1vh;
    padding:1vw;
    top:0;
    left:0;
    background: ${props => props.theme?.dialogContent?.background || 'white'};
    color: ${props => props.theme?.dialogContent?.text };
`;




// secondary text below a control: smaller and muted, so that it does not compete with the controls
const Hint = styled.div`
    font-size: 1.5vh;
    line-height: 2.2vh;
    opacity: 0.8;
    margin-top: 0.4vh;
    margin-bottom: 1.2vh;
`

// The indent has to be measured in the font of the label column (15ch), not in the smaller font of
// the hint, so it is applied by a wrapper that still has the label's font
const HintIndent = styled.div`
    padding-left: calc(15ch + 0.4vw);
`

export const Header = styled.h2`
    font-size: 2vh;
`

export const Radio = props => (
    <input type="radio" {...props} />
)

export const Input = styled.input`
    height: 1.5vh;
`

export class RideSettings extends React.Component {

    constructor(props) {
        super(props);
        
        this.logger = props.logger || new EventLogger('RideOptions','RidePage');
        this.settings = useUserSettings()
        this.ride = useRideDisplay()
        this.routes = useRouteList()
        this.rideSettings = useRideSettingsDisplay()
        this.googleMaps = useGoogleMaps()

        this.state =  this.getPreferences();
        this.state.showCoachEditDialog = false;
        this.state.coachEditDialogProps = {}
    }

    getPreferences() {

        const preferences = {
            rideView: this.settings.getValue('preferences.rideView', RIDEVIEW.DEFAULT),
            videoSound: this.settings.getValue('preferences.video.sound', false)===true,
            reality: this.routes.getStartSettings()?.realityFactor ?? this.props.reality ?? 100,
            renderKey: Date.now(),
            mapsApiKey: this.settings.getValue('GOOGLE_MAPS_API_KEY',undefined)
        }
        
        return preferences;
    }

    updateSettings() {
        const {onSettingsChanged} = this.props;
        if ( onSettingsChanged && typeof(onSettingsChanged) === 'function') {
            onSettingsChanged('route',this.state);
        }
    }

    onRideViewSelected(value) {
        this.logger.logEvent( {message: 'radio clicked',radio:'Ride view preference',value, eventSource:'user'})

        this.settings.set('preferences.rideView',value)
        this.setState({rideView:value},()=>{
            this.updateSettings();
        })

    }

    onWorldQualityChanged(value) {
        this.logger.logEvent( {message: 'select changed',select:'3D world quality',value, eventSource:'user'})

        this.rideSettings.setWorldQuality(value)
        this.setState({renderKey:Date.now()})
    }

    onVideoSoundChanged(enabled) {
        this.settings.set('preferences.video.sound',enabled)
        this.setState({videoSound:enabled},()=>{
            this.updateSettings();
        })
    }

    onChangeRealityFactor(value) {
        const startSettings = this.routes.getStartSettings();
        if (startSettings) {
            startSettings.realityFactor = value;
        }
        this.setState({reality:value},()=>{
            this.updateSettings();
        })

    }


    onAddCoachClick() {
        this.showCoachEditDialog()
    }

    onListUpdated(coach) {
        
        this.onCoachEditDone()
        return;
    }

    onEditCoach(coach) {
        if (!this.props.onCoachesChanged) 
            return;

        const {coaches=[]} = this.props;

        let idx;
        if ( coach.idx!==undefined && coach.idx!==null)
            idx = coach.idx
        else {
            idx = coaches.findIndex( (c) => c.name===coach.name && c.power===coach.power && c.speed===coach.speed && c.routeDistance===coach.routeDistance)            
        }
        this.showCoachEditDialog( coach,idx)
    
    }

    showCoachEditDialog( coach,index) {
        const coachEditDialogProps= { 
            ...coach, 
            onCancel:()=>{this.hideCachEditDialog()},
            onOK: (c) => {this.onCoachEditDone(c)}
        }
        this.setState( {showCoachEditDialog:true,coachEditDialogProps })

    }
    hideCachEditDialog() {
        this.setState( {showCoachEditDialog:false})
    }

    onCoachEditDone( coach) {
        const service = getCoachesService()
        this.setState({renderKey:Date.now(),showCoachEditDialog:false})
        

        const coaches = service.getCoaches()||[]
        const result = [...coaches]

        if (this.props?.onCoachesChanged)
            this.props.onCoachesChanged(result)
    }

    onMapsApiKeyChanged( key) {
        const mapsApiKey = key.trim()

        this.settings.set('GOOGLE_MAPS_API_KEY',mapsApiKey)

        this.setState( {mapsApiKey})
    }
    
    render() {
        const {reality,videoSound,mapsApiKey} = this.state;
        const coachSupported = true;
        const {rideMode: legacyRideMode,isRide,focusMapsKey,onRideViewHelp} = this.props;

        // services decide which views are selectable (e.g. not in a simulated ride) and why
        const {rideView, rideViewOptions, rideViewHelp, worldQuality} = this.rideSettings.getDisplayProps()
        const mapsKeyPendingRestart = this.googleMaps.isPersonalApiKeyPendingRestart()
        const rideMode = this.ride.getRideType();

        const hasElevation  =  (rideMode==='GPX' || rideMode==='World' || rideMode==='Video' || /* legacy ...*/legacyRideMode===RIDE_MODES.FOLLOW_ROUTE || legacyRideMode===RIDE_MODES.VIDEO )


        const isVideo = rideMode==='Video' || legacyRideMode===RIDE_MODES.VIDEO

        const props = {isRide,legacyRideMode,rideMode, rideView, rideViewOptions, rideViewHelp, worldQuality, hasElevation, reality, coachSupported, isVideo, videoSound,mapsApiKey,
            mapsKeyPendingRestart, focusMapsKey }
        return <RideSettingsView {...props} 
            showCoachEditDialog= {this.state.showCoachEditDialog}
            coachEditDialogProps= {this.state.coachEditDialogProps??{}}
            onRideViewSelected={this.onRideViewSelected.bind(this)}
            onChangeRealityFactor={this.onChangeRealityFactor.bind(this)}
            onVideoSoundChanged={this.onVideoSoundChanged.bind(this)}
            onWorldQualityChanged={this.onWorldQualityChanged.bind(this)}
            onCoachEditDone = {this.onCoachEditDone.bind(this)}
            onMapsApiKeyChanged= {this.onMapsApiKeyChanged.bind(this)}
            onRideViewHelp={onRideViewHelp}
            onAddCoach = {this.onAddCoachClick.bind(this)}
            />

    }
}

const SIMULATION_MESSAGE = "Street View and Satellite View aren't available in simulated rides."
const MAPS_KEY_PURPOSE = 'Optional. Lets you use Street View and Satellite View in simulated rides.'

const validateMapsApiKey = (key) =>{
    if (!key)
        return

    const trimmed = key.trim()
    if (trimmed.length===0)
        return

    const isvalid = isValidGoogleMapsKeyFormat(key)
    if (!isvalid) {
        return "Invalid format, please check "
    }
}

export const RideSettingsView = ( props)=> {


    const {legacyRideMode, rideMode, rideView, hasElevation, reality=100, coachSupported,showCoachEditDialog,coachEditDialogProps,
        isRide=false,isVideo, videoSound=false,
        mapsApiKey, onMapsApiKeyChanged, mapsKeyPendingRestart=false, focusMapsKey=false,
        rideViewOptions, rideViewHelp, onRideViewHelp, worldQuality, onWorldQualityChanged,
        onRideViewSelected,onChangeRealityFactor,onVideoSoundChanged,onCoachEditDone,onAddCoach
    } = props

    // services mark options that are disabled for the running ride; in a restricted (simulated) ride
    // the key is the way out, so the field is offered there as well
    const isDisabled = (view) => rideViewOptions?.get(view)?.disabled === true
    const labelStyle = (view) => isDisabled(view) ? {opacity:0.5} : undefined
    const showMapsKey = !isRide || rideViewHelp !== undefined

    const showMapsHeader = !isRide || 
        (rideMode===undefined && (legacyRideMode===undefined|| legacyRideMode!==RIDE_MODES.VIDEO))
            || (rideMode==='Free-Ride' || rideMode==='GPX')



        return (
            <AppThemeProvider>
            <ContentArea>    

                { showMapsHeader  ? 
                    <Row> 
                        <Header>Maps</Header> 
                    </Row>
                : null }
    


                { (rideMode===undefined && (legacyRideMode===undefined|| legacyRideMode!==RIDE_MODES.VIDEO))
                   || (rideMode==='Free-Ride' || rideMode==='GPX')
                   || !isRide  ? 
                <Row>
                    <Column width="15ch">
                    <Text>View Preference</Text>
                    </Column>
                    <Column>
                    <div>
                        <Radio 
                            id='ride-view-sv'
                            checked= { rideView===RIDEVIEW.STREETVIEW}
                            disabled={ isDisabled(RIDEVIEW.STREETVIEW) }
                            name='streetview' 
                            value={RIDEVIEW.STREETVIEW} onChange={ (event) => onRideViewSelected( event.target.value)}
                        />
                        <label htmlFor='ride-view-sv' style={labelStyle(RIDEVIEW.STREETVIEW)}>Street View</label>
                        <Radio 
                            id='ride-view-sat'
                            checked= { rideView===RIDEVIEW.SATTELITE}
                            disabled={ isDisabled(RIDEVIEW.SATTELITE) }
                            name='satelite' 
                            value={RIDEVIEW.SATTELITE} onChange={ (event) => onRideViewSelected( event.target.value)}
                        />
                        <label htmlFor='ride-view-sat' style={labelStyle(RIDEVIEW.SATTELITE)}>Satellite View</label>
                        <Radio 
                            id='ride-view-map'
                            checked= { rideView===RIDEVIEW.MAP}
                            name='satelite' 
                            value={RIDEVIEW.MAP} onChange={ (event) => onRideViewSelected( event.target.value)}
                        />
                        <label htmlFor='ride-view-map'>Map</label>
                    </div>
                    {rideViewHelp ? 
                        <Hint>
                            {SIMULATION_MESSAGE}{' '}
                            <LinkButton label={rideViewHelp.label} onClick={onRideViewHelp} />
                        </Hint> : null}
                    </Column>
                </Row> : null 
                }
                { showMapsKey  ? 
                    <>
                    <Row> 
                        <EditText label='Maps API Key'  labelPosition='before' labelWidth='15ch' maxLength={39}
                            validate={validateMapsApiKey} value={mapsApiKey} noLog onValueChange={onMapsApiKeyChanged}
                            autoFocus={focusMapsKey} mask={maskGoogleMapsKey} />
                        <MapsApiKeyInfo />
                    </Row>
                    <HintIndent>
                        <Hint>
                            {MAPS_KEY_PURPOSE}{' '}
                            <LinkButton label={MAPS_KEY_TEXTS.helpLabel} external url={MAPS_KEY_HELP_URL} />
                        </Hint>
                        {mapsKeyPendingRestart ? 
                            <Hint style={{color:'#2e9e44', fontWeight:'bold', opacity:1}}>{MAPS_KEY_TEXTS.pendingRestart}</Hint> : null}
                    </HintIndent>
                    </>
                    : null }

                { worldQuality ?
                    <>
                        <Row>
                            <Header>3D Worlds</Header>
                        </Row>
                        <SingleSelect label='Quality' labelPosition='before' labelWidth='15ch' selected={worldQuality.value}
                            options={worldQuality.options.map(o => o.value)}
                            optionLabels={Object.fromEntries(worldQuality.options.map(o => [o.value, o.label]))}
                            onValueChange={onWorldQualityChanged} />
                        <HintIndent>
                            <Hint>Applies to the next ride. Automatic picks what suits this computer.</Hint>
                        </HintIndent>
                    </>
                    : null }

                { hasElevation  ? 
                    <>
                        <Row> 
                            <Header>Current Ride Preferences</Header> 
                        </Row>
                            <EditNumber label='Reality Factor' labelPosition='before' labelWidth='15ch' unit='%'
                                    value={reality} min={0} max={100} digits={0}
                                    onValueChange={ onChangeRealityFactor} />
                        </>                            
                    : null }

                { !isRide|| (isRide&&isVideo) ? 
                    <>
                        <Row> 
                            <Header>Video</Header> 
                        </Row>
                        <CheckBox label='Play video sound' value={videoSound} onValueChange={onVideoSoundChanged} />
                    </>
                    : null }

    
                { coachSupported ? <div> <Header>Coach(es)</Header> </div>: null}
                { coachSupported ? 
                    <div style={{width:'50vw' }}> 
                        <DynamicCoachList  onUpdate={onCoachEditDone} /> 
                        <Button size='small' fontSize='1.6vh' height='3.2vh' onClick={onAddCoach}>Add Coach</Button>
                    </div>
                    : 
                    null
                }
                {showCoachEditDialog ? <DynamicCoachEdit {...coachEditDialogProps}/>:null}
                
            </ContentArea>
            </AppThemeProvider>
        )

}
