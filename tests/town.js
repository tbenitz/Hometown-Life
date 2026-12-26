import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.js'
import { jobs, events } from '../src/catalog.js'
const newTown = (opts = {}) =>
  new Simulation(null, {
    population: 100,
    fire: 0,
    storm: 0,
    health: 0,
    accident: 0,
    mortality: 0,
    medical: 0,
    migration: 0,
    ...opts,
  })
const copy = (t) => new Simulation(JSON.parse(JSON.stringify(t.s)))
test('every requested population has persistent homes, including the 5,000-person stress case', () => {
  for (const population of [100, 250, 500, 1000, 2500, 5000]) {
    const t = newTown({ population, cap: 5500 })
    assert.equal(t.live.length, population)
    t.tick(0.05)
    for (let p of t.live) {
      assert.equal(t.s.lots[p.home].kind, 'home')
      assert.ok(Number.isFinite(p.x + p.z))
      if (p.work) assert.ok(t.s.lots[p.work].staff.includes(p.id))
    }
  }
  assert.ok(jobs.length >= 100)
})
test('concert has real participants and bars exclude underage visitors', () => {
  let t = newTown({ population: 500 })
  assert.ok(events(0).find((e) => e.site === 'park' && e.from < t.s.minute && e.to > t.s.minute))
  assert.ok(t.live.some((p) => p.activity === 'Performing'))
  assert.ok(t.live.filter((p) => p.loc === 'park').length >= 10)
  let kid = t.live.find((p) => p.age < 18)
  assert.equal(t.trip(kid, 'bar'), false)
  assert.ok(t.live.filter((p) => p.loc === 'bar' || p.loc === 'pub').every((p) => p.age >= 21))
})
test('house fire, busy crew, mutual aid, transport, return to service and mid-incident save', () => {
  let t = newTown({ population: 500 }),
    resident = t.live.find((p) => p.age > 21 && p.home !== 'fire' && !p.job)
  let c = t.alert('fire', resident),
    second = t.alert('fire')
  assert.ok(t.s.lots[c.site].fire)
  assert.deepEqual(
    c.units.map((u) => u.k),
    ['fire', 'ambulance', 'police'],
  )
  assert.ok(c.units.every((u) => u.route && u.person != null))
  assert.ok(second.units.some((u) => u.stage === 'Queued'))
  t.tick(4)
  let r = copy(t)
  r.tick(150)
  let done = r.s.past.find((e) => e.id === c.id)
  assert.ok(done.log.some(([, e]) => e.includes('admitted')))
  assert.ok(done.units.every((u) => u.stage === 'Ready' && !r.s.people[u.person].unit))
  assert.ok(!r.s.lots[c.site].fire && r.s.lots[c.site].health < 80)
  assert.ok(r.s.projects.find((e) => e.site === c.site))
  assert.equal(r.s.people[resident.id].loc, 'hospital')
  assert.ok(r.s.past.find((c) => c.id === second.id).log.some(([, msg]) => msg.includes('mutual aid')))
})
test('police citation identifies the issuing officer and charges the driver', () => {
  let t = newTown(),
    p = t.live.find((p) => p.car && p.cash > 200)
  t.s.player = p.id
  let cash = p.cash,
    stop = t.alert('ticket', p, null, 'speeding'),
    police = t.s.people[stop.units[0].person]
  assert.equal(police.job, 'Police officer')
  t.tick(120)
  assert.equal(p.tickets[0].officer, police.name)
  assert.ok(p.ledger.find(([, k, v]) => k.includes('Citation') && v === -95))
  assert.ok(cash > 95 && stop.done)
})
test('injuries, repairs and recovery persist after a collision', () => {
  const t = newTown(),
    c = t.alert('crash'),
    p = t.s.people[c.patient]
  t.tick(160)
  assert.ok(p.damage > 0 && p.repair)
  t.day()
  t.day()
  t.day()
  assert.equal(p.damage, 0)
})
test('employment pays once per shift, business revenue is credited and training unlocks jobs', () => {
  let t = newTown(),
    p = t.live.find((p) => p.age > 22 && p.cash > 500),
    b = t.s.lots.cafe
  t.hire(
    p,
    jobs.find((j) => j.title === 'Barista'),
  )
  p.paid = null
  let cash = p.cash,
    bal = b.balance
  t.wage(p)
  t.wage(p)
  assert.equal(b.balance, bal - 16 * 8)
  assert.ok(p.cash > cash)
  bal = b.balance
  t.buy(p, b, 7)
  assert.equal(b.balance, bal + 7)
  const j = jobs.find((j) => j.title === 'Surgeon')
  assert.ok(!t.eligible(p, j))
  p.edu = 2
  t.train(p, j.skill, 100)
  assert.ok(t.eligible(p, j))
})
test('birth, guardianship, inherited property, memorial and generational handoff', () => {
  const t = newTown(),
    s = t.s,
    p = t.live.find((p) => p.partner != null && p.age < 50),
    q = s.people[p.partner]
  s.mode = 'generations'
  s.player = p.id
  s.lots[p.home].owner = p.id
  assert.ok(t.family(p))
  s.pending.at(-1).day = 1
  t.day()
  const child = s.people[p.children.at(-1)]
  assert.equal(child.age, 0)
  assert.ok(child.parents.includes(q.id))
  let name = q.name
  t.death(p, 'Natural causes')
  t.index()
  assert.equal(t.me.name, name)
  assert.equal(s.lots[p.home].owner, q.id)
  assert.ok(s.news.some((n) => n.id === p.id && n.section === 'Obituaries'))
  t.day()
  t.day()
  assert.ok(q.memory.some(([, m]) => m.includes('Oak Hill')))
  const r = copy(t)
  assert.equal(r.s.people[p.id].alive, false)
  assert.ok(r.s.people[child.id].parents.includes(p.id))
})
test('development depends on crews and taxes, persists after a reload', () => {
  const t = newTown({ population: 500 }),
    s = t.s,
    b = t.lots.find((b) => b.kind === 'vacant')
  let before = s.treasury
  assert.ok(t.develop(b, 'home'))
  assert.equal(before - s.treasury, 42000)
  s.weather = 'Rain'
  t.economy()
  assert.equal(s.projects[0].progress, 0)
  s.weather = 'Sunny'
  for (let d = 0; d < 110; d++) t.economy()
  assert.equal(copy(t).s.lots[b.id].kind, 'home')
})
test('a century of accelerated birthdays preserves linked generations across a save', () => {
  let t = newTown({ ageRate: 30, mortality: 1, birth: 1, migration: 1, weather: 'Sunny' })
  for (let i = 0; i < 1220; i++) {
    t.day()
    if (i === 610) t = copy(t)
  }
  t.finishSkip()
  assert.ok(t.s.people.length > 100 && t.live.length > 0 && t.s.people.some((p) => !p.alive))
  for (let p of t.live) {
    assert.ok(t.s.lots[p.home])
    assert.ok(Number.isFinite(p.cash + p.health + p.x + p.z))
    for (let j of p.children) assert.ok(t.s.people[j].parents.includes(p.id))
  }
})
