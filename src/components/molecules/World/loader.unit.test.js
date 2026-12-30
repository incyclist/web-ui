import { describe, test, expect, vi } from 'vitest'
import { createWorldLoader } from './loader'
import { normalize } from './chunkStore'

describe('createWorldLoader', () => {
    test('file URL: reads through readFile, with the path appended to the folder', async () => {
        const readFile = vi.fn().mockResolvedValue(Buffer.from([1, 2, 3]))
        const load = createWorldLoader('file:///data/w/abc/b1', { readFile })
        const buf = await load('chunks/high/near/n000.glb')
        expect(readFile).toHaveBeenCalledWith('/data/w/abc/b1/chunks/high/near/n000.glb')
        expect(new Uint8Array(buf)).toEqual(new Uint8Array([1, 2, 3]))
    })

    test('file URL: windows drive and escaped characters', async () => {
        const readFile = vi.fn().mockResolvedValue(new Uint8Array([1]))
        await createWorldLoader('file:///C:/My%20Worlds/a/', { readFile })('world.json')
        expect(readFile).toHaveBeenCalledWith('C:/My Worlds/a/world.json')
    })

    test('file URL without readFile fails', async () => {
        await expect(createWorldLoader('file:///x/')('world.json')).rejects.toThrow()
    })

    test('http URL: uses fetch and fails on a bad status', async () => {
        global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 404 })
        await expect(createWorldLoader('http://h/w/')('world.json')).rejects.toThrow('404')
    })

    test('the build goes into the address of streamed files only', async () => {
        global.fetch = vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) })
        await createWorldLoader('https://h/w/')('chunks/a.glb', 41)
        expect(global.fetch).toHaveBeenCalledWith('https://h/w/chunks/a.glb?b=41')

        const readFile = vi.fn().mockResolvedValue(new Uint8Array([1]))
        await createWorldLoader('file:///w/', { readFile })('chunks/a.glb', 41)
        expect(readFile).toHaveBeenCalledWith('/w/chunks/a.glb')
    })
})

describe('normalize', () => {
    test('resolves relative texture paths', () => {
        expect(normalize('chunks/high/near/../../../textures/a.jpg')).toBe('textures/a.jpg')
    })
})
