// Standalone page for testing the world renderer without the app: /world-dev.html?base=http://localhost:8099/<id>/b1/&tier=high
import { createWorldView, createWorldLoader } from '../index'

const q = new URLSearchParams(location.search)
const $ = (id) => document.getElementById(id)
$('base').value = q.get('base') ?? ''
$('tier').value = q.get('tier') ?? 'high'

let view
const go = () => {
    view?.dispose()
    const canvas = $('c').cloneNode(false)
    $('c').replaceWith(canvas)
    canvas.id = 'c'
    view = createWorldView(canvas, { load: createWorldLoader($('base').value), tier: $('tier').value })
    window.__view = view
    window.__events = []
    for (const e of ['ready', 'waiting', 'loading', 'error', 'stats', 'chunk'])
        view.on(e, (p) => window.__events.push({ e, p }))
    view.on('playback', (p) => { $('info').textContent = `s=${p.routeDistance.toFixed(1)} m  v=${p.speed.toFixed(1)}` })
    view.on('ready', () => { view.setSpeed(Number($('speed').value)); $('info').textContent = 'ready' })
    view.on('error', (e) => { $('info').textContent = `ERROR ${e.code}: ${e.message}` })
    view.resize(canvas.clientWidth, canvas.clientHeight)
    window.onresize = () => view.resize(canvas.clientWidth, canvas.clientHeight)
}
$('go').onclick = go
$('speed').oninput = () => { $('sv').textContent = $('speed').value; view?.setSpeed(Number($('speed').value)) }
let paused = false
$('pause').onclick = () => { paused = !paused; view?.setPaused(paused) }
if ($('base').value) go()
