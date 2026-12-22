import { describe, test, expect, vi } from 'vitest'
import { normalize, glbImageUris, ChunkStore } from './chunkStore'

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

describe('ChunkStore textures', () => {
    const make = () => {
        globalThis.URL.createObjectURL = vi.fn(() => 'blob:x')
        globalThis.URL.revokeObjectURL = vi.fn()
        return new ChunkStore({ load: async () => new ArrayBuffer(4), group: { add: vi.fn(), remove: vi.fn() } })
    }

    test('a texture is shared by chunks and disposed with the last one', async () => {
        const store = make()
        const dispose = vi.fn()
        store.retain('textures/a.jpg')
        store.retain('textures/a.jpg')
        await store.textures.get('textures/a.jpg').file
        store.textures.get('textures/a.jpg').texture = Promise.resolve({ dispose })

        store.release(['textures/a.jpg'])
        await Promise.resolve()
        expect(dispose).not.toHaveBeenCalled()
        store.release(['textures/a.jpg'])
        await Promise.resolve()
        expect(dispose).toHaveBeenCalledTimes(1)
        expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1)
        expect(store.textures.size).toBe(0)
    })

    test('chunks with ranges are shown only inside them', () => {
        const store = make()
        const a = { visible: false }, b = { visible: true }
        store.chunks.set('r', { object: a, ranges: [[100, 200], [900, 1000]] })
        store.chunks.set('n', { object: b })
        store.showAt(150)
        expect(a.visible).toBe(true)
        store.showAt(500)
        expect(a.visible).toBe(false)
        store.showAt(950)
        expect(a.visible).toBe(true)
        expect(b.visible).toBe(true)
    })
})
