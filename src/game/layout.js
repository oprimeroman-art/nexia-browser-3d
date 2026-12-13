// Plan in metres. +Z points out of the bay, X runs to the driver's left.
export const bay = { half: 5.5, back: -6.4, front: 7.8, gate: 3.26, height: 4.85 }
export const roads = { x: [-46, 0, 46], z: [-53, -16, 19, 53] }
export const limits = { x: 57, z: 65 }
export const units = []
for (const s of [-1, 1]) {
  units.push({ x: s * 24.5, z: 0, w: 28.2, d: 15, h: 7.8, type: 'shops' })
  for (const z of [-34.5, 36]) {
    const n = s > 0 === z > 0
    units.push({
      x: s * (n ? 23 : 24.5),
      z,
      w: n ? 27 : 23,
      d: n ? 17 : 15,
      h: n ? 12 : 6.3,
      type: n ? 'mill' : 'storage'
    })
  }
}
export const posts = []
for (const x of [-38, 38, -8, 8]) {
  for (const z of [-44, -25, -9, 10, 27, 45]) {
    if (Math.abs(x) == 8 && z == -9) continue
    posts.push({ x, z, side: Math.sign(x) * (Math.abs(x) == 8 ? -1 : 1) })
  }
}
export const props = [
  ...[-1, 1].flatMap((s) => [
    ['crate', s * 32, 23.8, 8, 2.55],
    ['crate', s * 15, -22.6, 6.1, 2.5],
    ['crate', s * 14, 47.5, 6.1, 2.5],
    ['crate', s * 33, -46.4, 8.5, 2.55],
    ['skip', s * 9.5, 35, 2.1, 4],
    ['skip', s * 31, -10, 3.8, 1.8],
    ['skip', s * 53, 2, 2.1, 4],
    ['crate', s * 37, 61, 12, 2.6],
    ['crate', s * 19, -62, 12, 2.6],
    ['crate', s * 53, -32, 2.55, 9]
  ]),
  ['cabinet', -4.81, -1, 1.31, 7.1],
  ['cabinet', -4.96, 5.3, 1, 3.1],
  ['cabinet', 4.95, -3.3, 1.1, 5.6],
  ['cabinet', 4.93, 3.6, 1.1, 2.9],
  ['tyres', -3.66, -4.98, 1.05, 1.13],
  ['tyres', 3.65, 6.63, 1.05, 1.02]
]
export function colliders() {
  const b = bay,
    shapes = []
  const box = (x, z, w, d, h = 4.8, kind = 'wall') => shapes.push({ x, z, w, d, h, kind })
  for (const s of [-1, 1]) {
    box(s * (b.half + 0.14), 0.7, 0.28, 14.74)
    for (const z of [b.back, b.front]) box((s * (b.gate + b.half)) / 2, z, b.half - b.gate, 0.4)
    for (const z of [-42, 42]) box(s * 9, z, 0.36, 0.53, 6.33, 'post')
    box(57.25 * s, 0, 0.5, 131, 3.3)
    box(0, 65.25 * s, 115, 0.5, 3.3)
  }
  for (const u of units) {
    box(u.x, u.z, u.w, u.d, u.h, 'building')
    box(u.x, u.z, u.w + 2.32, u.d + 2.16, 0.172, 'kerb')
  }
  for (const p of posts) box(p.x, p.z, 0.46, 0.46, 7.8, 'post')
  for (const [type, x, z, w, d] of props)
    box(x, z, w, d, { crate: 2.6, skip: 1.55, cabinet: 1.2, tyres: 1.23 }[type], type)
  return shapes
}
