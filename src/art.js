import * as T from 'three'
import { sites } from './catalog.js'
export const tau = Math.PI * 2
export const random = (seed) => () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
export const color = (c) => new T.Color(c)
export function paint(w, h, fn) {
  const can = document.createElement('canvas')
  can.width = w
  can.height = h
  fn(can.getContext('2d'), w, h)
  let tex = new T.CanvasTexture(can)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
const signNames = {
  park: 'WILLOW  •  LIVE',
  bar: 'THE COPPER FOX',
  cafe: 'JUNIPER  COFFEE',
  diner: 'MAPLE DINER',
  hospital: '✚  MEMORIAL',
  hall: 'TOWN HALL',
  fire: 'FIRE DEPT.  01',
  pub: 'HIGHLAND TAP',
  theater: 'R I A L T O',
  police: 'POLICE',
  books: 'BIRCH   BOOKS',
  store: 'MAIN ST  MARKET',
  library: 'LIBRARY',
}
export const swatches = {
  bar: '#235342',
  cafe: '#365a58',
  diner: '#952e25',
  fire: '#b53628',
  pub: '#4e2921',
  theater: '#a22f24',
  books: '#895331',
  hall: '#663b2b',
  police: '#244365',
  hospital: '#a33225',
  store: '#455d38',
  park: '#243e42',
}
export function atlas() {
  let rnd = random(450)
  return paint(3072, 3072, (g) => {
    const tile = (i, fn) => {
      g.save()
      g.translate((i % 12) * 256, Math.floor(i / 12) * 256)
      g.beginPath()
      g.rect(0, 0, 256, 256)
      g.clip()
      fn()
      g.restore()
    }
    const fill = (c, x = 0, y = 0, w = 256, h = 256) => {
      g.fillStyle = c
      g.fillRect(x, y, w, h)
    }
    const line = (c, w, x, y, u, v) => {
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(u, v)
      g.lineWidth = w
      g.strokeStyle = c
      g.stroke()
    }
    function noise(n = 4400, a = 0.1) {
      for (let j = 0; j < n; j++) {
        let k = rnd() < 0.5 ? 0 : 255
        fill(
          'rgba(' + k + ',' + k + ',' + k + ',' + rnd() * a + ')',
          rnd() * 256,
          rnd() * 256,
          rnd() * 2 + 0.3,
          rnd() * 2 + 0.2,
        )
      }
    }
    function glazing(x, y, w, h, cols, rows, dark = false) {
      fill('#29252a', x - 2, y - 2, w + 4, h + 4)
      let grad = g.createLinearGradient(x, y, x + w * 0.2, y + h)
      grad.addColorStop(0, dark ? '#293538' : '#273238')
      grad.addColorStop(0.46, dark ? '#536d72' : '#65797b')
      grad.addColorStop(0.5, '#465151')
      grad.addColorStop(1, '#1c2728')
      fill(grad, x, y, w, h)
      fill('#ffffff18', x + 2, y, w * 0.35, h)
      fill('#ffffff12', x + w * 0.8, y, w * 0.15, h)
      fill('#17131659', x, y, w, 6)
      for (let i = 0; i <= cols; i++) fill(dark ? '#252e2c' : '#f4dfbb', x + (w * i) / cols - 1, y, 2, h)
      for (let i = 0; i <= rows; i++) fill(dark ? '#252e2c' : '#ffebcd', x, y + (h * i) / rows - 1, w, 2)
      if (rnd() < 0.42) fill('#ffd68e51', x + 1, y + 2, w - 2, h * 0.32)
    }
    tile(0, () => fill('#ffffff'))
    for (let i = 1; i <= 7; i++)
      tile(i, () => {
        fill('#aea69c')
        let slate = i === 3,
          h = i === 2 ? 12 : slate ? 10 : 6
        for (let r = 0; r <= 256 / h; r++)
          for (let x = -(r % 2) * h * 1.3; x < 256; x += h * (i === 2 ? 30 : 2.6)) {
            let v = Math.floor(222 + rnd() * 32 - (slate ? 15 : 0))
            fill(
              'rgb(' + v + ',' + (v - 3) + ',' + (v - 5) + ')',
              x,
              r * h,
              h * (i === 2 ? 30 : 2.6) - 0.7,
              h - 0.8,
            )
            if (i === 2) fill('#00000030', x, r * h, 256, 1.5)
          }
        if (i >= 4)
          for (let r = 0; r < 3; r++)
            for (let c = 0; c < 5; c++) {
              let x = 10 + c * 51,
                y = 10 + r * 85
              fill('#00000060', x - 4, y - 3, 39, 73)
              fill('#f1ebdf', x - 3, y - 2, 37, 69)
              glazing(x, y, 30, 62, 2, 3, i === 6)
              fill('#fff3d9', x - 4, y + 64, 39, 5)
            }
        noise()
      })
    tile(8, () => {
      fill('#fff2d9')
      glazing(14, 13, 228, 228, 2, 3)
      noise()
    })
    tile(9, () => {
      fill('#353631')
      glazing(3, 4, 250, 248, 4, 2, true)
      for (let j = 0; j < 4; j++) {
        let x = 34 + j * 62
        line('#35332d', 2, x, 2, x, 52)
        fill('#ffc56d', x - 10, 51, 20, 8)
        fill('#fff6c9', x - 7, 58, 14, 6)
      }
      for (let j = 0; j < 12; j++) fill('#d7ae704d', rnd() * 240, 204 + rnd() * 25, 16, 20)
      noise()
    })
    tile(10, () => {
      fill('#faf2d8')
      fill('#334841', 13, 5, 230, 248)
      glazing(37, 21, 182, 108, 3, 2)
      fill('#243c35', 35, 145, 184, 90)
      fill('#e2ae61', 193, 146, 14, 9)
    })
    tile(11, () => {
      fill('#f7ecd6')
      for (let j = 0; j < 10; j++) fill('#b6ad9e', 0, 26 * j, 256, 2)
      glazing(8, 37, 240, 40, 5, 1, true)
    })
    tile(12, () => {
      fill('#504332')
      g.translate(128, 128)
      g.beginPath()
      g.arc(0, 0, 121, 0, tau)
      g.fillStyle = '#ffedbf'
      g.fill()
      for (let i = 0; i < 60; i++) {
        line('#322f29', i % 5 ? 2 : 7, 0, -115, 0, i % 5 ? -110 : -93)
        g.rotate(tau / 60)
      }
      line('#252720', 11, 0, 0, -62, -40)
      line('#252720', 7, 0, 0, 47, -83)
    })
    tile(13, () => {
      fill('#ded9c6')
      for (let i = 0; i < 4; i++) {
        line('#b9b5a9', 1, 64 * i, 0, 64 * i, 256)
        line('#c7c3b1', 1, 0, 64 * i, 256, 64 * i)
      }
      noise(9500, 0.09)
    })
    tile(14, () => {
      fill('#bbb7ad')
      noise(29000, 0.23)
    })
    tile(15, () => {
      fill('#ebe4cc')
      for (let j = 0; j < 16; j++) fill('#6683461a', j * 16, 0, 8, 256)
      noise(19000, 0.19)
    })
    tile(16, () => {
      fill('#f7e4b7')
      for (let i = 0; i < 10; i++) fill('#bc402a', i * 28, 0, 15, 256)
    })
    tile(17, () => {
      fill('#883323')
      glazing(5, 28, 246, 147, 4, 2, true)
      for (let i = 0; i < 3; i++) line('#471714', 4, 0, 180 + i * 25, 256, 180 + i * 25)
    })
    tile(18, () => {
      fill('#fbecbd')
      for (let j = 0; j < 13; j++) if (j % 2 === 0) fill('#b53c31', 0, j * 19.7, 256, 19.7)
      fill('#32455d', 0, 0, 115, 138)
      for (let j = 0; j < 6; j++) for (let m = 0; m < 6; m++) fill('#fff7e3', 8 + m * 19, 10 + j * 22, 4, 5)
    })
    tile(19, () => {
      fill('#5897a4')
      for (let j = 0; j < 450; j++) fill('#dae6d842', rnd() * 256, rnd() * 256, 2 + rnd() * 42, 1)
    })
    for (let i = 0; i < sites.length; i++)
      tile(24 + i, () => {
        let [id, , , name] = sites[i],
          txt = signNames[id] || name.toUpperCase()
        fill(swatches[id] || ['#354e50', '#884235', '#31435c', '#484b3f'][i % 4])
        g.strokeStyle = '#e9c998'
        g.lineWidth = 2
        g.strokeRect(4, 13, 248, 230)
        g.scale(1, 5)
        g.fillStyle = '#fff2d5'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.font = 'bold 27px ' + (i % 2 ? 'Georgia' : 'Arial')
        g.fillText(txt, 128, 27, 227)
      })
    tile(84, () => {
      fill('#eae4cc')
      g.fillStyle = '#31483f'
      g.textAlign = 'center'
      g.scale(1, 2.9)
      g.font = 'bold 52px Georgia'
      g.fillText('WILLOW', 128, 42, 240)
      g.font = 'bold 35px Arial'
      g.fillText('C R E E K', 128, 78, 226)
    })
    tile(85, () => {
      fill('#faf3dc')
      fill('#d93326', 102, 28, 52, 200)
      fill('#d93326', 28, 102, 200, 52)
    })
    tile(86, () => {
      fill('#b52d21')
      g.fillStyle = 'white'
      g.font = 'bold 93px Arial'
      g.fillText('STOP', 7, 158, 240)
    })
  })
}
// Interleaved city features share an atlas. Mesh chunks are culled independently.
export class Batch {
  constructor() {
    this.v = []
    this.n = []
    this.c = []
    this.uv = []
    this.idx = []
  }
  face(a, b, c, d, col, t = 0) {
    const v = this.v.length / 3,
      x = b[0] - a[0],
      y = b[1] - a[1],
      z = b[2] - a[2],
      u = c[0] - a[0],
      w = c[1] - a[1],
      k = c[2] - a[2]
    let nx = y * k - z * w,
      ny = z * u - x * k,
      nz = x * w - y * u,
      len = Math.hypot(nx, ny, nz) || 1
    const clr = typeof col === 'object' ? col : color(col)
    let l = ((t % 12) + 0.012) / 12,
      r = l + 0.976 / 12,
      bt = 1 - (Math.floor(t / 12) + 0.988) / 12,
      up = bt + 0.976 / 12
    this.idx.push(v, v + 1, v + 2)
    if (d) this.idx.push(v, v + 2, v + 3)
    this.uv.push(l, bt, r, bt, r, up)
    if (d) this.uv.push(l, up)
    for (let p of d ? [a, b, c, d] : [a, b, c]) {
      this.v.push(...p)
      this.n.push(nx / len, ny / len, nz / len)
      this.c.push(clr.r, clr.g, clr.b)
    }
  }
  box(x, y, z, w, h, d, c, t = 0) {
    let a = x - w / 2,
      b = x + w / 2,
      f = z + d / 2,
      r = z - d / 2,
      u = y + h / 2,
      l = y - h / 2
    let q = typeof c === 'object' ? c : color(c)
    this.face([a, l, f], [b, l, f], [b, u, f], [a, u, f], q, t)
    this.face([b, l, r], [a, l, r], [a, u, r], [b, u, r], q, t)
    this.face([b, l, f], [b, l, r], [b, u, r], [b, u, f], q, t)
    this.face([a, l, r], [a, l, f], [a, u, f], [a, u, r], q, t)
    this.face([a, u, f], [b, u, f], [b, u, r], [a, u, r], q, t)
    if (l > 0.18) this.face([a, l, r], [b, l, r], [b, l, f], [a, l, f], q, t)
  }
  flat(x, y, z, w, d, c, t = 0) {
    this.face(
      [x - w / 2, y, z + d / 2],
      [x + w / 2, y, z + d / 2],
      [x + w / 2, y, z - d / 2],
      [x - w / 2, y, z - d / 2],
      c,
      t,
    )
  }
  sign(x, y, z, w, h, c, t, dir = 1) {
    let a = x - (dir * w) / 2,
      b = x + (dir * w) / 2
    this.face([a, y - h / 2, z], [b, y - h / 2, z], [b, y + h / 2, z], [a, y + h / 2, z], c, t)
  }
  pipe(x, y, z, r, R, h, c, n = 8) {
    let f = (i, w, H) => [x + w * Math.sin((i * tau) / n), H, z + w * Math.cos((i * tau) / n)]
    for (let i = 0; i < n; i++) {
      this.face(f(i, r, y), f(i + 1, r, y), f(i + 1, R, y + h), R ? f(i, R, y + h) : null, c)
      if (R) this.face(f(i, R, y + h), f(i + 1, R, y + h), [x, y + h, z], null, c)
    }
  }
  roof(x, y, z, w, d, r, c, wall, across = false, hip = 0) {
    const point = (a, b, j) => (across ? [x + j, y + b, z - a] : [x + a, y + b, z + j])
    for (let m of [1, -1]) {
      let a = point((-m * w) / 2, 0, (m * d) / 2),
        b = point((m * w) / 2, 0, (m * d) / 2),
        top = point(m * (w / 2 - hip), r, 0)
      this.face(a, b, top, point(-m * (w / 2 - hip), r, 0), c, 3)
      this.face(b, point((m * w) / 2, 0, (-m * d) / 2), top, null, hip ? c : wall, hip ? 3 : 2)
    }
  }
  build(mat) {
    let g = new T.BufferGeometry()
    for (let [name, a, n] of [
      ['position', this.v, 3],
      ['normal', this.n, 3],
      ['color', this.c, 3],
      ['uv', this.uv, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(a, n))
    g.setIndex(this.idx)
    let m = new T.Mesh(g, mat)
    m.receiveShadow = m.castShadow = true
    return m
  }
}
export function skyMap() {
  let rnd = random(412)
  return paint(2048, 1024, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, 540)
    for (let [o, c] of [
      [0, '#2764a4'],
      [0.48, '#4a92d1'],
      [0.72, '#76b3df'],
      [0.88, '#afdaeb'],
      [0.965, '#ffe2b3'],
      [1, '#fff1c9'],
    ])
      grad.addColorStop(o, c)
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    for (let j = 0; j < 95; j++) {
      let x = rnd() * w,
        y = 300 + rnd() * 210,
        s = 0.26 + (520 - y) / 230
      for (let k = 0; k < 18; k++) {
        const r = (8 + rnd() * 33) * s,
          a = x + rnd() * 130 * s,
          b = y - rnd() * r * 0.9
        let l = g.createRadialGradient(a, b, 1, a, b, r)
        l.addColorStop(0, '#fffbed99')
        l.addColorStop(0.5, '#fff9e949')
        l.addColorStop(1, '#ffebcc00')
        g.fillStyle = l
        g.fillRect(a - r, b - r, r * 2, r * 2)
      }
    }
  })
}
