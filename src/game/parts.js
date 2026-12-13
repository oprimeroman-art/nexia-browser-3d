import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const pi = Math.PI,
  vec = (...a) => new T.Vector3(...a)
export const material = (color, roughness = 0.74, metalness = 0, params = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...params })
export const unlit = (color, m = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(m) })
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
export function mesh(parent, g, m, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(g, m)
  obj.position.set(x, y, z)
  obj.castShadow = !m.transparent
  obj.receiveShadow = true
  parent?.add(obj)
  return obj
}
const cube = new T.BoxGeometry()
export function box(p, m, x, y, z, w, h, d, r = 0) {
  const o = mesh(p, r ? new RoundedBoxGeometry(w, h, d, 1, r) : cube, m, x, y, z)
  if (!r) o.scale.set(w, h, d)
  return o
}
export function cyl(p, m, x, y, z, r, h, segments = 12, axis = 'y', top = r) {
  const o = mesh(p, new T.CylinderGeometry(top, r, h, segments), m, x, y, z)
  if (axis === 'x') o.rotation.z = pi / 2
  if (axis === 'z') o.rotation.x = pi / 2
  return o
}
export function oval(p, m, x, y, z, w, h, d, segments = 14) {
  const o = mesh(p, new T.SphereGeometry(1, segments, Math.ceil(segments * 0.72)), m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function bar(p, m, a, b, r = 0.012, n = 8) {
  const start = vec(...a),
    end = vec(...b),
    dir = end.clone().sub(start)
  const o = cyl(p, m, ...start.lerp(end, 0.5).toArray(), r, dir.length(), n)
  o.quaternion.setFromUnitVectors(vec(0, 1, 0), dir.normalize())
  return o
}
export function pipe(p, m, points, r = 0.01, closed = false, steps = 0, n = 7) {
  const path = new T.CatmullRomCurve3(
    points.map((a) => vec(...a)),
    closed
  )
  return mesh(p, new T.TubeGeometry(path, steps || points.length * 3, r, n, closed), m)
}
export function surface(p, m, rows, flip = false) {
  const g = new T.BufferGeometry(),
    pts = [],
    idx = [],
    uv = []
  const n = rows[0].length
  rows.forEach((row, j) =>
    row.forEach((v, i) => {
      const a = pts.length / 3
      pts.push(...v)
      uv.push(i / (n - 1), j / (rows.length - 1))
      if (i && j)
        idx.push(
          ...(flip ? [a - n - 1, a - 1, a, a - n - 1, a, a - n] : [a - n - 1, a - n, a, a - n - 1, a, a - 1])
        )
    })
  )
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return mesh(p, g, m)
}
// Bake the child transforms once and issue one draw per shared material.
export function batch(root, shadows = true) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(),
    buckets = new Map()
  root.traverse((o) => {
    if (!o.isMesh) return
    const mat = o.material
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    g.clearGroups()
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    if (!buckets.has(mat)) buckets.set(mat, [])
    buckets.get(mat).push(g)
  })
  root.clear()
  for (const [m, gs] of buckets) {
    const o = mesh(root, mergeGeometries(gs), m)
    o.castShadow = shadows && !m.transparent && !m.isMeshBasicMaterial
    o.receiveShadow = shadows
  }
  return root
}
export function canvasTexture(w, h, draw, srgb = true) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function board(p, mat, x, y, z, w, h, angle = 0) {
  const panel = mesh(p, new T.PlaneGeometry(w, h), mat, x, y, z)
  panel.rotation.y = angle
  panel.castShadow = false
  return panel
}
export function seeded(s) {
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
}
