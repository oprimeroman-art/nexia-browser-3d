import * as T from 'three'
import {
  box,
  cyl,
  pipe,
  bar,
  group,
  batch,
  material,
  board,
  canvasTexture,
  seeded,
  unlit,
  pi,
  oval
} from './parts.js'
import { bay } from './layout.js'
import { plaster, hazard, sign, glow, grain } from './textures.js'

export function garage(scene) {
  const g = group(scene),
    rand = seeded(71)
  const plastered = plaster('garage', 2.4),
    short = plaster('garage')
  const shell = material(0x47474a),
    iron = material(0x333237, 0.52, 0.52),
    steel = material(0x96948a, 0.39, 0.69)
  const black = material(0x15161a, 0.69),
    old = material(0x604232, 0.73, 0.32),
    cream = material(0xc9bea5)
  const red = material(0x95291e, 0.49, 0.33),
    blue = material(0x294457, 0.55, 0.3),
    amber = material(0xc58a37, 0.56, 0.14)
  const warm = unlit(0xffc487, 8),
    cool = unlit(0xbcdcff, 5),
    yellow = hazard()
  const b = bay
  box(g, shell, 0, 4.98, 0.7, 11.44, 0.32, 14.84)
  for (const s of [-1, 1]) {
    box(g, plastered, s * 5.64, 2.4, 0.7, 0.28, 4.88, 14.74)
    for (const z of [-5.91, -2.81, 0.42, 3.8, 7.35]) {
      box(g, iron, s * 5.41, 2.36, z, 0.174, 4.72, 0.23)
      box(g, steel, s * 5.3, 2.36, z, 0.025, 4.72, 0.302)
      box(g, iron, s * 4.68, 4.08, z, 1.98, 0.15, 0.18).rotation.z = s * -0.56
      if (s === 1) box(g, iron, 0, 4.578, z, 11, 0.236, 0.21)
      if (s === 1) box(g, shell, 0, 4.44, z, 11, 0.044, 0.32)
    }
    for (const x of [3.75, 4.09, 4.4]) {
      cyl(g, x === 4.4 ? old : iron, x * s, 4.2, 0.7, 0.074, 14.6, 14, 'z')
      for (let z = -5; z < 8; z += 2.6) cyl(g, steel, x * s, 4.2, z, 0.088, 0.081, 14, 'z')
    }
    for (const y of [3.37, 3.54, 3.82])
      cyl(g, y === 3.54 ? old : iron, 5.15 * s, y, 0.74, 0.052, 14.3, 12, 'z')
    for (const z of [-5.4, -3.3, 2.7, 6.17]) {
      cyl(g, old, s * 5.13, 1.91, z, 0.073, 3.82)
      for (const y of [0.26, 1.09, 2.42, 3.27]) cyl(g, iron, s * 5.13, y, z, 0.095, 0.064)
      pipe(
        g,
        black,
        [
          [s * 5.21, 3.98, z],
          [s * 4.42, 3.63, z + 0.3],
          [s * 3.86, 3.92, z + 0.92],
          [s * 3.76, 4.18, z + 1.23]
        ],
        0.021
      )
    }
    for (const z of [b.back, b.front]) {
      box(g, short, s * 4.38, 2.4, z, 2.24, 4.8, 0.4)
      box(g, iron, s * 3.34, 2.09, z, 0.244, 4.22, 0.69)
      for (const d of [-1, 1]) {
        board(g, yellow, s * 3.34, 1.03, z + d * 0.35, 0.242, 2.05, d > 0 ? 0 : pi)
        box(g, old, s * 3.34, 2.122, z + d * 0.361, 0.3, 0.091, 0.052)
      }
      box(g, black, s * 3.089, 3.76, z, 0.043, 1.5, 0.242)
    }
  }
  for (const z of [b.back, b.front]) {
    const side = z < 0 ? -1 : 1
    box(g, shell, 0, 4.53, z, 6.6, 0.65, 0.41)
    box(g, iron, 0, 4.117, z, 6.98, 0.26, 0.54)
    for (let i = 0; i < 5; i++) {
      box(g, i % 2 ? iron : shell, 0, 3.222 + 0.213 * i, z, 6.51, 0.209, 0.182)
      box(g, steel, 0, 3.29 + 0.213 * i, z, 6.46, 0.01, 0.198)
    }
    box(g, black, 0, 3.11, z, 6.46, 0.05, 0.22)
    for (const x of [-2.7, -1, 1, 2.7]) box(g, iron, x, 3.64, z, 0.041, 1.04, 0.214)
    board(
      g,
      sign('АВТОСЕРВИС', '#233344', '#f1e7ce', 'ШИНОМОНТАЖ   •   БОКС 07', 0.64),
      0,
      4.28,
      z + side * 0.36,
      4.37,
      1.01,
      side > 0 ? 0 : pi
    )
    for (const s of [-1, 1]) {
      box(g, iron, s * 3.92, 3.19, z + side * 0.43, 1.1, 0.176, 0.43)
      box(g, warm, s * 3.92, 3.12, z + side * 0.49, 0.92, 0.106, 0.29)
      glow(scene, s * 3.92, 3.11, z + side * 0.67, 0xffbd6f, 2.5, 1.48, 0.39)
    }
  }
  for (const z of [-4.3, -0.93, 2.69, 5.88])
    for (const x of [-2.11, 2.11]) {
      for (const k of [-0.87, 0.87]) bar(g, iron, [x + k, 4.08, z], [x + k, 4.8, z], 0.011)
      box(g, iron, x, 4.023, z, 2.28, 0.157, 0.394)
      for (const k of [-0.115, 0.115]) cyl(g, x < 0 ? warm : cool, x, 3.93, z + k, 0.035, 2.153, 8, 'x')
      glow(scene, x, 3.9, z, x < 0 ? 0xffba70 : 0xa9d7ff, 3.75, 0.7, 0.24)
    }
  for (const s of [-1, 1])
    for (const z of [-3.9, -0.88, 2.49, 5.69]) {
      box(g, black, s * 5.08, 2.97, z, 0.296, 0.184, 1.72)
      cyl(g, warm, s * 4.937, 2.909, z, 0.052, 1.56, 12, 'z')
      box(g, steel, s * 5.06, 3.111, z, 0.381, 0.043, 1.81)
      glow(scene, s * 4.81, 2.88, z, 0xffbd73, 3.1, 1.19, 0.47)
    }
  function chest(x, z, width) {
    box(g, red, x, 0.62, z, 0.718, 1.065, width, 0.031)
    box(g, black, x, 1.169, z, 0.755, 0.062, width + 0.04)
    const s = -Math.sign(x)
    for (let i = 0; i < 6; i++) {
      box(g, iron, x + s * 0.368, 0.21 + i * 0.152, z, 0.022, 0.148, width - 0.092)
      box(g, red, x + s * 0.381, 0.21 + i * 0.152, z, 0.025, 0.135, width - 0.129)
      box(g, steel, x + s * 0.411, 0.258 + i * 0.152, z, 0.035, 0.022, width - 0.19)
    }
    for (const d of [-1, 1])
      for (const e of [-1, 1])
        cyl(g, black, x + e * 0.271, 0.082, z + d * (width / 2 - 0.138), 0.082, 0.074, 12, 'x')
    for (let i = 0; i < 7; i++) bottle(x + rand() * 0.32, 1.2, z + rand() * width * 0.87 - width * 0.432, i)
  }
  function bottle(x, y, z, i) {
    const c = [amber, cream, red, blue, steel, old, black][i % 7],
      h = 0.15 + 0.19 * rand()
    if (i % 3 === 0) box(g, c, x, y + h * 0.48, z, 0.118, h, 0.177)
    else cyl(g, c, x, y + h * 0.48, z, 0.052, h)
    cyl(g, cream, x, y + h * 0.55, z, 0.054, 0.072)
    cyl(g, black, x, y + h, z, 0.034, 0.057, 8)
  }
  chest(-4.65, 0.42, 1.47)
  chest(-4.65, 1.88, 1.36)
  chest(4.84, 4.12, 1.53)
  for (const [x, z] of [
    [-4.91, -3.96],
    [-4.92, 5.22],
    [4.92, -3.91],
    [4.92, 2.74]
  ]) {
    for (const i of [-1, 1])
      for (const j of [-1, 1]) box(g, iron, x + 0.385 * i, 1.342, z + 1.064 * j, 0.068, 2.684, 0.069)
    for (let level = 0; level < 5; level++) {
      const y = 0.18 + 0.597 * level
      box(g, blue, x, y, z, 0.859, 0.067, 2.237)
      if (level === 4) continue
      for (let j = 0; j < 7; j++) {
        const zp = z - 0.886 + j * 0.29
        if (rand() < 0.42 && j < 6) {
          const h = rand() * 0.211 + 0.227
          box(g, rand() < 0.49 ? old : amber, x, y + 0.04 + h / 2, zp + 0.14, 0.581, h, 0.504)
          box(g, cream, x, y + 0.043 + h, zp + 0.14, 0.581, 0.009, 0.074)
          box(g, cream, x - Math.sign(x) * 0.292, y + 0.074 + h / 2, zp + 0.149, 0.006, 0.094, 0.165)
          j++
        } else bottle(x - Math.sign(x) * 0.24, y + 0.04, zp, j + level)
      }
    }
  }
  const rackMap = canvasTexture(768, 320, (c, w, h) => {
    c.fillStyle = '#504638'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#221d19'
    for (let i = 0; i < w; i += 10) for (let j = 0; j < h; j += 10) c.fillRect(i, j, 4, 4)
    grain(c, w, h, 34)
  })
  const rack = material(0xffffff, 0.82, 0.22, { map: rackMap })
  for (const [s, z] of [
    [-1, 1.075],
    [1, -1.15],
    [-1, -1.64]
  ]) {
    const x = 5.21 * s
    box(g, iron, x, 2.063, z, 0.077, 1.146, 2.25)
    board(g, rack, x - s * 0.043, 2.063, z, 2.2, 1.117, (-s * pi) / 2)
    for (let i = 0; i < 12; i++) {
      if ((i === 4 || i === 9) && z < 0) continue
      const zp = z - 0.968 + i * 0.174,
        l = 0.222 + i * 0.021
      const u = x - s * 0.086
      bar(g, steel, [u, 2.478, zp], [u, 2.478 - l, zp], 0.0145)
      cyl(g, steel, u, 2.488, zp, 0.035, 0.0254, 10, 'x')
      cyl(g, black, u - 0.018 * s, 2.488, zp, 0.018, 0.012, 10, 'x')
      for (const d of [-1, 1]) bar(g, steel, [u, 2.502 - l, zp], [u, 2.43 - l, zp + 0.034 * d], 0.014)
      if (i % 2 === 0) {
        cyl(g, i % 3 ? red : amber, u, 1.89, zp, 0.031, 0.173)
        cyl(g, steel, u, 1.723, zp, 0.011, 0.158)
      }
    }
  }
  for (const [x, z] of [
    [-4.811, -1.46],
    [4.81, -1.11]
  ]) {
    box(g, old, x, 0.989, z, 0.865, 0.112, 2.446)
    for (const s of [-1, 1])
      for (const d of [-1, 1]) box(g, iron, x + d * 0.322, 0.48, z + s * 1.034, 0.093, 0.956, 0.105)
    for (let i = 0; i < 8; i++) bottle(x + rand() * 0.47 - 0.235, 1.048, z + rand() * 1.97 - 0.96, i)
    box(g, blue, x, 1.173, z + 0.7, 0.318, 0.24, 0.254)
    box(g, steel, x, 1.271, z + 0.7, 0.34, 0.094, 0.283)
  }
  for (const [x, z] of [
    [-3.66, -4.98],
    [3.65, 6.63],
    [-4.91, -3.907],
    [4.92, -3.91]
  ]) {
    for (let j = 0; j < (Math.abs(x) < 4 ? 5 : 3); j++) {
      const y = Math.abs(x) < 4 ? 0.119 : 2.738
      cyl(g, black, x, y + j * 0.22, z, 0.356, 0.208, 28)
      for (let u = -1; u <= 1; u++) cyl(g, iron, x, y + j * 0.22 + 0.057 * u, z, 0.357, 0.008, 28)
      cyl(g, iron, x, y + j * 0.22 + 0.108, z, 0.203, 0.01, 24)
      cyl(g, black, x, y + j * 0.22 + 0.112, z, 0.18, 0.01, 24)
    }
  }
  for (const [x, z] of [
    [-3.84, 7.14],
    [3.74, -5.85]
  ]) {
    cyl(g, red, x, 1.242, z, 0.104, 0.596)
    oval(g, red, x, 1.531, z, 0.104, 0.096, 0.104)
    cyl(g, cream, x, 1.261, z, 0.105, 0.173)
    box(g, black, x, 1.641, z, 0.226, 0.059, 0.059)
    pipe(
      g,
      black,
      [
        [x, 1.66, z],
        [x + 0.173, 1.56, z],
        [x + 0.134, 1.179, z]
      ],
      0.014
    )
  }
  const noSmoke = sign('НЕ КУРИТЬ', '#882b21', '#e3d3b6')
  board(g, noSmoke, -4.43, 2.46, b.back + 0.217, 1.21, 0.418)
  board(g, sign('07', '#263135', '#eee2b8'), 4.379, 2.255, b.back + 0.22, 1.321, 0.875)
  board(g, noSmoke, 4.392, 2.259, b.front - 0.22, 1.152, 0.39, pi)
  board(
    g,
    sign('СЕВЕР', '#253237', '#e0ce9f', 'Г А Р А Ж Н Ы Й   К О О П Е Р А Т И В'),
    -4.394,
    2.32,
    b.front - 0.22,
    1.501,
    0.881,
    pi
  )
  for (const s of [-1, 1]) {
    if (s === 1)
      board(
        g,
        sign('МОТОРНЫЕ МАСЛА', '#9c3420', '#fff3d4', 'АВТОСЕРВИС   •   10W–40'),
        5.36 * s,
        3.47,
        1.1,
        2.74,
        0.684,
        (-s * pi) / 2
      )
    if (s === 1)
      for (const z of [b.back + 0.52, b.front - 0.62]) {
        box(g, black, 0, 0.005, z, 10.75, 0.017, 0.24)
        for (let i = 0; i < 144; i++) box(g, iron, -5.31 + i * 0.074, 0.017, z, 0.04, 0.019, 0.213)
      }
  }
  // Wall clock above the compressor and coiled air hoses.
  const clock = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#ded1bb'
    c.fillRect(0, 0, w, h)
    c.translate(128, 128)
    c.fillStyle = '#242528'
    c.font = 'bold 23px Arial'
    c.textAlign = 'center'
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6
      c.fillText(String(i || 12), Math.sin(a) * 97, -Math.cos(a) * 97 + 8)
    }
    for (const [a, len] of [
      [4.7, 66],
      [2.12, 97]
    ]) {
      c.save()
      c.rotate(a)
      c.fillRect(-3, -len, 6, len + 12)
      c.restore()
    }
    grain(c, w, h, 34)
  })
  cyl(g, black, -4.21, 3.109, -6.11, 0.304, 0.14, 40, 'z')
  const dial = board(g, material(0xffffff, 0.83, 0, { map: clock }), -4.21, 3.109, -6.034, 0.548, 0.548)
  dial.geometry = new T.CircleGeometry(0.274, 40)
  for (const z of [-2.661, 3.076]) {
    bar(g, steel, [-5.47, 2.079, z], [-4.898, 2.079, z], 0.027)
    for (let j = 0; j < 6; j++) {
      const points = []
      for (let i = 0; i < 16; i++) {
        const a = (i * pi) / 8
        points.push([
          -5 + j * 0.029 + Math.sin(2 * a) * 0.012,
          1.69 + Math.cos(a) * (0.38 + j * 0.017),
          z + Math.sin(a) * (0.258 - 0.009 * j)
        ])
      }
      pipe(g, z > 0 ? old : black, points, 0.016, true, 32, 5)
    }
    pipe(
      g,
      black,
      [
        [-4.86, 1.806, z + 0.247],
        [-4.82, 0.748, z + 0.215],
        [-4.71, 0.123, z + 0.246],
        [-4.641, 0.044, z + 0.273],
        [-4.52, 0.029, z + 0.322],
        [-3.724, 0.029, z + 0.628],
        [-3.236, 0.029, z + 0.458]
      ],
      0.016
    )
  }
  batch(g)
  return g
}
