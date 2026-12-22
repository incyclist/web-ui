import { describe, test, expect } from 'vitest'
import { normalize, glbImageUris } from './chunkStore'

const glb = (json) => {
    const bytes = new TextEncoder().encode(JSON.stringify(json))
    const buf = new ArrayBuffer(20 + bytes.length)
    new DataView(buf).setUint32(12, bytes.length, true)
    new Uint8Array(buf, 20).set(bytes)
    return buf
}

describe('chunkStore helpers', () => {
    test('normalize resolves relative segments', () => {
        expect(normalize('chunks/high/near/../../../textures/a.jpg')).toBe('textures/a.jpg')
        expect(normalize('./a//b')).toBe('a/b')
    })

    test('glbImageUris returns external images only', () => {
        expect(glbImageUris(glb({ images: [{ uri: '../t/a.jpg' }, { uri: 'data:image/png;base64,xx' }, {}] }))).toEqual(['../t/a.jpg'])
        expect(glbImageUris(glb({}))).toEqual([])
    })
})
