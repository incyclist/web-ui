import { describe, test, expect } from 'vitest'
import { AvatarIcon } from './MapOverlay'

describe('AvatarIcon', () => {

    test('returns the same icon for the same avatar', () => {
        expect(AvatarIcon({ shirt:'#ff0000' })).toBe(AvatarIcon({ shirt:'#ff0000' }))
    })

    test('returns different icons for different avatars', () => {
        expect(AvatarIcon({ shirt:'#ff0000' })).not.toBe(AvatarIcon({ shirt:'#00ff00' }))
        expect(AvatarIcon({ shirt:'#ff0000' })).not.toBe(AvatarIcon({ shirt:'#ff0000', type:'coach' }))
    })

    test('handles a marker without avatar', () => {
        expect(AvatarIcon(undefined)).toBe(AvatarIcon({}))
    })

    test('renders the avatar into the icon', () => {
        expect(AvatarIcon({ shirt:'#123456' }).options.html).toContain('#123456')
    })
})
