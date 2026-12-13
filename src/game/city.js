import * as T from 'three'
import {
  group,
  batch,
  box,
  cyl,
  pipe,
  bar,
  seeded,
  board,
  canvasTexture,
  material,
  unlit,
  pi,
  mesh
} from './parts.js'
import { units, props, posts } from './layout.js'
import { plaster, glow, sign, grain, hazard } from './textures.js'

function apartments(seed) {
  const rand = seeded(seed)
  const map = canvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#242937'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 10; j++) {
        const x = (i * w) / 12,
          y = (j * h) / 10
        c.fillStyle = rand() < 0.52 ? '#292e37' : '#252a34'
        c.fillRect(x + 1, y + 1, w / 12 - 2, h / 10 - 2)
        const balcony = i % 4 === 0
        if (balcony) {
          c.fillStyle = '#121721'
          c.fillRect(x + 3, y + 11, 80, 89)
        }
        const on = rand() < 0.245
        const light = ['#fdcf97', '#b2cad6', '#eab280', '#e29954', '#775844'][Math.floor(rand() * 5)]
        c.fillStyle = on ? light : '#0d1523'
        if (on) {
          c.shadowColor = light
          c.shadowBlur = 14
        }
        c.fillRect(x + 19, y + 26, 45, 43)
        c.shadowBlur = 0
        c.fillStyle = '#121926aa'
        c.fillRect(x + 37, y + 26, 3, 44)
        c.fillRect(x + 19, y + 32, 45, 3)
        if (rand() < 0.4) c.fillRect(x + 19, y + 26, 14, 43)
        c.fillStyle = '#38404a'
        c.fillRect(x + 16, y + 69, 51, 3)
        if (balcony) {
          c.fillStyle = '#2d343d'
          c.fillRect(x + 6, y + 59, 74, 32)
          c.fillStyle = '#131b28'
          c.fillRect(x + 4, y + 59, 77, 2)
        }
      }
    grain(c, w, h, 7)
  })
  return new T.MeshBasicMaterial({ map })
}
export function city(scene) {
  const g = group(scene),
    rand = seeded(700)
  const steel = material(0x505664, 0.66, 0.42),
    rust = material(0x6a4833, 0.72, 0.28)
  const black = material(0x171b23),
    concrete = material(0x888a88),
    white = material(0xb7b6ac)
  const door = plaster('steel', 3),
    plaster1 = plaster('slab', 3),
    bricks = plaster('brick', 3)
  const warm = unlit(0xffc48a, 4.7),
    ice = unlit(0xa6d7ff, 5.3),
    blue = material(0x2d4556, 0.62, 0.27),
    yellow = hazard()
  const strips = [material(0x813a26), material(0x274358), material(0x46534a)]
  const signs = ['ЗАПЧАСТИ', 'АВТОБАЗА № 4', 'СКЛАД № 2', 'ШИНОМОНТАЖ', 'АВТОМОЙКА', 'ПРИЁМ МЕТАЛЛА']
  const chevrons = canvasTexture(512, 104, (c, w, h) => {
    c.fillStyle = '#ced0c5'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#992b24'
    for (let i = 0; i < 8; i++) {
      const left = i < 4
      c.save()
      c.translate(i * 64 + (left ? 0 : 64), 0)
      c.scale(left ? 1 : -1, 1)
      c.beginPath()
      c.moveTo(32, 0)
      c.lineTo(64, 0)
      c.lineTo(32, 52)
      c.lineTo(64, 104)
      c.lineTo(32, 104)
      c.lineTo(0, 52)
      c.fill()
      c.restore()
    }
    grain(c, w, h, 34)
  })
  const directions = material(0xffffff, 0.5, 0.21, {
    map: chevrons,
    emissiveMap: chevrons,
    emissive: 0xffffff,
    emissiveIntensity: 0.23
  })
  const beams = group(scene)
  const lightcone = (color) =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.FrontSide,
      uniforms: { tint: { value: new T.Color(color) } },
      vertexShader: `varying vec3 n,v;varying float fall;
       void main(){vec4 pos=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-pos.xyz;
        fall=uv.y;gl_Position=projectionMatrix*pos;}`,
      fragmentShader: `uniform vec3 tint; varying vec3 n,v;varying float fall;
       void main(){float fade=pow(abs(dot(normalize(n),normalize(v))),2.1)*pow(fall,2.4);
         gl_FragColor=vec4(tint,fade*.146);}`
    })
  const amberFog = lightcone(0xffb069),
    iceFog = lightcone(0x9ecfff)
  const shaft = new T.CylinderGeometry(0.122, 3.8, 7.56, 16, 1, true)
  const officeWindows = [unlit(0x192331), unlit(0x293d54), unlit(0xe4b682, 1.15), unlit(0x84a4b7)]
  for (const [id, { x, z, w, d, h, type }] of units.entries()) {
    const house = group(g, x, 0, z)
    box(house, type === 'mill' ? bricks : plaster1, 0, h / 2, 0, w, h, d)
    box(house, steel, 0, h + 0.108, 0, w + 0.57, 0.271, d + 0.58)
    box(house, black, 0, 0.286, 0, w + 0.14, 0.572, d + 0.14)
    box(house, concrete, 0, 0.074, 0, w + 2.32, 0.154, d + 2.16)
    for (let i = 0; i < 5; i++) {
      const a = (rand() - 0.5) * (w - 3),
        b = (rand() - 0.5) * (d - 3)
      cyl(house, rust, a, h + 0.847, b, 0.34, 1.66)
      cyl(house, steel, a, h + 1.692, b, 0.412, 0.18)
    }
    for (let i = 0; i < 4; i++) {
      const face = group(house)
      face.rotation.y = (i * pi) / 2
      const width = i % 2 ? d : w,
        along = (i % 2 ? w : d) / 2
      const n = Math.floor(width / 5.3)
      box(face, steel, 0, 4.398, along + 0.102, width, 0.157, 0.264)
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.5 - n / 2) * width) / n
        const shutter = i % 2 === 0 || j % 2 === 0
        if (shutter) {
          box(face, black, a, 2.033, along + 0.034, 4.332, 3.892, 0.187)
          box(face, door, a, 2.028, along + 0.132, 4.026, 3.754, 0.103)
          for (let k = 0; k < 8; k++)
            box(face, steel, a, 0.354 + 0.439 * k, along + 0.201, 4.067, 0.041, 0.045)
          if (type === 'shops') {
            box(face, blue, a, 2.28, along + 0.211, 3.452, 0.726, 0.052)
            for (let k = 0; k <= 4; k++)
              box(face, steel, a - 1.72 + k * 0.86, 2.28, along + 0.27, 0.064, 0.781, 0.092)
          }
          box(face, steel, a, 4.053, along + 0.24, 4.824, 0.154, 0.768)
          box(face, (id + j) % 3 ? warm : ice, a, 3.951, along + 0.534, 1.288, 0.097, 0.128)
          if (i % 2 === 0) {
            const sx = i === 0 ? 1 : -1
            glow(
              scene,
              x + a * sx,
              3.93,
              z + (along + 0.69) * sx,
              (id + j) % 3 ? 0xffaf63 : 0x91cfff,
              4.78,
              2.83,
              0.41
            )
          }
          board(face, yellow, a - 2.214, 1.121, along + 0.21, 0.216, 1.987)
        } else {
          box(face, strips[id % 3], a, 1.387, along + 0.064, 1.45, 2.553, 0.121)
          box(face, concrete, a + 0.467, 1.284, along + 0.142, 0.065, 0.187, 0.055)
          box(face, steel, a, 2.85, along + 0.32, 2.11, 0.139, 0.964)
          box(face, warm, a, 2.711, along + 0.67, 0.456, 0.144, 0.158)
        }
        const col = a + width / n / 2 - 0.138
        box(face, steel, col, h / 2, along + 0.106, 0.193, h, 0.236)
        for (let l = 0; l < (type === 'mill' ? 2 : 1); l++) {
          const y = type === 'mill' ? 6.076 + l * 3.144 : 5.368
          const tall = type === 'mill' ? 2.07 : 1.04
          box(face, black, a, y, along + 0.057, 4.34, tall + 0.18, 0.148)
          for (let k = 0; k < 6; k++) {
            const bright = rand() < 0.157
            const m = bright ? officeWindows[rand() < 0.7 ? 2 : 3] : officeWindows[rand() < 0.68 ? 0 : 1]
            box(face, m, a - 1.768 + 0.706 * k, y, along + 0.157, 0.667, tall, 0.042)
          }
          box(face, steel, a, y + 0.111, along + 0.204, 4.39, 0.06, 0.073)
        }
      }
      if (i === 0 || i === 2) {
        board(
          face,
          sign(signs[id], id % 2 ? '#702921' : '#263a4e', '#f3dfb2', '', 0.46),
          -0.42 * width + 4,
          h - 0.43,
          along + 0.31,
          7.728,
          1.39
        )
      }
    }
  }
  for (const [i, p] of posts.entries()) {
    const { x, z, side } = p,
      light = i % 3 === 0 ? warm : ice
    cyl(g, steel, x, 3.72, z, 0.116, 7.44, 10, 'y', 0.07)
    cyl(g, concrete, x, 0.426, z, 0.238, 0.859, 10, 'y', 0.154)
    bar(g, steel, [x, 7.34, z], [x + side * 2.33, 7.892, z], 0.081)
    bar(g, steel, [x, 6.99, z], [x + side * 1.72, 7.74, z], 0.043)
    box(g, steel, x + side * 2.33, 7.892, z, 1.12, 0.19, 0.477)
    box(g, light, x + side * 2.33, 7.777, z, 0.974, 0.083, 0.382)
    glow(scene, x + side * 2.33, 7.602, z, light === warm ? 0xffbb79 : 0x96ceff, 7.12, 6.48, 0.69)
    mesh(beams, shaft, light === warm ? amberFog : iceFog, x + side * 2.33, 3.93, z)
    const prev = posts[i - 1]
    if (prev?.x === x) {
      for (const h of [6.79, 7.123])
        pipe(
          g,
          black,
          [
            [x, h, prev.z],
            [x, h - 1.08, (prev.z + z) / 2],
            [x, h, z]
          ],
          0.023,
          false,
          12,
          4
        )
    }
  }
  for (const [i, [type, x, z, w, d]] of props.entries()) {
    if (!['crate', 'skip'].includes(type)) continue
    const unit = group(g, x, 0, z),
      m = strips[i % 3]
    if (w < d) unit.rotation.y = pi / 2
    const length = Math.max(w, d),
      width = Math.min(w, d)
    if (type === 'crate') {
      box(unit, m, 0, 1.291, 0, length, 2.581, width)
      for (let j = 0; j < length - 0.2; j += 0.31)
        box(unit, m, j - length / 2 + 0.19, 1.27, 0, 0.12, 2.458, width + 0.11)
      for (const y of [0.12, 2.519]) box(unit, steel, 0, y, 0, length + 0.13, 0.164, width + 0.17)
      for (const s of [-1, 1])
        for (const q of [-1, 1]) {
          box(unit, rust, (s * length) / 2, 1.31, width * 0.449 * q, 0.112, 2.615, 0.127)
          box(unit, steel, s * (length / 2 + 0.053), 1.31, width * 0.269 * q, 0.061, 2.442, 0.063)
        }
      box(unit, white, length * 0.34, 1.72, 0, 0.517, 0.29, width + 0.119)
    } else {
      box(unit, m, 0, 0.859, 0, length, 1.332, width)
      for (const y of [0.347, 1.451]) box(unit, black, 0, y, 0, length + 0.12, 0.092, width + 0.099)
      box(unit, black, 0, 1.536, 0, length - 0.137, 0.053, width - 0.169)
      for (const s of [-1, 1])
        for (const q of [-1, 1])
          cyl(unit, black, s * length * 0.38, 0.156, q * width * 0.38, 0.147, 0.124, 8, 'z')
    }
  }
  // Prefabricated concrete boundary and overhead heating mains.
  const gate = plaster('steel')
  for (let i = 0; i < 4; i++) {
    const wall = group(g)
    wall.rotation.y = (i * pi) / 2
    const w = i % 2 ? 130 : 114,
      z = i % 2 ? 57 : 65
    for (const x of i % 2 ? [-53, -19, 16, 53] : [-46, 0, 46]) {
      board(wall, directions, x, 1.694, z - 0.12, 6.245, 1.121, pi)
      for (const s of [-1, 1]) {
        box(wall, black, x + s * 3.011, 1.388, z - 0.056, 0.151, 2.776, 0.183)
        box(wall, warm, x + s * 3.011, 2.844, z - 0.091, 0.243, 0.131, 0.239)
      }
    }
    box(wall, steel, 0, 1.632, z + 0.219, w, 3.266, 0.38)
    const n = Math.ceil(w / 4)
    for (let j = 0; j < n; j++) {
      const x = -w / 2 + ((j + 0.5) * w) / n
      box(wall, j % 4 ? gate : plaster1, x, 1.65, z, w / n - 0.07, 3.24, 0.098)
      box(wall, concrete, x - w / n / 2, 1.712, z, 0.135, 3.45, 0.296)
    }
    for (let j = 0; j < 2; j++) cyl(wall, rust, 0, 3.912 + j * 0.554, z + 0.753, 0.196, w, 12, 'x')
    for (let j = -w / 2; j <= w / 2; j += 6.5) box(wall, steel, j, 2.325, z + 0.741, 0.203, 4.66, 0.606)
  }
  for (const z of [-42, 42]) {
    for (const s of [-1, 1]) box(g, steel, s * 9, 3.186, z, 0.356, 6.327, 0.53)
    for (const dz of [-0.32, 0.32]) cyl(g, rust, 0, 6.02, z + dz, 0.236, 22, 12, 'x')
    for (let x = -10; x < 11; x += 2) cyl(g, steel, x, 6.02, z, 0.06, 1.27, 8, 'z')
  }
  const towers = [apartments(112), apartments(6543), apartments(234)]
  const skyline = group(scene)
  for (let j = 0; j < 4; j++) {
    const block = group(skyline)
    block.rotation.y = (pi * j) / 2
    for (let k = -3; k <= 3; k++) {
      const x = k * 34 + (rand() - 0.5) * 8,
        z = 102 + rand() * 19,
        h = 14 + rand() * 20,
        w = 24 + rand() * 13
      box(block, towers[(k + 3 + j) % 3], x, h / 2, z, w, h, 16)
      box(block, black, x, h + 0.13, z, w + 0.59, 0.39, 16.5)
      for (let n = 0; n < 6; n++) {
        const u = x + w * (rand() - 0.5) * 0.8
        if (n % 2) box(block, steel, u, h + 0.81, z, 3.089, 1.84, 3.127)
        else {
          cyl(block, black, u, h + 1.897, z, 0.063, 4.1, 6)
          box(block, black, u, h + 3.46, z, 1.253, 0.041, 0.049)
        }
      }
    }
  }
  for (const x of [-43, 28])
    for (const z of [-78, 86]) {
      cyl(skyline, rust, x, 21, z, 2.11, 42, 18, 'y', 1.483)
      for (const y of [26, 32, 38])
        cyl(skyline, white, x, y, z, 2.135 - y * 0.013, 2.94, 18, 'y', 2.101 - y * 0.013)
      box(skyline, unlit(0xfa3b28, 2), x, 42.189, z, 0.34, 0.34, 0.34)
    }
  // Road drains, kerb paint, utility poles and service plates.
  for (const z of [-46, -31, 0, 31, 45])
    for (const x of [-39.813, 39.813, -6.046, 6.046]) {
      box(g, black, x, 0.009, z, 0.462, 0.015, 0.833)
      for (let k = 0; k < 8; k++) box(g, steel, x, 0.018, z - 0.363 + k * 0.1, 0.427, 0.013, 0.043)
    }
  for (const { x, z, w, d } of units) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < w + 1; j += 2.2) {
        box(
          g,
          j % 3 < 1.6 ? black : concrete,
          x - w / 2 + j,
          0.093,
          z + s * (d / 2 + 1.05),
          1.914,
          0.143,
          0.163
        )
      }
      const main = x + s * (w / 2 + 0.24)
      for (const h of [3.649, 3.926]) cyl(g, rust, main, h, z, 0.064, d + 0.467, 9, 'z')
      for (let j = 0; j < d; j += 3.39) {
        cyl(g, steel, main, 3.713, z - d / 2 + j, 0.073, 0.624, 8)
      }
    }
  }
  batch(beams, false)
  batch(skyline, false)
  batch(g, false)
}
