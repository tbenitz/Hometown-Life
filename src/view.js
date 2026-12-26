import * as T from 'three'
import { WebGPURenderer } from 'three/webgpu'
import { Actors } from './actors.js'
import { City } from './city.js'
import { skyMap, paint, color, random, tau } from './art.js'
import { clamp, grid, DAY, date } from './catalog.js'
import { nextLight } from './town.js'
const tmp = new T.Vector3(),
  mix = (a, b, f) => a + (b - a) * f
export class View {
  async start(canvas, t) {
    this.canvas = canvas
    this.t = t
    let renderer
    try {
      if (navigator.gpu && !localStorage.getItem('hometown-gl') && (await navigator.gpu.requestAdapter())) {
        renderer = new WebGPURenderer({ canvas, antialias: true })
        await renderer.init()
      }
    } catch (e) {
      console.warn('GPU initialization', e)
      renderer = null
    }
    if (!renderer)
      renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.r = renderer
    this.backend = renderer.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL 2'
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    renderer.toneMapping = T.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.03
    this.scale = 1
    this.frames = 0
    this.scene = new T.Scene()
    this.cam = new T.PerspectiveCamera(55, 1, 0.13, 1880)
    this.resize()
    const sky = new T.Mesh(
      new T.SphereGeometry(1420, 48, 28),
      new T.MeshBasicMaterial({
        map: skyMap(),
        side: T.BackSide,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    )
    this.scene.add(sky)
    this.sky = sky
    this.scene.fog = new T.FogExp2(0xc7deee, 0.003)
    this.skyLight = new T.HemisphereLight(0xfff6f2, 0xe0c9b5, 1.65)
    this.scene.add(this.skyLight)
    let sun = (this.sun = new T.DirectionalLight(0xffe3b5, 2.8))
    this.scene.add(sun, sun.target)
    sun.castShadow = true
    sun.shadow.mapSize.set(1536, 1536)
    sun.shadow.normalBias = 0.046
    sun.shadow.bias = -0.00019
    Object.assign(sun.shadow.camera, { near: 4, far: 490, left: -94, right: 94, top: 94, bottom: -94 })
    sun.shadow.camera.updateProjectionMatrix()
    this.city = new City(this.scene, t)
    this.actors = new Actors(this.scene, t)
    this.wet = new T.BufferGeometry()
    const a = new Float32Array(2200 * 3)
    for (let j = 0; j < a.length; j++) a[j] = Math.random() * 104 - 52
    this.wet.setAttribute('position', new T.BufferAttribute(a, 3))
    this.drops = new T.Points(
      this.wet,
      new T.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.72 }),
    )
    this.scene.add(this.drops)
    this.home(true)
    this.keys = {}
    this.a = 0
    this.lastDraw = 0
    this.since = 0
    this.pointer()
    await this.actors.ready
    this.render(0)
  }
  home(instant = false) {
    this.focus = null
    this.mode = 'Explore'
    this.pan = { x: 0, y: 4, z: -11 }
    this.pitch = 0.362
    this.yaw = 0.51
    this.distance = 70
    this.follow = null
    if (instant) {
      this.pos = { ...this.pan }
      this.range = this.distance
    }
  }
  resize() {
    let w = innerWidth,
      h = innerHeight
    this.cam.aspect = w / h
    this.cam.updateProjectionMatrix()
    let q = this.t.s.o.quality
    this.r.setPixelRatio(
      Math.min(1.55, window.devicePixelRatio || 1) * (q === 'Eco' ? 0.7 : q === 'High' ? 1.15 : this.scale),
    )
    this.r.setSize(w, h, false)
    this.r.shadowMap.enabled = q !== 'Eco'
  }
  pointer() {
    let el = this.canvas,
      pressed = null,
      points = new Map(),
      lastD
    const pinch = () => {
      let [a, b] = points.values()
      return Math.hypot(a[0] - b[0], a[1] - b[1])
    }
    el.oncontextmenu = (e) => e.preventDefault()
    el.onpointerdown = (e) => {
      el.setPointerCapture(e.pointerId)
      points.set(e.pointerId, [e.clientX, e.clientY])
      lastD = points.size === 2 ? pinch() : 0
      pressed = {
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        orbit: e.button === 2 || e.shiftKey,
        used: false,
      }
    }
    el.onpointermove = (e) => {
      if (!pressed) return
      points.set(e.pointerId, [e.clientX, e.clientY])
      let dx = e.clientX - pressed.x,
        dy = e.clientY - pressed.y
      if (Math.abs(e.clientX - pressed.startX) + Math.abs(e.clientY - pressed.startY) > 4) pressed.used = true
      if (points.size === 2) {
        let d = pinch()
        if (d > 1) this.zoom(lastD / d)
        lastD = d
        pressed.used = true
      } else if (pressed.used) {
        if (pressed.orbit || this.follow || this.mode === 'First person') {
          this.yaw -= dx * 0.006
          this.pitch = clamp(this.pitch + dy * 0.005, this.mode === 'First person' ? -0.9 : 0.03, 1.49)
        } else this.move(-dx * this.range * 0.00127, -dy * this.range * 0.00127)
      }
      pressed.x = e.clientX
      pressed.y = e.clientY
    }
    el.onpointerup = (e) => {
      points.delete(e.pointerId)
      if (pressed && !pressed.used && !pressed.orbit) this.select(e.clientX, e.clientY)
      pressed = null
    }
    el.onpointercancel = () => {
      pressed = null
      points.clear()
    }
    el.onwheel = (e) => {
      e.preventDefault()
      this.zoom(Math.exp(clamp(e.deltaY, -160, 160) * 0.0015))
    }
    el.addEventListener('wheel', el.onwheel, { passive: false })
  }
  move(a, b) {
    this.focus = null
    let e = this.city.ext + 25
    this.pan.x = clamp(this.pan.x + a * Math.cos(this.yaw) + b * Math.sin(this.yaw), -e, e)
    this.pan.z = clamp(this.pan.z - a * Math.sin(this.yaw) + b * Math.cos(this.yaw), -e, e)
  }
  zoom(factor) {
    this.distance = clamp(this.distance * factor, 3.3, 390)
    if (!this.follow) this.pitch = clamp(this.pitch + (factor - 1) * 0.1, 0.12, 1.35)
  }
  go(b) {
    if (!b) return
    this.follow = null
    this.mode = 'Explore'
    this.focus = b
    this.pan = { x: b.x, y: b.kind === 'home' ? 2 : 3, z: b.z }
    this.yaw = (b.dir < 0 ? Math.PI : 0) + 0.38
    this.pitch = 0.48
    this.distance = 41
  }
  track(p, mode = 'Follow') {
    if (!p) return
    this.follow = p
    this.focus = null
    this.mode = mode
    this.yaw = p.yaw + Math.PI
    this.distance = mode === 'Follow' ? 24 : mode === 'Street' ? 6.4 : 12
    this.pitch = mode === 'First person' ? 0.07 : mode === 'Follow' ? 0.49 : 0.28
  }
  project(x, y, z) {
    tmp.set(x, y, z).project(this.cam)
    return {
      x: (tmp.x + 1) * innerWidth * 0.5,
      y: (1 - tmp.y) * innerHeight * 0.5,
      v: tmp.z < 1 && tmp.z > 0,
    }
  }
  select(x, y) {
    let found = null,
      min = 17
    for (let e of this.actors.entries) {
      let pos = this.project(e.x, e.y, e.z),
        d = Math.hypot(pos.x - x, pos.y - y)
      if (pos.v && d < min) {
        min = d
        found = e.p
      }
    }
    if (found) {
      this.onselect?.('person', found.id)
      return
    }
    let ray = new T.Raycaster()
    ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), this.cam)
    let hit =
      ray.intersectObjects(
        [...this.city.meshes.values()].map((x) => x.mesh),
        false,
      )[0]?.point || ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), tmp)
    if (hit) {
      let lot = this.t.lots.find((q) => Math.abs(q.x - hit.x) < 15.9 && Math.abs(q.z - hit.z) < 13.9)
      if (lot) this.onselect?.('lot', lot.id)
    }
  }
  control(dt) {
    let p = this.t.me,
      k = this.keys,
      s = this.t.s,
      dx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0),
      dz = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0)
    this.actors.walking = false
    if (k.KeyQ) this.yaw += dt * 1.5
    if (k.KeyE) this.yaw -= dt * 1.5
    if (p && p === this.follow && !p.unit && !p.case && (s.driving || dx || dz)) {
      let drive = s.driving
      p.route = null
      p.hold = this.t.now + 50
      p.loc = null
      p.dest = null
      p.ride = null
      p.activity = drive ? 'Driving' : 'Exploring'
      if (drive) {
        let vel = (s.velocity || 0) - dz * dt * 8
        s.velocity = vel = clamp(vel * (k.Space ? 0.82 : dz === 0 ? 0.985 : 0.998), -6, this.t.wet ? 18 : 25)
        p.yaw -= dx * dt * 1.61 * clamp(vel / 4, -1, 1)
        this.yaw +=
          Math.atan2(Math.sin(p.yaw + Math.PI - this.yaw), Math.cos(p.yaw + Math.PI - this.yaw)) *
          Math.min(1, dt * 7)
        p.fuel = clamp(p.fuel - Math.abs(vel) * dt * 0.007)
        if (!p.fuel) {
          s.velocity = 0
          s.driving = false
          return
        }
      } else {
        p.yaw = this.yaw + Math.atan2(dx, dz)
        this.actors.walking = true
      }
      let d = dt * (drive ? s.velocity : k.ShiftLeft ? 7.2 : 3.76)
      let x = p.x + Math.sin(p.yaw) * d,
        z = p.z + Math.cos(p.yaw) * d,
        rx = Math.abs(x - grid(x)),
        rz = Math.abs(z - grid(z))
      let hit = drive
        ? Math.min(rx, rz) > 5.08
        : this.t.lots.some(
            (b) =>
              [
                'home',
                'school',
                'office',
                'civic',
                'clinic',
                'retail',
                'bar',
                'fire',
                'hotel',
                'pub',
                'cafe',
                'garage',
                'hospital',
                'theater',
                'police',
                'diner',
                'industry',
                'church',
              ].includes(b.kind) &&
              Math.abs(b.x - x) < (b.kind === 'home' ? 7.5 : 10.6) &&
              Math.abs(b.z - z) < 7.35,
          )
      if (Math.max(Math.abs(x), Math.abs(z)) > this.city.ext + 3) hit = true
      if (drive) {
        let crash = this.t.live.find((q) => q !== p && q.ride && Math.hypot(q.x - x, q.z - z) < 3.24)
        if (crash || hit) {
          const v = Math.abs(s.velocity)
          s.velocity *= -0.2
          if (v > 7 && s.o.accident) {
            p.damage = clamp(p.damage + v * 0.55)
            if (crash) {
              crash.damage = clamp(crash.damage + v)
              crash.wait = this.t.now + 10
            }
            this.t.alert('crash', p)
            return
          }
        }
        let red =
          rx < 4 &&
          rz < 4 &&
          Math.max(Math.abs(p.x - grid(p.x)), Math.abs(p.z - grid(p.z))) >= 4 &&
          nextLight(this.t.now, grid(x), grid(z)) === (Math.abs(Math.sin(p.yaw)) > 0.707 ? 0 : 1)
        if (
          (Math.abs(s.velocity) > 15.2 || red) &&
          !(p.grace > this.t.now) &&
          this.t.crew('police').some((q) => !q.unit)
        ) {
          this.t.alert('ticket', p, null, red ? 'running a red light' : 'speeding')
          return
        }
      }
      if (!hit) {
        p.x = x
        p.z = z
      }
    } else if (dx || dz) {
      this.follow = null
      this.mode = 'Explore'
      this.move(dx * dt * this.distance * 0.6, dz * dt * this.distance * 0.6)
    }
  }
  render(dt, paused = false) {
    let t = this.t,
      s = t.s,
      a = (this.a += (paused ? 0 : dt) * s.o.animation),
      cam = this.cam,
      off = this.follow,
      fp = this.mode === 'First person'
    this.actors.follow = off
    if (this.mode === 'Cinematic') this.yaw += dt * 0.054
    if (off) {
      let ent = this.actors.entries.find((e) => e.p === off)
      this.pan = { x: ent?.x ?? off.x, y: fp ? (s.driving ? 1.34 : 1.77) : 1.53, z: ent?.z ?? off.z }
      if (s.driving) this.pan = { x: off.x, y: fp ? 1.4 : 1.35, z: off.z }
    }
    let f = 1 - Math.exp(-dt * (s.driving ? 20 : off ? 8 : 5.9))
    if (!dt) f = 1
    for (let k of ['x', 'y', 'z']) this.pos[k] = mix(this.pos[k], this.pan[k], f)
    this.range = mix(this.range, fp ? 0.02 : s.driving && off === t.me ? 9.5 : this.distance, f)
    let p = this.pos,
      r = this.range,
      sy = Math.sin(this.yaw),
      cy = Math.cos(this.yaw),
      cs = Math.cos(this.pitch)
    cam.position.set(p.x + sy * r * cs, Math.max(1.45, p.y + r * Math.sin(this.pitch)), p.z + cy * r * cs)
    cam.lookAt(p.x - 1.3 * sy * cs, p.y - 1.3 * Math.sin(this.pitch), p.z - 1.3 * cy * cs)
    cam.updateMatrixWorld()
    const month = date(s.day).getUTCMonth()
    this.city.update(cam.position, month)
    let phase = ((s.minute - 375) / 840) * Math.PI,
      light = clamp(Math.sin(phase) * 2.6 + 0.42, 0, 1),
      haze = ['Cloudy', 'Fog', 'Snow', 'Rain', 'Thunderstorm', 'Blizzard'].includes(s.weather)
    let sun = this.sun
    sun.intensity = (haze ? 0.92 : 3.52) * light
    this.skyLight.intensity = 0.32 + 1.24 * light
    this.skyLight.color.set('#829ccc').lerp(color('#fff9f6'), light)
    const anchorX = Math.round(p.x / 12) * 12,
      anchorZ = Math.round(p.z / 12) * 12
    sun.position.set(anchorX - 104, 4 + Math.max(54, Math.sin(phase) * 133), anchorZ + 48)
    sun.target.position.set(anchorX, 4, anchorZ)
    if (this.r.isWebGLRenderer) {
      const key = [anchorX, anchorZ, Math.floor(s.minute), s.o.quality].join()
      this.r.shadowMap.autoUpdate = false
      this.r.shadowMap.needsUpdate = key !== this.shadowKey || a - (this.shadowAt || 0) > 0.2
      if (this.r.shadowMap.needsUpdate) {
        this.shadowAt = a
        this.shadowKey = key
      }
    }
    sun.color.set('#ffc176').lerp(color('#fff1d8'), clamp(Math.sin(phase) * 1.37, 0, 1))
    this.sky.position.copy(cam.position)
    this.sky.material.color.set(haze ? '#c0c6c7' : '#ffffff').multiplyScalar(0.036 + light * 0.964)
    let fog = this.scene.fog
    fog.color.set('#263955').lerp(color(haze ? '#c4ced8' : '#c7deee'), light)
    fog.density = s.weather === 'Fog' || s.weather === 'Blizzard' ? 0.018 : haze ? 0.0065 : 0.0031
    this.city.mat.color.set('#ffffff').lerp(color('#deedff'), s.snow / 100)
    this.city.mat.emissive.setRGB((1 - light) * 0.022, (1 - light) * 0.009, (1 - light) * 0.003)
    this.city.roadMat.roughness = t.wet ? 0.22 : 0.94
    this.drops.visible = t.wet
    if (t.wet) {
      const snow = ['Blizzard', 'Snow'].includes(s.weather),
        v = this.wet.attributes.position
      this.drops.position.copy(cam.position)
      this.drops.material.size = snow ? 0.16 : 0.074
      for (let i = 0; i < v.count; i++) {
        let y = v.getY(i) - dt * (snow ? 4 : 30)
        v.setY(i, y < -52 ? 52 : y)
      }
      v.needsUpdate = true
    }
    this.city.canopy.position.x = this.city.twigs.position.x = Math.sin(a * 0.8) * 0.098
    this.actors.frame(cam.position, this.city, t, a, light < 0.6, fp ? off : null)
    this.city.twigs.visible = s.o.quality !== 'Eco'
    this.r.render(this.scene, cam)
  }
}
