import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  group,
  mesh,
  material,
  box,
  cyl,
  pipe,
  bar,
  oval,
  batch,
  canvasTexture,
  board,
  unlit,
  surface,
  pi
} from './parts.js'
import { head } from './walker.js'
import bodyURL from '../assets/nexia.glb?url&inline'

const trim = material(0x101217, 0.48, 0.21),
  blackout = material(0x07080b, 0.96)
const steel = material(0x969da7, 0.26, 0.82),
  alloy = material(0xb7bac3, 0.22, 0.77)
const cabin = material(0x141519, 0.98),
  leather = material(0x1b1b20, 0.9)
const gray = material(0x4b4d52, 0.52, 0.6),
  tyre = material(0x18181b, 0.83, 0.08)
const accent = material(0x9ca5af, 0.35, 0.66)
const orange = material(0xe88a35, 0.31, 0.28, { emissive: 0xec6512, emissiveIntensity: 0.3 })
const lamps = material(0xe4caa4, 0.21, 0.56, { emissive: 0xffcb82, emissiveIntensity: 2.4 })
const red = material(0x9d080e, 0.21, 0.35, { emissive: 0xff0710, emissiveIntensity: 0.68 })
const lens = material(0xe0e7eb, 0.11, 0.44, {
  transparent: true,
  opacity: 0.26,
  depthWrite: false,
  side: T.DoubleSide
})
const taillens = material(0xb61017, 0.24, 0.25, {
  side: T.DoubleSide,
  emissive: 0xb10808,
  emissiveIntensity: 0.65
})
const white = material(0xccdae1, 0.2, 0.3, { emissive: 0xfff9ea, emissiveIntensity: 0.042 })
const paint = material(0x15181e, 0.189, 0.58)
const ring = (p, m, x, y, z, r, h, axis = 'z', count = 32) => {
  const o = mesh(p, new T.TorusGeometry(r, h, 6, count), m, x, y, z)
  if (axis === 'x') o.rotation.y = pi / 2
  return o
}
function plate(p, s) {
  const map = canvasTexture(512, 120, (c, w, h) => {
    c.fillStyle = '#ced0c8'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#111318'
    c.textAlign = 'center'
    c.font = '900 100px Arial'
    c.fillText('N150', 256, 96)
    c.strokeStyle = '#303238'
    c.lineWidth = 6
    c.strokeRect(4, 4, 504, 112)
    for (const x of [25, 487]) {
      c.beginPath()
      c.arc(x, 60, 6, 0, 2 * pi)
      c.fill()
    }
  })
  const y = s === 1 ? 0.416 : 0.69,
    z = s === 1 ? 2.255 : -2.229
  box(p, trim, 0, y, z, 0.551, 0.137, 0.041, 0.013)
  board(
    p,
    material(0xffffff, 0.37, 0.09, { map, emissive: 0xaaaaaa, emissiveMap: map, emissiveIntensity: 0.35 }),
    0,
    y,
    z + s * 0.021,
    0.522,
    0.117,
    s === 1 ? 0 : pi
  )
}
function face(p) {
  plate(p, 1)
  plate(p, -1)
  box(p, blackout, 0, 0.252, 2.24, 0.864, 0.114, 0.028, 0.012)
  for (let i = 0; i < 3; i++) box(p, trim, 0, 0.202 + i * 0.047, 2.257, 0.87, 0.01, 0.014)
  for (let i = -3; i <= 3; i++) box(p, trim, 0.12 * i, 0.25, 2.254, 0.008, 0.103, 0.015)
  const grille = [
    [-0.243, 0.514, 2.215],
    [-0.353, 0.694, 2.157],
    [-0.341, 0.712, 2.16],
    [0, 0.728, 2.169],
    [0.341, 0.712, 2.16],
    [0.353, 0.694, 2.157],
    [0.243, 0.514, 2.215],
    [0, 0.505, 2.222]
  ]
  surface(p, blackout, [
    [
      [-0.25, 0.515, 2.215],
      [0, 0.5, 2.222],
      [0.25, 0.515, 2.215]
    ],
    [
      [-0.36, 0.712, 2.164],
      [0, 0.728, 2.169],
      [0.36, 0.712, 2.164]
    ]
  ])
  pipe(p, trim, grille, 0.022, true)
  pipe(
    p,
    steel,
    grille.map(([x, y, z]) => [x, y, z + 0.016]),
    0.007,
    true
  )
  for (let i = 0; i < 4; i++) {
    const y = 0.547 + 0.04 * i,
      z = 2.221 - 0.012 * i
    box(p, i === 2 ? alloy : trim, 0, y, z, 0.486 + i * 0.046, i === 2 ? 0.021 : 0.008, 0.014)
  }
  for (const s of [-1, 1]) {
    bar(p, trim, [s * 0.125, 0.53, 2.218], [s * 0.155, 0.707, 2.174], 0.008)
    const head = group(p, s * 0.538, 0.621, 2.138)
    head.rotation.y = s * 0.311
    // Swept trapezoidal headlamp with two optics and ribbed corner marker.
    const corners = [
      [-0.232, -0.091, 0.028],
      [-0.16, 0.077, 0.034],
      [-0.137, 0.087, 0.034],
      [0.116, 0.096, 0.011],
      [0.195, 0.078, -0.009],
      [0.231, 0.012, -0.026],
      [0.23, -0.074, -0.028],
      [0.195, -0.083, -0.012],
      [-0.093, -0.074, 0.042]
    ]
    const outline = corners.map(([x, y, z]) => [x * s, y, z])
    pipe(head, trim, outline, 0.014, true)
    const path = [
      [-0.237, -0.089, 0.026, -0.156, 0.079, 0.03],
      [-0.116, -0.081, 0.04, -0.106, 0.094, 0.035],
      [0.096, -0.079, 0.024, 0.1, 0.098, 0.029],
      [0.192, -0.084, -0.01, 0.188, 0.081, -0.003],
      [0.228, -0.075, -0.025, 0.219, 0.039, -0.021]
    ]
    const cover = (o) =>
      [0, 0.5, 1].map((t) =>
        path.map(([x, y, z, X, Y, Z]) => [s * (x + (X - x) * t), y + (Y - y) * t, z + (Z - z) * t + o])
      )
    const backing = surface(head, lamps, cover(-0.013), s === -1)
    backing.material = lamps.clone()
    backing.material.side = T.DoubleSide
    backing.material.emissiveIntensity = 0.33
    surface(head, lens, cover(0.027), s === -1)
    for (const [x, r] of [
      [-0.078, 0.069],
      [0.069, 0.074]
    ]) {
      const zz = x < 0 ? 0.046 : 0.033
      oval(head, lamps, x * s, 0.005, zz, r * 1.07, 0.067, 0.017)
      ring(head, alloy, x * s, 0.005, zz + 0.006, r, 0.008)
      ring(head, white, x * s, 0.005, zz + 0.01, r * 0.73, 0.004)
      oval(head, unlit(0xffdfaa, 6), x * s, 0.005, zz + 0.021, r * 0.48, 0.032, 0.009)
    }
    for (let i = 0; i < 5; i++) {
      const strip = box(
        head,
        i < 2 ? orange : white,
        s * (0.151 + i * 0.013),
        0,
        0.017 - i * 0.008,
        0.009,
        0.134 - i * 0.006,
        0.01
      )
      strip.rotation.y = s * 0.42
    }
    // Clear corner cap and side indicator wrap onto the fender.
    const marker = surface(
      p,
      orange,
      [
        [
          [s * 0.744, 0.563, 2.062],
          [s * 0.771, 0.569, 2.014],
          [s * 0.786, 0.571, 1.988]
        ],
        [
          [s * 0.735, 0.676, 2.069],
          [s * 0.761, 0.666, 2.021],
          [s * 0.774, 0.642, 1.994]
        ]
      ],
      s === 1
    )
    marker.material.side = T.DoubleSide
    const fog = group(p, 0.603 * s, 0.263, 2.166)
    fog.rotation.y = 0.344 * s
    box(fog, blackout, 0, 0, 0, 0.285, 0.119, 0.047, 0.044)
    oval(fog, lamps, 0, 0, 0.031, 0.072, 0.036, 0.012)
    ring(fog, steel, 0, 0, 0.031, 0.051, 0.007).scale.set(1.63, 0.812, 1)
    for (let j = 0; j < 4; j++) box(fog, gray, (-0.071 + j * 0.047) * s, 0, 0.043, 0.002, 0.065, 0.005)
    // Tail lamps follow the diagonal boot aperture.
    const tail = group(p, 0.604 * s, 0.698, -2.184)
    tail.rotation.y = pi - 0.27 * s
    const points = [
      [-0.18, -0.066, -0.04, -0.153, 0.118, -0.009],
      [-0.143, -0.089, -0.009, -0.116, 0.132, 0.011],
      [-0.04, -0.115, 0.019, 0.018, 0.13, 0.025],
      [0.075, -0.138, 0.025, 0.092, 0.102, 0.018],
      [0.199, -0.132, 0.005, 0.135, 0.065, 0.004]
    ]
    function band(m, t0, t1, off) {
      const piece = surface(
        tail,
        m,
        [t0, t1].map((t) =>
          points.map(([x, y, z, X, Y, Z]) => [s * (x + (X - x) * t), y + (Y - y) * t, z + (Z - z) * t + off])
        ),
        s === -1
      )
      piece.material.side = T.DoubleSide
    }
    band(trim, -0.065, 1.055, -0.005)
    band(taillens, 0, 1, 0.005)
    band(white, 0.4, 0.685, 0.008)
    band(red, 0.13, 0.23, 0.012)
    band(red, 0.79, 0.901, 0.012)
    for (let j = 0; j < 10; j++) band(taillens, j / 10, j / 10 + 0.012, 0.015)
    const flank = surface(
      p,
      taillens,
      [
        [
          [s * 0.786, 0.655, -2.021],
          [s * 0.773, 0.651, -2.108],
          [s * 0.74, 0.646, -2.163]
        ],
        [
          [s * 0.772, 0.782, -2.002],
          [s * 0.759, 0.801, -2.109],
          [s * 0.732, 0.821, -2.163]
        ]
      ],
      s === -1
    )
    flank.material.side = T.DoubleSide
    pipe(
      p,
      trim,
      [
        [s * 0.664, 0.907, -2.141],
        [s * 0.721, 0.863, -2.153],
        [s * 0.656, 0.81, -2.17],
        [s * 0.389, 0.55, -2.177],
        [s * 0.346, 0.534, -2.18],
        [0, 0.53, -2.18]
      ],
      0.007
    )
    oval(p, trim, s * 0.665, 0.414, -2.187, 0.126, 0.024, 0.017)
    oval(p, taillens, s * 0.655, 0.416, -2.203, 0.082, 0.009, 0.006)
  }
  oval(p, alloy, 0, 0.622, 2.215, 0.071, 0.036, 0.011)
  for (const s of [-1, 1]) {
    oval(p, trim, s * 0.034, 0.622, 2.221, 0.025, 0.022, 0.006).rotation.z = s * 0.62
    pipe(
      p,
      alloy,
      [
        [s * 0.051, 0.638, 2.232],
        [s * 0.027, 0.639, 2.232],
        [0, 0.601, 2.231]
      ],
      0.004
    )
  }
  box(p, paint, 0, 0.78, -2.19, 0.79, 0.034, 0.074, 0.014)
  cyl(p, alloy, 0, 0.85, -2.164, 0.018, 0.018, 16, 'z')
  pipe(
    p,
    trim,
    [
      [-0.56, 0.202, -2.19],
      [-0.47, 0.289, -2.211],
      [0, 0.293, -2.236],
      [0.47, 0.289, -2.211],
      [0.56, 0.202, -2.19]
    ],
    0.012
  )
  cyl(p, steel, 0.49, 0.179, -2.135, 0.045, 0.268, 18, 'z')
  cyl(p, blackout, 0.49, 0.179, -2.271, 0.038, 0.006, 18, 'z')
  for (const [x, text] of [
    [0.476, 'DAEWOO'],
    [-0.48, 'NEXIA   1.6']
  ]) {
    const map = canvasTexture(384, 80, (c) => {
      c.font = 'italic 900 60px Arial'
      c.fillStyle = '#e3e3da'
      c.textAlign = 'center'
      c.fillText(text, 192, 60)
    })
    board(p, new T.MeshBasicMaterial({ map, transparent: true }), x, 0.851, -2.185, 0.307, 0.067, pi)
  }
}
function details(p) {
  box(p, blackout, 0, 0.346, 0, 1.202, 0.31, 4.14, 0.043)
  box(p, blackout, 0, 0.821, -0.08, 1.446, 0.091, 2.87, 0.043)
  box(p, cabin, 0, 0.839, 0.69, 1.39, 0.104, 0.34, 0.043)
  box(p, cabin, 0, 1.275, 0.136, 0.227, 0.072, 0.034, 0.016)
  box(p, leather, 0, 1.014, -1.043, 1.254, 0.362, 0.172, 0.07).rotation.x = -0.24
  box(p, red, 0, 1.019, -1.32, 0.314, 0.03, 0.044, 0.009)
  const steer = ring(p, cabin, 0.361, 0.97, 0.448, 0.165, 0.018)
  steer.rotation.x = -0.33
  box(p, cabin, 0.361, 0.962, 0.448, 0.3, 0.062, 0.047, 0.022)
  for (const s of [-1, 1]) {
    box(p, leather, s * 0.344, 0.921, 0.034, 0.461, 0.478, 0.176, 0.085).rotation.x = -0.217
    for (const z of [-1.02, -0.057]) {
      box(p, leather, s * 0.347, 1.191, z, 0.246, 0.156, 0.118, 0.043)
      for (const i of [-1, 1])
        bar(p, steel, [s * 0.347 + i * 0.067, 1.059, z], [s * 0.347 + i * 0.067, 1.141, z], 0.007)
    }
    for (const dz of [-0.953, -0.271, 0.798]) {
      const zz =
        dz < -0.5
          ? [dz - 0.084, dz - 0.11, dz - 0.104, dz - 0.031, dz + 0.05, dz + 0.083]
          : [dz, dz, dz - 0.009, dz - 0.021, dz - 0.024, dz - 0.024]
      pipe(
        p,
        blackout,
        zz.map((z, i) => [
          s * [0.768, 0.812, 0.823, 0.822, 0.818, 0.808][i],
          [0.894, 0.825, 0.653, 0.475, 0.308, 0.21][i],
          z
        ]),
        0.005
      )
    }
    // Pillar seals and drip edge.
    const weather = [
      [0.756, 0.877, 0.785],
      [0.729, 0.983, 0.603],
      [0.665, 1.234, 0.184],
      [0.646, 1.316, -0.023],
      [0.639, 1.33, -0.517],
      [0.631, 1.31, -0.815],
      [0.656, 1.244, -0.97],
      [0.726, 0.93, -1.339],
      [0.754, 0.904, -1.23],
      [0.776, 0.886, -0.305],
      [0.761, 0.874, 0.623]
    ]
    pipe(
      p,
      trim,
      weather.map(([x, y, z]) => [s * x, y, z]),
      0.014,
      true,
      64
    )
    pipe(
      p,
      paint,
      weather.slice(0, 8).map(([x, y, z]) => [s * (x + 0.004), y + 0.015, z]),
      0.011,
      false,
      38
    )
    pipe(
      p,
      steel,
      [
        [s * 0.757, 0.879, 0.741],
        [s * 0.78, 0.888, -0.206],
        [s * 0.762, 0.903, -0.955],
        [s * 0.731, 0.926, -1.31]
      ],
      0.0047
    )
    for (const z of [-0.372, -0.269, -1.04]) {
      bar(
        p,
        trim,
        [s * (z < -0.5 ? 0.754 : 0.78), 0.893, z],
        [s * 0.649, z < -0.5 ? 1.208 : 1.324, z - 0.032],
        0.012
      )
    }
    for (const z of [-0.16, -0.934]) {
      oval(p, blackout, 0.813 * s, 0.78, z, 0.016, 0.034, 0.085)
      box(p, paint, 0.832 * s, 0.785, z, 0.037, 0.038, 0.144, 0.012)
      box(p, gray, 0.851 * s, 0.796, z, 0.006, 0.007, 0.123)
    }
    box(p, trim, s * 0.82, 0.51, 0.048, 0.025, 0.039, 1.762, 0.009)
    box(p, accent, s * 0.834, 0.525, 0.048, 0.006, 0.009, 1.74)
    box(p, paint, s * 0.799, 0.207, 0.048, 0.061, 0.092, 1.789, 0.022)
    box(p, trim, s * 0.824, 0.249, 0.048, 0.021, 0.018, 1.778)
    oval(p, orange, 0.818 * s, 0.721, 1.051, 0.012, 0.02, 0.038)
    box(p, accent, 0.825 * s, 0.587, 1.007, 0.014, 0.017, 0.106, 0.005)
    // Hood shut line and wipers.
    pipe(
      p,
      blackout,
      [
        [s * 0.71, 0.866, 0.823],
        [s * 0.713, 0.845, 1.273],
        [s * 0.703, 0.819, 1.66],
        [s * 0.65, 0.784, 1.944],
        [s * 0.514, 0.756, 2.107],
        [0, 0.752, 2.134]
      ],
      0.004
    )
    bar(p, trim, [s * 0.45, 0.88, 0.925], [s * 0.24, 0.909, 0.877], 0.009)
    bar(p, trim, [s * 0.52, 0.917, 0.82], [s * 0.039, 0.909, 0.89], 0.009)
    box(p, trim, 0.792 * s, 0.924, 0.692, 0.062, 0.107, 0.116, 0.018)
    bar(p, paint, [s * 0.788, 0.938, 0.692], [s * 0.92, 0.955, 0.646], 0.027)
    box(p, paint, s * 0.908, 0.975, 0.645, 0.214, 0.112, 0.145, 0.05).rotation.y = -s * 0.18
    box(p, gray, s * 0.915, 0.975, 0.579, 0.162, 0.076, 0.019, 0.018).rotation.y = -s * 0.18
  }
  cyl(p, trim, 0, 1.39, -0.756, 0.023, 0.027)
  bar(p, trim, [0, 1.396, -0.756], [0, 1.69, -0.949], 0.005)
}
function wheelTemplate(style) {
  const p = group(),
    spokes = [7, 5, 10][style]
  const radius = [0.18, 0.196, 0.206][style]
  const face = style === 0 ? alloy : style === 1 ? gray : steel
  cyl(p, tyre, 0, 0, 0, 0.29, 0.162, 44, 'x')
  for (let i = -1; i <= 1; i++) ring(p, blackout, 0.044 * i, 0, 0, 0.29, 0.003, 'x', 44)
  ring(p, tyre, 0.071, 0, 0, 0.258, 0.032, 'x', 44)
  ring(p, tyre, 0.081, 0, 0, 0.224, 0.022, 'x', 44)
  cyl(p, blackout, 0.097, 0, 0, radius, 0.012, 44, 'x')
  ring(p, alloy, 0.108, 0, 0, radius, 0.009, 'x', 44)
  ring(p, gray, 0.104, 0, 0, radius - 0.015, 0.006, 'x')
  ring(p, tyre, 0.102, 0, 0, 0.239, 0.002, 'x')
  cyl(p, gray, 0.104, 0, 0, 0.135, 0.005, 30, 'x')
  ring(p, steel, 0.108, 0, 0, 0.125, 0.003, 'x')
  for (let i = 0; i < spokes; i++) {
    const part = group(p)
    part.rotation.x = (i * 2 * pi) / spokes
    for (const f of style === 2 ? [-1, 1] : [0]) {
      const arm = box(
        part,
        face,
        0.113,
        (radius + 0.041) / 2,
        f * 0.019,
        0.022,
        radius - 0.035,
        [0.033, 0.061, 0.014][style],
        0.005
      )
      arm.rotation.z = -0.064
      arm.rotation.x = f * 0.092
    }
  }
  cyl(p, face, 0.12, 0, 0, 0.061, 0.022, 22, 'x')
  cyl(p, trim, 0.133, 0, 0, 0.028, 0.006, 16, 'x')
  ring(p, accent, 0.137, 0, 0, 0.024, 0.004, 'x', 20)
  for (let i = 0; i < 4; i++)
    cyl(p, steel, 0.134, 0.043 * Math.sin((i * pi) / 2), 0.043 * Math.cos((i * pi) / 2), 0.009, 0.013, 6, 'x')
  return batch(p)
}
function kit(p) {
  const lips = [group(p), group(p), group(p)],
    decals = [group(p), group(p), group(p)]
  for (const i of [1, 2]) {
    const h = i === 1 ? 0.987 : 1.075
    box(lips[i], paint, 0, h, -2.048, 1.458, 0.038, 0.185, 0.018)
    for (const s of [-1, 1]) {
      box(lips[i], paint, 0.525 * s, (0.91 + h) / 2, -2.024, 0.053, h - 0.89, 0.118, 0.015).rotation.x =
        -0.196
      if (i === 2) box(lips[i], paint, s * 0.697, h, -2.061, 0.026, 0.074, 0.194, 0.011)
      for (let j = 0; j < (i === 1 ? 2 : 1); j++) {
        box(decals[i], accent, 0.823 * s, 0.338 + j * 0.034, 0.04, 0.008, j === 1 ? 0.008 : 0.032, 1.749)
      }
      if (i === 2) {
        for (let j = 0; j < 3; j++)
          box(decals[i], accent, 0.828 * s, 0.441, -0.743 + j * 0.112, 0.009, 0.192, 0.066).rotation.x = 0.47
      }
    }
  }
  return (a, b) => {
    lips.forEach((v, i) => (v.visible = i === a))
    decals.forEach((v, i) => (v.visible = i === b))
  }
}
export async function makeCar(scene) {
  const root = group(scene),
    body = group(root),
    fixed = group(body)
  const model = await new GLTFLoader().loadAsync(bodyURL)
  model.scene.traverse((o) => {
    if (!o.isMesh) return
    if (o.material.name === 'Obsidian') o.material = paint
    if (o.material.name === 'Smoked_glass') {
      o.material.forceSinglePass = true
      o.material.opacity = 0.6
      o.material.color.setHex(0x10202b)
    }
    o.castShadow = !o.material.transparent
    o.receiveShadow = true
  })
  body.add(model.scene)
  face(fixed)
  details(fixed)
  batch(fixed)
  const driver = group(body, 0.344, 0, 0.193)
  const driverHead = head(driver)
  driverHead.position.set(0, 1.202, 0.061)
  oval(driver, cabin, 0, 1.011, 0.025, 0.23, 0.166, 0.126)
  for (const s of [-1, 1]) bar(driver, cabin, [s * 0.195, 1.07, 0.04], [s * 0.133, 0.993, 0.269], 0.053)
  const setTrim = kit(body),
    wheels = [],
    templates = []
  for (const x of [-0.709, 0.709])
    for (const z of [-1.21, 1.31]) {
      const pivot = group(root, x, 0.291, z)
      const rotor = group(pivot)
      wheels.push({ pivot, rotor, front: z > 0, x })
    }
  let installed = -1
  function customize([wheel, lip, stripe, color]) {
    if (wheel !== installed) {
      templates[wheel] ??= wheelTemplate(wheel)
      for (const { rotor, x } of wheels) {
        rotor.clear()
        const rim = templates[wheel].clone()
        rim.rotation.y = x < 0 ? pi : 0
        rotor.add(rim)
      }
      installed = wheel
    }
    setTrim(lip, stripe)
    accent.color.setHex([0xb4bdc4, 0xb04736, 0x5388b0, 0xbf9247][color])
  }
  const lamp = new T.SpotLight(0xffdeb4, 105, 24, 0.6, 0.59, 1.65)
  lamp.position.set(0, 0.68, 2.21)
  lamp.target.position.set(0, -0.18, 10.8)
  root.add(lamp, lamp.target)
  const stop = new T.PointLight(0xff1811, 0.23, 3.8, 2)
  stop.position.set(0, 0.29, -2.48)
  root.add(stop)
  function update(sim, dt, time, previous) {
    // Keep headlamp spill on nearby clothing below the glare threshold.
    lamp.intensity = sim.mode === 'walk' ? 4.5 : 105
    driver.visible = sim.mode === 'drive' || (sim.mode === 'tune' && previous === 'drive')
    for (const { pivot, rotor, front } of wheels) {
      pivot.rotation.y = front ? sim.steer : 0
      rotor.rotation.x = sim.spin
    }
    body.rotation.x = T.MathUtils.damp(body.rotation.x, -0.00285 * sim.accel, 9, dt)
    body.rotation.z = T.MathUtils.damp(body.rotation.z, sim.steer * sim.velocity ** 2 * 0.00165, 8, dt)
    body.position.y = sim.impact * 0.013 * Math.sin(time * 94)
    red.emissiveIntensity = sim.braking ? 4.7 : 1.12
    stop.intensity = sim.braking ? 1.32 : 0.19
    white.emissiveIntensity = sim.velocity < -0.1 ? 1.13 : 0.08
  }
  return { root, body, customize, update }
}
