import { Simulation } from './simulation.js'
onmessage = (e) => {
  let { save, days } = e.data,
    t = new Simulation(save)
  for (let i = 0; i < days; i++) {
    t.day()
    if (i % 15 === 0) postMessage({ progress: i / days, day: t.s.day, count: t.live.length })
  }
  t.finishSkip()
  postMessage({ save: t.s })
}
