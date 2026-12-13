// N150 shell. Coordinates are in metres, nose at +Z, tyre centres at y=.291.
// Loft the pressed panels between cross sections, leaving real wheel openings.
import { writeFile } from 'node:fs/promises'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { group, material, surface } from '../src/game/parts.js'

const car = new T.Scene()
car.name = 'Nexia_N150'
function finish(name, c, r, m, extra) {
  const mat = material(c, r, m, { side: T.DoubleSide, ...extra })
  mat.name = name
  return mat
}
const paint = finish('Obsidian', 0x101217, 0.205, 0.48)
const glass = finish('Smoked_glass', 0x213342, 0.093, 0.26, {
  transparent: true,
  opacity: 0.43,
  depthWrite: false
})
const rubber = finish('Trim', 0x0d1016, 0.57, 0.07)
const wheelWell = finish('Liners', 0x09090c, 0.94, 0.0)
const profile = [
  // z, half width, hood / belt height, bottom, crown
  [-2.156, 0.681, 0.872, 0.282, 0.024],
  [-2.139, 0.735, 0.903, 0.265, 0.025],
  [-2.066, 0.775, 0.921, 0.236, 0.028],
  [-1.85, 0.803, 0.92, 0.212, 0.031],
  [-1.52, 0.818, 0.914, 0.196, 0.035],
  [-1.2, 0.821, 0.9, 0.188, 0.045],
  [-0.96, 0.821, 0.89, 0.181, 0.036],
  [-0.65, 0.819, 0.882, 0.178, 0.028],
  [0.2, 0.819, 0.866, 0.178, 0.026],
  [0.72, 0.821, 0.848, 0.178, 0.038],
  [0.93, 0.823, 0.845, 0.183, 0.042],
  [1.28, 0.826, 0.83, 0.19, 0.04],
  [1.65, 0.819, 0.804, 0.19, 0.036],
  [1.888, 0.799, 0.78, 0.197, 0.036],
  [2.002, 0.77, 0.764, 0.199, 0.037],
  [2.078, 0.733, 0.748, 0.209, 0.037],
  [2.118, 0.674, 0.722, 0.218, 0.048],
  [2.129, 0.56, 0.707, 0.224, 0.051]
]
function sample(z) {
  const i = profile.findIndex((p) => p[0] >= z)
  if (i <= 0) return profile[i === 0 ? 0 : profile.length - 1]
  const a = profile[i - 1],
    b = profile[i]
  return a.map((v, k) => T.MathUtils.lerp(v, b[k], (z - a[0]) / (b[0] - a[0])))
}
const sections = profile.map((p) => p[0])
const edges = []
for (const axle of [-1.21, 1.31]) {
  const edge = []
  for (let i = 0; i <= 26; i++) {
    const angle = (Math.PI * i) / 26
    const z = axle - 0.345 * Math.cos(angle)
    edge.push(z)
    sections.push(z)
  }
  edges.push(edge)
  sections.push(axle - 0.352, axle + 0.352, axle - 0.38, axle + 0.38)
}
function side(z) {
  let [, w, y, b, h] = sample(z)
  const axle = z < 0 ? -1.21 : 1.31
  const t = (z - axle) / 0.345
  const arch = Math.abs(t) <= 1.00001
  if (arch) {
    b = 0.284 + (z < 0 ? 0.288 : 0.354) * Math.sqrt(Math.max(0, 1 - t * t))
    if (z < 0) b = Math.min(0.57, b + 0.023)
    w += 0.006
  }
  const ridge = Math.max(b + 0.024, 0.512 + 0.008 * (1 - z))
  return [
    [w - 0.032, b, z],
    [w - 0.015, b + 0.021, z],
    [w - 0.011, b + 0.044, z],
    [w - 0.005, (b + ridge) / 2 + 0.019, z],
    [w - 0.002, ridge, z],
    [w - 0.001, ridge + 0.018, z],
    [w, ridge + 0.034, z],
    [w, (ridge + y) / 2 + 0.022, z],
    [w - 0.01, y - 0.058, z],
    [w - 0.022, y - 0.024, z],
    [w - 0.038, y - 0.004, z],
    [w - 0.066, y + 0.006, z],
    [w - 0.11, y + 0.014, z],
    [w - 0.154, y + 0.011, z],
    [w - 0.191, y + 0.018, z],
    [w * 0.54, y + h * 0.89, z],
    [w * 0.24, y + h, z],
    [0, y + h * 1.03, z]
  ]
}
const skin = group(car)
skin.name = 'Pressed_steel'
const rows = sections
  .sort((a, b) => a - b)
  .map((z) => {
    const half = side(z)
    return half
      .slice(0, -1)
      .map(([x, y, z]) => [-x, y, z])
      .concat(half.reverse())
  })
surface(skin, paint, rows, true)
for (const [row, flip] of [
  [rows[0], true],
  [rows.at(-1), false]
]) {
  surface(skin, paint, [row.map(([x, y, z]) => [x, 0.248, z]), row], flip)
}
for (const s of [-1, 1]) {
  for (const edge of edges) {
    const lips = edge.map((z) => {
      const [x, y] = side(z)[0]
      return [
        [s * (x + 0.002), y + 0.024, z],
        [s * (x - 0.004), y, z],
        [s * (x - 0.02), y - 0.005, z],
        [s * 0.55, y, z]
      ]
    })
    surface(
      skin,
      paint,
      lips.map((r) => r.slice(0, 3)),
      s === 1
    )
    surface(
      skin,
      wheelWell,
      lips.map((r) => r.slice(2)),
      s === 1
    )
    surface(
      skin,
      wheelWell,
      lips.map((r) => [r[3], [s * 0.55, 0.18, r[3][2]]]),
      s === 1
    )
  }
}
// Rounded wraparound bumpers, with a lowered lip below the radiator.
for (const s of [1, -1]) {
  const face =
    s === 1
      ? [
          [0, 2.218],
          [0.31, 2.21],
          [0.53, 2.183],
          [0.68, 2.126],
          [0.762, 2.059],
          [0.799, 1.984],
          [0.824, 1.87],
          [0.825, 1.712],
          [0.824, 1.68]
        ]
      : [
          [0, 2.227],
          [0.33, 2.222],
          [0.59, 2.198],
          [0.723, 2.164],
          [0.783, 2.109],
          [0.805, 1.988],
          [0.815, 1.83],
          [0.816, 1.62],
          [0.815, 1.585]
        ]
  const path = face
    .slice(1)
    .reverse()
    .map(([x, z]) => [-x, z])
    .concat(face)
  const bumper = path.map(([x, z]) => {
    const f = s === 1,
      edge = Math.abs(x) > 0.8
    const top = f ? 0.511 : 0.535
    const bottom = f ? 0.158 : 0.206
    const lines = [
      [bottom + 0.015, -0.054],
      [bottom, -0.006],
      [bottom + 0.009, 0.012],
      [bottom + 0.035, 0.012],
      [bottom + 0.052, 0.004],
      [0.355, 0.018],
      [top - 0.081, 0.024],
      [top - 0.056, 0.027],
      [top - 0.036, 0.022],
      [top - 0.019, 0.013],
      [top - 0.012, 0.001],
      [top, -0.044],
      [top + 0.003, -0.104]
    ]
    return lines.map(([y, o]) => [x + (edge ? Math.sign(x) * o * 0.53 : 0), y, s * (z + (edge ? 0 : o))])
  })
  surface(skin, paint, bumper, s === 1)
}
const roof = group(car)
roof.name = 'Roof_and_pillars'
const cap = [
  [-0.997, 0.607, 1.3],
  [-0.927, 0.619, 1.345],
  [-0.79, 0.627, 1.369],
  [-0.57, 0.63, 1.385],
  [-0.26, 0.625, 1.389],
  [-0.054, 0.62, 1.38],
  [0.077, 0.609, 1.357],
  [0.122, 0.59, 1.333]
]
surface(
  roof,
  paint,
  cap.map(([z, w, y]) =>
    [-1, -0.988, -0.95, -0.83, -0.55, 0, 0.55, 0.83, 0.95, 0.988, 1].map((t) => [
      w * t,
      y - 0.041 * Math.pow(t, 6) - 0.022 * t * t,
      z
    ])
  ),
  true
)
const windows = group(car)
windows.name = 'Glazing'
for (const s of [-1, 1]) {
  const wx = (y, z) => s * (0.775 - (y - 0.88) * 0.306 - 0.022 * z * z)
  const sheet = (mat, profile, offset = 0) => {
    const layers = []
    for (let i = 0; i <= 5; i++) {
      const q = i / 5
      layers.push(
        profile.map(([z, y, Z, Y]) => {
          const u = (1 - q) * z + q * Z,
            h = (1 - q) * y + q * Y
          return [wx(h, u) + s * offset, h, u]
        })
      )
    }
    surface(mat === glass ? windows : roof, mat, layers, s === 1)
  }
  sheet(glass, [
    [-1.32, 0.93, -1.3, 0.963],
    [-1.05, 0.92, -0.936, 1.244],
    [-0.957, 0.916, -0.81, 1.292],
    [-0.3, 0.9, -0.322, 1.321],
    [-0.25, 0.899, -0.244, 1.322],
    [0.38, 0.889, -0.05, 1.31],
    [0.48, 0.887, 0.061, 1.274],
    [0.769, 0.883, 0.72, 0.926]
  ])
  sheet(
    paint,
    [
      [-1.594, 0.906, -0.99, 1.28],
      [-1.507, 0.902, -0.917, 1.31],
      [-1.312, 0.912, -0.819, 1.291]
    ],
    0.004
  )
  sheet(
    paint,
    [
      [0.662, 0.867, 0.014, 1.307],
      [0.72, 0.863, 0.083, 1.308],
      [0.83, 0.849, 0.126, 1.315]
    ],
    0.008
  )
  sheet(
    rubber,
    [
      [-0.343, 0.884, -0.354, 1.332],
      [-0.234, 0.886, -0.266, 1.331]
    ],
    0.003
  )
  sheet(
    rubber,
    [
      [-1.073, 0.896, -1.031, 1.244],
      [-1.04, 0.895, -0.994, 1.245]
    ],
    0.003
  )
  sheet(
    paint,
    [
      [-1.525, 0.884, -1.43, 0.94],
      [-1.04, 0.871, -1.04, 0.94],
      [-0.24, 0.863, -0.24, 0.9],
      [0.739, 0.837, 0.74, 0.886]
    ],
    0.002
  )
  sheet(paint, [
    [-1.154, 1.145, -0.977, 1.304],
    [-0.96, 1.256, -0.865, 1.349],
    [-0.78, 1.292, -0.78, 1.369],
    [-0.4, 1.314, -0.4, 1.387],
    [-0.05, 1.31, -0.05, 1.379],
    [0.056, 1.284, 0.09, 1.344]
  ])
}
for (const f of [true, false]) {
  const sheet = []
  for (let i = 0; i <= 8; i++) {
    const u = i / 8,
      row = []
    for (let j = 0; j <= 16; j++) {
      const k = j / 8 - 1
      const w = f ? 0.764 - 0.161 * u : 0.707 - 0.116 * u
      const y = f ? 0.857 + 0.499 * u : 0.919 + 0.426 * u
      const z = f ? 0.906 - 0.808 * u : -1.58 + 0.679 * u
      row.push([k * w, y - k * k * (0.006 + 0.042 * u), z - (f ? 1 : -1) * k * k * (0.096 - 0.058 * u)])
    }
    sheet.push(row)
  }
  surface(windows, glass, sheet, !f)
  surface(
    roof,
    rubber,
    sheet.map((row) => [row[0], row[1].map((v, i) => T.MathUtils.lerp(row[0][i], v, 0.18))]),
    !f
  )
}
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const data = await new GLTFExporter().parseAsync(car, { binary: true })
await writeFile(new URL('../src/assets/nexia.glb', import.meta.url), new Uint8Array(data))
console.log('Nexia body GLB:', data.byteLength, 'bytes')
