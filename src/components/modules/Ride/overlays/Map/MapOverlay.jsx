import React from 'react';
import styled from 'styled-components';
import {Marker} from 'react-leaflet';
import L from 'leaflet'
import { getPointAtDistance, useAvatars, useUserSettings } from 'incyclist-services';
import { ErrorBoundary, avatarIconHtml } from '../../../../atoms';
import {FreeMap} from '../../../../molecules/Maps';
import { EventLogger } from 'gd-eventlog';

const getPosition = (latLng) => {            
    return [latLng.lat, latLng.lng]            
}

// The avatar is a large SVG. Creating a new icon makes Leaflet replace the marker's DOM on every
// update, so the icon is created once per look and reused - an update then only moves the marker
const iconCache = new Map()

export const AvatarIcon = (props) => {
    const key = JSON.stringify(props??{})
    const cached = iconCache.get(key)
    if (cached)
        return cached

    const icon = L.divIcon({
        html: avatarIconHtml(props),
        className: "avatar",
        iconSize: [20, 20],
        iconAnchor: [10, 10],
    });
    iconCache.set(key, icon)
    return icon
}

const Markers = ({markers}) =>{
    if (!markers?.length)
        return null;

    return markers.map( (marker,idx) => 
        <Marker
            icon = {AvatarIcon({...marker.avatar})}
            key = {idx}
            draggable={false}
            position={ getPosition(marker)} 
        /> )

}


const DetailedMapArea = styled.div`
    width: 100%;
    height: 100%;
    padding: 0;
    margin: 0;
    z-index:  ${props => props.zIndex };
    box-shadow: 0 4px 6px -4px #333;
    background: rgba(0,0,0);
    border: rgb(229, 229, 229) 1px solid;
`;

export class MapOverlay extends React.Component {

    constructor(props) {
        super(props)
        this.logger = new EventLogger('MapOverlay')

        this.isLegacy = false
        this.prevCenter;
        this.savedZoom = this.loadZoom()
        this.onZoomChanged = this.saveZoom.bind(this)
    }

    loadZoom() {
        const {zoomSettingsKey} = this.props
        if (!zoomSettingsKey)
            return undefined

        try {
            const zoom = Number(useUserSettings().get(zoomSettingsKey, null))
            return zoom>0 ? zoom : undefined
        }
        catch(err) {
            this.logger.logEvent( {message:'error',fn:'loadZoom',error:err.message, stack:err.stack})
            return undefined
        }
    }

    saveZoom(zoom) {
        const {zoomSettingsKey} = this.props
        if (!zoomSettingsKey || !(zoom>0) || zoom===this.savedZoom)
            return

        try {
            this.savedZoom = zoom
            useUserSettings().set(zoomSettingsKey, zoom)
            this.logger.logEvent( {message:'map zoom changed', zoom, eventSource:'user'})
        }
        catch(err) {
            this.logger.logEvent( {message:'error',fn:'saveZoom',error:err.message, stack:err.stack})
        }
    }
   


    getMarkers() {
        try {
            const {markers=[],position,routeData }= this.props;
            const avatars = useAvatars()
            
            if (markers?.length) {
                markers.forEach( m => {
                    if (!m?.lat && !m?.lng && m?.distance) {
                        const point = getPointAtDistance(routeData,m.distance,true)
                        m.lat = point.lat;
                        m.lng = point.lng
                    }
                })
    
            }

        
        
            const mapMarkers = []
            if (position?.lat && position?.lng) {
                mapMarkers.push( { lat:position.lat, lng:position.lng, avatar: avatars.get('current')})
            }

            const otherRides = markers?.filter( m => m.lat && m.lng)??[]
            if (otherRides?.length)
                mapMarkers.push( ...otherRides)
            return mapMarkers
    
        }
        catch(err) {
            this.logger.logEvent( {message:'error',fn:'getMarkers',error:err.messagem, stack:err.stack})

            return []
        }
    }
    


    render() {
        try {
            if (this.state?.error)
                return null;


            const {routeData,options,preview, startPos,endPos,position,viewport,bounds,onViewportChange }= this.props;
            const useSavedZoom = this.savedZoom!==undefined && !viewport
            const viewportOverwrite = this.isLegacy || useSavedZoom ? true : this.props.viewportOverwrite


            let center = this.props.center ?? position ?? this.prevCenter
            
            if (!this.props.center && preview) {
            
                const path = routeData.points??routeData.decoded
                center = path[path.length-1];
            }
            this.prevCenter = center
        

            return (

                <DetailedMapArea className='map'>
                    <ErrorBoundary hideOnError>
                        <FreeMap 
                            viewport={useSavedZoom ? {zoom:this.savedZoom} : viewport}
                            onZoomChanged={this.onZoomChanged}
                            bounds={bounds}
                            viewportOverwrite = {viewportOverwrite}
                            routeData={routeData}
                            options={options}
                            startPos={startPos}
                            endPos={endPos}
                            center= {center}
                            onViewportChanged={onViewportChange}
                            
                        >
                            <Markers markers={this.getMarkers()}/>

                        </FreeMap>
                    </ErrorBoundary>
                </DetailedMapArea>
                
    
            )
        }
        catch(err) {
            this.logger.logEvent( {message:'error in component',error:err.messagem, stack:err.stack})
            return null
        }
    }
}

