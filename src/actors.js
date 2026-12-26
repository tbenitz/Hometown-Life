import * as T from 'three'
import vehicleData from '../assets/vehicles.json'
import { clamp, colors, skins, hair, cars, fleet } from './catalog.js'
import { color, tau, paint } from './art.js'
import { nextLight } from './town.js'
// A single indexed model per vehicle type. No runtime requests for models.
async function geometry([n, data]) {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  let buf = await new Response(stream).arrayBuffer(),
    v = new DataView(buf)
  let pos = [],
    normal = [],
    rgb = []
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 3; j++) {
      pos.push(v.getInt16(i * 12 + 2 * j, true) * 0.001)
      normal.push(v.getInt8(i * 12 + 6 + j) / 127)
    }
    let c = new T.Color().setRGB(...[0, 1, 2].map((k) => v.getUint8(i * 12 + 9 + k) / 255), T.SRGBColorSpace)
    rgb.push(c.r, c.g, c.b)
  }
  let g = new T.BufferGeometry()
  for (let [key, a] of [
    ['position', pos],
    ['normal', normal],
    ['color', rgb],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(a, 3))
  g.setIndex(new T.BufferAttribute(new Uint16Array(buf, n * 12), 1))
  return g
}
const dummy = new T.Object3D(),
  node = new T.Matrix4(),
  mat = new T.Matrix4(),
  point = new T.Vector3()
export class Actors {
  constructor(scene, t) {
    this.scene = scene
    this.t = t
    this.pools = {}
    this.entries = []
    this.chars = []
    let opaque = new T.MeshStandardMaterial({ roughness: 0.82 }),
      lit = new T.MeshBasicMaterial({ color: 0xffffff })
    this.pool('part', new T.SphereGeometry(1, 6, 5), opaque, 3900)
    this.pool('light', new T.SphereGeometry(1, 6, 5), lit, 680)
    this.pool('smoke', new T.IcosahedronGeometry(1, 1), opaque, 170)
    this.pool(
      'shadow',
      new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0x171c1e, opacity: 0.29, transparent: true, depthWrite: false }),
      600,
    )
    this.pool('body', new T.CylinderGeometry(0.85, 1, 1, 7), opaque, 2400)
    this.pool('costume', new T.IcosahedronGeometry(1, 0), opaque, 1900)
    this.pool('distant', new T.CylinderGeometry(0.84, 1, 1, 4), opaque, 1800)
    this.pool('instrument', new T.BoxGeometry(1, 1, 1), opaque, 180)
    this.pool('brass', new T.CylinderGeometry(1, 0.97, 1, 15), opaque, 180)
    let puff = paint(128, 128, (g) => {
      let grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
      for (let [pos, c] of [
        [0, '#ffffffff'],
        [0.35, '#ffffffb5'],
        [1, '#ffffff00'],
      ])
        grad.addColorStop(pos, c)
      g.fillStyle = grad
      g.fillRect(0, 0, 128, 128)
    })
    for (let [name, additive] of [
      ['flame', true],
      ['haze', false],
      ['mist', true],
      ['beam', true],
    ]) {
      const material = new T.MeshBasicMaterial({
        map: puff,
        transparent: true,
        depthWrite: false,
        opacity: additive ? 0.68 : 0.51,
        blending: additive ? T.AdditiveBlending : T.NormalBlending,
        side: T.DoubleSide,
      })
      this.pool(name, new T.PlaneGeometry(1, 1), material, 450)
    }
    this.ready = Promise.all(
      Object.entries(vehicleData).map(async ([k, data]) =>
        this.pool(
          k,
          await geometry(data),
          new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.06, roughness: 0.48 }),
          132,
        ),
      ),
    )
  }
  pool(k, g, m, size) {
    let i = new T.InstancedMesh(g, m, size)
    i.count = 0
    i.frustumCulled = false
    i.castShadow = !['shadow', 'light', 'flame', 'smoke'].includes(k)
    i.receiveShadow = i.castShadow
    i.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.scene.add(i)
    this.pools[k] = i
  }
  put(k, x, y, z, w, h, d, c, yaw = 0, rx = 0, local = false) {
    let m = this.pools[k]
    if (!m || m.count >= m.instanceMatrix.count) return
    dummy.position.set(x, y, z)
    dummy.rotation.set(rx, yaw, 0, 'YXZ')
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    m.setMatrixAt(m.count, local ? mat.multiplyMatrices(node, dummy.matrix) : dummy.matrix)
    if (c) m.setColorAt(m.count, color(c))
    m.count++
  }
  car(k, x, z, yaw, lights = false, night = false) {
    let heavy = ['firetruck', 'ambulance', 'delivery'].includes(k),
      size = heavy ? 1.23 : 1
    this.put(k, x, 0.063, z, size, size, size * 1.2, null, yaw)
    this.put('shadow', x, 0.065, z, 1.24 * size, 1, 2.47 * size, null, yaw)
    for (let sign of [-1, 1]) {
      if (lights)
        this.put(
          'light',
          x + sign * Math.cos(yaw) * 0.51,
          heavy ? 2.94 : 1.8,
          z - sign * Math.sin(yaw) * 0.51,
          0.26,
          0.135,
          0.26,
          (Math.floor(this.a * 5) % 2 === 0) === sign < 0 ? '#ff2512' : '#1484ff',
        )
      if (night)
        this.put(
          'light',
          x + Math.sin(yaw) * 2.12 + sign * 0.57 * Math.cos(yaw),
          0.71,
          z + Math.cos(yaw) * 2.12 - sign * 0.57 * Math.sin(yaw),
          0.14,
          0.13,
          0.16,
          '#fff1b2',
        )
    }
  }
  // Shared joint hierarchy. Child joints inherit yaw, scale and parent limb rotation.
  human(p, x, z, angle, moving, stage = 0, uniform = '', near = true) {
    let size =
        p.age < 3
          ? 0.44
          : p.age <= 13
            ? 0.5 + p.age * 0.027
            : p.age > 72
              ? 0.93
              : 1 + ((p.id % 5) - 2) * 0.025,
      skin = skins[p.skin],
      top =
        uniform === 'fire'
          ? '#c59f39'
          : uniform === 'police'
            ? '#253450'
            : uniform === 'ambulance'
              ? '#368082'
              : colors[p.shirt],
      pants = ['#364e63', '#292d37', '#605748', '#33566c'][p.id % 4],
      hc = p.age >= 63 ? '#aea99f' : hair[p.hair]
    let t = this.a * 8 + p.id * 0.76,
      bob = moving
        ? Math.abs(Math.sin(t)) * 0.045
        : stage > 0.5
          ? Math.sin(t * 0.6) * 0.04
          : 0.006 * Math.sin(t * 0.38)
    node.makeRotationY(angle)
    node.scale(point.set(size, size, size))
    node.setPosition(x, 0.17 + bob + stage, z)
    let part = (k, x, y, z, a, b, d, c, rot = 0) =>
      this.put(
        !near && k === 'part' ? 'costume' : !near && k === 'body' ? 'distant' : k,
        x,
        y,
        z,
        a,
        b,
        d,
        c,
        0,
        rot,
        true,
      )
    part('part', 0, 1.19, 0, 0.237, 0.357, 0.163, top)
    part('part', 0, 1.612, 0.023, 0.15, 0.197, 0.163, skin)
    part('part', 0, 1.72, -0.01, 0.158, 0.128, 0.173, hc)
    if (near) {
      part('part', 0, 1.51, -0.096, 0.142, p.style === 2 ? 0.28 : 0.12, 0.087, hc)
      part('part', 0, 1.44, 0, 0.094, 0.145, 0.092, skin)
      part('part', 0, 1.607, 0.178, 0.034, 0.042, 0.035, skin)
      for (let j of [-1, 1]) part('part', j * 0.06, 1.642, 0.169, 0.016, 0.013, 0.014, '#231b19')
      part('body', 0, 1.056, 0, 0.198, 0.32, 0.141, top)
      part('part', 0, 0.91, 0, 0.2, 0.13, 0.14, pants)
      if (uniform) part('body', 0, 1.78, 0, 0.176, 0.117, 0.182, top)
    }
    for (let sign of [-1, 1]) {
      let swing = moving ? Math.sin(t) * 0.58 * sign : sign * 0.04
      let angle = swing,
        kx = sign * 0.101
      let knee = 0.913 - 0.408 * Math.cos(angle),
        kz = 0.408 * Math.sin(angle)
      let lower = angle - (moving ? Math.max(0, Math.cos(t) * sign) * 0.65 : 0.05)
      let foot = knee - 0.383 * Math.cos(lower),
        fz = kz + 0.383 * Math.sin(lower)
      if (near) {
        part('body', kx, (0.913 + knee) / 2, kz / 2, 0.106, 0.45, 0.112, pants, -angle)
        part('body', kx, (foot + knee) / 2, (fz + kz) / 2, 0.078, 0.426, 0.084, pants, -lower)
        part('part', kx, foot - 0.025, fz + 0.048, 0.092, 0.077, 0.158, '#362e27', -lower)
      } else part('body', kx, 0.49, 0.42 * Math.sin(angle), 0.101, 0.84, 0.11, pants, -angle)
      let arm = -swing * 0.81 + (stage > 0.5 ? -0.58 + sign * 0.18 * Math.sin(t) : 0),
        a2 = arm - (stage > 0.5 ? 1.32 : 0.22),
        ex = sign * 0.239,
        ey = 1.35 - 0.31 * Math.cos(arm),
        ez = -0.31 * Math.sin(arm)
      part('body', ex, 1.35 - 0.15 * Math.cos(arm), ez * 0.5, 0.077, 0.355, 0.09, top, arm)
      if (near) {
        part('part', ex * 0.87, 1.345, 0, 0.091, 0.11, 0.093, top)
        part('body', ex, ey - 0.13 * Math.cos(a2), ez - 0.13 * Math.sin(a2), 0.056, 0.31, 0.062, skin, a2)
        part('part', ex, ey - 0.298 * Math.cos(a2), ez - 0.298 * Math.sin(a2), 0.064, 0.088, 0.066, skin)
      }
    }
    if (stage > 0.5) {
      if (x < -17 || x > -15) {
        part('part', -0.11, 1.066, 0.29, 0.26, 0.266, 0.096, '#d8802a')
        part('part', 0.11, 1.145, 0.283, 0.183, 0.192, 0.087, '#e49b46')
        part('part', 0.012, 1.108, 0.38, 0.069, 0.075, 0.015, '#40221b')
        part('part', 0.391, 1.191, 0.29, 0.401, 0.054, 0.045, '#5c3521')
        part('part', 0.81, 1.204, 0.29, 0.091, 0.083, 0.051, '#d7953a')
      } else {
        part('body', 0, 0.77, 0.434, 0.019, 1.55, 0.019, '#262226')
        part('part', 0, 1.52, 0.393, 0.062, 0.057, 0.12, '#222325')
      }
    }
    this.put('shadow', x, 0.189 + stage, z, 0.42 * size, 1, 0.29 * size, null, angle)
  }
  pet(x, z, a) {
    this.put('part', x, 0.6, z, 0.19, 0.2, 0.36, '#966036', a)
    this.put('part', x + 0.31 * Math.sin(a), 0.83, z + 0.31 * Math.cos(a), 0.18, 0.19, 0.2, '#63381e', a)
    for (let i = 0; i < 4; i++)
      this.put(
        'body',
        x + 0.135 * (i % 2 ? 1 : -1),
        0.37,
        z + (i < 2 ? 0.18 : -0.18),
        0.052,
        0.45,
        0.053,
        '#875030',
      )
  }
  frame(cam, city, t, a, night, hidden) {
    this.a = a
    for (let m of Object.values(this.pools)) m.count = 0
    const dist = (x, z) => Math.hypot(x - cam.x, z - cam.z),
      s = t.s,
      put = this.put.bind(this)
    const lotCars = new Set()
    for (let b of t.lots) {
      let d = dist(b.x, b.z)
      if (d > 144) continue
      if (
        b.staff &&
        d < 91 &&
        b.id !== 'hospital' &&
        b.id !== 'fire' &&
        b.id !== 'police' &&
        b.id !== 'auto'
      ) {
        const l = t.live.find(
          (p) =>
            p.car &&
            !p.ride &&
            !p.case &&
            !p.unit &&
            p !== t.me &&
            !lotCars.has(p.id) &&
            (p.loc === b.id || (p.work === b.id && t.duty(p))),
        )
        if (l) {
          this.car(l.car, b.x + 2, b.road - b.dir * 4.21, (b.dir * Math.PI) / 2)
          lotCars.add(l.id)
        }
        if (b.id === 'park' || b.id === 'cafe' || b.id === 'bar' || b.id === 'hall') {
          const visitors = t.live.filter(
            (p) => p.loc === 'park' && p.car && !p.ride && !p.case && p !== t.me && !lotCars.has(p.id),
          )
          for (let j = 0; j < 3 && j < visitors.length; j++) {
            let r = visitors[j]
            lotCars.add(r.id)
            this.car(
              r.car,
              j < 2 ? Math.sign(b.x) * 4.17 : b.x - 5.5,
              j < 2 ? b.z - 4 + j * 7 : b.road - b.dir * 4.18,
              j < 2 ? (b.x > 0 ? Math.PI : 0) : (b.dir * Math.PI) / 2,
            )
          }
        }
      }
      if (b.kind === 'home') {
        let r = t
          .household(b.id)
          .find((p) => p.car && !p.ride && p.loc === p.home && !p.unit && !p.case && p !== t.me)
        if (r && d < 69) this.car(r.car, b.x + 9, b.road - b.dir * 9.55, b.dir > 0 ? 0 : Math.PI)
        if (b.pets.some((p) => p.species === 'Dog' || p.species === 'Cat') && d < 50)
          this.pet(b.x + Math.sin(a * 0.37 + b.x) * 4, b.road - b.dir * 9, a * 0.2)
      }
      if (b.id === 'farm') this.car('tractor', b.x - 9, b.z + 4, 0.4)
    }
    for (let [k, id] of [
      ['firetruck', 'fire'],
      ['police', 'police'],
      ['ambulance', 'hospital'],
      ['truck_flat', 'auto'],
    ]) {
      let b = s.lots[id]
      if (
        dist(b.x, b.z) < 160 &&
        !s.calls.some((c) => c.units.some((u) => fleet[u.k] === k && u.stage !== 'Ready'))
      )
        this.car(k, b.x + 5, b.road - b.dir * 4.18, Math.PI / 2)
    }
    if (t.schedule.some((e) => e.site === 'park' && e.from <= s.minute && s.minute < e.to)) {
      if (dist(-16, -20) < 118) {
        for (let m of [-1, 1]) {
          put('brass', -16 + m * 0.67, 1.174, -20.42, 0.31, 0.55, 0.31, '#9c3821')
          put('brass', -16 + m * 0.67, 1.458, -20.42, 0.32, 0.045, 0.32, '#e3ddd2')
          put('brass', -16 + m * 1.03, 1.73, -20.67, 0.023, 1.44, 0.023, '#e3ddd2')
          put('brass', -16 + m * 1.03, 2.45, -20.67, 0.37, 0.047, 0.37, '#e8ac43')
        }
        put('brass', -16, 1.52, -20.42, 0.49, 0.42, 0.49, '#621e17', 0, Math.PI / 2)
        put('brass', -16, 1.52, -20.19, 0.453, 0.05, 0.453, '#ffebce', 0, Math.PI / 2)
      }
      for (let i = 0; i < 19; i++)
        for (let j = 0; j < 3; j++)
          put(
            'light',
            i - 25,
            5.27 - Math.sin((i / 18) * Math.PI) * 1.45,
            -9 - j * 5,
            0.117,
            0.156,
            0.117,
            ['#ffbd43', '#fff1bc', '#ff7a45'][(i + j) % 3],
          )
    }
    if (night) for (let [x, y, z] of city.lamps) put('light', x, y, z, 0.26, 0.32, 0.26, '#ffda83')
    let live = t.live.filter(
      (p) =>
        p.alive &&
        !p.away &&
        p !== hidden &&
        (!p.case || p.activity !== 'In ambulance') &&
        !p.unit &&
        (dist(p.x, p.z) < 97 || p === t.me || p === this.follow),
    )
    live.sort((p, q) => dist(p.x, p.z) - dist(q.x, q.z))
    this.entries = []
    let drawn = 0,
      stage = 0
    for (let p of live) {
      if (drawn > 145 && p !== t.me) continue
      if (
        p.ride &&
        p.route &&
        Math.abs(p.z - Math.round(p.z / 64) * 64) > 5 &&
        Math.abs(p.x - Math.round(p.x / 64) * 64) > 5
      )
        continue
      if (p.ride && dist(p.x, p.z) > 95 && p !== t.me && p !== this.follow) continue
      if (p.ride || (p === t.me && s.driving)) {
        this.car(p.ride || p.car, p.x, p.z, p.yaw, p.unit, night)
        this.entries.push({ p, x: p.x, y: 1.35, z: p.z })
        continue
      }
      let home = p.loc === p.home,
        show =
          p === t.me ||
          p === this.follow ||
          p.case ||
          p.route ||
          p.loc === 'park' ||
          (!home && p.id % 3 === 0)
      if (!show || (p.age < 2 && !p.case && p !== t.me && p !== this.follow)) continue
      let x = p.x,
        z = p.z,
        h = 0,
        yaw = p.yaw
      if (p.activity === 'Performing' && p.loc === 'park') {
        h = 0.965
        x = -16 + ((stage % 5) - 2) * 1.67
        z = -19.45 - Math.floor(stage++ / 5) * 1.17
        yaw = 0
      } else if (p.loc === 'park' && p !== t.me) {
        x = -16 + (((p.id * 139) % 103) / 103 - 0.5) * 16
        z = -9.4 - (((p.id * 53) % 113) / 113) * 7.5
        yaw = Math.PI + Math.sin(a * 2 + p.id) * 0.19
      } else if (!p.route && p !== t.me && !p.case) x += Math.sin(a * 0.5 + p.id) * 0.41
      if (p.loc === 'park' && h === 0 && p !== t.me) {
        x += Math.sin(a * 2.4 + p.id) * 0.127
        h = 0.022 * Math.abs(Math.sin(a * 3 + p.id))
      }
      this.human(
        p,
        x,
        z,
        yaw,
        !!p.route || (p === t.me && this.walking),
        h,
        p.job === 'Police officer'
          ? 'police'
          : p.job === 'Firefighter'
            ? 'fire'
            : p.job === 'Paramedic'
              ? 'ambulance'
              : '',
        dist(x, z) < 30,
      )
      this.entries.push({ p, x, y: h + 1.45, z })
      drawn++
    }
    for (let [x, y, z, X, Z] of city.signals) {
      let through = nextLight(t.now, X, Z)
      put('light', x, y + (through ? -0.34 : 0.34), z, 0.213, 0.121, 0.266, through ? '#52f79e' : '#ff4725')
    }
    for (let c of s.calls) {
      for (let u of c.units)
        if (Number.isFinite(u.x) && u.stage !== 'Ready') {
          this.car(fleet[u.k], u.x, u.z, u.yaw, true, night)
          let p = s.people[u.person]
          if (u.k === 'fire' && u.stage === 'Fighting fire') {
            let h = s.lots[c.site]
            for (let j = 0; j < 56; j++) {
              let f = (a * 1.4 + j / 56) % 1
              put(
                'mist',
                u.x + 1.71 + (h.x - u.x - 1.71 + Math.sin(a * 1.2) * 1.8) * f,
                1.36 + f * 6 + 8 * f * (1 - f),
                u.z + (h.z - u.z) * f,
                0.29 + f * 0.63,
                0.3 + f * 0.51,
                1,
                '#d2ecff',
                Math.atan2(cam.x - u.x, cam.z - u.z),
              )
            }
          }
          if (p) {
            if (!u.route)
              this.human(
                p,
                u.x + 2.62,
                u.z + (c.z >= u.z ? 1.71 : -1.71),
                Math.atan2(c.x - u.x - 2.62, c.z - u.z),
                false,
                0,
                u.k,
              )
            this.entries.push({ p, x: u.x, y: 2, z: u.z })
          }
        }
      let b = s.lots[c.site]
      if (c.type === 'fire' && b.fire)
        for (let i = 0; i < 77; i++) {
          let cycle = (i * 0.109 + a * 0.83) % 1,
            drift = (i * 0.343 + a * 0.17) % 1,
            x = b.x + Math.sin(78.4 * i) * 4,
            z = b.z + Math.cos(442 * i) * 3,
            h = ['Apartment', 'Retirement suite'].includes(b.style) ? 12.2 : 7.7
          let yaw = Math.atan2(cam.x - x, cam.z - z)
          put(
            'flame',
            x + Math.sin(a * 6 + i) * cycle * 0.51,
            h + 3.66 * cycle,
            z,
            2.4 - cycle * 1.83,
            3.7 - cycle * 1.83,
            1,
            cycle < 0.4 ? '#ffb016' : '#ef4414',
            yaw,
          )
          put(
            'haze',
            x + drift * 6,
            h + 2.14 + drift * 17,
            z,
            3 + drift * 6.1,
            4 + drift * 6.2,
            1,
            i % 2 ? '#64595b' : '#33333a',
            yaw,
          )
        }
    }
    if (night)
      for (let [x, y, z] of city.lamps) {
        if (dist(x, z) < 115) {
          put('beam', x, y, z, 2.8, 2.8, 1, '#ed9e48', Math.atan2(cam.x - x, cam.z - z))
          put('beam', x, 0.23, z, 8, 8, 1, '#e09c3e', 0, -Math.PI / 2)
        }
      }
    for (let m of Object.values(this.pools)) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
}
