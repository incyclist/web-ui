import { probeGpuName, wantsAntialias } from './gpuProbe'

describe('wantsAntialias', () => {
    test('old integrated GPU: no multisampling', () => {
        expect(wantsAntialias('ANGLE (Intel, Intel(R) HD Graphics Family (0x00000A16) Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(false)
    })
    test('software rendering: no multisampling', () => {
        expect(wantsAntialias('Google SwiftShader')).toBe(false)
    })
    test('discrete GPU: multisampling', () => {
        expect(wantsAntialias('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(true)
    })
    test('adapter that cannot be read: multisampling', () => {
        expect(wantsAntialias(undefined)).toBe(true)
    })
})

describe('probeGpuName', () => {
    test('no WebGL2 (as in the test environment): undefined, no exception', () => {
        expect(probeGpuName()).toBeUndefined()
    })
})
