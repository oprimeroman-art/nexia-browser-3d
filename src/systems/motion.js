import R from '@dimforge/rapier3d-compat'
import { colliders, bay } from '../game/layout.js'

export const stepTime = 1 / 60
const up = { x: 0, y: 1, z: 0 }
const quat = (y) => ({ x: 0, y: Math.sin(y / 2), z: 0, w: Math.cos(y / 2) })
const pos = (x, y, z) => ({ x, y, z })
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt)
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const axis = (keys, a, b) => Number(keys.has(a)) - Number(keys.has(b))

export async function makeSim() {
  await R.init()
  return new Simulation()
}

class Simulation {
  constructor() {
    const w = (this.world = new R.World(pos(0, 0, 0)))
    w.timestep = stepTime
    for (const { x, z, w: width, d, h } of colliders())
      w.createCollider(
        R.ColliderDesc.cuboid(width / 2, h / 2, d / 2)
          .setTranslation(x, h / 2, z)
          .setFriction(0.18)
      )
    this.body = w.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .enabledTranslations(true, false, true)
        .enabledRotations(false, true, false)
        .setCcdEnabled(true)
        .setCanSleep(false)
    )
    this.carHull = w.createCollider(
      R.ColliderDesc.roundCuboid(0.705, 0.46, 2.116, 0.115)
        .setMass(1090)
        .setFriction(0.2)
        .setRestitution(0.09),
      this.body
    )
    this.ped = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased())
    this.pedHull = w.createCollider(R.ColliderDesc.capsule(0.58, 0.29), this.ped)
    this.controller = w.createCharacterController(0.018)
    this.controller.setUp(up)
    this.controller.setSlideEnabled(true)
    this.keys = new Set()
    this.reset()
  }

  reset() {
    this.keys.clear()
    this.mode = 'walk'
    this.view = 0.753
    this.elevation = 0.125
    this.orbit = 0
    this.idle = 0
    this.moving = 0
    this.stride = 0
    this.walkSpeed = 0
    this.walkYaw = Math.PI + 0.26
    this.driveYaw = 0
    this.velocity = this.steer = this.spin = this.impact = this.slip = this.accel = 0
    this.braking = false
    this.body.setTranslation(pos(0, 0.68, 0), true)
    this.body.setRotation(quat(0), true)
    this.park()
    this.pedHull.setCollisionGroups(0xffffffff)
    this.ped.setTranslation(pos(0.28, 0.88, 3.405), true)
    this.world.step()
  }

  park() {
    this.body.setLinvel(pos(0, 0, 0), true)
    this.body.setAngvel(pos(0, 0, 0), true)
    this.body.setBodyType(R.RigidBodyType.Fixed, true)
    this.velocity = this.steer = this.accel = this.slip = 0
    this.braking = false
  }

  get inBay() {
    const { x, z } = this.body.translation()
    return Math.abs(x) < bay.half - 1 && z > bay.back + 1.9 && z < bay.front - 1.9
  }

  get distance() {
    const p = this.ped.translation(),
      c = this.body.translation()
    const dx = p.x - c.x,
      dz = p.z - c.z,
      a = this.driveYaw
    return Math.hypot(
      Math.max(0, Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) - 0.82),
      Math.max(0, Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) - 1.91)
    )
  }

  get near() {
    return this.distance < 1.17
  }
  get canTune() {
    return this.inBay && (this.mode === 'drive' ? Math.abs(this.velocity) < 0.65 : this.distance < 2.8)
  }

  interact() {
    if (this.mode === 'walk') {
      if (!this.near) return 'Подойди ближе к машине'
      this.pedHull.setCollisionGroups(0)
      this.ped.setTranslation(pos(0, -10, 0), true)
      this.body.setBodyType(R.RigidBodyType.Dynamic, true)
      this.mode = 'drive'
      this.view = this.driveYaw + Math.PI
      this.elevation = 0.23
      this.orbit = 0
      this.idle = 0
    } else if (this.mode === 'drive') {
      if (Math.abs(this.velocity) > 0.85) return 'Сначала остановись'
      const a = this.driveYaw,
        c = this.body.translation()
      // Try both doors, then ends if parked between walls.
      for (const [dx, dz] of [
        [1.48, 0.21],
        [-1.48, 0.21],
        [1.5, -0.87],
        [-1.5, -0.87],
        [0, -2.98],
        [0, 2.98]
      ]) {
        const p = pos(
          c.x + dx * Math.cos(a) + dz * Math.sin(a),
          0.88,
          c.z + dz * Math.cos(a) - dx * Math.sin(a)
        )
        if (
          this.world.intersectionWithShape(p, quat(0), this.pedHull.shape, undefined, undefined, this.pedHull)
        )
          continue
        this.park()
        this.ped.setTranslation(p, true)
        this.pedHull.setCollisionGroups(0xffffffff)
        this.mode = 'walk'
        this.view = a + Math.atan2(dx, dz) - 0.6
        this.walkYaw = this.view + Math.PI
        this.elevation = 0.21
        this.walkSpeed = this.moving = 0
        this.world.step()
        return
      }
      return 'Здесь слишком тесно для выхода'
    }
  }

  tick() {
    if (this.mode === 'tune') return
    const dt = stepTime
    this.impact = Math.max(0, this.impact - 4 * dt)
    if (this.mode === 'drive') this.drive(dt)
    else this.walk(dt)
    this.world.step()
    const r = this.body.rotation()
    this.driveYaw += wrap(2 * Math.atan2(r.y, r.w) - this.driveYaw)
    if (this.mode === 'drive') {
      const v = this.body.linvel()
      const current = Math.sin(this.driveYaw) * v.x + Math.cos(this.driveYaw) * v.z
      const loss = Math.abs(this.velocity - current)
      if (loss > 1.8) this.impact = Math.min(1, loss / 10)
      this.velocity = current
      this.spin += (current * dt) / 0.291
      this.idle += dt
      if (this.idle > 1.35 && Math.abs(current) > 0.18) {
        this.orbit = damp(this.orbit, 0, 4.2, dt)
        this.elevation = damp(this.elevation, 0.23, 3, dt)
      }
      this.view += wrap(this.driveYaw + Math.PI + this.orbit - this.view) * (1 - Math.exp(-7 * dt))
    }
  }

  walk(dt) {
    const k = this.keys,
      f = axis(k, 'KeyW', 'KeyS'),
      s = axis(k, 'KeyD', 'KeyA')
    const m = Math.hypot(f, s)
    const v = (this.walkSpeed = damp(
      this.walkSpeed,
      m ? (k.has('ShiftLeft') || k.has('ShiftRight') ? 4.65 : 2.04) : 0,
      17,
      dt
    ))
    if (m) {
      const target = this.view + Math.atan2(s, -f)
      this.walkYaw += wrap(target - this.walkYaw) * (1 - Math.exp(-16 * dt))
    }
    const a = this.view
    const delta = pos(
      ((s * Math.cos(a) - f * Math.sin(a)) * v * dt) / (m || 1),
      0,
      ((-s * Math.sin(a) - f * Math.cos(a)) * v * dt) / (m || 1)
    )
    this.controller.computeColliderMovement(this.pedHull, delta)
    const d = this.controller.computedMovement(),
      p = this.ped.translation()
    this.moving = damp(this.moving, Math.hypot(d.x, d.z) / dt, 15, dt)
    this.stride += this.moving * dt * (this.moving > 2.6 ? 3.2 : 4.5)
    this.ped.setNextKinematicTranslation(pos(p.x + d.x, p.y, p.z + d.z))
  }

  drive(dt) {
    const keys = this.keys,
      hand = keys.has('Space'),
      wish = axis(keys, 'KeyW', 'KeyS')
    const a = this.driveYaw,
      b = this.body,
      v = b.linvel()
    const fx = Math.sin(a),
      fz = Math.cos(a)
    let speed = fx * v.x + fz * v.z,
      side = fz * v.x - fx * v.z
    this.braking = hand || speed * wish < -0.15
    const force = this.braking ? (hand ? 12 : 10.4) : wish > 0 ? 6.6 : 4.3
    const drag = 0.37 + 0.0065 * speed * speed + (!wish ? 1.18 : 0)
    let next = speed + wish * force * dt
    if (hand) next = Math.sign(speed) * Math.max(0, Math.abs(speed) - force * dt)
    next = Math.sign(next) * Math.max(0, Math.abs(next) - drag * dt)
    next = Math.max(-8.8, Math.min(30, next))
    this.accel = damp(this.accel, (next - speed) / dt, 6, dt)
    const turn = axis(keys, 'KeyA', 'KeyD')
    const lock = 0.59 / (1 + 0.0058 * speed * speed)
    this.steer = damp(this.steer, turn * lock, turn ? 6.5 : 9, dt)
    const rate = Math.max(-1.48, Math.min(1.48, ((Math.tan(this.steer) * next) / 2.52) * (hand ? 1.48 : 1)))
    const yawRate = damp(b.angvel().y, rate, 9.7, dt)
    this.slip = Math.abs(side)
    side = damp(side, rate * 0.86, hand ? 1.8 : 12.5, dt)
    this.velocity = next
    b.setLinvel(pos(fx * next + fz * side, 0, fz * next - fx * side), true)
    b.setAngvel(pos(0, yawRate, 0), true)
  }

  clipCamera(target, offset, avoidCar = false) {
    const len = offset.length()
    const ray = new R.Ray(target, offset.clone().normalize())
    const hit = this.world.castRay(
      ray,
      len + 0.18,
      true,
      undefined,
      undefined,
      this.pedHull,
      undefined,
      (c) => avoidCar || c.handle !== this.carHull.handle
    )
    return hit ? Math.max(0.22, hit.timeOfImpact - 0.2) : len
  }
}
