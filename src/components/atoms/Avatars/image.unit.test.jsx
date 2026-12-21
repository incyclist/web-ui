import { describe, test, expect } from 'vitest'
import { getAvatarUrl, avatarIconHtml } from './image'

const decode = (url) => decodeURIComponent(url.split(',').slice(1).join(','))

describe('getAvatarUrl', () => {

    test('returns the same url for the same avatar', () => {
        expect(getAvatarUrl({ shirt:'#ff0000' })).toBe(getAvatarUrl({ shirt:'#ff0000' }))
    })

    test('returns different urls for different avatars', () => {
        expect(getAvatarUrl({ shirt:'#ff0000' })).not.toBe(getAvatarUrl({ shirt:'#00ff00' }))
        expect(getAvatarUrl({ shirt:'#ff0000' })).not.toBe(getAvatarUrl({ shirt:'#ff0000', type:'coach' }))
    })

    test('creates a stand-alone svg image', () => {
        const svg = decode(getAvatarUrl({ shirt:'#123456' }))
        expect(getAvatarUrl({ shirt:'#123456' })).toMatch(/^data:image\/svg\+xml/)
        expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"')
        expect(svg).toContain('#123456')
    })

    test('handles a missing avatar', () => {
        expect(getAvatarUrl(undefined)).toBe(getAvatarUrl({}))
    })

    test('the marker icon contains the image', () => {
        expect(avatarIconHtml({ shirt:'#ff0000' })).toContain(getAvatarUrl({ shirt:'#ff0000' }))
    })
})
