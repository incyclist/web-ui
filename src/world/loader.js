/**
 * Creates the function that returns the bytes of a package file by its path relative to the package root.
 *
 * @param {string} baseUrl root of the package. `http(s)://…/` is read with fetch; `file:///…/` is read with
 *        `readFile` (the browser cannot fetch file URLs)
 * @param {{ readFile?: (path:string)=>Promise<ArrayBuffer|Uint8Array|Buffer> }} [opts]
 */
export const createWorldLoader = (baseUrl, opts = {}) => {
    const base = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/'

    if (base.startsWith('file://')) {
        const root = decodeURIComponent(base.substring('file://'.length).replace(/^\/([A-Za-z]:)/, '$1'))
        return async (path) => {
            if (!opts.readFile)
                throw new Error('file URLs are not supported on this platform')
            const data = await opts.readFile(root + path)
            return toArrayBuffer(data)
        }
    }

    return async (path) => {
        const res = await fetch(base + path)
        if (!res.ok)
            throw new Error(`${res.status} ${base + path}`)
        return res.arrayBuffer()
    }
}

const toArrayBuffer = (data) => {
    if (data instanceof ArrayBuffer)
        return data
    // Node Buffer / Uint8Array: copy the viewed range
    return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
}
