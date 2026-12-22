#!/usr/bin/env node
// Copies the virtual routes of a worlds folder into the routes DB of the app (for local testing).
//
//   node install-worlds.mjs --virtual /mnt/ops/virtual --worlds /mnt/ops/worlds --app ~/.config/Incyclist [--base http://localhost:8099/] [--dry-run]
//
// - details (<id>.json) go to <app>/routes/<id>.json, descriptions (routes.json) are merged into <app>/routes/db.json
// - the placeholder http://WORLD-SERVER/ is replaced by --base (default: file:// URL of the worlds folder)
// - db.json is saved as db.json.bak first. Close the app before running it.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { pathToFileURL } from 'node:url'

const args = process.argv.slice(2)
const opt = (name, dflt) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : dflt }
const dry = args.includes('--dry-run')

const virtual = opt('virtual', '/mnt/ops/virtual')
const worlds = opt('worlds', '/mnt/ops/worlds')
const app = opt('app', path.join(os.homedir(), '.config', 'Incyclist')).replace(/^~/, os.homedir())
const base = (opt('base') ?? pathToFileURL(worlds).href).replace(/\/?$/, '/')

const PLACEHOLDER = 'http://WORLD-SERVER/'
const rewrite = (text) => text.split(PLACEHOLDER).join(base)

const routesDir = path.join(app, 'routes')
const dbFile = path.join(routesDir, 'db.json')
if (!fs.existsSync(dbFile)) {
    console.error(`no routes DB at ${dbFile}`)
    process.exit(1)
}

const entries = JSON.parse(rewrite(fs.readFileSync(path.join(virtual, 'routes.json'), 'utf8')))
const db = JSON.parse(fs.readFileSync(dbFile, 'utf8'))

for (const entry of entries) {
    const detailsFile = path.join(virtual, `${entry.id}.json`)
    const details = JSON.parse(rewrite(fs.readFileSync(detailsFile, 'utf8')))

    // the package must exist where the URL says
    const packageDir = details.world.baseUrl.startsWith('file://')
        ? new URL(details.world.baseUrl).pathname
        : path.join(worlds, entry.id, `b${details.world.build}`) + '/'
    const present = fs.existsSync(path.join(packageDir, 'world.json'))

    const pos = db.findIndex(r => r.id === entry.id)
    const prev = pos >= 0 ? db[pos] : {}
    const description = { ...entry, tsImported: prev.tsImported ?? Date.now(), tsLastChange: Date.now() }
    if (pos >= 0) db[pos] = { ...prev, ...description }
    else db.push(description)

    console.log(`${pos >= 0 ? 'update' : 'add   '} ${entry.id} ${entry.title} (build ${details.world.build}) ${present ? '' : ' !! package not found at ' + packageDir}`)
    if (!dry)
        fs.writeFileSync(path.join(routesDir, `${entry.id}.json`), JSON.stringify(details))
}

if (!dry) {
    fs.copyFileSync(dbFile, dbFile + '.bak')
    fs.writeFileSync(dbFile, JSON.stringify(db))
    console.log(`written ${dbFile} (backup: db.json.bak)`)
}
else console.log('dry run, nothing written')
