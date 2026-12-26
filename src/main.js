import { Simulation } from './simulation.js'
import { View } from './view.js'
import { UI, $ } from './ui.js'
import { load, save } from './storage.js'
import { crest } from './icons.js'
async function main() {
  $('boot').innerHTML = crest + 'Hometown<small>Opening the town…</small>'
  let s = null
  try {
    s = await load(localStorage.getItem('hometown-slot') || 'town1')
  } catch {}
  const t = new Simulation(s),
    v = new View()
  await v.start($('world'), t)
  let ui = new UI(t, v)
  if (t.me) v.track(t.me)
  ui.project()
  $('boot').remove()
  let previous = performance.now(),
    last = 0,
    elapsed = 0
  function loop(at) {
    let delta = Math.max(0, (at - previous) / 1000)
    previous = at
    let dt = Math.max(0, Math.min(delta, 0.125))
    if (!document.hidden && !ui.busy) {
      if (ui.running) {
        v.control(dt)
        t.tick(Math.min(delta, 1) * ui.speed)
      }
      if (v.follow && !v.follow.alive) {
        if (t.me) v.track(t.me)
        else v.home()
      }
      v.render(dt, !ui.running)
      ui.project()
      if (at - last > 480) {
        ui.hud()
        last = at
      }
      if (t.s.o.quality === 'Auto' && ++v.frames >= 46) {
        let fps = 46 / Math.max(0.01, elapsed),
          next = fps < 24 ? Math.max(0.63, v.scale - 0.12) : fps > 47 ? Math.min(1, v.scale + 0.07) : v.scale
        if (next !== v.scale) {
          v.scale = next
          v.resize()
        }
        v.frames = 0
        elapsed = 0
      }
      elapsed += delta
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  let failed = false
  const autosave = async () => {
    if (!ui.busy && !ui.restarting)
      try {
        await save(t.s)
      } catch {
        if (!failed) ui.toast('Local saving is unavailable. Use Export under Saved towns.')
        failed = true
      }
  }
  setInterval(autosave, 30000)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) autosave()
  })
  window.addEventListener('pagehide', autosave)
  if (location.hash === '#test') Object.assign(window, { v, t, ui })
}
main().catch((e) => {
  console.error(e)
  let boot = $('boot')
  if (!boot) return
  boot.innerHTML = crest + 'Hometown<small></small><button class="primary">Try WebGL 2</button>'
  boot.querySelector('small').textContent = 'The town could not open. ' + e.message
  boot.querySelector('button').onclick = () => {
    try {
      localStorage.setItem('hometown-gl', '1')
    } catch {}
    location.reload()
  }
})
