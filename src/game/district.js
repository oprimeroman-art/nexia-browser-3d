import * as T from 'three'
import { garage } from './garage.js'
import { city } from './city.js'
import { glow } from './textures.js'
import { pavement } from '../systems/pavement.js'
import { vec, pi } from './parts.js'

export function district(scene, renderer) {
  scene.background = new T.Color(0x263953)
  scene.fog = new T.FogExp2(0x364966, 0.0104)
  const hemi = new T.HemisphereLight(0xb9d7ff, 0xa09699, 1.18)
  scene.add(hemi)
  garage(scene)
  city(scene)
  const sun = new T.DirectionalLight(0x9ac4ff, 0.95)
  sun.position.set(-11, 21, -24)
  scene.add(sun)
  const spot = new T.SpotLight(0xffcc98, 85, 14, 1.16, 0.65, 1.8)
  spot.position.set(-2.111, 3.874, 2.685)
  spot.target.position.set(0.13, 0, -0.8)
  spot.castShadow = true
  spot.shadow.mapSize.set(1024, 1024)
  spot.shadow.bias = -0.00043
  spot.shadow.normalBias = 0.021
  spot.shadow.camera.near = 0.32
  scene.add(spot, spot.target)
  for (const [x, y, z, c, i, d] of [
    [-4.24, 2.791, 0.71, 0xffaf63, 19, 6.6],
    [2.5, 3.369, -2.631, 0xafd9ff, 25, 8.5],
    [-2.276, 2.592, -4.273, 0xffb779, 12, 6.5],
    [4.61, 1.81, -0.728, 0xc0daff, 7.5, 6.89],
    [3.448, 3.112, 4.84, 0xffc28d, 17, 7.1]
  ]) {
    const l = new T.PointLight(c, i, d, 1.8)
    l.position.set(x, y, z)
    scene.add(l)
  }
  // Two local HDR light probes. Capture before adding the moving car and floor.
  const generator = new T.PMREMGenerator(renderer)
  function probe(x, y, z) {
    const env = generator.fromScene(scene, 0.018, 0.12, 222, { size: 128, position: vec(x, y, z) })
    return env.texture
  }
  const ground = new T.Mesh(
    new T.PlaneGeometry(205, 205),
    new T.MeshStandardMaterial({ color: 0x514b44, roughness: 0.83 })
  )
  ground.rotation.x = -pi / 2
  scene.add(ground)
  const shopEnv = probe(0, 1.1, 0),
    roadEnv = probe(0, 1.1, 19)
  scene.remove(ground)
  ground.geometry.dispose()
  ground.material.dispose()
  generator.dispose()
  scene.environment = shopEnv
  scene.environmentIntensity = 0.39
  const road = pavement(scene)
  let carOutside,
    carMeshes = []
  let glints
  return (sim, camera, car, person) => {
    const p = car.root.position
    if (!glints) {
      car.body.traverse((o) => {
        if (
          o.isMesh &&
          o.material.isMeshStandardMaterial &&
          (o.material.metalness > 0.12 || o.material.transparent)
        )
          carMeshes.push(o.material)
      })
      glints = [-1, 1].map((s) => glow(car.root, s * 0.535, 0.631, 2.233, 0xffb360, 1.641, 1.083, 0.64))
      for (const s of [-1, 1]) glow(car.root, s * 0.612, 0.715, -2.246, 0xff271d, 0.99, 0.618, 0.264)
    }
    const outside = Math.abs(p.x) > 5.5 || p.z > 7.85 || p.z < -6.4
    if (outside !== carOutside) {
      for (const mat of carMeshes) {
        mat.envMap = outside ? roadEnv : shopEnv
        mat.envMapIntensity = outside ? 1.59 : 1.22
        mat.needsUpdate = true
      }
      carOutside = outside
    }
    const facing =
      (camera.position.x - p.x) * Math.sin(car.root.rotation.y) +
      (camera.position.z - p.z) * Math.cos(car.root.rotation.y)
    for (const light of glints) light.material.opacity = T.MathUtils.clamp((facing - 1) * 0.36, 0, 0.87)
    if (outside) {
      spot.position.set(p.x - 4.63, 9.34, p.z - 3.768)
      spot.target.position.copy(p)
      spot.color.set(0xbad7ff)
      spot.intensity = 267
      spot.distance = 22
    } else {
      spot.position.set(-2.111, 3.874, 2.685)
      spot.target.position.set(0.13, 0, -0.8)
      spot.color.set(0xffcc98)
      spot.intensity = 85
      spot.distance = 14
    }
    road.update(sim, car, person)
  }
}
