import * as T from 'three'
import { box, bar, pipe, oval, group, batch, surface, material, canvasTexture, seeded, pi } from './parts.js'
import { grain } from './textures.js'

const skin = material(0xa86d50, 0.86),
  darkSkin = material(0x865337, 0.87)
const hair = material(0x251d1b, 0.84),
  strand = material(0x322720, 0.8),
  ink = material(0x15151b, 0.69)
const eye = material(0xc8ae90, 0.69),
  laces = material(0xb2aa97, 0.87)
function fabric(c) {
  const weave = canvasTexture(128, 128, (g, w, h) => {
    g.fillStyle = '#dedede'
    g.fillRect(0, 0, w, h)
    g.lineWidth = 0.85
    g.strokeStyle = '#ffffff4d'
    for (let i = 0; i < 256; i += 4) {
      g.beginPath()
      g.moveTo(i, 0)
      g.lineTo(i - 128, 128)
      g.stroke()
    }
    grain(g, w, h, 34)
  })
  weave.wrapS = weave.wrapT = T.RepeatWrapping
  weave.repeat.set(3, 3)
  return material(c, 0.94, 0, { map: weave, bumpMap: weave, bumpScale: 0.0018, side: T.DoubleSide })
}
// Cloth contours. Each row is height, width radius, depth radius, and local offsets.
function tailor(parent, m, profile, wrinkle = 0, n = 22) {
  const rows = profile.map(([y, w, d, z = 0, x = 0, k = 1], j) => {
    const line = []
    for (let i = 0; i <= n; i++) {
      const a = (i * 2 * pi) / n
      const fold =
        wrinkle *
        (0.36 * Math.sin(6 * a + j * 0.9) +
          0.53 * Math.sin(9 * a - j * 0.79) +
          0.48 * Math.sin(3 * a + 1.23 * j))
      line.push([
        x + w * Math.sin(a) * (1 + fold),
        y + wrinkle * 0.158 * Math.sin(3 * a + 1.9 * j) * k,
        z + d * Math.cos(a) * (1 + fold)
      ])
    }
    return line
  })
  const o = surface(parent, m, rows, profile[0][0] > profile.at(-1)[0])
  const normal = o.geometry.attributes.normal
  for (let i = 0; i < rows.length; i++) {
    const a = i * (n + 1),
      b = a + n
    const v = new T.Vector3()
      .fromBufferAttribute(normal, a)
      .add(new T.Vector3().fromBufferAttribute(normal, b))
      .normalize()
    normal.setXYZ(a, v.x, v.y, v.z)
    normal.setXYZ(b, v.x, v.y, v.z)
  }
  return o
}
export function head(parent) {
  const g = group(parent)
  const rand = seeded(912)
  tailor(g, skin, [
    [-0.111, 0.031, 0.034, 0.054],
    [-0.099, 0.054, 0.062, 0.032],
    [-0.068, 0.076, 0.083, 0.012],
    [-0.026, 0.091, 0.095, 0.006],
    [0.014, 0.09, 0.102, 0],
    [0.056, 0.087, 0.099, -0.003],
    [0.099, 0.072, 0.077, -0.007],
    [0.12, 0.011, 0.016, -0.009]
  ])
  for (const s of [-1, 1]) {
    oval(g, skin, 0.09 * s, -0.012, -0.012, 0.017, 0.031, 0.021)
    oval(g, darkSkin, 0.101 * s, -0.011, -0.01, 0.007, 0.018, 0.012)
    oval(g, eye, s * 0.037, 0.002, 0.091, 0.018, 0.005, 0.006)
    oval(g, hair, s * 0.035, 0.001, 0.097, 0.005, 0.005, 0.003)
    bar(g, hair, [s * 0.017, 0.016, 0.097], [s * 0.058, 0.019, 0.082], 0.004)
  }
  oval(g, skin, 0, -0.012, 0.097, 0.013, 0.028, 0.017)
  oval(g, darkSkin, 0, -0.052, 0.096, 0.025, 0.004, 0.004)
  tailor(
    g,
    hair,
    [
      [-0.086, 0.059, 0.041, -0.044],
      [-0.051, 0.08, 0.063, -0.031],
      [-0.018, 0.094, 0.078, -0.027],
      [0.023, 0.1, 0.095, -0.016],
      [0.05, 0.101, 0.114, -0.004],
      [0.098, 0.088, 0.093, -0.012],
      [0.139, 0.044, 0.051, -0.017],
      [0.141, 0.001, 0.001]
    ],
    0.025
  )
  for (let i = 0; i < 94; i++) {
    const a = rand() * pi * 2,
      v = 0.29 + 1.52 * rand(),
      r = 0.091 * Math.sin(v)
    const o = oval(
      g,
      i % 3 ? hair : strand,
      r * Math.cos(a),
      0.045 + 0.085 * Math.cos(v),
      1.14 * r * Math.sin(a) - 0.011,
      0.011 + rand() * 0.011,
      0.024 + rand() * 0.017,
      0.018,
      7
    )
    o.rotation.set(-0.37 + 0.65 * Math.sin(a), a, -0.55 * Math.cos(a) + rand() * 0.61)
  }
  batch(g)
  return g
}
export function walker(scene) {
  const root = group(scene),
    pelvis = group(root, 0, 0.922),
    chest = group(pelvis),
    torso = group(chest)
  const jacket = fabric(0x2d303a),
    rib = fabric(0x191b22),
    hood = fabric(0x707078),
    stripe = fabric(0xb9ae9f)
  const denim = fabric(0x414d60),
    seam = material(0x434044, 0.96),
    shoe = material(0x262630, 0.8)
  const bodyProfile = [
    [-0.082, 0.175, 0.132],
    [-0.049, 0.194, 0.151, -0.009],
    [-0.027, 0.192, 0.147, -0.008],
    [0.003, 0.213, 0.151, -0.011],
    [0.034, 0.215, 0.158, -0.005],
    [0.065, 0.205, 0.157],
    [0.099, 0.191, 0.144],
    [0.125, 0.201, 0.152],
    [0.182, 0.203, 0.151, 0.002],
    [0.231, 0.204, 0.147],
    [0.286, 0.219, 0.149],
    [0.334, 0.228, 0.151],
    [0.403, 0.232, 0.144],
    [0.462, 0.239, 0.123, -0.01],
    [0.498, 0.215, 0.119],
    [0.522, 0.161, 0.11],
    [0.534, 0.071, 0.085]
  ]
  tailor(torso, jacket, bodyProfile, 0.042, 32)
  tailor(
    torso,
    rib,
    [
      [-0.064, 0.19, 0.148, -0.004],
      [-0.017, 0.204, 0.155, -0.008]
    ],
    0.014
  )
  pipe(
    torso,
    ink,
    [
      [0, -0.056, 0.149],
      [0, 0.138, 0.152],
      [0, 0.348, 0.151],
      [0, 0.51, 0.112]
    ],
    0.005
  )
  for (const s of [-1, 1]) {
    pipe(
      torso,
      rib,
      [
        [s * 0.127, 0.509, -0.066],
        [s * 0.191, 0.491, -0.093],
        [s * 0.211, 0.385, -0.066],
        [s * 0.193, 0.277, -0.085]
      ],
      0.005
    )
    bar(torso, rib, [s * 0.206, 0.118, 0.043], [s * 0.123, 0.014, 0.121], 0.008)
    pipe(
      torso,
      hood,
      [
        [s * 0.064, 0.503, 0.114],
        [s * 0.075, 0.447, 0.142],
        [s * 0.064, 0.335, 0.164]
      ],
      0.0042
    )
    bar(torso, seam, [s * 0.064, 0.334, 0.164], [s * 0.064, 0.311, 0.164], 0.005)
  }
  pipe(
    torso,
    rib,
    [
      [-0.209, 0.342, -0.078],
      [-0.109, 0.317, -0.137],
      [0, 0.311, -0.154],
      [0.109, 0.317, -0.137],
      [0.209, 0.342, -0.078]
    ],
    0.004
  )
  oval(torso, skin, 0, 0.571, 0.011, 0.068, 0.107, 0.079)
  // Dropped hood, layered collar and folded edge.
  tailor(
    torso,
    hood,
    [
      [0.307, 0.028, 0.031, -0.164],
      [0.332, 0.079, 0.059, -0.157],
      [0.389, 0.135, 0.081, -0.13],
      [0.418, 0.153, 0.104, -0.098],
      [0.47, 0.166, 0.178, -0.036],
      [0.518, 0.149, 0.174, -0.029],
      [0.553, 0.116, 0.139, -0.016],
      [0.564, 0.087, 0.104, -0.008]
    ],
    0.053,
    28
  )
  for (let j = 0; j < 2; j++) {
    const y = 0.38 + j * 0.077
    pipe(
      torso,
      hood,
      [
        [-0.106, 0.544, 0.051],
        [-0.156, 0.52, -0.043],
        [-0.132, y + 0.091, -0.151],
        [-0.054, y + 0.012, -0.209],
        [0, y, -0.217],
        [0.093, y + 0.029, -0.186],
        [0.153, 0.514, -0.067],
        [0.119, 0.533, 0.048]
      ],
      0.014 + j * 0.002
    )
  }
  const face = head(chest)
  face.position.set(0, 0.679, 0.026)
  batch(torso)
  const waist = group(pelvis)
  tailor(
    waist,
    denim,
    [
      [-0.153, 0.132, 0.093],
      [-0.111, 0.182, 0.128, -0.012],
      [-0.041, 0.182, 0.129],
      [0.022, 0.171, 0.118]
    ],
    0.039
  )
  batch(waist)
  const limbs = []
  for (const s of [-1, 1]) {
    const arm = group(chest, 0.207 * s, 0.427),
      upper = group(arm),
      elbow = group(arm, s * 0.056, -0.302, -0.039)
    tailor(
      upper,
      jacket,
      [
        [0.061, 0.014, 0.033, 0, -s * 0.014],
        [0.044, 0.067, 0.082],
        [0.008, 0.08, 0.101, 0, 0.012 * s],
        [-0.042, 0.089, 0.103, -0.002, 0.021 * s],
        [-0.087, 0.089, 0.097, -0.006, 0.032 * s],
        [-0.157, 0.081, 0.093, -0.018, 0.044 * s],
        [-0.225, 0.083, 0.094, -0.033, 0.059 * s],
        [-0.253, 0.091, 0.086, -0.043, 0.061 * s],
        [-0.287, 0.073, 0.082, -0.041, 0.067 * s],
        [-0.34, 0.056, 0.06, -0.035, 0.069 * s]
      ],
      0.04
    )
    for (const dy of [0, 0.054]) {
      tailor(
        upper,
        stripe,
        [
          [-0.081 - dy, 0.092 - dy * 0.09, 0.101, -0.008 - dy * 0.24, s * (0.033 + dy * 0.2)],
          [-0.11 - dy, 0.091 - dy * 0.07, 0.101, -0.015 - dy * 0.21, s * (0.039 + dy * 0.2)]
        ],
        0.018
      )
    }
    tailor(
      elbow,
      jacket,
      [
        [0.053, 0.054, 0.067],
        [0.015, 0.082, 0.084],
        [-0.019, 0.089, 0.087],
        [-0.034, 0.074, 0.078],
        [-0.069, 0.082, 0.081],
        [-0.115, 0.071, 0.079],
        [-0.191, 0.062, 0.069],
        [-0.207, 0.069, 0.062],
        [-0.233, 0.074, 0.073],
        [-0.26, 0.056, 0.056]
      ],
      0.056
    )
    tailor(
      elbow,
      rib,
      [
        [-0.247, 0.061, 0.061],
        [-0.305, 0.047, 0.05]
      ],
      0.023
    )
    oval(elbow, skin, 0, -0.349, 0.008, 0.036, 0.067, 0.049)
    for (let j = 0; j < 4; j++)
      oval(elbow, skin, -s * 0.005, -0.395 + (j === 0 ? 0.01 : 0), -0.023 + j * 0.019, 0.017, 0.031, 0.011, 8)
    oval(elbow, skin, -s * 0.025, -0.347, 0.045, 0.02, 0.044, 0.024)
    batch(upper)
    batch(elbow)
    const leg = group(pelvis, s * 0.102, -0.019),
      thigh = group(leg),
      knee = group(leg, 0, -0.431, 0.013),
      boot = group(knee, 0, -0.372, -0.011)
    tailor(
      thigh,
      denim,
      [
        [0.041, 0.081, 0.093],
        [0.001, 0.098, 0.119],
        [-0.09, 0.106, 0.133, -0.006],
        [-0.153, 0.105, 0.119],
        [-0.194, 0.094, 0.109],
        [-0.318, 0.086, 0.093, 0.004],
        [-0.364, 0.086, 0.092, 0.008],
        [-0.389, 0.081, 0.084, 0.013],
        [-0.429, 0.088, 0.096, 0.012],
        [-0.478, 0.072, 0.078, 0.013]
      ],
      0.044
    )
    box(thigh, denim, 0, -0.127, -0.127, 0.128, 0.127, 0.013, 0.006).rotation.z = s * 0.091
    pipe(
      thigh,
      seam,
      [
        [-0.052, -0.092, -0.137],
        [-0.049, -0.161, -0.136],
        [0, -0.183, -0.136],
        [0.048, -0.161, -0.136],
        [0.051, -0.092, -0.137]
      ],
      0.0022
    )
    pipe(
      thigh,
      seam,
      [
        [s * 0.093, -0.111, -0.037],
        [s * 0.092, -0.224, -0.028],
        [s * 0.082, -0.427, -0.019]
      ],
      0.0022
    )
    tailor(
      knee,
      denim,
      [
        [0.03, 0.061, 0.064],
        [0, 0.079, 0.087],
        [-0.041, 0.083, 0.082],
        [-0.072, 0.09, 0.092, -0.017],
        [-0.116, 0.081, 0.091, -0.019],
        [-0.217, 0.073, 0.079, -0.014],
        [-0.269, 0.083, 0.087, -0.014],
        [-0.292, 0.074, 0.079],
        [-0.32, 0.08, 0.089],
        [-0.343, 0.081, 0.083],
        [-0.382, 0.071, 0.079]
      ],
      0.053
    )
    box(boot, ink, 0, -0.081, 0.051, 0.157, 0.039, 0.288, 0.019)
    box(boot, laces, 0, -0.068, 0.051, 0.16, 0.03, 0.289, 0.014)
    box(boot, shoe, 0, -0.031, 0.051, 0.151, 0.081, 0.274, 0.038)
    oval(boot, shoe, 0, 0.001, 0.031, 0.075, 0.047, 0.098)
    for (let i = 0; i < 4; i++)
      bar(
        boot,
        laces,
        [-0.041, 0.039 - i * 0.009, 0.064 + i * 0.021],
        [0.041, 0.038 - i * 0.009, 0.071 + i * 0.021],
        0.003
      )
    batch(thigh)
    batch(boot)
    limbs.push({ s, leg, knee, boot, arm, elbow })
  }
  function update(sim, dt, time) {
    const cycle = sim.stride,
      move = Math.min(1, sim.moving / 1.76),
      run = Math.max(0, sim.moving - 2) / 2.65
    pelvis.position.y =
      0.922 + Math.sin(time * 2.7) * 0.003 + move * (Math.cos(2 * cycle) * 0.023 - 0.019) + run * 0.017
    chest.rotation.x = 0.021 + run * 0.174
    chest.rotation.y = -Math.sin(cycle) * move * 0.135
    face.rotation.y = 0.071 * Math.sin(time * 0.94) - chest.rotation.y * 0.64
    face.rotation.x = 0.041 + 0.025 * Math.sin(time * 1.5)
    for (const { s, leg, knee, boot, arm, elbow } of limbs) {
      const swing = Math.sin(cycle) * s * move,
        flex = Math.max(0, s * Math.cos(cycle)) * move
      leg.rotation.x = -0.063 - swing * (0.46 + 0.33 * run) - flex * (0.226 + 0.26 * run)
      knee.rotation.x = 0.119 + flex * (0.59 + 0.659 * run)
      boot.rotation.x = -leg.rotation.x - knee.rotation.x + flex * 0.446
      arm.rotation.z = -s * 0.065
      arm.rotation.x = 0.117 + swing * (0.411 + 0.34 * run) + run * 0.233
      elbow.rotation.x = -0.317 - run * 0.89 - 0.157 * swing
    }
  }
  return { root, update }
}
