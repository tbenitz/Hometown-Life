import * as T from 'three'
import { sites, grid, clamp, DAY } from './catalog.js'
import { atlas, Batch, swatches, tau, random, color, paint } from './art.js'
const white = '#fff1d8',
  dark = '#273537',
  iron = '#313935',
  wood = '#88502d'
const roofs = ['#47535a', '#63453a', '#4a4340', '#615a55', '#735345', '#2f4947']
const paints = [
  '#efe1ca',
  '#dbb175',
  '#aeb9b4',
  '#94adba',
  '#ba6349',
  '#7b9185',
  '#b59475',
  '#e9e3ce',
  '#e9d8ad',
]
const masonry = ['#b95738', '#cc8b58', '#ad633e', '#e3c38b', '#8f4935', '#e8c598', '#cc7852']
export class City {
  constructor(scene, t) {
    this.scene = scene
    this.t = t
    this.tex = atlas()
    this.mat = new T.MeshStandardMaterial({
      map: this.tex,
      vertexColors: true,
      roughness: 0.85,
      side: T.FrontSide,
    })
    this.roadMat = new T.MeshStandardMaterial({ map: this.tex, vertexColors: true, roughness: 0.8 })
    this.glowMat = new T.MeshBasicMaterial({ color: 0xffedac, vertexColors: true })
    this.treeMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87 })
    this.meshes = new Map()
    this.trees = []
    this.lamps = []
    this.lots = t.lots
    this.ext = t.s.extent * 64
    this.roads()
    this.land()
    this.plant()
    this.landmarks()
    this.last = ''
  }
  roads() {
    let b = new Batch(),
      r = new Batch(),
      E = this.ext,
      n = E / 64
    this.signals = []
    const line = '#f1e2b6',
      dash = '#eec471'
    for (let x = -E; x <= E; x += 64) {
      for (let z = -E; z <= E; z += 64) {
        if (x < E && z < E) {
          b.box(x + 32, -0.03, z + 32, 53.5, 0.33, 53.5, '#f2e8d6', 13)
          b.flat(x + 32, 0.144, z + 32, 48.3, 48.3, '#93b859', 15)
        }
        for (let f = 0; f < 2; f++) {
          if (f ? z === E : x === E) continue
          for (let j = 0; j < 4; j++)
            r.flat(
              x + (f ? 0 : j * 16 + 8),
              f ? 0.016 : 0.02,
              z + (f ? j * 16 + 8 : 0),
              f ? 10.7 : 16,
              f ? 16 : 10.7,
              '#838388',
              14,
            )
          let rect = (a, d, w, h, c) =>
            b.flat(x + (f ? d : a), 0.038, z + (f ? a : d), f ? h : w, f ? w : h, c)
          for (let m of [-1, 1]) {
            rect(32, m * 0.13, 49, 0.095, dash)
            rect(32, m * 3.6, 48, 0.095, line)
            if (Math.abs(x) + Math.abs(z) < 200) {
              for (let j = 0; j < 9; j++) rect(32 + 25.5 * m, (j - 4) * 0.91, 1.9, 0.5, line)
              rect(32 + 24 * m, m * -1.99, 0.32, 3.5, line)
            }
          }
        }
        if (Math.abs(x) + Math.abs(z) <= 150) {
          for (let m of [-1, 1]) {
            let a = x + m * 5.79,
              d = z - m * 5.79
            b.pipe(a, 0.14, d, 0.13, 0.075, 5.25, iron, 6)
            b.box(a, 5.3, d - m * 1.8, 0.13, 0.13, 3.8, iron)
            b.box(a, 4.96, d - m * 3.6, 0.36, 1.08, 0.5, '#2a3029')
            this.signals.push([a, 4.96, d - m * 3.6, x, z])
            b.box(a, 3.2, d, 1.4, 0.32, 0.1, '#2f7049')
          }
        } else if ((x + z) % 128 === 0) {
          b.pipe(x + 6, 0.1, z - 6, 0.045, 0.045, 2.5, '#77746b', 4)
          b.sign(x + 6, 2.33, z - 6, 0.73, 0.73, white, 86)
        }
      }
    }
    let roads = r.build(this.roadMat)
    roads.castShadow = false
    this.scene.add(roads)
    let pave = b.build(this.mat)
    pave.castShadow = false
    this.scene.add(pave)
  }
  land() {
    let rnd = random(393),
      E = this.ext
    let b = new Batch()
    b.flat(0, -0.18, 0, 3500, 3500, '#8caa57', 15)
    let river = E + 25
    for (let i = -11; i < 11; i++) {
      let f = (n, m) => [river + Math.sin(n * 0.72) * 16 + m, -0.12, n * 56]
      b.face(f(i, -19), f(i + 1, -19), f(i + 1, 19), f(i, 19), '#a1cbda', 19)
    }
    for (let j = 0; j < 4; j++) {
      let rings = []
      for (let i = 0; i <= 200; i++) {
        let a = (tau * i) / 200,
          r = E * (1 + 0.3 * Math.abs(Math.sin(2 * a))) + 80 + j * 152,
          ht =
            17 +
            j * 18 +
            (22 + j * 12) * Math.sin(a * 9 + j) * 0.5 +
            Math.sin(4 * a + j * 2) * 15 +
            Math.sin(18 * a) * 6 +
            rnd() * (4 + j * 4)
        let u = []
        for (let k = 0; k <= 4; k++) {
          let R = r + (k - 3) * 46 + rnd() * 15
          u.push([
            R * Math.sin(a),
            k === 0 ? -4 : k === 4 ? ht * 0.55 : (ht * k) / 3 + rnd() * 8,
            R * Math.cos(a),
          ])
        }
        rings.push(u)
      }
      for (let i = 0; i < 200; i++)
        for (let k = 0; k < 4; k++)
          b.face(
            rings[i][k],
            rings[i][k + 1],
            rings[i + 1][k + 1],
            rings[i + 1][k],
            ['#688448', '#436949', '#517267', '#607983'][j],
          )
    }
    for (let j = 0; j < 2300; j++) {
      let a = rnd() * tau,
        r = E * (1 + 0.32 * Math.abs(Math.sin(2 * a))) + 16 + rnd() * 108
      let x = Math.sin(a) * r,
        z = Math.cos(a) * r
      if ((x > E - 9 && x < E + 58) || (Math.abs(x) < E && Math.abs(z) < E)) continue
      let h = 8 + rnd() * 18
      b.pipe(x, -1, z, h * 0.24, 0, h, ['#2b5136', '#396343', '#4a6f42', '#46693d'][j % 4], 5)
    }
    let land = b.build(this.mat)
    land.castShadow = false
    this.scene.add(land)
  }
  plant() {
    let rnd = random(367),
      b = new Batch(),
      objects = [],
      g = new T.IcosahedronGeometry(1, 1),
      pos = g.attributes.position
    let a = []
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i),
        f = 1 + 0.17 * Math.sin(x * 14 + z * 18) * Math.sin(y * 19 + x * 7)
      pos.setXYZ(i, x * f, y * f, z * f)
      let l = 0.68 + y * 0.34 + rnd() * 0.18
      a.push(l, l, l)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(a, 3))
    const trees = []
    // Small leaf clusters soften the outline of each foreground canopy.
    const branches = paint(256, 256, (ctx) => {
      let roll = random(117)
      for (let j = 0; j < 820; j++) {
        let theta = tau * roll(),
          r = Math.sqrt(roll()) * 109,
          X = Math.cos(theta) * r + 128,
          Y = Math.sin(theta) * r + 128
        let shade = Math.floor(144 + roll() * 107)
        ctx.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')'
        ctx.beginPath()
        ctx.ellipse(X, Y, 5 + roll() * 11, 3 + roll() * 8, theta, 0, tau)
        ctx.fill()
      }
    })
    let leaves = new T.MeshStandardMaterial({
      map: branches,
      alphaTest: 0.53,
      side: T.DoubleSide,
      roughness: 0.94,
    })
    this.leaves = leaves

    for (let h of this.lots) {
      let { x, z, dir, kind } = h,
        park = ['park', 'square', 'green', 'cemetery', 'water'].includes(kind),
        business = !!h.staff && !park,
        res = kind === 'home',
        r = h.road
      let tree = (u, v, size) => {
        trees.push({ x: x + u, z: z + dir * v, h: size, c: Math.floor(rnd() * 6) })
      }
      if (!business) {
        tree(10.8, -6, 7 + rnd() * 6)
        if (rnd() < 0.76 || park) tree(-10.6, -7, 7 + rnd() * 6)
      }
      if (!business && kind !== 'park' && rnd() < 0.6) tree(-8, 4.5, 6 + rnd() * 4)
      if (kind === 'green' || kind === 'water' || kind === 'vacant')
        for (let i = 0; i < 4; i++) tree(rnd() * 19 - 9, rnd() * 16 - 12, 5 + rnd() * 7)
      if (business && kind !== 'park') {
        let scale = z > 0 && z < 65 && Math.abs(x) < 50 ? 0.48 : 1
        tree(-10.9, -12, scale * (8 + rnd() * 4))
        if (h.id !== 'hall') tree(11.24, -9.6, scale * (8 + rnd() * 4))
        if (h.id !== 'park' && h.id !== 'hall') tree(10.5, 7.7, 5 + rnd() * 2)
      }
      if (business && kind !== 'park' && h.id !== 'hall' && Math.hypot(x, z) < 135) {
        for (let j = 0; j < 2; j++) {
          let X = x + 4.9 - j * 11,
            Z = z - dir * 10.3
          b.pipe(X, 0.18, Z, 0.08, 0.065, 2.82, iron, 5)
          b.pipe(X, 2.42, Z, 1.95, 0, 0.75, j ? '#d88b32' : '#b64b2a', 10)
          b.pipe(X, 1.02, Z, 0.81, 0.81, 0.12, wood, 9)
          for (let m of [-1, 1]) {
            b.box(X + m * 1.06, 0.6, Z, 0.54, 0.15, 0.57, wood)
            b.box(X + m * 1.31, 0.96, Z, 0.095, 0.74, 0.52, wood)
          }
        }
      }
      if (business && !['fire', 'park', 'hospital'].includes(kind) && rnd() < 0.64)
        tree(7.4, 8.85, 5.5 + rnd() * 2.3)
      if (kind === 'park') {
        tree(-10, 6, 7)
        tree(10, 6, 6.2)
      }
      if (Math.abs(x) < 135 && Math.abs(z) < 135) {
        let X = x - 7,
          Z = r - dir * 5.85
        b.pipe(X, 0.14, Z, 0.13, 0.066, 4.45, iron, 6)
        b.pipe(X, 0.14, Z, 0.23, 0.14, 0.64, iron, 6)
        b.pipe(X, 4.32, Z, 0.16, 0.28, 0.56, '#ffdd90', 6)
        b.pipe(X, 4.88, Z, 0.37, 0, 0.35, iron, 6)
        this.lamps.push([X, 4.57, Z])
        if ((business || park) && kind !== 'park') {
          b.box(x + 2, 0.61, r - dir * 6.23, 2.1, 0.15, 0.59, wood)
          b.box(x + 2, 0.93, r - dir * 6.48, 2.1, 0.47, 0.11, wood)
          for (let m of [-1, 1]) b.box(x + 2 + m * 0.78, 0.35, r - dir * 6.23, 0.12, 0.56, 0.5, iron)
        }
      }
    }
    for (let { x, z, h, c } of trees) {
      b.pipe(x, 0.13, z, h * 0.041, 0.097, h * 0.71, '#684836', 6)
      b.flat(x, 0.162, z, h * 0.36, h * 0.34, '#779446', 15)
      let far = Math.hypot(x, z) > 145
      for (let j = 0; j < (far ? 1 : 8); j++) {
        let angle = j * 2.4,
          sz = (j === 0 ? 0.374 : 0.21 + rnd() * 0.092) * h
        objects.push([
          x + Math.cos(angle) * h * (j ? 0.21 : 0),
          h * (j ? 0.6 + rnd() * 0.22 : 0.84),
          z + Math.sin(angle) * h * (j ? 0.21 : 0),
          sz,
          c,
          rnd(),
        ])
      }
    }
    let m = new T.InstancedMesh(g, this.treeMat, objects.length),
      dummy = new T.Object3D()
    let patch = new T.PlaneGeometry(1, 1, 2, 2),
      vertex = patch.attributes.position
    for (let i = 0; i < vertex.count; i++)
      vertex.setZ(i, 0.22 - (vertex.getX(i) ** 2 + vertex.getY(i) ** 2) * 0.99)
    patch.computeVertexNormals()
    const twigs = new T.InstancedMesh(patch, leaves, 9000)
    twigs.count = 0
    twigs.receiveShadow = true
    this.twigs = twigs
    this.crowns = []
    this.scene.add(twigs)
    for (let [i, [x, y, z, s, c, r]] of objects.entries()) {
      dummy.position.set(x, y, z)
      dummy.scale.set(s, s * (0.98 + r * 0.39), s)
      dummy.rotation.y = r * tau
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      if (Math.abs(x) + Math.abs(z) < 112) {
        for (let j = 0; j < 8 && twigs.count < 9000; j++) {
          let phi = r * tau + j * 2.4,
            dy = (j - 3) * 0.235,
            sz = s * (1.28 + rnd() * 0.25)
          dummy.position.set(x + Math.sin(phi) * s * 0.76, y + dy * s, z + Math.cos(phi) * s * 0.76)
          dummy.rotation.set(-dy, phi, 0, 'YXZ')
          dummy.scale.set(sz, sz, sz)
          dummy.updateMatrix()
          this.crowns.push(i)
          twigs.setMatrixAt(twigs.count++, dummy.matrix)
        }
      }
    }
    m.castShadow = m.receiveShadow = true
    m.frustumCulled = false
    this.scene.add(m, b.build(this.mat))
    this.canopy = m
    this.clumps = objects
    this.season(-1)
  }
  season(month) {
    if (this.month === month) return
    this.month = month
    let palette =
      month >= 8 && month < 11
        ? ['#c36024', '#bb3921', '#e39922', '#e9af36', '#647537', '#a88233']
        : month === 11 || (month >= 0 && month < 2)
          ? ['#7e8869', '#858c79', '#9ca590', '#bdbeaa', '#557660', '#496043']
          : ['#6d942e', '#93ad36', '#729437', '#b9ba36', '#45702f', '#598226']
    this.clumps.forEach((a, i) =>
      this.canopy.setColorAt(i, color(palette[a[4]]).multiplyScalar(0.86 + a[5] * 0.34)),
    )
    this.canopy.instanceColor.needsUpdate = true
    this.crowns.forEach((j, i) => {
      const a = this.clumps[j]
      this.twigs.setColorAt(i, color(palette[a[4]]).multiplyScalar(1.21 + a[5] * 0.4))
    })
    if (this.twigs.instanceColor) this.twigs.instanceColor.needsUpdate = true
  }
  landmarks() {
    let b = new Batch(),
      x = -84,
      z = -105
    for (let m of [-1, 1])
      for (let n of [-1, 1]) b.pipe(x + m * 2.7, 0, z + n * 2.7, 0.22, 0.19, 23, white, 6)
    for (let i = 5; i < 22; i += 5) b.box(x, i, z, 6, 0.18, 6, '#a39c8a')
    b.pipe(x, 20, z, 2.8, 5.8, 3, white, 18)
    b.pipe(x, 23, z, 5.8, 5.8, 7, white, 24)
    b.pipe(x, 30, z, 6.2, 0, 2.6, '#9b412e', 24)
    b.sign(x, 26.6, z + 5.82, 7, 4.9, white, 84)
    let group = b.build(this.mat)
    this.scene.add(group)
  }
  buildLot(b, h, high) {
    let { kind, x, z, dir: f, id, road } = h,
      idx = this.lots.indexOf(h),
      rnd = random(1 + idx * 631),
      pick = (a) => a[Math.floor(rnd() * a.length)]
    let box = (u, y, v, w, H, d, c, t) => b.box(x + u, y, z + v * f, w, H, d, c, t),
      sign = (u, y, v, w, H, c, t) => b.sign(x + u, y, z + v * f, w, H, c, t, f)
    let flat = (u, v, w, d, c, t = 13) => b.flat(x + u, 0.168, z + f * v, w, d, c, t),
      post = (u, y, v, r, R, H, c, n) => b.pipe(x + u, y, z + f * v, r, R, H, c, n)
    let project = this.t.s.projects.find((q) => q.site === id)
    if (project && kind === 'vacant') {
      flat(0, 0, 18, 16, '#b58a52')
      box(0, 0.32, 0, 14, 0.45, 12, '#b8b0a5')
      for (let j = 0; j < Math.min(2, Math.floor(project.progress / 25)); j++) {
        for (let m of [-1, 1])
          for (let n = -6; n <= 6; n += 2) box(n, 2 + j * 3, m * 5, 0.25, 3, 0.25, '#bc8953')
        box(0, 3.6 + j * 3, 0, 13, 0.24, 11, '#c59251')
      }
      if (project.progress > 74) b.roof(x, 6.8, z, 15, 12, 3, '#554b4a', white)
      return
    }
    if (kind === 'vacant') return
    if (kind === 'home') {
      let apt = ['Apartment', 'Retirement suite'].includes(h.style),
        wide = apt || h.style === 'Duplex',
        w = wide ? 18 : 11 + rnd() * 3,
        H = apt ? 10 : rnd() > 0.52 ? 6.55 : 3.7,
        d = wide ? 12 : 10,
        wall = pick(paints),
        roof = pick(roofs)
      box(0, H / 2, 0, w, H, d, wall, high ? 2 : 4)
      b.roof(x, H, z, w + 1, d + 1, 3.4, roof, wall, false, wide ? 3 : 0)
      box(-w * 0.2, H + 2.1, -1, 1, 3.4, 1.1, '#9a5542', 1)
      let side = wide ? 0 : w * 0.5 + 2.2
      flat(0, 6, 2, 4, '#f1e5d0')
      if (!wide) {
        box(side, 1.7, -0.2, 5.2, 3.4, 8.4, wall, 2)
        b.roof(x + side, 3.44, z, 9, 6, 1.73, roof, wall, true)
        sign(side, 1.56, 4.04, 4.35, 2.8, white, 11)
        flat(side, 5.85, 4.8, 4.4, '#ece1cd')
      }
      if (!high) return
      box(0, 0.48, d * 0.5 + 0.66, w * 0.64, 0.66, 1.7, '#c0b7a3', 13)
      for (let m of [-1, 1]) {
        box(m * w * 0.3, 1.83, d * 0.5 + 1.25, 0.19, 2.82, 0.19, white)
        box(m * w * 0.48, H / 2, d * 0.5, 0.24, H, 0.14, white)
      }
      b.roof(x, 3.12, z + f * (d * 0.5 + 0.6), 2.8, w * 0.71, 1.62, roof, white, true)
      box(0, 3.05, d * 0.5 + 0.72, w * 0.71, 0.18, 2.3, white)
      sign(0, 1.64, d * 0.5 + 0.03, 1.42, 2.4, white, 10)
      for (let m of [-1, 1])
        for (let i = 0; i < Math.round(H / 3.35); i++) {
          for (let j = 0; j < (wide ? 3 : 2); j++) {
            let u = m * (2.25 + j * (wide ? 2.3 : 2.14)),
              y = 2 + i * 3.05
            box(u, y, d * 0.5, 1.76, 1.84, 0.15, '#314543')
            sign(u, y, d * 0.5 + 0.087, 1.2, 1.76, white, 8)
            box(u, y - 0.86, d * 0.5 + 0.08, 1.59, 0.112, 0.21, white)
          }
          for (let j of [-2.7, 1.7]) box(m * w * 0.5, 2 + i * 3.05, j, 0.16, 1.59, 1.3, white, 8)
        }
      if (H > 5) sign(0, 5.1, d * 0.5 + 0.03, 1.35, 1.7, white, 8)
      box(-4, 0.79, -10, 14, 1.48, 0.17, '#b09369', 2)
      box(-2, 0.91, 7.6, 0.12, 1.46, 0.14, '#775237')
      box(-2, 1.59, 7.6, 0.47, 0.31, 0.53, '#2f4645')
      return
    }
    if (kind === 'park') {
      flat(0, 0, 23, 21, '#a8bd65', 15)
      flat(0, 5, 4, 7, '#f6e1b6')
      box(0, 0.62, -4, 13.4, 0.95, 6.8, '#96572e', 2)
      box(0, 3.6, -7, 13, 5.2, 0.4, '#255045')
      sign(0, 4.2, -6.72, 9, 1.65, white, 25)
      for (let m of [-1, 1]) {
        for (let n of [-7, -0.9]) post(m * 6.22, 1, n, 0.16, 0.16, 5.6, '#473a27')
        box(m * 5.62, 1.98, -1.36, 1.19, 2.1, 1.07, '#232225')
        for (let j of [1.6, 2.45]) box(m * 5.62, j, -0.79, 0.68, 0.68, 0.08, '#4b4640')
        for (let j = 0; j < 4; j++) {
          post(m * 9.3, 0, 7 - j * 5, 0.086, 0.081, 5.4, '#654129')
        }
      }
      for (let i of [0, 3]) {
        let x1 = x - 8 + i * 5.32,
          z1 = z + f * 8.4
        b.pipe(x1, 0.17, z1, 0.076, 0.061, 5.5, '#524538', 6)
        b.sign(x1 + 0.47, 5.03, z1, 0.96, 1.29, i % 2 ? '#ef723f' : '#e7b334', 0)
      }
      b.roof(x, 6.45, z - f * 4, 15, 8.4, 2.56, '#417062', '#d58a49', false, 3)
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 19; i++) {
          let y = 5.4 - Math.sin((i / 18) * Math.PI) * 1.45
          box(i - 9, y, 7 - j * 5, 1.06, 0.035, 0.042, iron)
          box(i - 9, y - 0.13, 7 - j * 5, 0.19, 0.24, 0.19, '#ffeb90')
        }
      for (let i = 0; i < 4; i++) box(-1.4 + i, 1.54, -4, 0.18, 0.93, 0.22, '#463325')
      return
    }
    if (['green', 'pool', 'water', 'field', 'cemetery', 'farm', 'square'].includes(kind)) {
      if (kind === 'water' || kind === 'pool') {
        flat(0, 0, 18, 15, white)
        b.flat(x, 0.19, z, 17, 14, '#70d1ed', 19)
        box(0, 0.5, 6, 2, 0.6, 6, wood, 2)
      }
      if (kind === 'square') {
        flat(0, -1, 19, 17, '#eac49d')
        for (let j = 0; j < 6; j++) {
          let u = (j % 3) * 5 - 5,
            v = j < 3 ? -6 : 2
          box(u, 1, v, 3.4, 1.6, 1.7, '#9a6c40', 2)
          for (let m of [-1, 1]) box(u + m * 1.58, 2, v, 0.12, 2, 0.15, wood)
          b.roof(x + u, 2.83, z + f * v, 4.6, 3.8, 1.3, j % 2 ? '#d6993b' : '#b9442e', white, false, 1.5)
        }
      }
      if (kind === 'field') {
        flat(0, 0, 18, 14, '#ffffff')
        b.flat(x, 0.185, z, 17.5, 13.5, id === 'court' ? '#b96e49' : '#84a54a', 15)
        box(0, 0.21, 0, 0.12, 0.025, 13.5, white)
        for (let m of [-1, 1]) {
          box(m * 8, 1.6, 0, 0.15, 3.2, 0.15, white)
          box(m * 8, 3.1, 0, 0.14, 0.96, 2.2, white)
        }
      }
      if (kind === 'cemetery')
        for (let i = 0; i < 24; i++)
          box((i % 6) * 2.7 - 6.4, 0.76, Math.floor(i / 6) * 3.4 - 5, 1, 1.3, 0.4, '#c9bfaf')
      if (kind === 'farm') {
        box(0, 2.7, 0, 14, 5.4, 11, '#a23723', 2)
        b.roof(x, 5.4, z, 15, 12, 4, dark, '#ad4028')
        post(9, 0, -5, 2, 2, 9, '#bbbbae', 12)
        post(9, 9, -5, 2.2, 0, 1.8, dark)
      }
      if (id === 'fountain' || id === 'grove') {
        post(0, 0.2, 0, 4, 4, 0.8, white, 16)
        post(0, 1, 0, 3.55, 3.55, 0.11, '#679eaa', 18)
        post(0, 1, 0, 0.65, 0.4, 2.87, white)
      }
      if (id === 'play') {
        for (let m of [-1, 1]) box(m * 3, 1.7, 0, 0.17, 3.42, 0.2, wood)
        box(0, 3.35, 0, 6, 0.2, 0.2, wood)
      }
      return
    }
    let hall = id === 'hall',
      church = kind === 'church',
      warehouse = ['garage', 'fire', 'industry', 'utility'].includes(kind),
      tower = hall || church
    let w = hall ? 20 : church ? 13 : warehouse ? 18 : kind === 'hospital' ? 20.5 : 19 + rnd() * 2,
      d = hall ? 14 : 13,
      H = hall
        ? 10.6
        : id === 'hotel'
          ? 17
          : kind === 'hospital'
            ? 16
            : church
              ? 8
              : warehouse
                ? 6.4
                : kind === 'school'
                  ? 8
                  : 7.7 + (idx % 3) * 1.65
    let wall = hall
      ? '#ad5238'
      : church
        ? white
        : kind === 'hospital'
          ? '#e5dac2'
          : kind === 'police'
            ? '#9b947c'
            : kind === 'fire'
              ? '#a03826'
              : pick(masonry)
    let accent = swatches[id] || pick(['#21433d', '#7d402c', '#274354'])
    if (!hall) flat(0, 0.3, 23, 16, '#d3cbbb')
    box(0, H / 2, 0, w, H, d, wall, 1)
    box(0, 0.58, 0, w + 0.15, 0.84, d + 0.17, '#92867a', 13)
    flat(0, -10, 23, 5, '#d3bfaa')
    for (let m of [-1, 1]) {
      if (!tower) {
        box(m * w * 0.48, H * 0.48, 0, 0.39, H * 0.99, d + 0.6, '#c0936f', 1)
      }
      box(m * w * 0.49, H + 0.48, 0, 0.35, 0.44, d + 0.42, white)
      box(0, H + 0.48, m * d * 0.49, w + 0.19, 0.44, 0.3, white)
      if (high) {
        for (let k = 0; k < 3; k++) {
          let u = m * (7.2 + k * 1.3)
          box(u, 0.55, 7.15, 1.28, 0.84, 0.7, '#456035')
          for (let j = 0; j < 4; j++)
            box(
              u + rnd() - 0.51,
              1 + rnd() * 0.25,
              7.15 + rnd() * 0.44,
              0.17,
              0.2,
              0.21,
              pick(['#f25235', '#ea932e', '#edcb87', '#f48487']),
            )
        }
      }
    }
    if (high && !tower) {
      for (let side of [-1, 1]) {
        let u = side * w * 0.5
        for (let j = -2; j <= 2; j++) {
          box(u + 0.27 * side, 3.46, j * 2.4, 1.03, 0.29, 2.3, accent)
          box(u + 0.79 * side, 3.36, j * 2.4, 0.14, 0.15, 2.29, white)
        }
        box(u + side * 0.07, 4.36, 0, 0.23, 1.35, d - 0.21, accent)
        let a = z - side * 5.5,
          k = z + side * 5.5,
          l = x + u + side * 0.2
        b.face([l, 3.76, k], [l, 3.76, a], [l, 4.93, a], [l, 4.93, k], white, 24 + idx)
      }
    }
    box(0, H - 0.37, 0, w + 0.44, 0.25, d + 0.44, white)
    box(0, H + 0.11, 0, w + 0.76, 0.32, d + 0.76, white)
    for (let m of [-1, 1]) {
      for (let j = -2; j <= 2; j++) {
        for (let y = 2.1; y < H - 1; y += 3.2)
          b.sign(x + j * w * 0.16, y, z - f * (d / 2 + 0.03), 1.71, 2.22, white, 8, -f)
        if (!tower) box(m * w * 0.5, 2.17, j * 2.45, 0.21, 2.86, 1.91, white, 9)
      }
    }
    if (!tower && !warehouse) {
      box(0, 4.2, -d / 2 - 0.11, w - 0.35, 1.36, 0.42, accent)
      b.sign(x, 4.22, z - f * (d / 2 + 0.34), w * 0.68, 1.42, white, 24 + Math.min(idx, sites.length - 1), -f)
      for (let i = -1; i <= 1; i++) {
        b.sign(x + i * w * 0.3, 1.94, z - f * (d / 2 + 0.07), w * 0.27, 3.2, white, i ? 9 : 10, -f)
        box(i * w * 0.3, 3.49, -d / 2 - 0.85, w * 0.28, 0.28, 1.96, accent)
        box(i * w * 0.3, 3.38, -d / 2 - 1.83, w * 0.28, 0.14, 0.09, white)
      }
    }
    if (tower) {
      b.roof(x, H + 0.26, z, w + 1, d + 1, 3.6, '#485053', white, false, church ? 0 : 4)
      let tw = hall ? 4.6 : 3.5,
        base = H + 2.4
      box(0, base + 3, 1, tw, 6.4, tw, white, 2)
      for (let j of [0, 1, 5.86, 6.6]) box(0, base + j, 1, tw + 0.68, 0.31, tw + 0.68, white)
      if (hall) {
        for (let m of [-1, 1]) {
          b.sign(x, base + 3.53, z + f + m * (tw / 2 + 0.027), 3.73, 3.73, white, 12, m)
          box(m * (tw / 2 + 0.03), base + 3.55, 1, 0.05, 3.67, 3.67, white, 12)
        }
      } else sign(0, base + 3.7, 1 + tw / 2 + 0.04, 1.8, 3, white, 8)
      let y = base + 6.78
      b.roof(x, y, z + f, tw + 0.5, tw + 0.5, 2.1, '#2e4748', dark, false, tw / 2)
      post(0, y + 1.46, 1, 1.43, 1.2, 1.07, white)
      post(0, y + 2.46, 1, 1.7, 0, church ? 6 : 3.77, '#315857')
      post(0, y + 5.84, 1, 0.089, 0.045, 2.4, '#e4b35e')
      if (hall) b.sign(x + 1.03, y + 7.36, z + f, 2.12, 1.23, white, 18)
      box(0, 0.51, d / 2 + 1, 10, 0.92, 3.3, '#d1c3ab', 13)
      for (let col of [-4, -1.47, 1.47, 4]) {
        post(col, 0.91, d / 2 + 1.34, 0.4, 0.32, H - 2, white, 10)
        box(col, 1.1, d / 2 + 1.34, 0.98, 0.66, 1, white)
        box(col, H - 1.3, d / 2 + 1.34, 0.89, 0.54, 0.89, white)
      }
      box(0, H - 0.72, d / 2 + 1, 10.32, 1.13, 3.32, white)
      b.roof(x, H - 0.1, z + f * (d / 2 + 1), 4, 11.1, 2.8, '#465157', white, true)
      box(0, H - 1, d / 2 + 2.59, 9.55, 1.04, 0.2, '#544135')
      sign(0, H - 1, d / 2 + 2.71, 8.96, 0.98, white, 24 + idx)
      sign(0, H + 0.74, d / 2 + 2.99, 1.23, 1.23, white, 12)
      sign(0, 2.47, d / 2 + 0.05, 2.72, 3.2, white, 10)
    } else {
      box(0, H + 0.25, 0, w - 0.55, 0.24, d - 0.55, '#655d54', 14)
      for (let j = 0; j < 2; j++) {
        box(-5 + j * 8, H + 0.98, -2, 2.5, 1.35, 2.1, '#a9a69c')
        box(-5 + j * 8, H + 1.68, -2, 2.27, 0.09, 1.85, '#444947')
        if (high) {
          for (let v = 0; v < 5; v++)
            box(-5 + j * 8, H + 0.62 + v * 0.18, -0.934, 2.29, 0.082, 0.09, '#4d504e')
          box(-5 + j * 8, H + 0.53, -3.89, 0.47, 0.46, 1.8, '#97918a')
          post(-5 + j * 8, H + 1.7, -2, 0.82, 0.82, 0.15, '#343536', 10)
          for (let i = -3; i <= 3; i++) box(-5 + j * 8 + i * 0.2, H + 1.87, -2, 0.05, 0.045, 1.48, '#898982')
        }
      }
      for (let m of [-1, 1]) {
        box(m * (w / 2 - 0.37), H / 2, d / 2, 0.63, H, 0.56, '#edcfac', 1)
        box(m * (w / 2 - 0.37), 0.86, d / 2, 1.05, 1.44, 0.8, white, 13)
      }
      for (let i = -1; i <= 1; i++) {
        let u = i * w * 0.295
        sign(
          u,
          2.03,
          d / 2 + 0.04,
          w * 0.25,
          3.46,
          white,
          warehouse ? (kind === 'fire' ? 17 : 11) : i === 0 ? 10 : 9,
        )
        if (!warehouse) {
          let a = x + u - w * 0.126,
            k = x + u + w * 0.126,
            v = z + f * d * 0.5
          b.face([a, 3.23, v + f * 1.65], [k, 3.23, v + f * 1.65], [k, 4, v], [a, 4, v], accent)
          if (f < 0) b.face([k, 3.23, v - 1.65], [a, 3.23, v - 1.65], [a, 4, v], [k, 4, v], accent)
          box(u, 3.18, d / 2 + 1.63, w * 0.253, 0.38, 0.1, accent)
          box(u, 3.02, d / 2 + 1.63, w * 0.253, 0.07, 0.13, white)
        }
      }
      box(0, 4.62, d * 0.5 + 0.22, w - 0.62, 1.44, 0.56, accent)
      box(0, 5.45, d * 0.5 + 0.28, w + 0.26, 0.24, 0.78, white)
      sign(0, 4.63, d * 0.5 + 0.52, w * 0.72, 1.41, white, 24 + Math.min(idx, sites.length - 1))
    }
    for (let l = 0; l < (tower ? 2 : Math.floor((H - 5.1) / 2.86)); l++) {
      let y = tower ? 2.93 + l * 4.13 : 6.77 + l * 3.04
      for (let j = -3; j <= 3; j++) {
        let u = (j * w) / 7.6
        if (tower && Math.abs(j) < 2) continue
        box(u, y, d * 0.5, 1.57, 2.31, 0.23, white)
        sign(u, y, d * 0.5 + 0.13, 1.37, 2.12, white, 8)
        box(u, y - 1.12, d * 0.5 + 0.08, 1.88, 0.22, 0.48, white)
        if (tower) box(u, y + 1.21, d * 0.5 + 0.08, 1.92, 0.29, 0.51, white)
        if (high && j !== 0 && Math.abs(j) < 3)
          for (let m of [-1, 1]) box(m * w * 0.5, y, j * 2.29, 0.2, 2.05, 1.36, white, 8)
      }
    }
    if (high)
      for (let u = -w / 2 + 0.47; u < w / 2; u += 1) box(u, H - 0.12, d * 0.5 + 0.1, 0.42, 0.48, 0.52, white)
    if (kind === 'hospital') {
      box(0, H + 0.9, d / 2, 4.46, 4.43, 0.5, white)
      sign(0, H + 0.9, d / 2 + 0.26, 4, 4, white, 85)
    }
    if (kind === 'theater') {
      box(8.32, 7.7, d / 2 + 1.38, 1.6, 9.6, 1, '#a32923')
      for (let j = 0; j < 15; j++) box(8.32, 3.6 + j * 0.6, d / 2 + 1.94, 1.26, 0.12, 0.13, '#f6c254')
    }
  }
  update(cam, month) {
    this.season(month)
    const t = this.t,
      s = t.s,
      ax = grid(cam.x),
      az = grid(cam.z),
      key = [ax, az, s.projects[0]?.site, Math.floor((s.projects[0]?.progress || 0) / 25), this.homes].join()
    if (key === this.last) return
    this.last = key
    let zones = new Map()
    for (let h of this.lots) {
      let x = Math.floor(h.x / 64) * 64 + 32,
        z = Math.floor(h.z / 64) * 64 + 32,
        k = x + ',' + z
      if (!zones.has(k)) zones.set(k, { x, z, lots: [] })
      zones.get(k).lots.push(h)
    }
    for (let [k, zone] of zones) {
      let dist = Math.hypot(zone.x - ax, zone.z - az),
        hi = dist < 125 || Math.hypot(zone.x, zone.z) < 108,
        ver =
          zone.lots
            .map(
              (b) => b.kind + (s.projects[0]?.site === b.id ? Math.floor(s.projects[0].progress / 25) : ''),
            )
            .join('') + hi
      let prev = this.meshes.get(k)
      if (prev && prev.ver === ver) continue
      if (prev) {
        this.scene.remove(prev.mesh)
        prev.mesh.geometry.dispose()
      }
      let b = new Batch()
      for (let h of zone.lots) this.buildLot(b, h, hi)
      let mesh = b.build(this.mat)
      this.scene.add(mesh)
      this.meshes.set(k, { mesh, ver })
    }
  }
}
