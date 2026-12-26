export const slots = ['town1', 'town2', 'town3', 'town4']
const db = new Promise((resolve, reject) => {
  let req = indexedDB.open('hometown-willow', 1)
  req.onupgradeneeded = () => req.result.createObjectStore('towns')
  req.onsuccess = () => resolve(req.result)
  req.onerror = () => reject(req.error)
}).catch(() => null)
async function file(slot, create = false) {
  return (await navigator.storage.getDirectory()).getFileHandle('hometown-' + slot + '.json', { create })
}
export async function save(s) {
  let d = await db
  s.saved = Date.now()
  if (d) {
    await new Promise((ok, no) => {
      let a = d.transaction('towns', 'readwrite')
      a.objectStore('towns').put(s, s.slot)
      a.oncomplete = ok
      a.onabort = () => no(a.error)
    })
  } else {
    const out = await (await file(s.slot, true)).createWritable()
    await out.write(JSON.stringify(s))
    await out.close()
  }
  try {
    localStorage.setItem('hometown-slot', s.slot)
    localStorage.setItem(
      'hometown-' + s.slot,
      JSON.stringify({
        name: s.name,
        day: s.day,
        player: s.people[s.player]?.name,
        mode: s.mode,
        saved: s.saved,
      }),
    )
  } catch {}
}
export async function load(slot) {
  let d = await db
  if (d)
    return new Promise((ok, no) => {
      let r = d.transaction('towns').objectStore('towns').get(slot)
      r.onsuccess = () => ok(r.result)
      r.onerror = () => no(r.error)
    })
  try {
    return JSON.parse(await (await (await file(slot)).getFile()).text())
  } catch {
    return null
  }
}
export function validate(s) {
  if (
    s?.version !== 1 ||
    !s.o ||
    !s.lots?.hall ||
    !Array.isArray(s.people) ||
    !s.people.length ||
    s.people.length > 60000 ||
    !Array.isArray(s.calls) ||
    !Array.isArray(s.projects) ||
    !Number.isFinite(s.minute) ||
    !Number.isInteger(s.day) ||
    ![3, 5, 6].includes(s.extent)
  )
    throw Error('This file is not a Hometown save.')
  for (let [id, b] of Object.entries(s.lots))
    if (
      id !== b.id ||
      !/^[a-z0-9]+$/.test(id) ||
      !Number.isFinite(b.x) ||
      !Number.isFinite(b.z) ||
      !Number.isFinite(b.road) ||
      b.road % 64 !== 0
    )
      throw Error('Invalid lot record')
  s.people.forEach((p, i) => {
    if (
      p.id !== i ||
      !s.lots[p.home] ||
      typeof p.name !== 'string' ||
      !Number.isFinite(p.x) ||
      !Number.isFinite(p.z) ||
      Math.max(Math.abs(p.x), Math.abs(p.z)) > 600 ||
      !Array.isArray(p.children)
    )
      throw Error('Invalid resident record')
  })
  if (/<|>|\\u0000|__proto__/.test(JSON.stringify(s))) throw Error('Unsupported save data')
  return s
}
