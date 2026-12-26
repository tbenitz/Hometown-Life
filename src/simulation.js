import { Town, school, nextLight } from './town.js'
import {
  grid,
  clamp,
  DAY,
  date,
  stamp,
  time,
  currency,
  shifts,
  serviceName,
  fleet,
  jobs,
  byTitle,
  events,
  hobbies,
} from './catalog.js'
const active = (p) => p && p.alive && !p.away
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const base = (k) => byTitle[shifts[k]].site
export const emergency = {
  fire: ['House fire', ['fire', 'ambulance', 'police']],
  crash: ['Traffic collision', ['police', 'ambulance', 'tow']],
  medical: ['Medical emergency', ['ambulance']],
  ticket: ['Traffic stop', ['police']],
  storm: ['Storm damage', ['utility', 'fire']],
  injury: ['Workplace injury', ['ambulance']],
  fall: ['Fall at home', ['ambulance']],
  bike: ['Bicycle accident', ['ambulance', 'police']],
}
const tasks = {
  fire: 'Fighting fire',
  police: 'Securing scene',
  ambulance: 'Treating patient',
  tow: 'Recovering vehicle',
  utility: 'Restoring power',
}
const lastNames = ['Mochi', 'Pepper', 'Willow', 'Honey', 'Bean']
export class Simulation extends Town {
  crew(k) {
    return this.s.lots[base(k)].staff
      .map((i) => this.s.people[i])
      .filter((p) => active(p) && p.job === shifts[k] && this.duty(p))
  }
  alert(type, p = null, b = null, detail = '') {
    let s = this.s,
      road = type === 'ticket' || type === 'crash' || type === 'bike'
    if (!p)
      p = this.pick(
        this.live.filter(
          (r) => !r.unit && !r.case && r.age >= 18 && ((type !== 'ticket' && type !== 'crash') || r.car),
        ),
      )
    if (!active(p) || p.case || p.unit) return null
    if (!b)
      b =
        s.lots[
          road
            ? p.dest || p.loc || p.home
            : type === 'injury'
              ? p.work || p.home
              : type === 'medical'
                ? p.loc || p.home
                : p.home
        ]
    let at = road ? { x: p.x, z: p.z } : { x: b.x, z: b.road - b.dir * 8 }
    let c = {
      id: ++s.serial,
      type,
      patient: p.id,
      site: b.id,
      title: emergency[type][0],
      ...at,
      created: this.now,
      detail,
      units: emergency[type][1].map((k) => ({ k, stage: 'Queued' })),
      log: [],
    }
    if (type === 'fire' || type === 'storm') {
      b.fire = type === 'fire'
      b.health = clamp(b.health - 8)
    }
    if (type === 'crash') {
      p.damage = clamp(p.damage + 38 + this.int(30))
      p.ride = p.car
      p.fuel = clamp(p.fuel - 4)
    }
    if (type === 'ticket') p.ride = p.car
    Object.assign(p, {
      x: at.x,
      z: at.z,
      case: c.id,
      activity: type === 'ticket' ? 'Pulled over' : type === 'fire' ? 'Evacuating' : 'Awaiting help',
      route: null,
      hold: 0,
    })
    if (p === this.me) {
      s.driving = false
      s.velocity = 0
    }
    if (!road) p.loc = b.id
    if (type !== 'ticket') p.ride = type === 'crash' ? p.car : null
    s.calls.push(c)
    this.log(c, c.title + ' reported · ' + b.name)
    if (type !== 'ticket')
      this.news(
        'Dispatch',
        c.title + ' near ' + b.name,
        p.name + ' is receiving assistance. ' + detail,
        p.id,
        b.id,
      )
    this.dispatch(c)
    return c
  }
  log(c, msg) {
    c.log.unshift([Math.floor(this.now), msg])
  }
  dispatch(c) {
    for (let u of c.units) {
      if (u.stage !== 'Queued') continue
      const b = this.s.lots[base(u.k)],
        available = this.crew(u.k).filter((p) => !p.unit && !p.case && !(p === this.me && this.s.driving))
      let p = available.sort((a, b) => dist(a, c) - dist(b, c))[0]
      if (!p && this.now - c.created < 12) continue
      let origin = p?.ride === 'police' ? p : p && p.route ? p : { x: b.x, z: b.road - b.dir * 4 }
      if (!p) origin = { x: this.s.extent * 64 - 2, z: 0 }
      Object.assign(u, {
        person: p?.id ?? null,
        stage: 'En route',
        x: origin.x,
        z: origin.z,
        yaw: 0,
        id: c.units.indexOf(u) + 2,
      })
      if (p) {
        p.unit = c.id
        p.ride = null
        p.route = null
        p.loc = null
        p.activity = 'Responding · ' + c.title
        p.dest = c.site
      }
      const horizontal = Math.abs(c.z - grid(c.z)) < Math.abs(c.x - grid(c.x))
      let lane = c.units.indexOf(u) - Math.floor(c.units.length / 2)
      let target = horizontal
        ? { x: c.x + lane * 7, z: grid(c.z) + Math.sign(c.z - grid(c.z) || 1) * 3.78 }
        : { x: grid(c.x) + Math.sign(c.x - grid(c.x) || 1) * 3.85, z: c.z + lane * 7 }
      u.route = this.route(u, target, true)
      u.parkYaw = horizontal
        ? c.z > grid(c.z)
          ? Math.PI * 0.5
          : -Math.PI * 0.5
        : c.x > grid(c.x)
          ? Math.PI
          : 0
      this.log(c, (p?.name || 'County mutual aid') + ' · ' + serviceName[u.k] + ' dispatched')
    }
  }
  ticket(p, u, detail) {
    let fine = detail.includes('red') ? 165 : 95,
      officer = this.s.people[u.person]?.name || 'County patrol'
    p.tickets.unshift({ day: this.s.day, detail, officer, fine })
    this.pay(p, -fine, 'Citation · ' + detail)
    this.s.treasury += fine
    p.rep = clamp(p.rep - 2)
    p.speeding = false
    p.grace = this.now + 45
    this.mem(p, officer + ' issued a ' + currency(fine) + ' traffic citation for ' + detail)
  }
  // Travel through successive lane segments with signal phases and a short headway.
  walkRoute(p, minutes, speed, priority = false) {
    let move = minutes * speed
    if (p.wait > this.now) return false
    while (p.route?.length && move > 0) {
      let [x, z, light] = p.route[0],
        dx = x - p.x,
        dz = z - p.z,
        len = Math.hypot(dx, dz)
      if (len > 0.001) p.yaw = Math.atan2(dx, dz)
      let f = Math.min(1, move / (len || 0.0001))
      p.x += dx * f
      p.z += dz * f
      move -= len
      if (f < 1) break
      p.route.shift()
      if (light && !priority && p.ride) {
        const stop = nextLight(this.now, grid(x), grid(z)) === (Math.abs(dx) > Math.abs(dz) ? 0 : 1)
        if (stop) {
          p.wait = this.now + 0.6
          break
        }
      }
    }
    return !p.route?.length
  }
  respond(dt) {
    let s = this.s
    for (let c of s.calls) {
      let patient = s.people[c.patient],
        b = s.lots[c.site]
      this.dispatch(c)
      for (let u of c.units) {
        let staff = s.people[u.person],
          k = u.k
        if (u.stage === 'Queued' || u.stage === 'Ready') continue
        if (staff) {
          staff.x = u.x
          staff.z = u.z
          staff.yaw = u.yaw
        }
        if (u.stage === 'Transporting') {
          patient.x = u.x
          patient.z = u.z
        }
        if (u.route) {
          if (!this.walkRoute(u, dt, 17, true)) continue
          u.route = null
          if (u.stage === 'Returning' || u.stage === 'Transporting') {
            if (u.stage === 'Transporting' && patient.alive) {
              patient.loc = 'hospital'
              patient.dest = null
              patient.activity = 'In hospital'
              patient.hold = this.now + 240
              patient.leave = s.day + 3
              patient.health = clamp(patient.health - 8)
              patient.ride = null
              this.pay(patient, -245, 'Hospital copay')
              s.lots.hospital.balance += 245
              this.mem(patient, 'Admitted to Memorial Hospital after ' + c.title.toLowerCase())
              this.log(c, 'Patient admitted to Memorial Hospital')
              if (this.rand() < 0.009 * s.o.mortality)
                this.death(patient, 'Complications after ' + c.title.toLowerCase())
            }
            u.stage = 'Ready'
            if (staff) {
              staff.unit = null
              staff.loc = base(k)
              staff.dest = null
              staff.activity = 'Back in service'
              staff.hold = this.now + 6
              this.wage(staff)
            }
            continue
          }
          u.yaw = u.parkYaw
          u.stage = c.type === 'ticket' ? 'Writing citation' : tasks[k]
          u.until = this.now + (k === 'fire' ? 16 : k === 'ambulance' ? 8 : 5)
          if (staff) staff.activity = u.stage
          this.log(c, serviceName[k] + ' · ' + u.stage)
        } else if (this.now >= u.until) {
          u.stage = 'Returning'
          if (k === 'fire') {
            b.fire = false
            b.health = clamp(b.health - (c.type === 'fire' ? 24 : 6))
            this.pay(patient, -480, 'Insurance deductible')
            this.mem(patient, 'Repairs needed after ' + c.title.toLowerCase() + ' at ' + b.name)
            this.log(c, 'Scene cleared · repairs scheduled')
            s.projects.push({ kind: 'repair', site: b.id, progress: 0, cost: 2400 })
          }
          if (k === 'ambulance' && patient.alive) {
            u.stage = 'Transporting'
            patient.activity = 'In ambulance'
            patient.dest = 'hospital'
            patient.ride = null
            this.log(c, 'Ambulance leaving for Memorial Hospital')
          }
          if (k === 'tow') {
            patient.ride = null
            this.pay(patient, -125, 'Vehicle recovery')
            patient.repair = s.day + 2
            this.log(c, 'Vehicle taken to Hillside Auto')
          }
          if (k === 'police' && c.type === 'ticket') {
            this.ticket(patient, u, c.detail || 'speeding')
            this.log(c, 'Citation issued')
            patient.ride = null
          }
          u.route = this.route(u, base(k), true)
          if (staff) {
            staff.activity = u.stage
            staff.dest = base(k)
          }
        }
      }
      if (c.units.every((u) => u.stage === 'Ready')) {
        c.done = this.now
        patient.case = null
        if (patient.alive && patient.loc !== 'hospital') {
          patient.activity = 'Resting'
          patient.hold = this.now + 5
        }
        this.log(c, 'All units available')
        s.past.unshift(c)
        if (s.past.length > 80) s.past.pop()
      }
    }
    s.calls = s.calls.filter((c) => !c.done)
  }
  tick(dt) {
    if (dt <= 0) return
    if (dt > 1) {
      for (; dt > 1; dt--) this.tick(1)
    }
    let s = this.s,
      old = s.minute
    s.minute += dt
    if (s.minute >= DAY) {
      s.minute -= DAY
      this.day(false)
      old = 0
    }
    this.respond(dt)
    let five = Math.floor(old / 5) !== Math.floor(s.minute / 5),
      cells = new Map()
    for (let p of this.live)
      if (p.ride && p.route) cells.set(Math.round(p.x / 5) + ',' + Math.round(p.z / 5), p)
    for (let p of this.live) {
      if (!active(p) || p.unit || p.case || (p === this.me && s.driving)) continue
      if (p.route) {
        let drive = !!p.ride,
          speed = drive ? (p.speeding ? 15 : 10) * (0.7 + s.condition * 0.003) * (this.wet ? 0.7 : 1) : 1.65
        if (drive) {
          let car = cells.get(
            Math.round((p.x + Math.sin(p.yaw) * 5) / 5) + ',' + Math.round((p.z + Math.cos(p.yaw) * 5) / 5),
          )
          if (car && car !== p && Math.cos(car.yaw - p.yaw) > 0.75 && dist(car, p) < 6) {
            p.blocked = (p.blocked || 0) + dt
            if (p.blocked < 3) continue
          } else p.blocked = 0
          if (
            p.speeding &&
            this.rand() < dt * 0.025 &&
            this.crew('police').some((q) => !q.unit && dist(p, q) < 115)
          ) {
            this.alert('ticket', p, null, 'speeding')
            continue
          }
          if (
            this.rand() <
              dt *
                0.000013 *
                s.o.accident *
                (this.wet ? 2 : 1) *
                (1 + p.damage / 50 + (p.speeding ? 2 : 0)) &&
            p.car &&
            p.ride === p.car
          ) {
            this.alert('crash', p)
            continue
          }
          p.fuel = clamp(p.fuel - dt * 0.018)
        }
        if (this.walkRoute(p, dt, speed)) this.arrive(p)
      } else if (five) this.plan(p)
    }
    if (Math.floor(old / 60) !== Math.floor(s.minute / 60)) {
      this.hazards(1 / 24)
      this.meetings()
      for (let p of this.live) {
        let sleep = p.activity === 'Sleeping',
          o = s.o.needs
        p.energy = clamp(p.energy + (sleep ? 10 : -4 * o))
        p.food = clamp(p.food + (['Cooking', 'Getting dinner'].includes(p.activity) ? 50 : -4 * o))
        p.clean = clamp(p.clean + (p.activity === 'Showering' ? 60 : -2 * o))
        p.thirst = clamp(p.thirst + (p.thirst < 35 ? 55 : -5 * o))
        if (p.activity === 'In class' || p.activity === 'Homework') this.train(p, 11, 0.3)
        if ((p.loc === p.work && this.duty(p)) || p.activity === 'On the building site') this.wage(p)
        if (p.loc === 'park' && p.activity === 'Concert in the park') this.train(p, 10, 0.8)
      }
    }
  }
  meetings() {
    const groups = new Map()
    for (let p of this.live) {
      if (!p.loc || p.unit || p.case || p.loc === p.home || p.age < 4) continue
      if (!groups.has(p.loc)) groups.set(p.loc, [])
      groups.get(p.loc).push(p)
    }
    for (let [id, crowd] of groups) {
      const event = this.schedule.find(
        (e) => e.site === id && this.s.minute >= e.from && this.s.minute < e.to,
      )
      for (let p of crowd) {
        if (event && p.lastEvent !== this.s.day + id) {
          p.lastEvent = this.s.day + id
          p.fun = clamp(p.fun + 16)
          if (p === this.me || this.rand() < 0.12)
            this.mem(p, 'Attended ' + event.name + ' at ' + this.s.lots[id].name)
        }
        if (this.rand() > 0.08 + p.traits[0] / 250) continue
        let peer = this.pick(crowd)
        if (peer === p || ((peer.age < 18 || p.age < 18) && Math.abs(p.age - peer.age) > 3)) continue
        this.bond(p, peer, (p.hobby === peer.hobby ? 8 : 4) * this.s.o.romance)
        p.social = clamp(p.social + 8)
        peer.social = clamp(peer.social + 8)
      }
    }
  }
  hazards(portion) {
    let s = this.s,
      o = s.o,
      r = (this.live.length / 500) * portion
    if (this.rand() < 0.016 * r * o.fire) this.alert('fire')
    if (this.rand() < 0.08 * r * o.medical)
      this.alert(
        'medical',
        this.pick(this.live.filter((p) => p.age > 55 && !p.case && !p.unit)),
        null,
        this.pick(['Cardiac emergency', 'Stroke symptoms', 'Urgent assessment']),
      )
    if (this.rand() < 0.028 * r * o.accident) this.alert(this.pick(['fall', 'bike', 'injury']))
    if (this.rand() < 0.23 * r * o.storm && ['Thunderstorm', 'Blizzard'].includes(s.weather))
      this.alert('storm')
  }
  weather() {
    let s = this.s,
      m = date(s.day).getUTCMonth(),
      winter = m < 2 || m === 11
    s.weather =
      s.o.weather !== 'Auto'
        ? s.o.weather
        : this.pick([
            'Sunny',
            'Sunny',
            'Sunny',
            'Cloudy',
            'Cloudy',
            'Fog',
            winter ? 'Snow' : 'Rain',
            winter ? 'Snow' : 'Sunny',
            winter ? 'Blizzard' : 'Thunderstorm',
            m >= 5 && m < 9 ? 'Heat wave' : 'Sunny',
          ])
    s.snow = clamp(s.snow + (['Snow', 'Blizzard'].includes(s.weather) ? 28 : -12))
  }
  retire(p) {
    this.quit(p)
    p.retired = true
    this.mem(p, 'Retired at age ' + p.age)
  }
  birthday(p) {
    let s = this.s
    p.age++
    if (p.age === 5 || p.age === 11 || p.age === 14) this.mem(p, 'Enrolled at ' + s.lots[school(p.age)].name)
    if (p.age === 18) {
      this.mem(p, 'Graduated from Willow High · ' + Math.round(p.grades) + '%')
      if (p.grades > 79) p.edu = 1
      this.news(
        'Schools',
        p.name + ' graduates',
        'Final average of ' + Math.round(p.grades) + '%.',
        p.id,
        'high',
      )
      if (p !== this.me && p.traits[1] > 64 && this.rand() < 0.4 * s.o.migration) {
        p.away = 'At university'
        p.return = s.day + Math.ceil(1095 / s.o.ageRate)
        this.quit(p)
        this.mem(p, 'Left for university')
      }
    }
    if (p.age === s.o.retire && !p.retired && (p !== this.me || s.o.autonomy)) this.retire(p)
    if (p.age % 10 === 0) this.mem(p, 'Celebrated turning ' + p.age)
    if (p.age > s.o.life - 20) p.health = clamp(p.health - 1.1)
    if (
      this.rand() <
      s.o.mortality *
        Math.min(1, Math.max(0, (p.age - s.o.life + 14) / 15) ** 3 * 0.12 + (p.health < 15 ? 0.07 : 0))
    )
      this.death(p, 'Natural causes')
  }
  social(p, days) {
    let s = this.s,
      q = s.people[p.partner]
    if (p.age < 4) return
    if (q && active(q)) {
      if (q.id > p.id || q === this.me || p === this.me) return
      this.bond(p, q, this.rand() < 0.85 ? 2 : -6, 2)
      let f = p.friends[q.id]
      if (f.trust < 38 && this.rand() < 0.12) {
        this.split(p)
        return
      }
      if (p.status === 'Dating' && f.affection >= 48 && this.rand() < 0.08 * s.o.romance)
        this.link(p, q, 'Engaged')
      else if (p.status === 'Engaged' && this.rand() < 0.09 * s.o.romance) this.link(p, q, 'Married')
      if (
        p.status === 'Married' &&
        !p.due &&
        Math.max(p.age, q.age) < 48 &&
        p.children.length < 3 &&
        p.cash + q.cash > 900 &&
        this.rand() < (0.0017 * days * s.o.birth * (p.traits[7] + q.traits[7])) / 100
      )
        this.family(p, this.rand() < 0.09)
      return
    }
    let friends = Object.keys(p.friends),
      b = p.work && s.lots[p.work]
    let a =
      this.rand() < 0.52 && friends.length
        ? s.people[this.pick(friends)]
        : b && this.rand() < 0.48
          ? s.people[this.pick(b.staff)]
          : this.pick(this.live)
    if (!active(a) || p === a || Math.abs(p.age - a.age) > (p.age < 18 ? 3 : 18)) return
    this.bond(p, a, (p.hobby === a.hobby ? 17 : 8) * s.o.romance)
    p.social = clamp(p.social + 9)
    if (a === this.me && this.rand() < 0.2) this.tell(a, p.name + ' invited you to the diner.', 'diner')
    if (
      this.compatible(p, a) &&
      a !== this.me &&
      p !== this.me &&
      p.friends[a.id].trust >= 36 &&
      this.rand() < 0.3 * s.o.romance
    )
      this.link(p, a, 'Dating')
  }
  settle(p, fast) {
    let s = this.s,
      o = s.o,
      h = s.lots[p.home],
      adult = p.age >= 18
    if (p.away || !p.alive) return
    if (fast && this.working(p) && !p.case && (p !== this.me || o.autonomy)) this.wage(p)
    p.ageDays += o.ageRate
    if (p.ageDays >= 365) {
      p.ageDays -= 365
      this.birthday(p)
      if (!active(p)) return
    }
    if (p.training && s.day >= p.training) {
      p.training = 0
      p.edu = Math.min(2, p.edu + 1)
      this.train(p, 11, 15)
      this.mem(p, 'Completed ' + (p.edu === 1 ? 'a certificate' : 'a degree') + ' at Valley College')
    }
    if (
      p.age < 18 &&
      p.age >= 5 &&
      (s.day + 6) % 7 >= 1 &&
      (s.day + 6) % 7 <= 5 &&
      s.weather !== 'Blizzard'
    ) {
      p.grades = clamp(p.grades + (p.activity === 'Homework' ? 0.35 : 0.08) * (p.energy > 20 ? 1 : -1))
      this.train(p, 11, 0.08)
      if (s.day % 90 === 0) {
        p.grades = clamp(p.grades + this.int(9) - 5)
        this.mem(p, 'Term exam · ' + Math.round(p.grades) + '%')
      }
    }
    if (p.age < 4 && p.parents.length && s.day % 7 === 0) {
      let parent = s.people[this.pick(p.parents)]
      if (active(parent)) this.bond(p, parent, 2)
    }
    if (p.repair && p.repair <= s.day) {
      p.repair = 0
      p.damage = 0
      this.pay(p, -185, 'Repair copay')
      s.lots.auto.balance += 185
      this.tell(p, 'Your vehicle is ready at Hillside Auto.', 'auto')
    }
    if (adult) {
      if (!p.job && !p.retired && p !== this.me && this.rand() < 0.09 * o.employment) {
        const j = this.pick(jobs)
        if (
          this.eligible(p, j) &&
          !s.lots[j.site].closed &&
          s.lots[j.site].staff.length < Math.max(5, this.live.length / 52)
        )
          this.hire(p, j)
        else if (p.edu < 2 && !p.training && p.cash > 2500 && p.traits[1] > 55) {
          this.buy(p, s.lots.college, 800)
          p.training = s.day + 90
        }
      }
      if (p.retired) {
        let pay = Math.min(65, p.pension)
        p.pension -= pay
        this.pay(p, 48 + pay, 'Retirement income')
      }
      if (p.debt > 0 && p.cash > 120) {
        let n = Math.min(p.debt, Math.floor(p.cash * 0.1))
        this.pay(p, -n, 'Debt repayment')
        p.debt -= n
      }
      const groceries = Math.round(
        (13 + p.children.filter((i) => s.people[i].age < 18 && active(s.people[i])).length * 4) * o.costs,
      )
      this.pay(p, -groceries, 'Groceries')
      s.lots.store.balance += groceries
      s.lots.store.receipts += groceries
      this.pay(p, -(9 + (p.car ? 7 : 0)) * o.costs, 'Utilities & insurance')
      s.lots.utility.balance += 5
      if (p.car && p.fuel < 20 && this.buy(p, s.lots.gas, 54, 'Gas')) p.fuel = 100
      if (p === this.household(p.home).find((q) => active(q) && q.age >= 18)) {
        let fee = h.owner == null ? Math.round((h.value * o.housing) / 4700) : Math.min(36, h.mortgage || 0)
        if (h.owner != null) h.mortgage = (h.mortgage || 0) - fee
        this.pay(p, -fee, h.owner == null ? 'Rent' : 'Mortgage')
        s.lots.bank.balance += fee
        if (h.owner != null) {
          this.pay(p, -6, 'Property tax')
          s.treasury += 6
        }
        if (p.children.some((i) => active(s.people[i]) && s.people[i].age < 5) && p.job) {
          this.pay(p, -22, 'Childcare')
          s.lots.daycare.balance += 22
        }
      }
      if (p !== this.me && s.day % 14 === p.id % 14) {
        if (!p.car && p.cash > 12000 && this.buy(p, s.lots.dealer, 6200, 'Used SUV')) p.car = 'suv'
        if (h.owner !== p.id && p.cash > 33000 && p.traits[5] > 25)
          this.property(
            p,
            h.owner == null
              ? h
              : this.homes.find((b) => b.owner == null && !this.household(b.id).length) || h,
            true,
          )
        else if (this.household(p.home).length > 3 && p.age < 28 && p.cash > 2000 && p.traits[3] > 55)
          this.property(
            p,
            this.homes.find((b) => b.owner == null && !this.household(b.id).length) || h,
            false,
          )
        if (p.job && p.cash > 50000 && p.traits[1] > 58) {
          let b = s.lots[p.work]
          if (!b.public && b.owner == null) this.acquire(p, b)
        }
        if (p.cash === 0 && p.debt > 3000 && this.rand() < 0.08 * o.migration && !p.unit && !p.case) {
          p.away = 'Moved for work'
          p.return = s.day + 300 + this.int(500)
          this.quit(p)
          this.mem(p, 'Left town in search of work')
        }
      }
    }
    if (this.rand() < 0.003 * o.health) {
      p.condition = this.pick(
        p.age >= 55
          ? ['Chronic illness', 'Flu', 'Cancer diagnosis', 'Joint pain']
          : ['Flu', 'Cold', 'Sprain', 'Stomach bug'],
      )
      p.health = clamp(p.health - 14)
      p.leave = s.day + 2
      this.mem(p, 'Time off · ' + p.condition)
    } else if (!p.case) {
      p.health = clamp(p.health + 0.35, 0, Math.max(60, 100 - Math.max(0, p.age - 55)))
      if (p.health > 76) p.condition = null
    }
    p.stress = clamp(p.stress * 0.88 + (p.debt ? 7 : 0) + (p.job ? 3 : 1) + (p.grief > s.day ? 6 : 0))
    p.mood = clamp(
      p.mood * 0.78 +
        0.22 * (45 + p.health * 0.21 + p.fun * 0.23 - p.stress * 0.52 + (p.partner != null ? 5 : 0)),
    )
    p.social = clamp(p.social - 2)
    p.fun = clamp(p.fun - 2)
    if (fast) {
      p.energy = 80
      p.food = 77
      p.clean = 80
    }
    if (this.rand() < 0.28 * o.demand && p.age >= 6) {
      let h = hobbies[p.hobby],
        site = adult && p.age >= 21 && this.rand() < 0.18 ? 'bar' : h[1]
      let b = s.lots[site]
      if (!b.closed && (!adult || this.buy(p, b, 8, 'Recreation'))) {
        this.train(p, h[2], 0.16)
        p.fun = clamp(p.fun + 15)
      }
    }
    if (this.rand() < (0.08 + p.traits[0] * 0.0017) * Math.max(1, o.ageRate / 4))
      this.social(p, Math.max(6, o.ageRate))
  }
  acquire(p, b) {
    if (
      !b ||
      b.public ||
      b.owner != null ||
      p.age < 18 ||
      !this.buy(p, this.s.lots.bank, 18000, 'Business acquisition')
    )
      return false
    b.owner = p.id
    b.closed = false
    b.balance += 12000
    b.history.push([this.s.day, p.name + ' acquired the business'])
    this.mem(p, 'Acquired ' + b.name)
    this.news('Business', 'New owner at ' + b.name, p.name + ' has taken over the business.', p.id, b.id)
    return true
  }
  develop(b, kind) {
    let s = this.s,
      cost = { home: 42000, green: 18000, cafe: 36000, school: 55000, repair: 2200, road: 12500 }[kind]
    if (!b || !cost || s.treasury < cost || s.projects.some((pr) => pr.site === b.id)) return false
    s.treasury -= cost
    s.lots.build.balance += cost * 0.6
    s.projects.push({ site: b.id, kind, progress: 0, cost })
    return true
  }
  economy() {
    let s = this.s
    // Goods sold to the region and matching public grants supplement local receipts.
    let localPayroll = 0,
      publicPayroll = 0
    for (let b of this.workplaces) {
      localPayroll += b.payroll
      if (b.public) publicPayroll += b.payroll
    }
    // A regional grant covers the gap left at the baseline tax rate.
    // Changing local taxes has a persistent effect on the town balance.
    s.grant = Math.max(0, Math.round(publicPayroll - localPayroll * 0.1) + Math.round(this.live.length * 0.8))
    s.treasury += s.grant

    for (let b of this.workplaces) {
      if (b.stock < 40 && b.balance > 500) {
        s.lots.warehouse.balance += 200
        b.balance -= 500
        b.stock += 90
      }
      if (b.closed && b.owner == null && s.day % 30 === 0) {
        let applicant = this.live.find(
          (r) =>
            r.age > 22 &&
            !r.retired &&
            r !== this.me &&
            r.cash > 35000 &&
            !this.workplaces.some((place) => place.owner === r.id),
        )
        if (applicant && this.acquire(applicant, b))
          this.hire(applicant, { ...(jobs.find((j) => j.site === b.id) || byTitle.Barista), site: b.id })
      }
      if (!b.public && !b.closed) {
        let demand = b.staff.length
          ? Math.min(1.32, s.o.demand * (0.999 + Math.min(0.12, b.visits / 500) + b.scale * 0.025))
          : 0
        let contract = Math.round((b.payroll * 0.97 + 79 * b.scale) * demand)
        b.balance += contract - 65 * b.scale
        b.contract = contract
        if (b.owner != null && b.balance > 26000) {
          let div = Math.round((b.balance - 26000) * 0.02)
          this.pay(s.people[b.owner], div, b.name + ' dividend')
          b.balance -= div
        }
        if (b.balance < 0) {
          b.closed = true
          b.history.push([s.day, 'Closed'])
          for (let i of [...b.staff]) {
            let p = s.people[i]
            this.mem(p, 'Laid off by ' + b.name)
            this.quit(p)
          }
          this.news('Business', b.name + ' closes', 'Falling reserves forced a shutdown.', null, b.id)
        }
      }
      b.lastRevenue = b.receipts
      b.lastPay = b.payroll
      b.payroll = b.receipts = 0
    }
    for (let b of this.homes) {
      b.health = clamp(b.health - 0.003)
      if (b.health < 30 && b.owner != null && s.people[b.owner].cash > 3000) {
        this.buy(s.people[b.owner], s.lots.build, 2500, 'House repairs')
        b.health = 95
      }
      for (let pet of b.pets) {
        pet.age += s.o.ageRate / 365
        pet.care = clamp(pet.care - 1)
        if (pet.care < 40) {
          let p = s.people[pet.owner]
          if (active(p) && this.buy(p, s.lots.shelter, 30, 'Vet care')) pet.care = 92
        }
      }
      b.pets = b.pets.filter((t) => t.age < 16)
    }
    s.condition = clamp(s.condition - 0.03)
    const project = s.projects[0]
    if (project && s.lots.build.staff.length && !this.wet) {
      project.progress +=
        s.o.build * Math.min(8, s.lots.build.staff.length) * ({ repair: 6, road: 3 }[project.kind] || 1)
      let b = s.lots[project.site]
      if (project.progress >= 100) {
        let k = project.kind
        if (k === 'road') s.condition = 100
        else if (k !== 'repair') {
          b.kind = k
          if (k === 'home') this.homes.push(b)
          else b.name = k === 'green' ? 'Neighborhood Park' : k === 'school' ? 'New Academy' : 'Corner Café'
          if (k === 'cafe' || k === 'school') {
            Object.assign(b, {
              balance: 22500,
              stock: 100,
              staff: [],
              public: k === 'school',
              open: 480,
              close: 1100,
              visits: 0,
              receipts: 0,
              payroll: 0,
              scale: 1,
            })
            this.workplaces.push(b)
            let p = this.live.find((q) => q.age > 18 && !q.job && !q.retired)
            if (p) this.hire(p, { ...byTitle[k === 'cafe' ? 'Barista' : 'Teacher'], site: b.id })
          }
        }
        b.health = 100
        b.history.push([s.day, 'Completed ' + k + ' project'])
        this.news(
          'Development',
          k === 'road' ? 'Roads resurfaced' : b.name + ' · work complete',
          'Timber & Sons finished the ' + k + ' project.',
          null,
          b.id,
        )
        s.projects.shift()
      }
    }
    if (
      s.day % 90 === 0 &&
      !s.projects.length &&
      this.homes.filter((h) => !this.household(h.id).length).length < 8
    )
      this.develop(
        this.lots.find((b) => b.kind === 'vacant'),
        'home',
      )
  }
  day(fast = true) {
    let s = this.s
    if (fast) {
      if (this.me && this.s.o.autonomy && this.me.route) {
        this.arrive(this.me)
      }
      this.hazards(1)
      if (this.rand() < 0.045 * s.o.accident * s.o.traffic * (this.wet ? 1.8 : 1)) this.alert('crash')
      if (this.rand() < 0.1 * s.o.traffic) this.alert('ticket', null, null, 'speeding')
      let m = s.minute
      for (let i = 0; i < 120 && s.calls.length; i++) {
        s.minute += 3
        this.respond(3)
      }
      s.minute = m
    }
    for (let p of this.live) this.settle(p, fast)
    s.day++
    this.weather()
    this.schedule = events(s.day)
    for (let ev of s.pending.filter((e) => e.day <= s.day)) {
      let p = s.people[ev.p],
        q = s.people[ev.q]
      if (ev.type === 'birth') {
        p.due = q.due = null
        if ((active(p) || active(q)) && this.live.length < s.o.cap) {
          let parent = active(p) ? p : q,
            child = this.person(ev.adopt ? this.int(6) : 0, s.lots[parent.home], parent.last, [p, q])
          for (let r of [p, q].filter(active)) {
            this.mem(r, (ev.adopt ? 'Adopted ' : 'Welcomed ') + child.name)
            r.leave = s.day + 14
            this.train(r, 4, 5)
          }
          this.news(
            'Family',
            'Welcome, ' + child.name,
            ev.adopt ? 'A new adoption in the family.' : 'Born to ' + p.name + ' and ' + q.name + '.',
            child.id,
            child.home,
          )
        }
      } else if (ev.type === 'funeral') {
        for (let r of this.relatives(p).filter(active)) {
          this.mem(r, 'Remembered ' + p.name + ' at Oak Hill')
          if (!fast) this.trip(r, 'cemetery', 'At a memorial', 90)
        }
      }
    }
    s.pending = s.pending.filter((e) => e.day > s.day)
    for (let p of s.people)
      if (p.away && p.return <= s.day && this.live.length < s.o.cap) {
        p.age += Math.floor(p.away === 'At university' ? 3 : 1)
        if (p.away === 'At university') p.edu = 2
        p.away = null
        this.mem(p, 'Returned to ' + s.name)
        this.live.push(p)
        this.household(p.home).push(p)
      }
    let prior = this.live.length
    this.live = this.live.filter(active)
    if (prior !== this.live.length) {
      this.byHome = new Map()
      for (let r of this.live) this.household(r.home).push(r)
    }
    if (this.rand() < s.o.migration * 0.042 && this.live.length < s.o.cap) {
      let h = this.homes.find((h) => !this.household(h.id).length && h.owner == null)
      if (h) {
        let p = this.person(21 + this.int(28), h)
        this.news('Neighbors', p.name + ' moves in', 'A new beginning at ' + h.name + '.', p.id, h.id)
      }
    }
    this.economy()
    if (s.day % 7 === 0) {
      let e = this.schedule[1]
      if (e)
        this.news(
          'Culture',
          e.name,
          e.detail + ' at ' + s.lots[e.site].name + ' · ' + time(e.from),
          null,
          e.site,
        )
      for (let k in shifts)
        for (let hour of [0, 480, 960]) {
          let b = s.lots[base(k)]
          if (b.staff.some((i) => s.people[i].job === shifts[k] && s.people[i].start === hour)) continue
          let p = this.live.find((p) => !p.job && !p.retired && p.age >= 21 && p !== this.me)
          if (p) this.hire(p, byTitle[shifts[k]], false, hour)
        }
    }
    if (s.day % 365 === 0) this.elect()
  }
  elect() {
    let s = this.s,
      candidates = this.live
        .filter((p) => p.age >= 21 && p.alive)
        .sort(
          (a, b) => b.rep + b.skills[13] + b.traits[1] * 0.25 - (a.rep + a.skills[13] + a.traits[1] * 0.25),
        )
        .slice(0, 4)
    if (s.ballot != null && active(s.people[s.ballot]) && !candidates.includes(s.people[s.ballot]))
      candidates.push(s.people[s.ballot])
    if (!candidates.length) return
    let votes = candidates.map(() => 0)
    for (let r of this.live)
      if (r.age >= 18) {
        let scores = candidates.map(
          (p) => p.rep + p.skills[13] + (r.friends[p.id]?.trust || 0) + this.rand() * 75,
        )
        votes[scores.indexOf(Math.max(...scores))]++
      }
    let winner = candidates[votes.indexOf(Math.max(...votes))]
    s.mayor = winner.id
    s.ballot = null
    this.mem(winner, 'Elected mayor')
    this.news(
      'Council',
      winner.name + ' elected mayor',
      Math.max(...votes) + ' votes from ' + votes.reduce((a, b) => a + b) + ' residents.',
      winner.id,
      'hall',
    )
  }
  finishSkip() {
    let s = this.s
    this.index()
    s.driving = false
    s.velocity = 0
    for (let p of this.live)
      if (!p.case && !p.unit) {
        p.hold = 0
        p.route = null
        this.plan(p, true)
      }
  }
}
