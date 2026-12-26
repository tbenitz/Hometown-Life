import {
  date,
  stamp,
  DAY,
  clamp,
  time,
  currency as money,
  shifts,
  serviceName,
  jobs,
  skills,
  hobbies,
  syllabus,
  colors,
  skins,
  hair,
  events,
  venues,
  cars,
  pretty,
  byTitle,
} from './catalog.js'
import { residentJob, ageStage, school } from './town.js'
import { Simulation, emergency } from './simulation.js'
import { icon as I, crest, concert } from './icons.js'
import { load, save, slots, validate } from './storage.js'
export const $ = (id) => document.getElementById(id)
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const btn = (k, text, ic, cls = 'btn', title = '') =>
  '<button class="' +
  cls +
  '" data-do="' +
  k +
  '" ' +
  (title ? 'title="' + esc(title) + '" aria-label="' + esc(title) + '"' : '') +
  '>' +
  I(ic, cls === 'round' ? 21 : 18) +
  text +
  '</button>'
const line = (k, title, sub, ic, tail = '', picture = '') =>
  '<button class="line" data-do="' +
  k +
  '">' +
  (picture || (ic ? '<span class="bubble">' + I(ic) + '</span>' : '')) +
  '<span><b>' +
  esc(title) +
  '</b><small>' +
  esc(sub) +
  '</small></span>' +
  (tail || I('ChevronRight', 16)) +
  '</button>'
const head = (s) => '<div class="eyebrow">' + s + '</div>'
const note = (s) => '<p class="note">' + s + '</p>'
const info = (k, v) => '<div class="stat"><small>' + k + '</small><strong>' + esc(v) + '</strong></div>'
const meter = (k, v) =>
  '<div><div class="between"><small>' +
  k +
  '</small><b>' +
  Math.round(v) +
  '</b></div><div class="meter"><i style="width:' +
  clamp(v) +
  '%;background:' +
  (v < 30 ? '#d88352' : '') +
  '"></i></div></div>'
const div = (cls, html) => '<div class="' + cls + '">' + html + '</div>'
const group = (...nodes) => div('two', nodes.join(''))
const list = (a, fn) => div('list', a.map(fn).join('') || '<small>Nothing here yet.</small>')
const opts = (a, val) =>
  a
    .map((i) => '<option ' + (String(val) === String(i) ? 'selected' : '') + '>' + esc(i) + '</option>')
    .join('')
const search = (placeholder = 'Search by name') =>
  '<input id="query" type="search" placeholder="' + placeholder + '" autocomplete="off">'
const ava = (p) =>
  '<svg viewBox="0 0 48 48" class="avatar" aria-hidden="true"><rect width="48" height="48" fill="' +
  ['#ebcda3', '#b4ccbd', '#dfc5bf', '#c1cadc'][p.id % 4] +
  '"/><ellipse cx="24" cy="48" rx="18" ry="13" fill="' +
  colors[p.shirt] +
  '"/><path d="M11 22C7 0 41-1 37 24L39 33H10Z" fill="' +
  (p.age >= 63 ? '#998e81' : hair[p.hair]) +
  '"/><rect x="19" y="27" width="10" height="12" rx="4" fill="' +
  skins[p.skin] +
  '"/><ellipse cx="24" cy="22" rx="11" ry="13" fill="' +
  skins[p.skin] +
  '"/><path d="' +
  (p.style % 2
    ? 'M12 24Q7 6 25 6Q40 9 35 21L29 13Q21 20 12 18Z'
    : 'M10 23Q8 3 24 6Q39 5 37 24L33 16L15 14Z') +
  '" fill="' +
  (p.age >= 63 ? '#dbd5c6' : hair[p.hair]) +
  '"/><circle cx="20" cy="23" r="1" fill="#251918"/><circle cx="28" cy="23" r="1" fill="#251918"/><path d="M21 28 Q24 30 27 28" fill="none" stroke="#773c30" stroke-linecap="round"/></svg>'
const typeIcon = (b) =>
  ({
    home: 'House',
    hospital: 'Hospital',
    clinic: 'Stethoscope',
    fire: 'Flame',
    police: 'Shield',
    park: 'Music',
    pub: 'Beer',
    school: 'GraduationCap',
    cafe: 'Coffee',
    theater: 'Film',
    civic: 'Landmark',
    green: 'Trees',
    industry: 'HardHat',
    water: 'Sunset',
    vacant: 'LandPlot',
    church: 'Church',
    field: 'Dumbbell',
    cemetery: 'Leaf',
    garage: 'Car',
  })[b.kind] || 'Store'
const modes = {
  observer: 'Town Observer',
  life: 'Live a Life',
  generations: 'Generational Mode',
  builder: 'Community Builder',
}
const weather = {
  Sunny: 'Sun',
  Cloudy: 'Cloud',
  Fog: 'CloudFog',
  Rain: 'CloudRain',
  Thunderstorm: 'CloudLightning',
  Snow: 'Snowflake',
  Blizzard: 'Snowflake',
  'Heat wave': 'SunMedium',
}
const rateName = (r) => (r < 1 ? 'Real time' : r + '×')
const active = (p) => p && p.alive && !p.away
const personRow = (p) =>
  line(
    'person:' + p.id,
    p.name,
    p.age + ' · ' + (p.alive ? p.away || residentJob(p) : 'In memoriam') + ' · ' + p.activity,
    '',
    '',
    ava(p),
  )
const setting = (s, k, title, min = 0, max = 4, step = 0.25) =>
  '<label><span class="between">' +
  title +
  '<b id="v-' +
  k +
  '">' +
  s.o[k] +
  '</b></span><input data-opt="' +
  k +
  '" type="range" min="' +
  min +
  '" max="' +
  max +
  '" step="' +
  step +
  '" value="' +
  s.o[k] +
  '"></label>'
const modeNow = (s, r) => (s.mode === 'observer' ? 'Observe the town' : r?.name || modes[s.mode])
const bio = (p) =>
  div(
    'head',
    ava(p) +
      div(
        'grow',
        '<h2>' +
          esc(p.name) +
          '</h2><small>' +
          p.age +
          ' years · ' +
          esc(p.alive ? p.away || residentJob(p) : 'In memoriam') +
          '</small>',
      ),
  )
export class UI {
  constructor(t, v) {
    this.t = t
    this.v = v
    this.speed = 1
    this.stack = []
    this.running = true
    this.pins = []
    this.group = 'All'
    this.limit = 45
    this.query = ''
    $('ui').innerHTML =
      '<div id="pins"></div><button id="town" data-do="modes" class="card"></button><div id="clock" class="card"></div><div id="tools"></div><div id="zoom">' +
      btn(
        'north',
        '<b>N</b><svg width="16" height="20" viewBox="0 0 16 20"><path fill="#bb563d" d="M8 0L14 10H2Z"/><path fill="#547966" d="M8 20L14 10H2Z"/></svg>',
        '',
        'round compass',
        'Face north',
      ) +
      div('card', btn('in', '', 'Plus', '', 'Zoom in') + '<hr>' + btn('out', '', 'Minus', '', 'Zoom out')) +
      '</div><div id="dock" class="card"></div><button id="event" class="card" data-do="featured"></button><div id="action"></div><aside id="sheet"></aside><div id="toast" role="status"></div><div id="active" class="card"></div><div id="alerts"></div><div id="controls"></div><input hidden id="import" type="file" accept=".json">'
    this.static()
    this.hud()
    $('ui').onclick = (e) => {
      let a = e.target.closest('[data-do]')
      if (!a) return
      this.do(a.dataset.do).catch((err) => {
        console.error(err)
        this.toast(err.message)
      })
    }
    $('ui').oninput = (e) => this.input(e.target)
    $('ui').onchange = (e) => this.change(e.target)
    v.onselect = (kind, id) => this.open(kind, id)
    window.onkeydown = (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return
      if (e.key === 'Escape') {
        if (this.cinematic) this.hide()
        else if (this.page) this.close()
        else this.v.home()
        return
      }
      if (e.repeat) return
      if (e.code === 'Space' && !t.s.driving) {
        this.do('pause')
        e.preventDefault()
      }
      if (e.code === 'KeyH') this.hide()
      if (e.code === 'KeyM') this.open('map')
      if (e.code === 'KeyP') this.open(t.me ? 'phone' : 'people')
      if (e.code === 'KeyF' && t.me) this.do('drive')
      if (e.code === 'KeyC') this.do('perspective:' + (v.mode === 'First person' ? 'Street' : 'First person'))
      v.keys[e.code] = true
    }
    window.onkeyup = (e) => (v.keys[e.code] = false)
    window.onblur = () => (v.keys = {})
    window.addEventListener('resize', () => v.resize())
    $('world').addEventListener('pointerdown', () => {
      if (this.cinematic) this.hide()
    })
    for (let ev of ['pointerdown', 'pointerup', 'pointercancel'])
      $('controls').addEventListener(ev, (e) => {
        let b = e.target.closest('[data-hold]')
        if (b) {
          v.keys[b.dataset.hold] = ev === 'pointerdown'
          if (ev === 'pointerdown') b.setPointerCapture(e.pointerId)
        }
      })
  }
  static() {
    const s = this.t.s
    $('tools').innerHTML =
      btn('sound', '', this.sound ? 'Volume2' : 'VolumeX', 'round', this.sound ? 'Mute' : 'Enable sound') +
      btn('camera', '', 'Camera', 'round', 'Camera views') +
      btn('settings', '', 'Settings', 'round', 'Town settings')
    let items = [
      ['people', 'Residents', 'Users'],
      ['map', 'Town map', 'Map'],
      ['calendar', 'Events', 'CalendarDays'],
      ['news', 'Gazette', 'Newspaper'],
      ['services', 'Dispatch', 'Radio'],
    ]
    if (this.t.me) items[0] = ['phone', 'Phone', 'Smartphone']
    if (s.mode === 'builder') items[0] = ['build', 'Council', 'Landmark']
    $('dock').innerHTML = items
      .map(
        ([key, label, ic]) =>
          '<button class="' +
          (key === this.page ? 'sel' : '') +
          '" data-do="' +
          key +
          '">' +
          I(ic, 22) +
          label +
          ((key === 'services' && s.calls.length) || (key === 'calendar' && this.featured?.live)
            ? '<i></i>'
            : '') +
          '</button>',
      )
      .join('')
    $('action').innerHTML =
      s.mode === 'observer'
        ? btn('create:life', 'Live a life' + I('ArrowUpRight', 17), 'UserRoundPlus', '')
        : s.mode === 'builder'
          ? btn('modes', 'Change mode', 'Waypoints', '')
          : btn('life', 'My life' + I('ChevronRight', 15), 'UserRound', '')
    $('zoom').style.visibility = this.page ? 'hidden' : ''
    $('controls').innerHTML =
      this.t.me && this.v.follow === this.t.me && !this.page
        ? ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight']
            .map((k) => '<button data-hold="' + k + '">' + I(k) + '</button>')
            .join('') + btn('drive', '', s.driving ? 'Footprints' : 'Car', '', 'Enter or exit your car')
        : ''
  }
  hud() {
    let t = this.t,
      s = t.s,
      m = s.minute,
      p = t.me,
      v = this.v,
      r = v.follow
    let set = (k, h) => {
      let el = $(k)
      if (el._old !== h) {
        el.innerHTML = h
        el._old = h
      }
    }
    set(
      'town',
      crest +
        '<span><span class="serif">' +
        esc(s.name) +
        '</span><small>' +
        I('Users', 14) +
        ' ' +
        t.live.length.toLocaleString() +
        ' residents</small></span>' +
        I('ChevronDown', 16),
    )
    let day = date(s.day).toLocaleDateString('en-US', {
      timeZone: 'UTC',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    set(
      'clock',
      '<button data-do="time" class="clockface" title="Calendar, weather and time controls"><span class="sun">' +
        I(weather[s.weather] || 'Sun', 28) +
        '</span><span><b>' +
        time(m) +
        '</b><small>' +
        day +
        '</small></span></button><span class="sep"></span>' +
        btn(
          'pause',
          '',
          this.running ? 'Pause' : 'Play',
          'toggle',
          this.running ? 'Pause time' : 'Resume time',
        ) +
        btn('time', rateName(this.speed) + I('ChevronDown', 15), '', 'speed', 'Simulation speed'),
    )
    let ev = t.schedule.find((e) => e.to > m)
    if (!ev) ev = events(s.day + 1)[0]
    let live = ev && ev.day === s.day && m >= ev.from
    this.featured = ev ? { ...ev, live } : null
    if (this.wasLive !== live || this.calls !== s.calls.length || this.hadPlayer !== p?.id) {
      this.static()
      this.wasLive = live
      this.calls = s.calls.length
      this.hadPlayer = p?.id
    }
    set(
      'event',
      ev
        ? (ev.name.includes('Concert') ? concert : div('bubble', I(typeIcon(s.lots[ev.site]), 24))) +
            '<span><span class="eyebrow ' +
            (live ? 'live' : '') +
            '">' +
            (live ? 'Live now' : ev.day === s.day ? 'Today · ' + time(ev.from) : 'Tomorrow') +
            '</span><span class="serif">' +
            esc(ev.name) +
            '</span><small>' +
            esc(s.lots[ev.site].name) +
            '</small></span>' +
            I('ChevronRight', 16)
        : '<span>Town events</span>',
    )
    set(
      'alerts',
      s.calls.length && this.page !== 'case'
        ? btn(
            'services',
            s.calls[0].title + (s.calls.length > 1 ? ' +' + (s.calls.length - 1) : ''),
            'Siren',
            '',
          )
        : '',
    )
    set(
      'active',
      r?.name
        ? ava(r) +
            '<button data-do="person:' +
            r.id +
            '"><span style="text-align:left"><strong>' +
            esc(r.name) +
            '</strong><small>' +
            esc(
              r === p && s.driving
                ? Math.round(Math.abs(s.velocity || 0) * 2.237) +
                    ' mph · Limit 30 · Fuel ' +
                    Math.round(p.fuel) +
                    '%'
                : r.activity + (r.dest ? ' → ' + s.lots[r.dest]?.name : ''),
            ) +
            '</small></span></button>' +
            btn('unfollow', '', 'X', 'close', 'Stop following')
        : s.mode === 'builder'
          ? btn('build', 'Budget ' + money(s.treasury), 'Landmark', '')
          : '',
    )
    if (
      this.page === 'services' ||
      this.page === 'case' ||
      this.page === 'person' ||
      this.page === 'lot' ||
      this.page === 'life' ||
      (this.page === 'map' && !$('query')?.value && document.activeElement?.id !== 'query') ||
      this.page === 'time' ||
      this.page === 'phone'
    )
      this.refresh()
    if (s.loss != null && this.loss !== s.loss) {
      this.loss = s.loss
      this.open('person', s.loss)
    }
    if (this.sound) this.audio()
  }
  project() {
    const t = this.t,
      s = t.s,
      v = this.v
    $('zoom').querySelector('svg').style.transform = 'rotate(' + -v.yaw + 'rad)'
    let shown = [],
      all = []
    if (s.o.labels && v.range > 28 && !v.follow) {
      all = [
        ...s.calls.map((c) => [c.site, 'Siren', '#b63828', c.title, 15]),
        ['park', 'Music', '#af602d', 'Founders Park', 9],
        ['hall', 'Landmark', '#295545', 'Town Hall', 9],
        ['bar', 'Beer', '#935331', 'The Copper Fox', 13],
        ['hospital', 'Hospital', '#b14e41', 'Hospital', 19],
        ['fire', 'Flame', '#aa4934', '', 9],
        ['police', 'Shield', '#335f80', '', 14],
        ['cafe', 'Coffee', '#596f47', '', 10],
        ['lake', 'Sunset', '#32717c', 'Silver Lake', 5],
        ['high', 'School', '#4d695c', 'Willow High', 9],
      ]
      if (v.focus && !all.some((a) => a[0] === v.focus.id))
        all.unshift([v.focus.id, typeIcon(v.focus), '#284c3a', v.focus.name, 10])
    }
    let n = 0
    for (let [id, ic, col, name, h] of all) {
      let b = s.lots[id],
        p = v.project(b.x, h, b.z),
        X = p.x,
        Y = p.y - 45
      if (
        Math.hypot(b.x - v.pan.x, b.z - v.pan.z) > v.range * 1.6 ||
        !p.v ||
        X < 68 ||
        X > innerWidth - (this.page ? 415 : 70) ||
        Y < 100 ||
        Y > innerHeight - 140 ||
        shown.some(([x, y]) => Math.abs(X - x) < 158 && Math.abs(Y - y) < 66)
      )
        continue
      if (n >= 5) break
      shown.push([X, Y])
      let el = this.pins[n]
      if (!el) {
        el = document.createElement('button')
        el.className = 'pin'
        $('pins').append(el)
        this.pins[n] = el
      }
      n++
      if (el.alt !== id + ic + (n <= 3)) {
        el.alt = id + ic + (n <= 3)
        el.dataset.do = ic === 'Siren' ? 'services' : 'lot:' + id
        el.title = b.name
        el.style.setProperty('--tint', col)
        el.innerHTML = '<i>' + I(ic, 17) + '</i>' + (name && n <= 3 ? '<span>' + esc(name) + '</span>' : '')
      }
      el.style.display = ''
      el.style.transform = 'translate3d(' + Math.round(X) + 'px,' + Math.round(Y) + 'px,0) translateX(-50%)'
    }
    for (; n < this.pins.length; n++) this.pins[n].style.display = 'none'
  }
  hide() {
    this.cinematic = !this.cinematic
    $('ui').classList.toggle('cinema', this.cinematic)
    if (this.cinematic) {
      this.before = this.v.mode
      this.v.mode = 'Cinematic'
    } else this.v.mode = this.before || 'Explore'
  }
  toast(msg) {
    $('toast').textContent = msg
    clearTimeout(this.timer)
    this.timer = setTimeout(() => ($('toast').textContent = ''), 3900)
  }
  open(page, id, back = false) {
    if (!back && this.page && this.page !== page && this.stack.length < 8)
      this.stack.push([this.page, this.id])
    this.page = page
    this.id = id
    this.query = ''
    this.limit = 45
    this.group = 'All'
    this.static()
    this.refresh(true)
  }
  close() {
    this.stack = []
    this.page = null
    this.id = null
    $('sheet').innerHTML = ''
    this.static()
  }
  refresh(reset = false) {
    let sh = $('sheet'),
      prev = sh.querySelector('.body'),
      scroll = reset ? 0 : prev?.scrollTop || 0
    if (!this.page) return
    let [title, body, wide] = this.panel()
    sh.className = wide ? 'wide' : ''
    let html =
      '<header>' +
      (this.stack.length ? btn('back', '', 'ArrowLeft', 'tiny', 'Back') : '') +
      '<h2>' +
      esc(title) +
      '</h2>' +
      btn('close', '', 'X', 'close', 'Close panel') +
      '</header><div class="body">' +
      body +
      '</div>'
    if (this.html === html && prev && !reset) return
    this.html = html
    sh.innerHTML = html
    sh.querySelector('.body').scrollTop = scroll
    if (this.page === 'map') this.drawMap()
  }
  panel() {
    const t = this.t,
      s = t.s,
      p = t.me,
      id = this.id,
      q = s.people[id],
      b = s.lots[id],
      v = this.v
    let tbtn = (a, ic, name, sub) => line(a, name, sub, ic)
    const filtered = (a, fn) =>
      list(a.slice(0, this.limit), fn) +
      (a.length > this.limit ? btn('more', 'Show more · ' + (a.length - this.limit), 'Plus', 'btn fill') : '')
    const field = (o, k, label, min, max, step) => setting(s, k, label, min, max, step)
    const rowLot = (b) =>
      line(
        'lot:' + b.id,
        b.name,
        b.kind === 'home'
          ? b.style + ' · ' + t.household(b.id).length + ' residents'
          : pretty(b.kind) + (b.staff ? ' · ' + b.staff.length + ' staff' : ''),
        typeIcon(b),
      )
    switch (this.page) {
      case 'modes':
        return [
          'Hometown',
          note('A Life Unfolding · ' + esc(s.name) + '<br>' + modes[s.mode] + ' · ' + stamp(s.day)) +
            div(
              'list',
              tbtn('observe', 'Binoculars', 'Town Observer', 'Follow any resident or explore freely.') +
                tbtn(
                  'create:life',
                  'UserRoundPlus',
                  'Live a Life',
                  'Create a resident or take over an existing one.',
                ) +
                tbtn(
                  'create:generations',
                  'Waypoints',
                  'Generational Mode',
                  'Continue through the family line.',
                ) +
                tbtn(
                  'builder',
                  'Landmark',
                  'Community Builder',
                  'Guide development and manage public funds.',
                ),
            ) +
            group(btn('saves', 'Saved towns', 'Save'), btn('help', 'Controls', 'Keyboard')),
        ]
      case 'camera':
        return [
          'Camera',
          div(
            'list',
            tbtn('overview', 'House', 'Town center', 'Return to Main Street.') +
              tbtn('perspective:Follow', 'Eye', 'Follow a resident', 'Elevated tracking camera') +
              tbtn(
                'perspective:Street',
                'PersonStanding',
                'Third person',
                'Look over a resident’s shoulder.',
              ) +
              tbtn(
                'perspective:First person',
                'View',
                'First person',
                'Explore on foot or behind the wheel.',
              ) +
              tbtn(
                'cinema',
                'Clapperboard',
                'Cinematic orbit',
                'Hide all controls. Click or press H to return.',
              ) +
              tbtn(
                'labels',
                'MapPin',
                s.o.labels ? 'Hide map labels' : 'Show map labels',
                'Building names and location pins',
              ) +
              tbtn('fullscreen', 'Maximize', 'Full screen', 'Expand the town view.'),
          ) + btn('help', 'Movement & shortcuts', 'Keyboard', 'btn fill'),
        ]
      case 'help':
        return [
          'Getting around',
          note(
            'Drag to pan. Use the mouse wheel or pinch to zoom. Right-drag or Shift-drag to orbit. Select a building, person or map pin to learn more.',
          ) +
            head('Keyboard') +
            list(
              [
                ['W A S D', 'Move or drive'],
                ['Q / E', 'Rotate camera'],
                ['F', 'Enter or exit your vehicle'],
                ['C', 'Switch street camera'],
                ['Space', 'Pause or brake while driving'],
                ['H', 'Cinematic view'],
                ['M / P', 'Map or phone'],
                ['Esc', 'Close panel or reset view'],
              ],
              (a) => div('line between', '<b>' + a[0] + '</b><small>' + a[1] + '</small>'),
            ) +
            note(
              'Use the clock for time jumps. Residents make their own plans unless you turn off personal autonomy. Open Dispatch to watch crews or start a scenario with real consequences.',
            ) +
            btn('modes', 'Choose a mode', 'Waypoints', 'btn fill'),
        ]
      case 'time':
        return [
          'Time & date',
          div(
            'highlight',
            div('between', '<h2>' + time(s.minute) + '</h2>' + I(weather[s.weather], 25)) +
              '<small>' +
              stamp(s.day) +
              ' · ' +
              s.weather +
              '</small>',
          ) +
            head('Clock speed') +
            div(
              'tabs',
              [1 / 60, 1, 2, 5, 10, 30, 60]
                .map((x) => btn('rate:' + x, rateName(x), '', x === this.speed ? 'sel' : ''))
                .join(''),
            ) +
            '<small>At 1×, one second advances a minute. Real time follows the wall clock.</small>' +
            btn('pause', this.running ? 'Pause' : 'Resume', this.running ? 'Pause' : 'Play', 'btn fill') +
            head('Fast-forward') +
            div(
              'three',
              [
                [1, 'Day'],
                [7, 'Week'],
                [30, 'Month'],
                [365, 'Year'],
                [1825, '5 years'],
                [3650, 'Decade'],
              ]
                .map(([n, name]) => btn('skip:' + n, name, 'SkipForward', 'mini'))
                .join(''),
            ) +
            note(
              'Time jumps settle daily accounts, relationships, health and family events. Travel is summarized. Manual driving ends.',
            ),
        ]
      case 'create':
        return [
          id === 'generations' ? 'Start a family line' : 'Live a life',
          head('New resident') +
            '<label>Full name<input id="playerName" maxlength="38" value="Avery Bennett"></label><label>Start at<select id="stage">' +
            opts(['Child · 8', 'Teen · 16', 'Adult · 24', 'Retired · 67'], 'Adult · 24') +
            '</select></label>' +
            group(
              '<label>Hair<select id="hair">' +
                opts(['Brown', 'Dark brown', 'Auburn', 'Blond', 'Black', 'Chestnut'], 'Brown') +
                '</select></label>',
              '<label>Skin tone<select id="skin">' +
                opts(['Light', 'Warm', 'Brown', 'Tan', 'Golden', 'Deep'], 'Light') +
                '</select></label>',
            ) +
            '<label>Favorite activity<select id="hobby">' +
            opts(
              hobbies.map((h) => h[0]),
              'Live music',
            ) +
            '</select></label>' +
            btn('start', 'Move to ' + esc(s.name), 'HousePlus', 'primary fill') +
            tbtn(
              'choose:' + id,
              'Users',
              'Play as a local',
              'Choose an existing resident and keep their history.',
            ),
        ]
      case 'people':
      case 'contacts':
      case 'dating':
      case 'choose': {
        let all =
          this.page === 'dating'
            ? t.live.filter((a) => t.compatible(p, a))
            : this.page === 'contacts'
              ? Object.keys(p.friends)
                  .map((i) => s.people[i])
                  .filter(active)
              : t.live
        let people = all.filter((x) =>
          (x.name + ' ' + residentJob(x) + ' ' + x.activity + ' ' + s.lots[x.home].name)
            .toLowerCase()
            .includes(this.query),
        )
        return [
          { people: 'Residents', dating: 'Meet someone', choose: 'Choose a resident', contacts: 'Contacts' }[
            this.page
          ],
          search('Name, job, street or activity') +
            div(
              'between',
              '<small>' + people.length + ' people</small>' + btn('archive', 'Memorials', 'BookOpen', 'mini'),
            ) +
            filtered(people, (x) =>
              this.page === 'choose'
                ? line('control:' + x.id, x.name, x.age + ' · ' + residentJob(x), '', '', ava(x))
                : personRow(x),
            ),
        ]
      }
      case 'person':
      case 'life': {
        let r = this.page === 'life' ? p : q
        if (!r) return ['Life', 'No active resident.']
        let me = r === p,
          work = s.lots[r.work],
          fam = t.relatives(r),
          f = p?.friends[r.id],
          relationship = me
            ? ''
            : r.partner === p?.id
              ? r.status
              : f?.trust >= 50
                ? 'Friend'
                : f
                  ? 'Acquaintance'
                  : 'New acquaintance'
        let top =
          bio(r) +
          div(
            'highlight',
            '<b>' +
              esc(r.activity) +
              '</b><small>' +
              esc(
                r.alive
                  ? (r.dest ? 'Heading to ' : 'At ') + (s.lots[r.dest || r.loc]?.name || 'street level')
                  : r.cause + ' · ' + stamp(r.died),
              ) +
              '</small>',
          )
        if (me)
          top += group(
            btn('phone', 'My phone', 'Smartphone', 'primary'),
            btn('drive', s.driving ? 'Park car' : r.car ? 'Drive' : 'Buy a car', 'Car'),
          )
        else if (active(r))
          top += group(
            btn('follow:' + r.id, 'Follow', 'Eye', 'primary'),
            btn('control:' + r.id, 'Play as', 'UserRound'),
          )
        if (p && !me && active(r))
          top +=
            head(relationship + ' · Trust ' + Math.round(f?.trust || 0)) +
            group(btn('chat:' + r.id, 'Talk', 'MessageCircle'), btn('invite:' + r.id, 'Meet up', 'Coffee')) +
            this.romance(r)
        top += div(
          'stats',
          meter('Health', r.health) +
            meter('Energy', r.energy) +
            meter('Happiness', r.mood) +
            meter('Social', r.social),
        )
        top += div(
          'stats',
          info('Available', money(r.cash)) + info('Pay rate', r.rate ? money(r.rate) + '/hr' : '—'),
        )
        if (me)
          top += group(btn('routine', 'Activities', 'Sparkles'), btn('learn', 'Skills', 'GraduationCap'))
        top +=
          head('Life story') +
          group(
            btn('timeline:' + r.id, 'Timeline', 'BookOpen'),
            btn('family:' + r.id, 'Family · ' + fam.length, 'Waypoints'),
          )
        top += div(
          'list',
          rowLot(s.lots[r.home]) + (work ? rowLot(work) : r.age < 18 ? rowLot(s.lots[school(r.age)]) : ''),
        )
        top += note(
          'Goal · ' +
            esc(r.goal) +
            '<br>Hobby · ' +
            hobbies[r.hobby][0] +
            '<br>' +
            esc(r.status) +
            (r.partner != null ? ' · ' + esc(s.people[r.partner].name) : '') +
            '<br>' +
            esc(r.condition || 'No current diagnosis') +
            ' · ' +
            ageStage(r) +
            (r.age < 18 ? '<br>School average · ' + Math.round(r.grades) + '%' : ''),
        )
        top +=
          head('Personality') +
          div(
            'stats',
            [
              'Sociability',
              'Ambition',
              'Patience',
              'Independence',
              'Creativity',
              'Thrift',
              'Risk tolerance',
              'Family focus',
              'Curiosity',
            ]
              .map((k, i) => meter(k, r.traits[i]))
              .join(''),
          )
        top +=
          head('Relationships') +
          list(
            Object.keys(r.friends)
              .sort((a, b) => r.friends[b].trust - r.friends[a].trust)
              .slice(0, 9),
            (i) =>
              line(
                'person:' + i,
                s.people[i].name,
                'Trust ' +
                  Math.round(r.friends[i].trust) +
                  ' · Affection ' +
                  Math.round(r.friends[i].affection),
                '',
                '',
                ava(s.people[i]),
              ),
          )
        return [me ? 'My life' : 'Resident', top]
      }
      case 'family':
        return [
          'Family tree',
          bio(q) +
            head('Parents') +
            list(
              q.parents.map((i) => s.people[i]),
              personRow,
            ) +
            (q.partner != null ? head(q.status) + personRow(s.people[q.partner]) : '') +
            head('Children') +
            list(
              q.children.map((i) => s.people[i]),
              personRow,
            ) +
            head('Extended family') +
            list(
              t.relatives(q).filter((a) => ![...q.parents, ...q.children, q.partner].includes(a.id)),
              personRow,
            ) +
            (q === p && s.mode === 'generations'
              ? head('Hand over control') +
                list(t.relatives(q).filter(active), (a) =>
                  line('control:' + a.id, a.name, 'Continue the family story', 'Waypoints'),
                )
              : ''),
        ]
      case 'timeline':
        return [
          'Life timeline',
          bio(q) +
            list(
              q.memory,
              (e) => '<div class="note"><small>' + stamp(e[0]) + '</small>' + esc(e[1]) + '</div>',
            ) +
            note('Born · ' + stamp(q.born)),
        ]
      case 'archive':
        return ['In memoriam', filtered(s.people.filter((p) => !p.alive).reverse(), personRow)]
      case 'phone':
        return [
          'Phone',
          bio(p) +
            div(
              'grid',
              [
                ['contacts', 'Contacts', 'Users'],
                ['messages', 'Messages', 'MessageCircle'],
                ['calendar', 'Events', 'Calendar'],
                ['jobs', 'Jobs', 'Briefcase'],
                ['wallet', 'Banking', 'Wallet'],
                ['property', 'Homes', 'House'],
                ['dating', 'Dating', 'Heart'],
                ['map', 'Map', 'Map'],
                ['family:' + p.id, 'Family', 'Waypoints'],
                ['business', 'Business', 'Store'],
                ['garage', 'Vehicles', 'Car'],
                ['learn', 'Education', 'GraduationCap'],
                ['routine', 'Activities', 'Sparkles'],
                ['services', 'Dispatch', 'Siren'],
                ['people', 'Town', 'Users'],
              ]
                .map(([k, n, i]) => btn(k, n, i, ''))
                .join(''),
            ) +
            btn('life', 'My life', 'User', 'primary fill'),
        ]
      case 'messages':
        return [
          'Messages',
          list(p.inbox, (a) =>
            line(a[2] ? 'visit:' + a[2] : 'timeline:' + p.id, a[1], stamp(a[0]), 'MessageCircle'),
          ),
        ]
      case 'map':
        return [
          'Town map',
          '<canvas id="map" width="740" height="568"></canvas><small>Select a lot to see its occupants. Gold marks shops, red marks emergency services and green marks recreation.</small>' +
            search('Find a place') +
            filtered(
              t.lots.filter((b) => (b.name + ' ' + b.kind).toLowerCase().includes(this.query)),
              rowLot,
            ),
        ]
      case 'lot': {
        let home = b.kind === 'home',
          here = t.live.filter((p) => p.loc === id || p.dest === id),
          fee = venues[id] || 0,
          staff = b.staff?.map((i) => s.people[i]) || [],
          party = t.schedule.filter((e) => e.site === id)
        let body = div(
          'head',
          div('bubble', I(typeIcon(b), 24)) +
            div(
              'grow',
              '<h2>' +
                esc(b.name) +
                '</h2><small>' +
                esc(home ? b.style : pretty(b.kind)) +
                (b.closed ? ' · Closed' : '') +
                '</small>',
            ),
        )
        body += group(
          btn('focus:' + id, 'View place', 'LocateFixed', 'primary'),
          p
            ? btn('visit:' + id, 'Visit' + (fee ? ' · ' + money(fee) : ''), 'Footprints')
            : btn('map', 'Town map', 'Map'),
        )
        if (party.length)
          body += list(party, (e) =>
            div(
              'note',
              '<b>' +
                esc(e.name) +
                '</b><small>' +
                time(e.from) +
                ' – ' +
                time(e.to) +
                ' · ' +
                esc(e.detail) +
                '</small>',
            ),
          )
        if (b.kind === 'pub') body += note('Ages 21+ · Evening drinks, music and conversation.')
        if (home) {
          body += div(
            'stats',
            info('Market price', money(b.value * s.o.housing)) +
              info('Condition', Math.round(b.health) + '%'),
          )
          body += note(
            (b.owner != null ? 'Owner · ' + esc(s.people[b.owner].name) : 'Rental property') +
              '<br>' +
              b.items.map(esc).join(' · ') +
              (b.pets.length
                ? '<br>' + b.pets.map((a) => esc(a.name) + ' the ' + a.species.toLowerCase()).join(', ')
                : ''),
          )
          if (p && p.age >= 18 && b.owner == null)
            body += group(
              btn('rent:' + id, 'Rent · ' + money((b.value * s.o.housing) / 150), 'Home'),
              btn('buy:' + id, 'Buy · 15% down', 'House'),
            )
          if (b.owner === p?.id && p)
            body += group(
              btn('fix:' + id, 'Renovate · $2,500', 'HardHat'),
              btn('sell:' + id, 'Sell home', 'HandCoins'),
            )
          if (p?.home === id) body += btn('fur:' + id, 'Furnish · $350', 'HousePlus', 'btn fill')
          body += head('Household') + list(t.household(id).filter(active), personRow)
        }
        if (b.staff) {
          body += div(
            'stats',
            info('Employees', staff.length) + info('On shift', staff.filter((r) => t.duty(r)).length),
          )
          if (!b.public)
            body += div(
              'stats',
              info('Reserves', money(b.balance)) + info('Owner', s.people[b.owner]?.name || 'Independent'),
            )
          if (!b.public && p && p.age >= 18)
            body +=
              b.owner === p.id
                ? btn('manage:' + id, 'Manage', 'Store', 'btn fill')
                : b.owner == null
                  ? btn('acquire:' + id, 'Acquire for $18,000', 'Store', 'btn fill')
                  : ''
          if (['hospital', 'police', 'fire'].includes(b.kind))
            body += btn('services', 'Emergency dispatch', 'Siren', 'btn fill')
          if (b.kind === 'pub' && p && p.age >= 21)
            body += btn('round:' + id, 'Meet someone at the bar', 'Beer', 'btn fill')
          if (id === 'hall') body += btn('build', 'Town council', 'Landmark', 'btn fill')
          if (id === 'cemetery') body += btn('archive', 'Memorials', 'BookOpen', 'btn fill')
          body += head('Staff') + list(staff, personRow)
        }
        if (b.kind === 'vacant') body += btn('build', 'Plan a development', 'Construction', 'btn fill')
        if (here.length)
          body += head('Here or on the way · ' + here.length) + list(here.slice(0, 40), personRow)
        if (b.history.length)
          body +=
            head('Property record') +
            list(b.history, (a) => '<small>' + stamp(a[0]) + ' · ' + esc(a[1]) + '</small>')
        return ['Place details', body]
      }
      case 'calendar':
        return [
          'Town events',
          Array.from(
            { length: 10 },
            (_, i) => head(stamp(s.day + i)) + list(events(s.day + i), (e) => this.event(e)),
          ).join(''),
        ]
      case 'news':
        return [
          'The Willow Gazette',
          div(
            'highlight',
            '<h2>' +
              esc(s.name) +
              '</h2><small>' +
              stamp(s.day) +
              ' · ' +
              s.news.length +
              ' local stories</small>',
          ) +
            search('Search the archive') +
            filtered(
              s.news.filter((n) =>
                (n.section + ' ' + n.title + ' ' + n.body + ' ' + stamp(n.day))
                  .toLowerCase()
                  .includes(this.query),
              ),
              (n) =>
                '<div class="eyebrow">' +
                stamp(n.day) +
                ' · ' +
                esc(n.section) +
                '</div>' +
                line(n.id != null ? 'person:' + n.id : n.site ? 'lot:' + n.site : 'map', n.title, n.body, ''),
            ),
        ]
      case 'services':
        return [
          'Emergency dispatch',
          head('Active calls · ' + s.calls.length) +
            (s.calls.length
              ? list(s.calls, (c) =>
                  line(
                    'case:' + c.id,
                    c.title,
                    s.lots[c.site].name + ' · ' + c.units.map((u) => u.stage).join(' / '),
                    'Siren',
                  ),
                )
              : note('No active calls. Emergency crews are on standby.')) +
            btn('scenario', 'Start a scenario', 'RadioTower', 'primary fill') +
            head('Units available · on duty') +
            list(Object.keys(shifts), (k) => {
              let crew = t.crew(k)
              return line(
                'lot:' + byTitle[shifts[k]].site,
                serviceName[k],
                crew.filter((p) => !p.unit && !p.case).length + ' available · ' + crew.length + ' on shift',
                { police: 'Shield', fire: 'Flame', ambulance: 'Ambulance', tow: 'Car', utility: 'Wrench' }[k],
              )
            }) +
            head('Recent calls') +
            list(s.past.slice(0, 16), (c) =>
              line(
                'case:' + c.id,
                c.title,
                stamp(Math.floor(c.created / DAY)) + ' · ' + s.people[c.patient].name,
                'Check',
              ),
            ),
        ]
      case 'scenario':
        return [
          'Start a scenario',
          note(
            'These calls affect residents, health, property and money in this town. Use a separate save slot to experiment.',
          ) +
            list(Object.keys(emergency), (k) =>
              line(
                'alert:' + k,
                emergency[k][0],
                emergency[k][1].map((j) => serviceName[j]).join(' · '),
                'Radio',
              ),
            ),
        ]
      case 'case': {
        let c = [...s.calls, ...s.past].find((a) => a.id == id)
        if (!c) return ['Dispatch', 'Call archived.']
        return [
          c.title,
          div(
            'highlight',
            '<h2>' +
              esc(s.lots[c.site].name) +
              '</h2><small>' +
              time(c.created) +
              ' · ' +
              (c.done ? 'Resolved' : 'Active call') +
              '</small>',
          ) +
            btn('scene:' + id, 'View scene', 'Focus', 'primary fill') +
            personRow(s.people[c.patient]) +
            head('Response units') +
            list(c.units, (u) =>
              line(
                u.person != null ? 'unit:' + u.person : 'scene:' + id,
                serviceName[u.k] + ' · ' + u.stage,
                s.people[u.person]?.name || 'County support',
                'Radio',
              ),
            ) +
            head('Incident log') +
            list(c.log, (a) => '<small>' + time(a[0]) + ' · ' + esc(a[1]) + '</small>'),
        ]
      }
    }
    return this.morePanels(filtered, rowLot)
  }
  event(e) {
    let b = this.t.s.lots[e.site]
    return line(
      'lot:' + e.site,
      e.name,
      time(e.from) + ' – ' + time(e.to) + ' · ' + b.name + ' · ' + e.detail,
      typeIcon(b),
    )
  }
  romance(q) {
    let t = this.t,
      p = t.me,
      f = p.friends[q.id]
    if (!p || !q || p.age < 18 || q.age < 18) return ''
    if (t.compatible(p, q)) return btn('date:' + q.id, 'Ask on a date · $32', 'Heart', 'btn fill')
    if (q.id !== p.partner) return ''
    return (
      group(btn('date:' + q.id, 'Date · $32', 'Heart'), btn('split:' + q.id, 'Separate', 'User')) +
      (p.status === 'Married'
        ? p.due
          ? note('Family arrival expected ' + stamp(p.due))
          : group(btn('baby', 'Have a child', 'Baby'), btn('adopt', 'Adopt', 'HandHeart'))
        : btn(
            'commit:' + q.id,
            p.status === 'Dating' ? 'Propose' : 'Get married',
            'HeartHandshake',
            'btn fill',
          )) +
      btn('join:' + q.id, 'Move in together', 'Home', 'btn fill')
    )
  }
  morePanels(filtered, rowLot) {
    let t = this.t,
      s = t.s,
      p = t.me,
      id = this.id,
      b = s.lots[id],
      o = s.o,
      H = p && s.lots[p.home]
    const slider = (...args) => setting(s, ...args),
      mine = t.workplaces.filter((b) => p && b.owner === p.id)
    switch (this.page) {
      case 'jobs':
        return [
          'Work & careers',
          note(
            p.job
              ? esc(p.job) +
                  ' · ' +
                  money(p.rate * o.wages) +
                  '/hr<br>' +
                  esc(s.lots[p.work].name) +
                  ' · ' +
                  time(p.start) +
                  ' to ' +
                  time(p.start + (p.age < 18 ? 210 : 480))
              : p.age < 16
                ? 'Jobs open at 16. You can build skills at school.'
                : jobs.length + ' local roles · select a job to apply.',
          ) +
            (p.job ? group(btn('work', 'Work shift', 'Briefcase'), btn('quit', 'Resign', 'X')) : '') +
            group(btn('learn', 'Learn skills', 'GraduationCap'), btn('retire', 'Retire', 'Sunset')) +
            search('Find a job or employer') +
            filtered(
              jobs
                .filter((j) => (j.title + ' ' + s.lots[j.site].name).toLowerCase().includes(this.query))
                .sort((a, b) => t.eligible(p, b) - t.eligible(p, a)),
              (j) =>
                line(
                  'apply:' + jobs.indexOf(j),
                  j.title + ' · ' + money(j.pay * o.wages) + '/hr',
                  s.lots[j.site].name +
                    ' · ' +
                    time(j.start) +
                    ' · ' +
                    (t.eligible(p, j)
                      ? 'Eligible'
                      : (j.edu ? syllabus[j.edu] + ' · ' : '') + skills[j.skill] + ' ' + j.level),
                  t.eligible(p, j) ? 'Briefcase' : 'GraduationCap',
                ),
            ),
        ]
      case 'learn':
        return [
          'Education & skills',
          note(
            p.age < 18
              ? 'Enrolled · ' + s.lots[school(p.age)].name + ' · ' + Math.round(p.grades) + '%'
              : syllabus[p.edu] + (p.training ? ' · Course ends ' + stamp(p.training) : ''),
          ) +
            (p.age < 18
              ? group(btn('attend', 'School', 'School'), btn('homework', 'Homework', 'BookOpen'))
              : p.edu < 2 && !p.training
                ? btn(
                    'enroll',
                    'Enroll for a ' + (p.edu ? 'degree' : 'certificate') + ' · $800',
                    'GraduationCap',
                    'primary fill',
                  )
                : '') +
            head('Practice a skill') +
            div(
              'two',
              skills
                .map((n, i) => btn('train:' + i, n + ' · ' + Math.floor(p.skills[i]), '', 'mini'))
                .join(''),
            ),
        ]
      case 'routine':
        return [
          'Daily life',
          div(
            'stats',
            meter('Food', p.food) +
              meter('Hygiene', p.clean) +
              meter('Energy', p.energy) +
              meter('Recreation', p.fun) +
              meter('Hydration', p.thirst) +
              meter('Social', p.social),
          ) +
            div(
              'grid',
              [
                ['sleep', 'Rest', 'Sunset'],
                ['meal', 'Cook', 'Coffee'],
                ['clean', 'Freshen up', 'Sparkles'],
                ['visit:clinic', 'Clinic', 'Stethoscope'],
                ['visit:' + p.home, 'Go home', 'Home'],
                ['pets', 'Pets', 'Dog'],
                ['care', 'Family time', 'Baby'],
                ['visit:camp', 'Vacation', 'Trees'],
                ['visit:gym', 'Exercise', 'Dumbbell'],
              ]
                .map((a) => btn(...a))
                .join(''),
            ) +
            head('Things to do') +
            list(
              hobbies.map((a, i) => [...a, i]),
              (a) =>
                line('hobby:' + a[3], a[0], s.lots[a[1]].name + ' · ' + skills[a[2]], typeIcon(s.lots[a[1]])),
            ),
        ]
      case 'pets':
        return [
          'Household pets',
          list(H.pets, (a) =>
            line(
              'pet:' + a.id,
              a.name + ' · ' + a.species,
              Math.floor(a.age) + ' years · Care ' + a.care + '% · Play together',
              'Dog',
            ),
          ) +
            head('Adopt from Animal Rescue · $65') +
            group(...['Dog', 'Cat', 'Bird', 'Fish'].map((a) => btn('petnew:' + a, a, 'Heart'))),
        ]
      case 'wallet':
        return [
          'Banking',
          div('highlight', '<small>Available savings</small><h1>' + money(p.cash) + '</h1>') +
            div(
              'stats',
              info('Retirement', money(p.pension)) +
                info('Debt', money(p.debt)) +
                info('Mortgage', money(H.owner === p.id ? H.mortgage || 0 : 0)) +
                info('Pay per hour', money(p.rate * o.wages)),
            ) +
            head('Citations · paid automatically') +
            list(p.tickets, (a) =>
              div(
                'note',
                stamp(a.day) +
                  ' · ' +
                  money(a.fine) +
                  ' · ' +
                  esc(a.detail) +
                  '<small>Officer ' +
                  esc(a.officer) +
                  '</small>',
              ),
            ) +
            head('Recent transactions') +
            list(p.ledger, (a) =>
              div(
                'between line',
                '<span>' + esc(a[1]) + '<small>' + stamp(a[0]) + '</small></span><b>' + money(a[2]) + '</b>',
              ),
            ),
        ]
      case 'property':
        return [
          'Homes',
          head('Your address') +
            rowLot(H) +
            note(
              'Rental deposits cover move-in. Buyers put down 15% and pay the loan daily. Select a property to rent or buy.',
            ) +
            head('Available homes') +
            filtered(
              t.homes.filter((b) => !t.household(b.id).length && b.owner == null),
              (b) => line('lot:' + b.id, b.name, b.style + ' · ' + money(b.value * o.housing), 'Home'),
            ),
        ]
      case 'garage':
        return [
          'Vehicles',
          p.car
            ? note(pretty(p.car) + ' · ' + Math.round(p.fuel) + '% fuel · ' + p.damage + '% damage') +
              group(
                btn('drive', s.driving ? 'Park' : 'Drive', 'Car'),
                btn('fuel', 'Refuel · $54', 'Wrench'),
                btn('repair', 'Repair · $185', 'Wrench'),
                btn('sellcar', 'Sell · $3,500', 'Banknote'),
              )
            : list(cars, (k) => line('car:' + k, pretty(k), money(4500 + cars.indexOf(k) * 1750), 'Car')),
        ]
      case 'business':
        return [
          'Local businesses',
          head('Your businesses') +
            list(mine, (b) => line('manage:' + b.id, b.name, money(b.balance) + ' reserves', 'Store')) +
            head('For sale · $18,000 each') +
            list(
              t.workplaces.filter((b) => !b.public && b.owner == null),
              rowLot,
            ),
        ]
      case 'manage':
        return [
          b.name,
          div(
            'stats',
            info('Reserves', money(b.balance)) +
              info('Orders', b.visits) +
              info('Last sales', money(b.lastRevenue || 0)) +
              info('Last payroll', money(b.lastPay || 0)),
          ) +
            note(
              b.stock +
                ' items in inventory · ' +
                b.staff.length +
                ' employees<br>Hours ' +
                time(b.open) +
                ' – ' +
                time(b.close),
            ) +
            group(
              btn('stock:' + id, 'Restock · $500', 'ShoppingBasket'),
              btn('hire:' + id, 'Hire staff', 'UserRoundPlus'),
              btn('hours:' + id, 'Shift hours', 'Clock'),
              btn('expand:' + id, 'Expand · $6k', 'Plus'),
            ) +
            btn('shut:' + id, b.closed ? 'Reopen business' : 'Close business', 'Store', 'btn fill') +
            list(
              b.staff.map((i) => s.people[i]),
              personRow,
            ),
        ]
      case 'build': {
        let lot = t.lots.find((b) => b.kind === 'vacant' && !s.projects.some((q) => q.site === b.id))
        return [
          'Town council',
          div(
            'highlight',
            '<small>Town budget</small><h1>' +
              money(s.treasury) +
              '</h1><small>Mayor · ' +
              esc(s.people[s.mayor]?.name || 'Interim council') +
              '</small>',
          ) +
            slider('tax', 'Income tax (%)', 0, 30, 1) +
            meter('Road condition', s.condition) +
            btn('project:road', 'Resurface roads · $12,500', 'TrafficCone', 'btn fill') +
            (lot
              ? head('Develop ' + lot.name) +
                group(
                  btn('project:home', 'Housing · $42k', 'House'),
                  btn('project:green', 'Park · $18k', 'Trees'),
                  btn('project:cafe', 'Café · $36k', 'Coffee'),
                  btn('project:school', 'School · $55k', 'School'),
                )
              : '') +
            head('Construction queue') +
            list(s.projects, (r) =>
              line(
                'lot:' + r.site,
                pretty(r.kind) + ' · ' + Math.floor(r.progress) + '%',
                s.lots[r.site].name,
                'HardHat',
              ),
            ) +
            note(
              'Work progresses on dry days while Timber & Sons is staffed. Elections happen every year on June 6.',
            ) +
            (p ? btn('run', 'Stand for mayor', 'Flag', 'btn fill') : '') +
            btn('people', 'View residents', 'Users', 'btn fill'),
        ]
      }
      case 'settings':
        return [
          'Town settings',
          group(btn('saves', 'Saves & new town', 'Save'), btn('help', 'Controls', 'Keyboard')) +
            head('World') +
            '<label>Weather<select id="weather">' +
            opts(['Auto', ...Object.keys(weather)], o.weather) +
            '</select></label><label>Graphics · ' +
            this.v.backend +
            '<select id="quality">' +
            opts(['Auto', 'High', 'Eco'], o.quality) +
            '</select></label>' +
            slider('animation', 'Animation speed', 0.25, 2) +
            slider('traffic', 'Car use') +
            slider('volume', 'Sound volume', 0, 1, 0.05) +
            head('Life & population') +
            slider('ageRate', 'Aging speed', 1, 30, 1) +
            slider('life', 'Typical lifespan', 55, 105, 1) +
            slider('retire', 'Retirement age', 50, 80, 1) +
            slider('cap', 'Population limit', 100, 6000, 100) +
            slider('migration', 'Migration') +
            slider('birth', 'New children') +
            slider('romance', 'Relationship development') +
            slider('needs', 'Daily needs') +
            btn('autonomy', 'Personal autonomy · ' + (o.autonomy ? 'On' : 'Off'), 'UserRound', 'btn fill') +
            head('Emergencies') +
            div(
              'three',
              ['Low', 'Normal', 'Dramatic'].map((x, i) => btn('preset:' + i, x, '', 'mini')).join(''),
            ) +
            '<small>Zero disables spontaneous events in that category. Dispatch scenarios remain available.</small>' +
            slider('fire', 'Home fires', 0, 12, 0.25) +
            slider('accident', 'Accidents', 0, 12, 0.25) +
            slider('health', 'Illness') +
            slider('medical', 'Medical calls') +
            slider('storm', 'Storm damage') +
            slider('mortality', 'Mortality') +
            head('Economy') +
            slider('wages', 'Wages', 0.5, 3) +
            slider('costs', 'Expenses', 0.5, 3) +
            slider('housing', 'Property prices', 0.25, 3) +
            slider('employment', 'Job availability') +
            slider('demand', 'Customer demand') +
            slider('build', 'Construction speed', 0, 8) +
            btn('resetview', 'Restart with WebGL 2', 'RefreshCw', 'btn fill'),
        ]
      case 'saves':
        return [
          'Saved towns',
          note('Autosaves every 30 seconds in this browser. Export a copy to move between devices.') +
            group(btn('save', 'Save now', 'Save', 'primary'), btn('export', 'Export', 'Download')) +
            head('Town slots') +
            list(slots, (a) => {
              let data
              try {
                data = JSON.parse(localStorage.getItem('hometown-' + a))
              } catch {}
              return line(
                a === s.slot ? 'save' : data ? 'load:' + a : 'new:' + a,
                a === s.slot ? s.name + ' · Current' : data ? data.name : 'Empty slot ' + a.at(-1),
                a === s.slot
                  ? stamp(s.day)
                  : data
                    ? stamp(data.day) + ' · ' + (data.player || modes[data.mode])
                    : 'Create a new town',
                a === s.slot ? 'Check' : data ? 'House' : 'Plus',
              )
            }) +
            group(btn('new', 'New town', 'HousePlus'), btn('import', 'Import', 'Upload')) +
            btn('copy', 'Save a copy in an empty slot', 'Save', 'btn fill'),
        ]
      case 'new':
        return [
          'New town',
          '<label>Town name<input maxlength="24" id="townName" value="Willow Creek"></label><label>Residents<select id="pop">' +
            opts([100, 250, 500, 1000, 2500, 5000], 500) +
            '</select></label><label>Starting wealth<select id="wealth">' +
            opts(['Modest', 'Standard', 'Comfortable'], 'Standard') +
            '</select></label><label>World seed<input type="number" id="seed" value="' +
            Math.floor(Math.random() * 900000) +
            '"></label>' +
            note(
              '500 residents is the recommended start. 2,500 and 5,000 are experimental. Larger towns take longer to advance.',
            ) +
            btn('generate', 'Create in an empty slot', 'HousePlus', 'primary fill'),
        ]
      default:
        return ['Hometown', '']
    }
  }
  drawMap() {
    let c = $('map'),
      g = c.getContext('2d'),
      t = this.t,
      u = 550 / (t.s.extent * 128),
      E = t.s.extent * 64
    let conv = (x, z) => [370 + x * u, 284 + z * u]
    g.fillStyle = '#92b6c4'
    g.fillRect(665, 0, 17, 568)
    for (let i = -E; i <= E; i += 64) {
      g.fillStyle = '#f8f6e6'
      g.fillRect(370 + i * u - 4, 8, 8, 552)
      g.fillRect(93, 284 + i * u - 4, 555, 8)
    }
    for (let b of t.lots) {
      let [x, y] = conv(b.x, b.z)
      g.fillStyle = ['police', 'fire', 'hospital'].includes(b.kind)
        ? '#bc644a'
        : b.kind === 'home'
          ? '#90a48c'
          : ['green', 'park', 'farm', 'field', 'water'].includes(b.kind)
            ? '#497962'
            : b.kind === 'vacant'
              ? '#bacbad'
              : '#d1a05a'
      g.fillRect(x - 10 * u, y - 9 * u, 20 * u, 18 * u)
    }
    for (let p of t.live)
      if (p.route || p === t.me) {
        let [x, y] = conv(p.x, p.z)
        g.fillStyle = p === t.me ? '#b73829' : '#274638'
        g.beginPath()
        g.arc(x, y, p === t.me ? 8 : 2, 0, Math.PI * 2)
        g.fill()
      }
    for (let [id, dx, dz, name] of [
      ['park', -88, -35, 'Park'],
      ['hospital', 25, -10, 'Hospital'],
      ['hall', 14, -53, 'Town Hall'],
      ['fire', -86, 22, 'Fire'],
      ['police', 19, 28, 'Police'],
    ]) {
      let b = t.s.lots[id],
        [x, y] = conv(b.x, b.z)
      g.strokeStyle = '#203c32'
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + dx, y + dz)
      g.stroke()
      g.font = 'bold 18px DM'
      let w = g.measureText(name).width
      g.fillStyle = '#fffdf5'
      g.fillRect(x + dx - 5, y + dz - 14, w + 10, 25)
      g.fillStyle = '#1c4436'
      g.fillText(name, x + dx, y + dz + 5)
    }
    c.onclick = (e) => {
      let r = c.getBoundingClientRect(),
        x = (((e.clientX - r.left) / r.width) * 740 - 370) / u,
        z = (((e.clientY - r.top) / r.height) * 568 - 284) / u
      let b = t.lots.find((b) => Math.abs(b.x - x) < 16 && Math.abs(b.z - z) < 16)
      if (b) this.open('lot', b.id)
    }
  }
  input(el) {
    if (el.id === 'query') {
      this.query = el.value.toLowerCase()
      this.limit = 45
      let val = el.value
      this.refresh(true)
      $('query').value = val
      $('query').focus()
    } else if (el.dataset.opt) {
      let k = el.dataset.opt
      this.t.s.o[k] = +el.value
      $('v-' + k).textContent = el.value
    }
  }
  async change(el) {
    let t = this.t,
      s = t.s
    if (el.id === 'quality') {
      s.o.quality = el.value
      this.v.resize()
    }
    if (el.id === 'weather') {
      s.o.weather = el.value
      t.weather()
    }
    if (el.id === 'import' && el.files[0]) {
      try {
        let file = el.files[0]
        if (file.size > 80e6) throw Error('Save file too large')
        let x = validate(JSON.parse(await file.text()))
        x.slot = await this.freeSlot()
        await this.swap(x)
      } catch (e) {
        this.toast(e.message)
      }
      el.value = ''
    }
  }
  async freeSlot() {
    for (let slot of slots) if (slot !== this.t.s.slot && !(await load(slot))) return slot
    throw Error('All four slots are occupied. Export a backup first.')
  }
  async swap(s) {
    await save(this.t.s)
    await save(s)
    this.restarting = true
    location.reload()
  }
  async jump(days) {
    if (this.busy) return
    this.busy = true
    let t = this.t
    this.close()
    $('ui').insertAdjacentHTML(
      'beforeend',
      '<div id="busy"><div class="card"><h2>Time passes</h2><progress value="0" max="1"></progress><small></small><br>' +
        btn('cancel', 'Cancel', '', 'mini') +
        '</div></div>',
    )
    let url = URL.createObjectURL(new Blob([__WORKER__], { type: 'text/javascript' })),
      worker = new Worker(url)
    this.stop = () => {
      worker.terminate()
      URL.revokeObjectURL(url)
      $('busy')?.remove()
      this.busy = false
    }
    worker.onmessage = (e) => {
      if (e.data.save) {
        t.s = e.data.save
        t.index()
        this.v.city.t = t
        this.v.city.lots = t.lots
        this.v.city.last = ''
        this.v.actors.t = t
        this.stop()
        if (t.me) this.v.track(t.me)
        else this.v.home()
        this.hud()
        this.static()
        this.toast(stamp(t.s.day) + ' · ' + t.live.length + ' residents')
        save(t.s).catch(() => this.toast('Use Export for a permanent copy.'))
      } else {
        $('busy').querySelector('progress').value = e.data.progress
        $('busy').querySelector('small').textContent = stamp(e.data.day) + ' · ' + e.data.count + ' residents'
      }
    }
    worker.onerror = (e) => {
      console.error(e)
      this.stop()
      this.toast('Time jump failed. Your town has been preserved.')
    }
    worker.postMessage({ save: t.s, days })
  }
  async do(action) {
    const [cmd, arg] = action.split(':'),
      t = this.t,
      s = t.s,
      p = t.me,
      v = this.v,
      o = s.o,
      q = s.people[arg],
      b = s.lots[arg],
      H = p && s.lots[p.home]
    const toast = (m) => this.toast(m),
      go = (k, id) => this.open(k, id),
      back = () => (this.stack.length ? this.open(...this.stack.pop(), true) : this.close())
    if (this.busy && cmd !== 'cancel') return
    if (cmd === 'person' && q && q === p) return this.open('life')
    if (
      [
        'people',
        'phone',
        'map',
        'calendar',
        'news',
        'services',
        'settings',
        'camera',
        'time',
        'modes',
      ].includes(cmd) &&
      this.page === cmd
    ) {
      this.close()
      return
    }
    const pay = (a, n) => {
      if (p.cash < a) {
        toast('You need ' + money(a) + ' for that.')
        return false
      }
      t.pay(p, -a, n)
      return true
    }
    const control = (r, mode = 'life') => {
      if (!active(r)) return
      s.driving = false
      s.velocity = 0
      s.player = r.id
      s.mode = mode
      s.loss = null
      v.track(r)
      this.close()
      this.static()
      this.hud()
      toast('Following ' + r.name + ' · WASD to move · P for phone')
    }
    const visit = (id, task = 'Visiting') => {
      let b = s.lots[id]
      if (!p) return go('lot', id)
      if (p.case || p.unit || s.driving) return toast('Finish the current response or park first.')
      if (b.kind === 'pub' && p.age < 21) return toast('This venue is for residents 21 and over.')
      if (b.closed) return toast('This business is closed.')
      if (b.kind === 'pub' && (s.minute < b.open || s.minute >= b.close))
        return toast('The bar opens at ' + time(b.open) + '.')
      let fee = venues[id] || 0
      if (task === 'At work') fee = 0
      if (fee && !t.buy(p, b, fee, 'Visit · ' + b.name))
        return toast('You need ' + money(fee) + ' for this visit.')
      t.trip(p, id, task, 150, true)
      v.track(p)
      this.close()
      toast('Heading to ' + b.name)
    }
    const reload = () => {
      this.refresh()
      this.static()
      this.hud()
    }
    switch (cmd) {
      case 'back':
        return back()
      case 'close':
        return this.close()
      case 'more': {
        let val = $('query')?.value
        this.limit += 50
        this.refresh()
        if ($('query')) $('query').value = val || ''
        return
      }
      case 'north':
        v.yaw = 0
        return
      case 'in':
        v.zoom(0.77)
        return
      case 'out':
        v.zoom(1.3)
        return
      case 'pause':
        this.running = !this.running
        break
      case 'rate':
        this.speed = +arg
        this.running = true
        this.close()
        break
      case 'skip':
        return this.jump(+arg)
      case 'cancel':
        return this.stop()
      case 'sound':
        if (!this.context) this.context = new AudioContext()
        this.sound = !this.sound
        if (this.sound) {
          await this.context.resume()
          this.audio()
        } else await this.context.suspend()
        break
      case 'cinema':
        this.close()
        this.hide()
        return
      case 'labels':
        o.labels = !o.labels
        break
      case 'fullscreen':
        return document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen()
      case 'overview':
      case 'unfollow':
        if (s.driving) {
          s.driving = false
          s.velocity = 0
          if (p) p.activity = 'Parked'
        }
        v.home()
        this.close()
        return
      case 'follow':
      case 'unit':
        if (q && active(q)) {
          v.track(q)
          this.close()
        }
        return
      case 'perspective':
        v.track(v.follow || p || t.live.find((a) => a.route && !a.ride) || t.live[0], arg)
        this.close()
        return
      case 'featured':
        if (this.featured) {
          let site = this.featured.site
          v.go(s.lots[site])
          go('lot', site)
        }
        return
      case 'focus':
        v.go(b)
        this.close()
        return
      case 'scene': {
        let c = [...s.calls, ...s.past].find((c) => c.id == arg)
        if (c) {
          v.go(s.lots[c.site])
          if (['crash', 'ticket', 'bike'].includes(c.type)) {
            v.pan.x = c.x
            v.pan.z = c.z
          }
        }
        this.close()
        return
      }
      case 'alert': {
        let c = t.alert(arg)
        if (!c) return toast('No eligible resident is available.')
        this.running = true
        v.go(s.lots[c.site])
        if (['crash', 'ticket', 'bike'].includes(c.type)) {
          v.pan.x = c.x
          v.pan.z = c.z
        }
        go('case', c.id)
        return
      }
      case 'observe':
      case 'builder':
        s.player = null
        s.driving = false
        s.mode = cmd === 'observe' ? 'observer' : 'builder'
        v.home()
        this.close()
        if (cmd === 'builder') go('build')
        break
      case 'start': {
        if (t.live.length >= o.cap) return toast('Increase the population limit first.')
        let age = [8, 16, 24, 67][$('stage').selectedIndex],
          name =
            $('playerName')
              .value.trim()
              .replace(/[^a-zA-ZÀ-ž' -]/g, '')
              .slice(0, 38) || 'Avery Bennett'
        let h =
          t.homes
            .filter((h) => !t.household(h.id).length && h.owner == null)
            .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0] ||
          t.homes.find((h) => h.owner == null) ||
          t.homes[0]
        let parent = age < 18 ? t.person(31 + age, h, name.split(' ').at(-1)) : null
        if (parent) t.hire(parent, byTitle.Teacher)
        let r = t.person(age, h, name.split(' ').at(-1), parent ? [parent] : [])
        Object.assign(r, {
          name,
          hair: $('hair').selectedIndex,
          skin: $('skin').selectedIndex,
          hobby: $('hobby').selectedIndex,
          cash: age < 18 ? 100 : Math.round(24600 * o.wealth),
          car: age >= 18 ? 'sedan' : null,
          retired: age >= 65,
          x: h.x,
          z: h.road - h.dir * 8,
          hold: t.now + 200,
        })
        if (this.id === 'generations' && age >= 18) {
          let child = t.person(age > 50 ? 34 : 3, h, r.last, [r])
          if (age > 50) t.hire(child, byTitle.Nurse)
        }
        t.mem(r, 'Moved to ' + s.name)
        t.tell(r, 'Welcome! The next live show is listed on the calendar.', 'park')
        return control(r, this.id)
      }
      case 'control':
        return control(
          q,
          this.page === 'choose' ? this.id : s.mode === 'generations' ? 'generations' : 'life',
        )
      case 'round': {
        let guest = t.live.find((r) => r !== p && r.age >= 21 && r.loc === arg && !r.case && !r.unit)
        if (!guest) return toast('No one is here to meet at the moment.')
        if (
          p.cash < venues[arg] ||
          s.minute < b.open ||
          s.minute >= b.close ||
          b.closed ||
          s.driving ||
          p.case ||
          p.unit
        )
          return toast('Visit during open hours with $10 available.')
        t.bond(p, guest, 16)
        t.tell(p, guest.name + ' · Good to meet you at ' + b.name + '.', arg)
        visit(arg, 'Chatting with ' + guest.name)
        return go('person', guest.id)
      }
      case 'visit':
        return visit(
          arg,
          arg === 'park' ? 'At the concert' : b.kind === 'pub' ? 'Out with friends' : 'Visiting ' + b.name,
        )
      case 'work':
        if (!t.duty(p)) return toast('Your next scheduled shift starts at ' + time(p.start) + '.')
        if (p.loc === p.work) t.wage(p)
        return visit(p.work, 'At work')
      case 'apply': {
        let j = jobs[arg]
        if (!t.eligible(p, j)) return toast('Meet the age, education and skill requirements first.')
        if (s.lots[j.site].closed || p.unit) return toast('This job is unavailable right now.')
        t.hire(p, j)
        p.hold = 0
        toast('Hired as ' + j.title)
        return go('life')
      }
      case 'quit':
        if (p.unit) return toast('Finish your response first.')
        t.quit(p)
        t.mem(p, 'Left a job')
        break
      case 'retire':
        if (p.age < 50) return toast('Early retirement starts at 50.')
        t.retire(p)
        return go('life')
      case 'enroll':
        if (pay(800, 'College tuition')) {
          s.lots.college.balance += 800
          p.training = s.day + Math.ceil(90 / o.ageRate)
          t.mem(p, 'Enrolled at Valley College')
          toast('Classes begin today.')
        }
        break
      case 'attend':
        return visit(school(p.age), 'In class')
      case 'homework':
        p.grades = clamp(p.grades + 2)
        t.train(p, 11, 2)
        toast('Homework complete')
        break
      case 'train':
        if (p.energy < 8) return toast('Rest before practicing again.')
        t.train(p, +arg, 4)
        p.energy -= 7
        toast(skills[arg] + ' improved')
        break
      case 'chat':
      case 'invite': {
        if (!active(q) || q === p) return
        t.bond(p, q, cmd === 'chat' ? 12 : 18)
        p.social = clamp(p.social + 15)
        q.social = clamp(q.social + 15)
        let text =
          q.name +
          ' · ' +
          (q.activity === 'At work'
            ? 'I’m working at ' + s.lots[q.work].name + ' today.'
            : 'I’ve been getting into ' + hobbies[q.hobby][0].toLowerCase() + '. Let’s meet up soon!')
        if (cmd === 'invite') {
          t.trip(q, 'park', 'Meeting ' + p.name, 150, true)
          t.tell(p, q.name + ' will meet you at Founders Park.', 'park')
          return visit('park', 'Meeting ' + q.name)
        }
        t.tell(p, text)
        toast(text)
        break
      }
      case 'date': {
        let trust = p.friends[q.id]?.trust || 0
        if (!(t.compatible(p, q) || p.partner === q.id))
          return toast('Both residents must be eligible adults.')
        if (trust < 30) return toast('Spend time together first. Reach 30 trust to ask.')
        if (!t.buy(p, s.lots.diner, 32, 'Dinner date')) return toast('A dinner date costs $32.')
        if (p.partner == null) t.link(p, q, 'Dating')
        t.bond(p, q, 12, 22)
        t.trip(p, 'diner', 'Date with ' + q.name, 170, true)
        t.trip(q, 'diner', 'Date with ' + p.name, 170, true)
        t.mem(p, 'Dinner at Maple Diner with ' + q.name)
        toast('Dinner plans with ' + q.name)
        break
      }
      case 'commit':
        if (p.partner !== q.id || p.friends[q.id].affection < 65)
          return toast('Reach 65 affection through more dates.')
        t.link(p, q, p.status === 'Dating' ? 'Engaged' : 'Married')
        toast(p.status + ' · ' + q.name)
        break
      case 'split':
        t.split(p)
        toast('Relationship ended')
        break
      case 'join':
        t.move(q, p.home)
        toast(q.name + ' moved in')
        break
      case 'baby':
      case 'adopt':
        if (t.family(p, cmd === 'adopt')) toast('A new family chapter has begun.')
        else toast('Check the population limit and current family plans.')
        break
      case 'care':
        for (let a of t.household(p.home))
          if (a !== p) {
            t.bond(p, a, 8)
            a.mood = clamp(a.mood + 7)
          }
        t.train(p, 4, 2)
        return visit(p.home, 'Family time')
      case 'sleep':
        p.energy = 100
        return visit(p.home, 'Sleeping')
      case 'clean':
        p.clean = p.thirst = 100
        return visit(p.home, 'Showering')
      case 'meal':
        p.food = p.thirst = 100
        t.train(p, 0, 2)
        return visit(p.home, 'Cooking')
      case 'hobby': {
        let [n, site, skill] = hobbies[arg]
        if (p.cash >= (venues[site] || 0)) {
          t.train(p, skill, 2)
          p.fun = clamp(p.fun + 15)
        }
        return visit(site, n)
      }
      case 'petnew':
        toast(t.adopt(p, arg) ? 'New pet adopted' : 'You need $65.')
        break
      case 'pet': {
        let a = H.pets.find((i) => i.id == arg)
        a.care = 100
        a.love = clamp(a.love + 8)
        p.mood = clamp(p.mood + 5)
        toast('Played with ' + a.name)
        break
      }
      case 'buy':
      case 'rent':
        if (!t.property(p, b, cmd === 'buy'))
          return toast('Check your savings, age or the current occupants.')
        toast('Your new address is ' + b.name)
        return visit(b.id, 'At home')
      case 'sell':
        if (b.owner === p.id) {
          let amount = Math.round(b.value * o.housing * 0.92 - (b.mortgage || 0))
          t.pay(p, amount, 'Sold home')
          b.owner = null
          b.mortgage = 0
          b.history.push([s.day, 'Sold by ' + p.name])
          t.mem(p, 'Sold ' + b.name)
          toast('Sale settled · ' + money(amount))
        }
        break
      case 'fix':
        if (pay(2500, 'Renovation')) {
          b.health = 100
          b.value += 2000
          s.lots.build.balance += 2500
          toast('Renovated ' + b.name)
        }
        break
      case 'fur':
        if (pay(350, 'Furnishings')) {
          H.items.push(t.pick(['Piano', 'Sofa', 'Desk', 'Bookshelf', 'Rug', 'Dining set', 'Coffee table']))
          s.lots.hardware.balance += 350
          toast('New furniture delivered')
        }
        break
      case 'acquire':
        if (!t.acquire(p, b)) return toast('A purchase requires $18,000.')
        return go('manage', arg)
      case 'hire': {
        let r = t.live.find((r) => !r.job && r.age >= 18 && !r.retired && r !== p)
        if (!r) return toast('No available applicants today.')
        t.hire(r, { ...(jobs.find((j) => j.site === b.id) || byTitle.Barista), site: b.id })
        toast('Hired ' + r.name)
        break
      }
      case 'stock':
        if (b.balance >= 500) {
          b.balance -= 500
          b.stock += 90
          s.lots.warehouse.balance += 500
        } else toast('Insufficient reserves.')
        break
      case 'expand':
        if (b.balance >= 6000) {
          b.balance -= 6000
          b.scale++
          b.stock += 150
          toast('Expanded to level ' + b.scale)
        } else toast('Insufficient reserves.')
        break
      case 'hours':
        b.open = (b.open + 60) % 780
        b.close = b.open + 600
        for (let i of b.staff) s.people[i].start = b.open
        break
      case 'shut':
        b.closed = !b.closed
        b.history.push([s.day, b.closed ? 'Closed' : 'Reopened'])
        t.news('Business', b.name + (b.closed ? ' closes' : ' reopens'), 'Owner · ' + p.name, p.id, b.id)
        break
      case 'project': {
        let lot =
          arg === 'road'
            ? s.lots.utility
            : t.lots.find((b) => b.kind === 'vacant' && !s.projects.some((q) => q.site === b.id))
        if (t.develop(lot, arg)) {
          v.go(lot)
          toast('Project approved')
        } else toast('Check the budget and available land.')
        break
      }
      case 'run':
        if (p.age < 21) return toast('Candidates must be 21 or older.')
        s.ballot = p.id
        t.train(p, 13, 7)
        toast('On the ballot for June 6')
        break
      case 'drive':
        if (!p) return
        if (s.driving) {
          s.driving = false
          p.ride = null
          p.activity = 'On foot'
          s.velocity = 0
          v.track(p, 'Street')
          break
        }
        if (!p.car) return go('garage')
        if (p.case || p.unit || p.age < 16 || p.damage >= 65 || p.fuel <= 0)
          return toast('Unavailable. Check age, dispatch status, fuel and damage.')
        p.route = null
        p.loc = null
        p.ride = null
        s.velocity = 0
        s.driving = true
        if (Math.abs(p.x - Math.round(p.x / 64) * 64) < Math.abs(p.z - Math.round(p.z / 64) * 64)) {
          p.x = Math.round(p.x / 64) * 64 - 1.9
          p.yaw = 0
        } else {
          p.z = Math.round(p.z / 64) * 64 + 1.9
          p.yaw = Math.PI / 2
        }
        v.track(p, 'Street')
        this.close()
        toast('WASD to drive · Space to brake · C for first person · F to park')
        break
      case 'car':
        if (p.age < 16) return toast('You can buy a car at 16.')
        if (t.buy(p, s.lots.dealer, 4500 + cars.indexOf(arg) * 1750)) {
          p.car = arg
          p.fuel = 100
          p.damage = 0
          t.mem(p, 'Bought a ' + pretty(arg))
        } else toast('Not enough savings.')
        break
      case 'fuel':
        if (t.buy(p, s.lots.gas, 54)) p.fuel = 100
        else toast('Not enough savings.')
        break
      case 'repair':
        if (t.buy(p, s.lots.auto, 185)) {
          p.damage = 0
          p.repair = 0
          t.tell(p, 'Repairs complete.', 'auto')
        } else toast('Not enough savings.')
        break
      case 'sellcar':
        if (s.driving) return toast('Park first.')
        t.pay(p, 3500, 'Vehicle sale')
        s.lots.dealer.balance -= 3500
        p.car = null
        break
      case 'preset':
        for (let k of ['fire', 'medical', 'health', 'accident', 'storm', 'mortality'])
          o[k] = [0.25, 1, 4][+arg]
        toast('Emergency settings updated')
        break
      case 'autonomy':
        o.autonomy = !o.autonomy
        break
      case 'save':
        await save(s)
        toast('Town saved on this device')
        break
      case 'copy': {
        let copy = structuredClone(s)
        copy.slot = await this.freeSlot()
        copy.name += ' II'
        await this.swap(copy)
        return
      }
      case 'load':
        return this.swap(await load(arg))
      case 'import':
        $('import').click()
        return
      case 'export': {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: 'application/json' }))
        a.download = 'Hometown-' + s.name.replace(/[^a-z0-9]/gi, '-') + '-day-' + s.day + '.json'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 10000)
        return
      }
      case 'generate': {
        let slot = await this.freeSlot(),
          population = +$('pop').value,
          name =
            $('townName')
              .value.trim()
              .replace(/[^a-zA-Z0-9 -]/g, '') || 'Willow Creek'
        let w = new Simulation(null, {
          population,
          seed: +$('seed').value || 734,
          cap: Math.max(1200, population + 500),
          slot,
          name,
          wealth: [0.35, 1, 3][$('wealth').selectedIndex],
        })
        return this.swap(w.s)
      }
      case 'resetview':
        localStorage.setItem('hometown-gl', '1')
        await save(s)
        location.reload()
        return
      default:
        return go(cmd, arg)
    }
    reload()
  }
  audio() {
    let a = this.context,
      t = this.t,
      v = this.v
    if (!a || a.state !== 'running' || this.next > a.currentTime || !this.running) return
    let now = a.currentTime
    this.next = now + 0.91
    const tone = (hz, at, duration, gain, type = 'sine', end = hz) => {
      let osc = a.createOscillator(),
        f = a.createGain()
      osc.type = type
      osc.frequency.value = hz
      osc.frequency.exponentialRampToValueAtTime(end, at + duration)
      f.gain.setValueAtTime(0.00001, at)
      f.gain.exponentialRampToValueAtTime(gain * t.s.o.volume + 0.00001, at + 0.025)
      f.gain.exponentialRampToValueAtTime(0.00001, at + duration)
      osc.connect(f).connect(a.destination)
      osc.start(at)
      osc.stop(at + duration + 0.1)
    }
    const song = t.schedule.find(
      (e) => ['park', 'bar', 'pub'].includes(e.site) && t.s.minute >= e.from && t.s.minute < e.to,
    )
    if (song) {
      let b = t.s.lots[song.site],
        vol = 0.18 / (1 + Math.hypot(v.pan.x - b.x, v.pan.z - b.z) / 40)
      let beat = (this.beat = (this.beat || 0) + 1),
        chord = [196, 146.83, 164.81, 130.81][beat % 4]
      for (let k = 0; k < 4; k++) {
        tone(chord * [2, 3, 2.5, 4][k], now + k * 0.24, 0.57, vol * (k ? 0.55 : 0.74), 'triangle')
        if (k % 2 === 0) tone(chord / 2, now + k * 0.24, 0.48, vol)
      }
    } else if (Math.random() < 0.25) tone(1350, now, 0.22, 0.03, 'sine', 1940)
    if (
      t.s.calls.some((c) =>
        c.units.some((u) => u.stage === 'En route' && Math.hypot(u.x - v.pan.x, u.z - v.pan.z) < 90),
      )
    ) {
      tone(550, now, 0.47, 0.09, 'sine', 905)
      tone(900, now + 0.46, 0.46, 0.09, 'sine', 550)
    }
  }
}
