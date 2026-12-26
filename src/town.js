import {
  block,
  grid,
  clamp,
  DAY,
  date,
  stamp,
  time,
  currency,
  defaults,
  colors,
  skins,
  hair,
  skills,
  cars,
  shifts,
  serviceName,
  sites,
  jobs,
  byTitle,
  hobbies,
  venues,
  events,
} from './catalog.js'
const first =
  'Avery Hazel Eli Annie Olivia Miles Leon Walker Sophia Isaac Nora Jack Maya Grace James Charlie Carter Wren Mia Arthur Alice Ezra June Ben Finn Ella Emma Rose Noah Luca Riley Harper Harper Theo Claire Oliver Jameson Max Avery Chloe Lily Layla Sky Sofia Jamie Madison Kay Sam Alex Thomas Quinn Wyatt Arlo Logan Ruby Carlos River Aaron Daisy Poppy Jonah Reid Mason Theo Lucas Luca Mateo Kai Lena Isla Rosa Evelyn Emery Eden Dana Jay Rowan Bailey Kenji Amina Diego Amir Levi Simone Andre June Leo Ruth Jim Drew Alice Zoe Harper Marcus Oscar David George Mei Robin Pat Vivian Morgan Robin Lincoln Rory'.split(
    ' ',
  )
const last =
  'West Park Nguyen Moore Reynolds Tanaka Smith Jameson Reed Woods Brooks Diaz Kim Foster Stone Flores Thompson Martin Williams Cole Crawford Brown Hernandez Alvarez Hill Jackson Marshall Wilson Lopez Gill Torres Sullivan Knight Nash Patel Campbell Hayes Barlow Jones Anderson Green Mills Bell Wilson Singh Wright Ross Hu Johnson Grant Brooks Parker Clayton Fisher Meyer Long Wells Cooper Ford Hart Murphy Palmer Bailey Howard Wood Walker Young Davis Cole Gray Rose Roberts Morgan'.split(
    ' ',
  )
const street = [
  'Aspen Ridge',
  'Railway',
  'Willow',
  'Pine',
  'Cedar',
  'Birch',
  'Main',
  'Elm',
  'Lake',
  'Maple',
  'Hill',
  'Forest',
  'Fairview',
]
const names = 'Scout Pippin Waffles Willow Ollie Milo Nina Sadie Pepper Dash Ruby Sunny Fern'.split(' ')
const todayName = ['Sunny', 'Cloudy', 'Rain', 'Fog', 'Thunderstorm', 'Snow', 'Blizzard', 'Heat wave']
const pickFirst = (a, k) => a[Math.abs(k) % a.length]
const active = (p) => p && p.alive && !p.away
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const isPub = (site) => site === 'bar' || site === 'pub'
const critical = (j) => Object.values(shifts).includes(j)
const unitFor = (job) => Object.keys(shifts).find((s) => shifts[s] == job)
const baseFor = (k) => byTitle[shifts[k]].site
const housing = [
  'Bungalow',
  'Gabled house',
  'Craftsman',
  'Farmhouse',
  'Duplex',
  'Apartment',
  'Retirement suite',
  'Townhouse',
]
export const speedLimit = 30
export function ageStage(p) {
  return !p.alive
    ? 'In memoriam'
    : p.away
      ? 'Away'
      : p.age < 3
        ? 'Infant'
        : p.age < 6
          ? 'Preschool'
          : p.age < 13
            ? 'Child'
            : p.age < 18
              ? 'Teen'
              : p.retired
                ? 'Retired'
                : 'Adult'
}
export function school(a) {
  return a < 5 ? 'daycare' : a < 11 ? 'elementary' : a < 14 ? 'middle' : 'high'
}
export function residentJob(p) {
  return p.retired ? 'Retired' : p.age < 5 ? 'At home' : p.job || (p.age < 18 ? 'Student' : 'Between jobs')
}
export function nextLight(t, x, z) {
  return Math.floor((t + ((x + z) / 64) * 0.16) * 1.5) & 1
}
export class Town {
  constructor(saved, opts = {}) {
    if (saved) {
      this.s = saved
      this.index()
      return
    }
    const o = { ...defaults, ...opts },
      extent = o.population >= 1000 ? 6 : o.population < 250 ? 3 : 5
    this.s = {
      version: 1,
      slot: opts.slot || 'town1',
      name: opts.name || 'Willow Creek',
      seed: o.seed,
      extent,
      o,
      day: 0,
      minute: 17 * 60 + 35,
      people: [],
      lots: {},
      news: [],
      calls: [],
      past: [],
      pending: [],
      projects: [],
      treasury: 360000,
      condition: 88,
      weather: 'Sunny',
      mode: 'observer',
      player: null,
      mayor: null,
      council: [],
      serial: 0,
      petId: 0,
      snow: 0,
      ballot: null,
    }
    let s = this.s
    for (const [id, x, z, name, kind] of sites) this.lot(id, x * 16, z * 16, name, kind)
    let n = 0
    for (let i = -extent * 2; i < extent * 2; i++)
      for (let j = -extent * 2; j < extent * 2; j++) {
        let x = i * 32 + 16,
          z = j * 32 + 16
        if (sites.some((b) => b[1] * 16 == x && b[2] * 16 == z)) continue
        const rural = Math.max(Math.abs(x), Math.abs(z)) > extent * 64 - 40,
          k = rural ? 3 : this.pick([0, 0, 1, 1, 2, 2, 4, 5, 6, 7])
        const addr =
          200 +
          i * 8 +
          (j % 2 == 0 ? 0 : 1) +
          ' ' +
          street[6 + grid(z) / 64] +
          (grid(z) === 0 ? ' Street' : ' Ave')
        let h = this.lot(
          'h' + n++,
          x,
          z,
          addr,
          this.rand() < 0.08 && Math.abs(x) + Math.abs(z) > 160 ? 'vacant' : 'home',
        )
        Object.assign(h, {
          style: housing[k],
          value: [156000, 184000, 220000, 248000, 136000, 98000, 113000, 148000][k],
          items: ['Bed', 'Table', 'Armchair'],
          pets: [],
          units: [4, 5, 6].includes(k) ? 3 : 1,
        })
      }
    this.index()
    const pool = this.homes.filter((l) => l.kind === 'home')
    for (let i = pool.length - 1; i > 0; --i) {
      let j = this.int(i + 1)
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    let pos = 0
    while (s.people.length < o.population) {
      let h = pool[pos++ % pool.length],
        age = h.style === 'Retirement suite' ? 66 + this.int(19) : 21 + this.int(51),
        p = this.person(age, h)
      let spouse = null
      if (this.rand() < 0.64 && s.people.length < o.population) {
        spouse = this.person(Math.max(19, age + this.int(11) - 5), h, p.last)
        this.link(p, spouse, 'Married', true)
      }
      let children = age < 26 ? this.int(2) : age < 65 ? this.int(4) : 0
      while (children-- && s.people.length < o.population) {
        this.person(
          this.int(Math.min(22, Math.max(1, Math.min(age, spouse?.age || age) - 18))),
          h,
          p.last,
          [p, spouse].filter(Boolean),
        )
      }
      if (h.owner == null && age > 30 && this.rand() < 0.6) {
        h.owner = p.id
        h.mortgage = Math.round(h.value * this.rand() * 0.6)
        h.history.push([0, p.name + ' · owner'])
      }
      if (this.rand() < 0.25) this.adopt(p, this.pick(['Dog', 'Cat', 'Fish', 'Bird']), true)
    }
    let adults = this.live.filter((p) => p.age >= 21 && p.age < 63),
      i = 0
    for (let shift = 0; shift < 3; shift++)
      for (const k of Object.keys(shifts)) {
        const p = adults[i++]
        if (p) this.hire(p, byTitle[shifts[k]], true, shift * 480)
      }
    for (const b of this.workplaces) {
      if (b.staff.length || i >= adults.length) continue
      let p = adults[i++]
      this.hire(p, this.pick(jobs.filter((j) => j.site == b.id && j.edu <= p.edu)), true)
    }
    for (const p of adults.slice(i)) {
      if (this.rand() < 0.9 * o.employment)
        this.hire(p, this.pick(jobs.filter((j) => j.edu <= p.edu && !critical(j.title))), true)
      if (p.cash > 40000 && this.rand() < 0.14 && p.job) {
        let b = s.lots[p.work]
        if (!b.public && b.owner == null) {
          b.owner = p.id
          b.history.push([0, p.name + ' took over'])
        }
      }
    }
    for (let p of this.live) {
      let q = this.pick(this.live)
      if (q !== p && Math.abs(q.age - p.age) < 18) this.bond(p, q, 38 + this.int(22))
      this.plan(p, true)
    }
    for (let p of this.live.filter((p) => p.route)) {
      let meters = this.int(112)
      while (meters > 0 && p.route?.length) {
        let [x, z] = p.route[0],
          l = Math.hypot(x - p.x, z - p.z),
          f = Math.min(1, meters / (l || 1))
        p.yaw = Math.atan2(x - p.x, z - p.z)
        p.x += (x - p.x) * f
        p.z += (z - p.z) * f
        meters -= l
        if (f === 1) p.route.shift()
      }
      if (!p.route.length) this.arrive(p)
    }
    this.news(
      'Town',
      'The weekend begins in ' + s.name,
      'The Meadowlarks are playing the open-air stage at Founders Park. The Copper Fox hosts the late set.',
      null,
      'park',
    )
    this.gather()
  }
  index() {
    const s = this.s
    this.lots = Object.values(s.lots)
    this.homes = this.lots.filter((b) => b.kind === 'home')
    this.workplaces = this.lots.filter((b) => b.staff)
    this.live = s.people.filter(active)
    this.schedule = events(s.day)
    this.byHome = new Map()
    for (let p of this.live) this.household(p.home).push(p)
  }
  get now() {
    return this.s.day * DAY + this.s.minute
  }
  get me() {
    return this.s.people[this.s.player]
  }
  get wet() {
    return ['Rain', 'Thunderstorm', 'Snow', 'Blizzard'].includes(this.s.weather)
  }
  rand() {
    let s = this.s
    s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0
    return s.seed / 4294967296
  }
  int(n) {
    return Math.floor(n * this.rand())
  }
  pick(a) {
    return a[this.int(a.length)]
  }
  lot(id, x, z, name, kind) {
    let b = {
      id,
      x,
      z,
      name,
      kind,
      dir: z < grid(z) ? 1 : -1,
      road: grid(z),
      health: 85 + this.int(16),
      history: [],
      owner: null,
    }
    let job = jobs.find((j) => j.site === id)
    if (job)
      Object.assign(b, {
        staff: [],
        public: [
          'civic',
          'school',
          'hospital',
          'police',
          'fire',
          'cemetery',
          'utility',
          'park',
          'field',
        ].includes(kind),
        open: job.start,
        close: Math.min(1440, job.start + 720),
        stock: 120,
        balance: 34000,
        visits: 0,
        receipts: 0,
        payroll: 0,
        closed: false,
        scale: 1,
      })
    if (isPub(id)) b.close = 1440
    this.s.lots[id] = b
    return b
  }
  household(id) {
    if (!this.byHome.has(id)) this.byHome.set(id, [])
    return this.byHome.get(id)
  }
  person(age, h, surname, parents = []) {
    let s = this.s,
      id = s.people.length,
      adult = age >= 18,
      attrs = Array.from({ length: 9 }, (_, i) =>
        clamp(
          Math.floor(parents.length ? this.pick(parents).traits[i] * 0.55 + this.int(46) : this.int(101)),
        ),
      )
    let family = surname || this.pick(last),
      name = this.pick(first) + ' ' + family
    const inherited = (k) =>
      parents.length && this.rand() < 0.85
        ? this.pick(parents)[k]
        : this.int({ skin: skins, hair: hair }[k].length)
    let p = {
      name,
      last: family,
      id,
      alive: true,
      age,
      born: s.day - Math.round(age * 365.25) - (age ? this.int(365) : 0),
      birthday: age ? this.int(365) : s.day % 365,
      ageDays: age ? this.int(365) : 0,
      skin: inherited('skin'),
      hair: inherited('hair'),
      style: this.int(4),
      shirt: this.int(colors.length),
      traits: attrs,
      hobby: this.int(hobbies.length),
      goal: this.pick([
        'Own a home',
        'Build a career',
        'See the world',
        'Start a family',
        'Master a craft',
        'Serve the community',
      ]),
      home: h.id,
      loc: h.id,
      x: h.x,
      z: h.z + h.dir * 8,
      yaw: 0,
      activity: 'At home',
      route: null,
      job: null,
      work: null,
      start: 0,
      rate: 0,
      retired: age >= s.o.retire,
      edu: adult ? this.int(3) : 0,
      grades: 55 + this.int(39),
      skills: skills.map(() => this.int(adult ? 35 : 9)),
      xp: 0,
      cash: Math.round((adult ? 2500 + this.int(48000) : age > 8 ? 90 : 0) * s.o.wealth),
      pension: adult ? age * 360 : 0,
      ledger: [],
      debt: 0,
      tickets: [],
      car: adult && this.rand() < 0.76 ? this.pick(cars) : null,
      fuel: 80,
      damage: 0,
      parents: parents.map((q) => q.id),
      children: [],
      partner: null,
      status: 'Single',
      bond: {},
      friends: {},
      memory: [],
      inbox: [],
      health: clamp(100 - this.int(14) - Math.max(age - 55, 0) * 0.5),
      energy: 67 + this.int(30),
      mood: 58 + this.int(36),
      stress: 15 + this.int(26),
      food: 72,
      fun: 65,
      clean: 80,
      social: 70,
      thirst: 70,
      rep: 50,
      hold: 0,
      leave: 0,
    }
    s.people.push(p)
    this.live.push(p)
    this.household(h.id).push(p)
    for (let q of parents) {
      q.children.push(p.id)
      this.bond(p, q, 80)
    }
    return p
  }
  mem(p, msg) {
    if (!p) return
    p.memory.unshift([this.s.day, msg])
    if (p.memory.length > 180) p.memory.splice(140, 1)
    if (p === this.me) this.tell(p, msg)
  }
  tell(p, msg, site) {
    if (!p) return
    p.inbox.unshift([this.s.day, msg, site])
    p.inbox.length = Math.min(60, p.inbox.length)
  }
  news(section, title, body, id, site) {
    let s = this.s
    s.news.unshift({ day: s.day, minute: s.minute, section, title, body, id, site })
    if (s.news.length > 8000) s.news.splice(7500, 100)
  }
  pay(p, value, why) {
    value = Math.round(value)
    p.cash += value
    if (p.cash < 0) {
      p.debt -= p.cash
      p.cash = 0
    }
    if (p === this.me || Math.abs(value) > 500 || p.ledger.length < 8 || this.s.day - p.ledger[0][0] >= 1) {
      p.ledger.unshift([this.s.day, why, value])
      if (p.ledger.length > 30) p.ledger.pop()
    }
  }
  buy(p, b, fee, reason) {
    if (!fee) return true
    if (b?.closed || p.cash < fee) return false
    this.pay(p, -fee, reason || b.name)
    if (b?.staff) {
      b.balance += fee
      b.receipts += fee
      b.visits++
      b.stock = Math.max(0, b.stock - 1)
    } else this.s.treasury += fee
    return true
  }
  train(p, i, delta = 1) {
    p.skills[i] = clamp(p.skills[i] + delta)
  }
  hire(p, j, initial = false, start = j.start) {
    if (!j || p.age < 16 || !p.alive) return false
    this.quit(p)
    let b = this.s.lots[j.site]
    b.staff.push(p.id)
    b.closed = false
    Object.assign(p, {
      job: j.title,
      work: j.site,
      rate: j.pay,
      start: p.age < 18 ? 960 : start,
      retired: false,
      xp: 0,
    })
    if (!initial) {
      this.mem(p, 'Started as ' + j.title + ' at ' + b.name)
      this.tell(p, 'Your next shift starts at ' + time(p.start) + '.', b.id)
    }
    return true
  }
  quit(p) {
    if (p.work) {
      let b = this.s.lots[p.work]
      b.staff = b.staff.filter((i) => i !== p.id)
    }
    p.work = p.job = null
    p.rate = 0
  }
  eligible(p, j) {
    return (
      p.age >= 16 &&
      p.edu >= j.edu &&
      p.skills[j.skill] >= j.level &&
      (p.age >= 18 || (!j.level && ['cafe', 'diner', 'books', 'store', 'farm', 'theater'].includes(j.site)))
    )
  }
  working(p) {
    if (!p.job || p.leave > this.s.day) return false
    let b = this.s.lots[p.work]
    const weekday = (this.s.day + 6) % 7
    return (
      !b.closed &&
      (critical(p.job) ||
        (['office', 'school', 'industry', 'civic'].includes(b.kind)
          ? weekday >= 1 && weekday <= 5
          : (this.s.day + p.id) % 7 < 5))
    )
  }
  duty(p) {
    let m = this.s.minute
    return this.working(p) && m >= p.start && m < p.start + (p.age < 18 ? 210 : 480)
  }
  wage(p) {
    if (!p.job || p.paid === this.s.day) return
    let b = this.s.lots[p.work],
      w = Math.round(p.rate * (p.age < 18 ? 3.5 : 8) * this.s.o.wages),
      tax = Math.round((w * this.s.o.tax) / 100)
    p.paid = this.s.day
    p.xp++
    p.pension += Math.round(w * 0.05)
    this.s.treasury += tax
    b.payroll += w
    if (b.public) this.s.treasury -= w
    else b.balance -= w
    this.pay(p, w - tax - Math.round(w * 0.05), p.job + ' · net pay')
    this.train(p, byTitle[p.job].skill, 0.28)
    if (p.xp >= 90 && this.rand() < 0.015 && p.traits[1] > 35) {
      p.rate += 2
      p.xp = 0
      this.mem(p, 'Pay rise to ' + currency(p.rate) + ' per hour')
    }
  }
  bond(a, b, v, romance = 0) {
    if (!a || !b || a === b) return
    let f = a.friends[b.id] || { trust: 0, affection: 0, met: 0 }
    f.trust = clamp(f.trust + v)
    f.affection = clamp(f.affection + romance)
    f.met++
    f.last = this.s.day
    a.friends[b.id] = { ...f }
    b.friends[a.id] = { ...f }
    if (f.trust >= 50 && f.trust - v < 50 && f.met > 1) {
      this.mem(a, 'Became friends with ' + b.name)
      this.mem(b, 'Became friends with ' + a.name)
    }
  }
  relatives(p) {
    let ids = new Set([...p.parents, ...p.children])
    let s = this.s
    if (p.partner != null) ids.add(p.partner)
    for (let i of p.parents) for (let j of [...s.people[i].parents, ...s.people[i].children]) ids.add(j)
    for (let i of p.children) for (let j of s.people[i].children) ids.add(j)
    ids.delete(p.id)
    return [...ids].map((i) => s.people[i])
  }
  compatible(a, b) {
    return (
      a &&
      b &&
      a !== b &&
      a.age >= 18 &&
      b.age >= 18 &&
      active(a) &&
      active(b) &&
      a.partner == null &&
      b.partner == null &&
      !this.relatives(a).includes(b) &&
      !a.parents.some((i) => b.parents.includes(i))
    )
  }
  link(p, q, stage, initial = false) {
    if (p === q || p.age < 18 || q.age < 18) return false
    p.partner = q.id
    q.partner = p.id
    p.status = q.status = stage
    this.bond(p, q, initial ? 80 : 12, initial ? 80 : 18)
    if (!initial) {
      this.mem(p, stage + ' with ' + q.name)
      this.mem(q, stage + ' with ' + p.name)
    }
    if (stage === 'Married' && !initial) {
      this.move(q, p.home)
      this.news(
        'Weddings',
        p.name + ' & ' + q.name,
        'The couple married at White Pine Chapel and now live on ' + this.s.lots[p.home].name + '.',
        p.id,
        'church',
      )
    }
    return true
  }
  split(p) {
    let q = this.s.people[p.partner]
    if (!q) return
    for (const a of [p, q]) {
      this.mem(a, (a.status === 'Married' ? 'Divorced ' : 'Separated from ') + this.s.people[a.partner].name)
      a.status = 'Single'
      a.partner = null
      a.mood = clamp(a.mood - 15)
    }
    this.bond(p, q, -24, -80)
  }
  move(p, id) {
    if (!id || !this.s.lots[id] || p.home === id) return
    this.byHome.set(
      p.home,
      this.household(p.home).filter((q) => q !== p),
    )
    p.home = id
    this.household(id).push(p)
    this.mem(p, 'Moved to ' + this.s.lots[id].name)
  }
  property(p, h, buy) {
    if (
      !p ||
      p.age < 18 ||
      h.kind !== 'home' ||
      h.owner != null ||
      this.household(h.id).some((q) => q.home !== p.home)
    )
      return false
    const price = Math.round(h.value * this.s.o.housing),
      amount = buy ? Math.round(price * 0.15) : Math.round(price / 150)
    if (!this.buy(p, this.s.lots.bank, amount, buy ? 'Home down payment' : 'Rental deposit')) return false
    if (buy) {
      h.owner = p.id
      h.mortgage = price - amount
      h.history.push([this.s.day, p.name + ' bought the home'])
      this.mem(p, 'Bought ' + h.name)
    }
    for (const q of [...this.household(p.home)])
      if (q === p || q.id === p.partner || (p.children.includes(q.id) && q.age < 18)) this.move(q, h.id)
    return true
  }
  adopt(p, species, initial = false) {
    let h = this.s.lots[p.home]
    if (!initial && !this.buy(p, this.s.lots.shelter, 65, 'Pet adoption')) return false
    let pet = { id: ++this.s.petId, species, name: this.pick(names), age: 0, care: 85, owner: p.id, love: 60 }
    h.pets.push(pet)
    if (!initial) this.mem(p, 'Adopted ' + pet.name + ' the ' + species.toLowerCase())
    return true
  }
  family(p, adopt = false) {
    let q = this.s.people[p.partner]
    if (!active(q) || p.age < 18 || q.age < 18 || p.due || q.due || this.live.length >= this.s.o.cap)
      return false
    p.due = this.s.day + Math.ceil((adopt ? 40 : 270) / this.s.o.ageRate)
    q.due = p.due
    this.s.pending.push({ type: 'birth', p: p.id, q: q.id, day: p.due, adopt })
    for (let r of [p, q]) this.mem(r, adopt ? 'Adoption application accepted' : 'Expecting a child')
    return true
  }
  death(p, why) {
    if (!active(p)) return
    let s = this.s,
      fam = this.relatives(p).filter(active),
      spouse = s.people[p.partner],
      heirs = fam.filter((q) => p.children.includes(q.id)),
      heir = active(spouse) ? spouse : heirs[0] || fam[0]
    for (let c of s.calls) if (c.patient === p.id) c.cancel = true
    if (spouse) {
      spouse.partner = null
      spouse.status = 'Widowed'
    }
    p.lastJob = p.job
    this.quit(p)
    p.alive = false
    p.activity = 'In memoriam'
    p.route = null
    p.died = s.day
    p.cause = why
    this.mem(p, 'Died at ' + p.age + ' · ' + why)
    this.byHome.set(
      p.home,
      this.household(p.home).filter((q) => q !== p),
    )
    let value = Math.max(0, p.cash + p.pension - p.debt)
    if (heir) {
      this.pay(heir, value, 'Estate of ' + p.name)
      if (!heir.car) heir.car = p.car
      this.mem(heir, 'Inherited ' + currency(value) + ' from ' + p.name)
    } else s.treasury += value
    p.cash = p.pension = 0
    for (let b of this.lots)
      if (b.owner === p.id) {
        b.owner = heir?.id ?? null
        b.history.push([s.day, heir ? 'Passed to ' + heir.name : 'Returned to town'])
      }
    for (let q of fam) {
      q.mood = clamp(q.mood - 26)
      q.grief = s.day + 35
      this.mem(q, 'Lost ' + p.name + '. Memorial at Oak Hill.')
      if (
        q.age < 18 &&
        !q.parents.some((i) => active(s.people[i])) &&
        !this.household(q.home).some((a) => a.alive && a.age >= 18)
      ) {
        let adult =
          fam.find((r) => r.age > 22) ||
          this.live.find((r) => r !== p && r.age > 25 && r.age < 65 && active(r))
        if (adult) {
          q.guardian = adult.id
          this.move(q, adult.home)
          this.mem(adult, 'Became guardian to ' + q.name)
        }
      }
    }
    this.news(
      'Obituaries',
      p.name + ', ' + p.age,
      why + '. Friends and relatives will gather at Oak Hill Cemetery on ' + stamp(s.day + 2) + '.',
      p.id,
      'cemetery',
    )
    s.pending.push({ type: 'funeral', day: s.day + 2, p: p.id })
    if (p === this.me) {
      s.driving = false
      s.velocity = 0
      if (s.mode === 'generations' && heir) {
        s.player = heir.id
        this.tell(heir, 'You are carrying on the family story.')
      } else {
        s.loss = p.id
        s.player = null
        s.mode = 'observer'
      }
    }
  }
  // Each road leg ends at a junction. Foot traffic uses the parallel sidewalks.
  route(p, target, vehicle = false) {
    const b = typeof target === 'string' ? this.s.lots[target] : target,
      points = [],
      x = p.x,
      z = p.z,
      rz = grid(z),
      end = b.road ?? grid(b.z),
      side = vehicle ? 1.95 : 6.45
    let cross = grid((x + b.x) / 2)
    if (Math.abs(x - b.x) < 45) cross = grid(x)
    const add = (a, c, j = false) => points.push([a, c, j])
    if (rz === end) {
      let lane = rz + Math.sign(b.x - x || 1) * side
      add(x, lane)
      for (let a = grid(x), k = Math.sign(b.x - x); k && (b.x - a) * k > 0; a += 64 * k)
        if ((a - x) * k > 0) add(a - k * 6, lane, true)
      add(b.x, lane)
    } else {
      let dir = Math.sign(end - rz),
        vx = cross - dir * side,
        z0 = rz + Math.sign(cross - x) * side,
        z1 = end + Math.sign(b.x - cross) * side
      add(x, z0)
      for (let i = grid(x), k = Math.sign(cross - x); k && (cross - i) * k > 0; i += 64 * k)
        if ((i - x) * k > 0) add(i - k * 6, z0, true)
      add(cross - Math.sign(cross - x) * 6, z0, true)
      add(vx, rz + dir * 6)
      for (let i = rz + 64 * dir; i !== end; i += 64 * dir) add(vx, i - 6 * dir, true)
      add(vx, end - dir * 6, true)
      add(cross + Math.sign(b.x - cross) * 6, z1)
      for (
        let i = cross + 64 * Math.sign(b.x - cross), k = Math.sign(b.x - cross);
        k && (b.x - i) * k > 0;
        i += 64 * k
      )
        add(i - k * 6, z1, true)
      add(b.x, z1)
    }
    add(b.x + (vehicle ? 0 : ((p.id % 5) - 2) * 0.88), b.dir ? end - b.dir * (vehicle ? 4 : 8.6) : b.z)
    return points
  }
  trip(p, id, activity = 'Visiting', hold = 0, force = false) {
    if (!p || !active(p) || p.case || p.unit || !this.s.lots[id] || (isPub(id) && p.age < 21)) return false
    if (p === this.me && this.s.driving) return false
    if (hold) p.hold = this.now + hold
    if (!force && p.route && p.dest === id) return true
    let b = this.s.lots[id],
      len = dist(p, b)
    if (p.loc === id && !p.route && len < 28) {
      p.activity = activity
      if (id === p.work && this.duty(p)) this.wage(p)
      return true
    }
    let car =
      p.age >= 16 && p.car && p.fuel > 2 && p.damage < 65 && len > 85 && this.rand() < 0.76 * this.s.o.traffic
    p.ride = car ? p.car : null
    if (activity === 'Patrolling') p.ride = 'police'
    if (activity === 'Delivering mail' || activity === 'Delivering goods') p.ride = 'delivery'
    p.dest = id
    p.next = activity
    p.route = this.route(p, id, !!p.ride)
    p.loc = null
    p.wait = 0
    p.activity = p.ride ? 'Driving' : 'Walking'
    p.speeding = p.ride && p.ride === p.car && !p.unit && p.traits[6] > 70 && this.rand() < 0.2
    return true
  }
  arrive(p) {
    p.route = null
    p.loc = p.dest
    p.dest = null
    p.activity = p.next
    p.ride = null
    p.hold = Math.max(p.hold, this.now + 16)
    const id = p.loc,
      b = this.s.lots[id]
    if ((p.loc === p.work && this.duty(p)) || p.activity === 'On the building site') this.wage(p)
    if ((id === 'clinic' || id === 'hospital') && id !== p.work) {
      if (p.activity !== 'At work') {
        p.health = clamp(p.health + 13)
        p.condition = null
      }
    }
    if (id === 'park') {
      p.x = -16 - ((p.id % 8) - 3.5) * 1.77
      p.z = -10 - (Math.floor(p.id / 8) % 7) * 1.25
      p.yaw = Math.PI
    }
    if (b && b.kind !== 'home' && p.activity !== 'At work') {
      p.fun = clamp(p.fun + 18)
      p.social = clamp(p.social + 12)
    }
  }
  plan(p, init = false) {
    let s = this.s,
      m = s.minute,
      w = (s.day + 6) % 7
    if (
      p.route ||
      p.unit ||
      p.case ||
      p.hold > this.now ||
      !active(p) ||
      (p === this.me && (s.driving || !s.o.autonomy))
    )
      return
    let site = p.home,
      task = m < 385 || m > 1360 ? 'Sleeping' : 'At home'
    let ev = this.schedule.find((e) => m >= e.from && m < e.to && (!isPub(e.site) || p.age >= 21))
    if (p.leave > s.day) task = 'Recovering'
    else if (p.age < 3) task = 'Family care'
    else if (this.duty(p)) {
      site = p.work
      task = 'At work'
      if (p.job === 'Police officer' && p.loc === 'police' && !p.holdPatrol) {
        site = this.pick(['park', 'store', 'theater', 'cafe', 'gas'])
        task = 'Patrolling'
        p.holdPatrol = this.now + 50
      }
      if (['Postal carrier', 'Truck driver'].includes(p.job) && p.paid === s.day) {
        site = this.pick(this.homes).id
        task = p.job === 'Postal carrier' ? 'Delivering mail' : 'Delivering goods'
      }
      if (p.work === 'build' && s.projects.length) {
        site = s.projects[0].site
        task = 'On the building site'
      }
      if (site === 'park' && ev?.site === 'park') {
        task = 'Performing'
      }
      if (p.job === 'Teacher' || p.job.includes('teacher')) task = 'Teaching a class'
      if (p.job === 'Mechanic') task = 'Repairing vehicles'
      if (p.job === 'Physician') task = 'Seeing patients'
      if (p.work === 'farm') task = 'Tending crops'
      if (p.work === 'diner') task = 'Serving dinner'
    } else if (p.age < 18 && w > 0 && w < 6 && m >= 475 && m < 910 && s.weather !== 'Blizzard') {
      site = school(p.age)
      task = 'In class'
    } else if (p.health < 55 && m > 540 && m < 1020) {
      site = 'clinic'
      task = 'At a checkup'
    } else if (m >= 400 && m < 1350) {
      let pick = () => this.rand() * 100
      if (ev && pick() < 6 + p.traits[0] * 0.32 + (p.hobby === 1 ? 23 : 0) - (this.wet ? 16 : 0)) {
        site = ev.site
        task = ev.name
      } else if ((p.food < 38 || (m > 1040 && m < 1170)) && pick() < 26) {
        site = this.pick(['diner', 'store', 'cafe'])
        task = 'Getting dinner'
      } else if (m > 1080 && p.age >= 21 && pick() < 18 && p.traits[0] > 40) {
        site = this.pick(['bar', 'pub'])
        task = 'Out with friends'
      } else if ((w === 0 || w === 6 || m > 920) && pick() < 22 + p.traits[0] * 0.2) {
        let hobby = hobbies[p.hobby]
        site = this.wet ? this.pick(['books', 'library', 'theater']) : hobby[1]
        task = hobby[0]
      } else if (p.age < 18) task = 'Homework'
      else if (p.food < 55) task = 'Cooking'
      else if (p.clean < 45) task = 'Showering'
    }
    if (p.holdPatrol && p.holdPatrol < this.now) p.holdPatrol = null
    if (s.lots[site].closed || (isPub(site) && p.age < 21)) {
      site = p.home
      task = 'At home'
    }
    let dest = s.lots[site]
    if (
      site !== p.work &&
      !dest.public &&
      dest.staff &&
      (m < dest.open || m > dest.close || !dest.staff.length || dest.stock < 1)
    ) {
      site = p.home
      task = 'At home'
    }
    if (site !== p.work && venues[site] && site !== p.loc && p.age >= 18) {
      if (!this.buy(p, s.lots[site], venues[site], 'Visit · ' + s.lots[site].name)) {
        site = p.home
        task = 'At home'
      }
    }
    p.hold = this.now + 25 + this.int(80)
    if (init) {
      let b = s.lots[site]
      p.loc = site
      p.dest = site
      p.next = task
      p.x = b.x + this.int(12) - 6
      p.z = b.road - b.dir * 8.45
      this.arrive(p)
      if (this.rand() < 0.27 && p.age > 5 && task !== 'At work' && task !== 'In class') {
        let dest = site === p.home ? this.pick(['store', 'park', 'diner', 'cafe', 'plaza']) : p.home
        this.trip(p, dest, dest === p.home ? 'At home' : 'Visiting', 55)
      }
    } else this.trip(p, site, task)
  }
  gather() {
    let park = this.s.lots.park
    for (let id of park.staff) {
      let p = this.s.people[id]
      if (this.duty(p)) {
        p.route = null
        p.dest = 'park'
        p.next = 'Performing'
        this.arrive(p)
        p.hold = this.s.day * DAY + 1260
      }
    }
  }
}
