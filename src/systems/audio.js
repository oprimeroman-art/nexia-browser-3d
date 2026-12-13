// Short mechanical transients, filtered road noise and a pitched engine loop.
// Create the graph on the first input so the browser can unlock audio.
export function audio() {
  let ctx, bus, output, rumble, filter, hiss, wind, skid, buffer
  let enabled = true,
    lastHit = 0,
    lastFoot = 0,
    rpm = 900
  const send = (node, level, target = bus) => {
    const g = ctx.createGain()
    g.gain.value = level
    node.connect(g)
    g.connect(target)
    return g
  }
  function noise(type, f, q, level, loop = true) {
    const src = ctx.createBufferSource(),
      eq = ctx.createBiquadFilter()
    src.buffer = buffer
    src.loop = loop
    eq.type = type
    eq.frequency.value = f
    eq.Q.value = q
    src.connect(eq)
    src.start()
    return { gain: send(eq, level).gain, src, eq }
  }
  function setup() {
    if (!window.AudioContext) return
    ctx = new AudioContext()
    bus = ctx.createGain()
    bus.gain.value = 0.41
    const limiter = ctx.createDynamicsCompressor()
    output = ctx.createGain()
    output.gain.value = enabled ? 1 : 0
    bus.connect(limiter)
    limiter.connect(output)
    output.connect(ctx.destination)
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const b = buffer.getChannelData(0)
    for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1
    filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 300
    filter.Q.value = 1.6
    rumble = send(filter, 0).gain
    const harmonics = [1, 0.25, 0.42, 0.12, 0.17, 0.08, 0.105, 0.05, 0.03, 0.05]
    const wave = ctx.createPeriodicWave(new Float32Array(11), Float32Array.from([0, ...harmonics]))
    filter.bank = [1, 1.008, 0.5, 2.01].map((r, i) => {
      const o = ctx.createOscillator()
      o.setPeriodicWave(wave)
      o.frequency.value = 28 * r
      send(o, [0.64, 0.25, 0.247, 0.095][i], filter)
      o.start()
      return { osc: o, ratio: r }
    })
    hiss = noise('lowpass', 820, 1.3, 0)
    wind = noise('lowpass', 460, 0.2, 0.04)
    skid = noise('bandpass', 1290, 5.1, 0)
  }
  function start() {
    try {
      if (!ctx) setup()
      if (ctx?.state === 'suspended') ctx.resume().catch(() => {})
      return !!ctx && enabled
    } catch {
      enabled = false
      return false
    }
  }
  function tap(freq, gain, duration, delay = 0) {
    const t = ctx.currentTime + delay
    const o = ctx.createOscillator()
    o.type = 'sine'
    const g = send(o, 0).gain
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(freq * 0.43, t + duration)
    g.setValueAtTime(gain, t)
    g.exponentialRampToValueAtTime(0.0001, t + duration)
    o.start(t)
    o.stop(t + duration + 0.01)
  }
  function crunch(freq, vol, length) {
    const n = noise('lowpass', freq, 0.88, vol, false)
    const t = ctx.currentTime
    n.gain.setValueAtTime(vol, t)
    n.gain.exponentialRampToValueAtTime(0.0001, t + length)
    n.src.stop(t + length + 0.01)
  }
  function event(type) {
    if (!ctx || !enabled) return
    if (type === 'door') {
      crunch(1242, 0.44, 0.155)
      tap(137, 0.72, 0.218)
      tap(741, 0.129, 0.054, 0.047)
    } else if (type === 'hit') {
      crunch(1500, 0.76, 0.287)
      tap(115, 1, 0.43)
      tap(328, 0.16, 0.12, 0.067)
    } else if (type === 'step') {
      crunch(630, 0.29, 0.166)
      tap(107, 0.164, 0.13)
    } else {
      tap(751, 0.15, 0.051)
      tap(486, 0.12, 0.068, 0.026)
    }
  }
  function update(sim, dt, paused) {
    if (!ctx || !rumble) return
    const now = ctx.currentTime
    const fade = (param, value, k = 0.088) => param.setTargetAtTime(value, now, k)
    fade(output.gain, enabled && !paused && !document.hidden ? 1 : 0, 0.04)
    if (paused || !enabled) return
    const speed = Math.abs(sim.velocity),
      drive = sim.mode === 'drive'
    const gas = sim.keys.has('KeyW') || sim.keys.has('KeyS')
    const gear = Math.min(4, Math.floor((speed * 3.6) / 23))
    const target = 920 + speed * [625, 362, 243, 185, 158][gear] + (gas ? 378 : 0)
    rpm += (target - rpm) * (1 - Math.exp(-7 * dt))
    for (const { osc, ratio } of filter.bank) fade(osc.frequency, (rpm / 30) * ratio, 0.039)
    fade(filter.frequency, 238 + rpm * 0.081)
    fade(rumble, drive ? (gas ? 0.296 : 0.168) : 0)
    fade(hiss.gain, drive ? Math.min(0.195, speed * 0.009) : 0)
    fade(hiss.eq.frequency, 640 + speed * 37)
    fade(
      skid.gain,
      drive ? Math.min(0.29, sim.slip * 0.073 + (sim.keys.has('Space') ? speed * 0.033 : 0)) : 0
    )
    fade(wind.gain, sim.inBay ? 0.04 : 0.076)
    if (sim.impact > 0.18 && now - lastHit > 0.32) {
      event('hit')
      lastHit = now
    }
    const step = Math.floor(sim.stride / Math.PI)
    if (sim.mode === 'walk' && sim.moving > 0.3 && step !== lastFoot) {
      event('step')
      lastFoot = step
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (ctx && document.hidden) ctx.suspend().catch(() => {})
    else if (ctx && enabled) ctx.resume().catch(() => {})
  })
  return {
    start,
    event,
    update,
    toggle() {
      if (!ctx) start()
      else enabled = !enabled
      if (enabled) start()
      return enabled && !!ctx
    }
  }
}
