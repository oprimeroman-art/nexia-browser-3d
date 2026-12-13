import * as T from 'three'
import { makeSim, stepTime } from './systems/motion.js'
import { audio } from './systems/audio.js'
import { vec } from './game/parts.js'
import { walker } from './game/walker.js'
import { makeCar } from './game/car.js'
import { district } from './game/district.js'
import { hud } from './ui/hud.js'
import './ui/game.css'

const canvas = document.querySelector('#scene')
const guide = document.querySelector('#guide')
const clamp = T.MathUtils.clamp
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const settingsKey = 'urban.garage.n150.v1'
function readStyle() {
  let saved = []
  try {
    saved = JSON.parse(localStorage.getItem(settingsKey)) || []
  } catch {}
  return [3, 3, 3, 4].map((n, i) =>
    Number.isInteger(saved[i]) && saved[i] >= 0 && saved[i] < n ? saved[i] : 0
  )
}

async function start() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(51, 1, 0.045, 275)
  const sim = await makeSim()
  const environment = district(scene, renderer)
  const [car, person] = await Promise.all([makeCar(scene), walker(scene)])
  let shoulder = 1.19,
    wide = true
  let style = readStyle(),
    draft,
    previous,
    pan = 0.74,
    pitch = 0.16,
    zoom = 1,
    drag,
    paused = false,
    hide = false
  const sound = audio()
  const actions = {
    sound() {
      ui.sound(sound.toggle())
    },
    guide() {
      if (guide.open) {
        guide.close()
        paused = false
        document.activeElement?.blur()
      } else {
        document.querySelector('#hud').hidden = false
        hide = false
        sim.keys.clear()
        guide.showModal()
        paused = true
      }
    },
    full() {
      if (document.fullscreenElement) document.exitFullscreen()
      else document.documentElement.requestFullscreen().catch(() => ui.toast('Полный экран недоступен'))
    },
    save() {
      style = draft.slice()
      try {
        localStorage.setItem(settingsKey, JSON.stringify(style))
      } catch {
        ui.toast('Изменения действуют до перезагрузки')
      }
      closeShop()
    },
    cancel() {
      closeShop()
    },
    change(i, v) {
      draft[i] = v
      car.customize(draft)
      ui.tune(draft)
      sound.event('switch')
    }
  }
  const ui = hud(sim, actions)
  car.customize(style)
  function closeShop() {
    sim.mode = previous
    car.customize(style)
    sim.keys.clear()
    sound.event('switch')
  }
  function shop() {
    if (!sim.canTune) {
      ui.toast(
        !sim.inBay
          ? 'Для тюнинга вернись в бокс 07'
          : sim.mode === 'drive'
            ? 'Сначала остановись'
            : 'Подойди к машине'
      )
      return
    }
    previous = sim.mode
    sim.keys.clear()
    sim.mode = 'tune'
    draft = [...style]
    pan = 0.89
    pitch = 0.17
    ui.tune(draft)
    sound.event('switch')
  }
  let resolutionScale = 1
  let rendered = 0,
    sampleTime = 0
  // Scale only the WebGL framebuffer. The dashboard stays at CSS resolution.
  function sampleFrames(dt) {
    if (elapsed < 3 || document.hidden) return
    sampleTime += dt
    if (++rendered < 80) return
    const fps = rendered / sampleTime
    const next =
      fps < 32
        ? Math.max(0.7, resolutionScale - 0.15)
        : fps > 54
          ? Math.min(1, resolutionScale + 0.05)
          : resolutionScale
    rendered = 0
    sampleTime = 0
    if (next !== resolutionScale) {
      resolutionScale = next
      resize()
    }
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      resolutionScale * Math.min(1.6, devicePixelRatio, Math.sqrt(2350000 / (innerHeight * innerWidth)))
    )
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  window.addEventListener('resize', resize)
  function active() {
    ui.sound(sound.start())
  }
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (['Space', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'F1', 'Tab'].includes(e.code))
      e.preventDefault()
    if (e.repeat) return
    if (e.code !== 'KeyM') active()
    const code = e.code
    if (code === 'F1' || (code === 'Escape' && paused)) {
      e.preventDefault()
      actions.guide()
      return
    }
    if (paused) return
    if (code === 'KeyM') return actions.sound()
    if (code === 'KeyF') return actions.full()
    if (sim.mode === 'tune') {
      if (code.startsWith('Arrow')) sim.keys.add(code)
      if (code === 'Escape') actions.cancel()
      if (code === 'Enter' || code === 'KeyT') actions.save()
      return
    }
    if (code === 'Tab' || code === 'KeyH') {
      hide = !hide
      document.querySelector('#hud').hidden = hide
    }
    if (code === 'KeyR') {
      sim.reset()
      prevMode = null
      zoom = 1
      wide = true
      shoulder = 1.19
      ui.toast('Машина в боксе')
      return
    }
    if (code === 'KeyT') {
      hide = false
      document.querySelector('#hud').hidden = false
      shop()
      return
    }
    if (code === 'KeyE') {
      const message = sim.interact()
      if (message) ui.toast(message)
      else {
        sound.event('door')
        zoom = 1
      }
      return
    }
    sim.keys.add(code)
  })
  guide.addEventListener('cancel', (e) => {
    e.preventDefault()
    actions.guide()
  })
  window.addEventListener('keyup', (e) => sim.keys.delete(e.code))
  window.addEventListener('blur', () => {
    sim.keys.clear()
    drag = null
  })
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onpointerdown = (e) => {
    active()
    drag = e.pointerId
    canvas.setPointerCapture(drag)
  }
  canvas.onlostpointercapture = () => (drag = null)
  canvas.onpointerup = () => (drag = null)
  canvas.onpointermove = (e) => {
    if (drag !== e.pointerId || paused) return
    const dx = e.movementX * 0.005,
      dy = e.movementY * 0.004
    rotate(dx, dy)
  }
  function rotate(dx, dy) {
    if (sim.mode === 'tune') {
      pan -= dx
      pitch = clamp(pitch + dy, 0.133, 0.62)
    } else {
      if (sim.mode === 'drive') {
        sim.orbit = wrap(sim.orbit - dx)
        sim.idle = 0
      }
      sim.view -= dx
      sim.elevation = clamp(sim.elevation + dy, -0.054, 0.76)
    }
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (sim.mode !== 'tune') zoom = clamp(zoom + e.deltaY * 0.0009, 0.73, 1.28)
    },
    { passive: true }
  )
  const target = vec(),
    offset = vec(),
    focus = vec(),
    side = vec()
  const lastCar = vec(),
    lastPed = vec()
  let lastYaw = 0,
    lastWalk = 0
  function savePose() {
    lastCar.copy(sim.body.translation())
    lastPed.copy(sim.ped.translation())
    lastYaw = sim.driveYaw
    lastWalk = sim.walkYaw
  }
  savePose()
  let prevMode,
    clip = 4,
    elapsed = 0,
    last = performance.now(),
    accumulator = 0
  function cameraRig(dt) {
    const driving = sim.mode === 'drive',
      tuning = sim.mode === 'tune'
    const a = tuning ? pan : sim.view,
      el = tuning ? pitch : sim.elevation
    const co = Math.cos(a),
      si = Math.sin(a)
    const length = tuning ? Math.max(5.15, 9.12 / camera.aspect) : (driving ? 5.84 : 2.52) * zoom
    side.set(co, 0, -si)
    const origin = driving || tuning ? car.root.position : person.root.position
    target.copy(origin)
    target.y = tuning ? 0.72 : driving ? 0.97 : 1.215
    if (!driving && !tuning) {
      if (sim.moving > 0.3) wide = false
      shoulder = T.MathUtils.damp(shoulder, wide ? 1.19 : 0.64, 3.7, dt)
      const shift = Math.min(shoulder, 0.67 * camera.aspect) * zoom
      const clearance = sim.clipCamera(target, side.clone().multiplyScalar(shift), true)
      target.addScaledVector(side, Math.min(shift, clearance))
    }
    offset.set(si * Math.cos(el), Math.sin(el), co * Math.cos(el)).multiplyScalar(length)
    const limit = sim.clipCamera(target, offset, sim.mode === 'walk')
    clip = prevMode !== sim.mode ? limit : Math.min(limit, T.MathUtils.damp(clip, limit, 10, dt))
    prevMode = sim.mode
    camera.position.copy(target).addScaledVector(offset, clip / length)
    if (driving && clip < 4.2) camera.position.y += (4.2 - clip) * 0.74
    camera.position.y = clamp(camera.position.y, 0.26, 4.35)
    focus.copy(target)
    if (tuning) camera.setViewOffset(innerWidth, innerHeight, -0.166 * innerWidth, 0, innerWidth, innerHeight)
    else if (camera.view?.enabled) camera.clearViewOffset()
    if (driving) {
      focus.x -= si * 0.97
      focus.z -= co * 0.97
      camera.position.y += sim.impact * Math.sin(elapsed * 74) * 0.06
    }
    if (sim.mode === 'walk') person.root.visible = clip > 0.53
    const fov = tuning ? 43 : driving ? 56 + Math.abs(sim.velocity) * 0.44 : 51
    camera.fov = T.MathUtils.damp(camera.fov, fov, 10, dt)
    camera.updateProjectionMatrix()
    camera.lookAt(focus)
  }

  function frame(now) {
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000))
    last = now
    if (!paused && !document.hidden) {
      accumulator += dt
      elapsed += dt
      const k = sim.keys
      rotate(
        (k.has('ArrowRight') - k.has('ArrowLeft')) * dt * 1.98,
        (k.has('ArrowDown') - k.has('ArrowUp')) * dt
      )
      sampleFrames(dt)
      if (sim.mode !== prevMode) savePose()
      while (accumulator >= stepTime) {
        savePose()
        sim.tick()
        accumulator -= stepTime
      }
      // Interpolate the most recent pair of 60 Hz simulation poses.
      const alpha = accumulator / stepTime
      const preview = sim.mode === 'tune'
      car.root.position.lerpVectors(lastCar, sim.body.translation(), alpha)
      car.root.position.y = 0
      if (preview) car.root.position.set(0, 0, 0)
      car.root.rotation.y = preview ? 0 : T.MathUtils.lerp(lastYaw, sim.driveYaw, alpha)
      car.update(sim, dt, elapsed, previous)
      person.root.visible = sim.mode === 'walk'
      person.root.position.lerpVectors(lastPed, sim.ped.translation(), alpha)
      person.root.position.y = 0
      person.root.rotation.y = T.MathUtils.lerp(lastWalk, sim.walkYaw, alpha)
      if (person.root.visible) person.update(sim, dt, elapsed)
      cameraRig(dt)
      environment(sim, camera, car, person)
      ui.tick()
      sound.update(sim, dt, false)
      renderer.render(scene, camera)
    } else sound.update(sim, dt, true)
    requestAnimationFrame(frame)
  }
  if (import.meta.env.DEV) window.urban = { sim, camera, scene, renderer, car, person }
  frame(last)
  document.querySelector('#load').hidden = true
}
start().catch((e) => {
  console.error(e)
  document.querySelector('#status').textContent =
    'Ошибка запуска. Проверь WebGL 2 и обнови страницу. ' + e.message
})
