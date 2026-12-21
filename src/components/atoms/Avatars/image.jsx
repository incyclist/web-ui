import React from 'react'
import * as ReactDOMServer from 'react-dom/server'
import { Avatar as MaleAvatar } from './male'
import { CoachAvatar } from './coach'

const urls = new Map()

/**
 * Returns the avatar as an image (data URL).
 *
 * The avatar graphic is a large vector drawing. Drawing it inline for every rider on every update
 * makes the browser spend a long time on drawing and on finding the element under the mouse pointer.
 * As an image it is decoded once per look and then reused.
 */
export const getAvatarUrl = (avatar) => {
    const key = JSON.stringify(avatar??{})
    const cached = urls.get(key)
    if (cached)
        return cached

    const Avatar = avatar?.type==='coach' ? CoachAvatar : MaleAvatar
    let svg = ReactDOMServer.renderToStaticMarkup(<Avatar {...avatar}/>)
    if (!svg.includes('xmlns='))
        svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')

    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    urls.set(key, url)
    return url
}

export const AvatarImage = (avatar) => (
    <img src={getAvatarUrl(avatar)} alt='' draggable={false}
        style={{ width:'100%', height:'100%', objectFit:'contain', pointerEvents:'none' }} />
)

export const avatarIconHtml = (avatar) =>
    `<img src="${getAvatarUrl(avatar)}" alt="" draggable="false" style="width:20px;height:20px;object-fit:contain;pointer-events:none"/>`
