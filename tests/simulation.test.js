import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeSim } from '../src/systems/motion.js'

const sim = await makeSim()
function run(n, ...keys) {
  sim.keys = new Set(keys)
  for (let i = 0; i < n; i++) sim.tick()
}
test('walk to front, collision, drive through gate, brake, leave, re-enter', () => {
  sim.reset()
  assert(!sim.near)
  run(52, 'KeyW')
  assert(sim.near)
  assert(sim.ped.translation().z > 2.46)
  sim.interact()
  assert.equal(sim.mode, 'drive')
  run(140, 'KeyW')
  assert(sim.body.translation().z > 12)
  assert(sim.interact())
  run(95, 'Space')
  assert(Math.abs(sim.velocity) < 0.1)
  sim.interact()
  assert(sim.near)
  assert.equal(sim.mode, 'walk')
  sim.interact()
  assert.equal(sim.mode, 'drive')
})
test('reverse, steer and recover', () => {
  sim.reset()
  run(19, 'KeyW')
  sim.interact()
  run(150, 'KeyS')
  assert(sim.body.translation().z < -9)
  run(42, 'KeyS', 'KeyA')
  assert(sim.driveYaw < -0.35)
  sim.reset()
  assert.equal(sim.mode, 'walk')
  assert(sim.canTune)
})
test('solid outer fence stops the car', () => {
  sim.reset()
  run(19, 'KeyW')
  sim.interact()
  run(480, 'KeyW')
  assert(sim.body.translation().z > 61 && sim.body.translation().z < 63)
  run(30, 'KeyS')
  assert(sim.velocity < 0)
})

// A real lap around either workshop block. No teleportation or velocity overrides.
for (const turn of ['KeyA', 'KeyD']) {
  test(
    'round trip via the ' + (turn === 'KeyA' ? 'left' : 'right') + ' street and back through the rear gate',
    () => {
      sim.reset()
      run(19, 'KeyW')
      sim.interact()
      const inputs = [
        [105, 'KeyW'],
        [8],
        [66, turn],
        [45, 'KeyW'],
        [134],
        [25, 'KeyW'],
        [67, turn],
        [54, 'KeyW'],
        [82],
        [68, turn],
        [52, 'KeyW'],
        [124],
        [22, 'KeyW'],
        [67, turn],
        [47, 'KeyW'],
        [70, 'Space']
      ]
      let corner = 0
      for (const [frames, code] of inputs) {
        sim.keys = new Set(code ? [code] : [])
        for (let i = 0; i < frames; i++) {
          sim.tick()
          assert.equal(sim.impact, 0)
        }
        if (code === turn) corner++
        if (corner === 2 && code === 'KeyW') assert(Math.abs(sim.body.translation().x) > 41)
      }
      const p = sim.body.translation()
      assert(Math.hypot(p.x, p.z) < 1.0)
      assert(sim.canTune)
      assert(Math.abs(sim.velocity) < 0.1)
      sim.interact()
      assert.equal(sim.mode, 'walk')
      run(30, 'KeyW')
      assert(sim.near)
    }
  )
}
test('walls constrain walking and the workshop limits tuning', () => {
  sim.reset()
  sim.view = Math.PI / 2
  run(370, 'KeyW', 'ShiftLeft')
  assert(sim.ped.translation().x >= -5.22)
  assert(!sim.canTune)
  assert(sim.interact())
  assert.equal(sim.mode, 'walk')
})
