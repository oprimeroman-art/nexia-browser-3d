import * as T from 'three'
import { canvasTexture, material, seeded } from './parts.js'

// Four continuous noise bands packed into one repeating linear map.
export function noiseMap(size = 512) {
  const rand = seeded(71771)
  const data = new Uint8Array(size * size * 4)
  for (const [ch, period] of [5, 17, 68, size].entries()) {
    const grid = Float32Array.from({ length: period * period }, rand)
    const get = (x, y) => grid[(x % period) + (y % period) * period]
    const smooth = (x) => x * x * (3 - 2 * x)
    for (let i = 0; i < size * size; i++) {
      const u = ((i % size) * period) / size,
        v = (((i / size) | 0) * period) / size
      const x = u | 0,
        y = v | 0,
        fx = smooth(u - x),
        fy = smooth(v - y)
      const a = get(x, y) * (1 - fx) + get(x + 1, y) * fx
      const b = get(x, y + 1) * (1 - fx) + get(x + 1, y + 1) * fx
      data[4 * i + ch] = Math.floor((a * (1 - fy) + b * fy) * 255)
    }
  }
  const map = new T.DataTexture(data, size, size, T.RGBAFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipMapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
export function grain(c, w, h, amount = 20, seed = 156) {
  const rand = seeded(seed)
  const image = c.getImageData(0, 0, w, h)
  for (let i = 0; i < image.data.length; i += 4) {
    const d = amount * (rand() + rand() - 1)
    for (let k = 0; k < 3; k++) image.data[i + k] += d
  }
  c.putImageData(image, 0, 0)
}
export function plaster(type = 'garage', repeat = 1) {
  const garage = type === 'garage',
    brick = type === 'brick',
    metal = type === 'steel'
  const map = canvasTexture(1024, 1024, (c, w, h) => {
    const rand = seeded(417)
    c.fillStyle = garage ? '#a69882' : brick ? '#795345' : metal ? '#757877' : '#838080'
    c.fillRect(0, 0, w, h)
    if (garage) {
      c.fillStyle = '#504d43'
      c.fillRect(0, 645, w, h)
      c.fillStyle = '#805338'
      c.fillRect(0, 618, w, 21)
      c.fillStyle = '#343233'
      c.fillRect(0, 955, w, 69)
    }
    if (brick)
      for (let y = 0; y < 40; y++)
        for (let x = -1; x < 18; x++) {
          const u = x * 60 + (y % 2) * 30,
            v = y * 25.6
          c.fillStyle = 'rgba(20,18,16,' + rand() * 0.32 + ')'
          c.fillRect(u, v, 60, 26)
          c.fillStyle = 'rgba(227,204,181,.24)'
          c.fillRect(u, v, 60, 2.1)
          c.fillRect(u, v, 1.9, 25.6)
        }
    if (metal)
      for (let x = 0; x < w; x += 32) {
        c.fillStyle = '#505053'
        c.fillRect(x, 0, 12, h)
        c.fillStyle = '#aea9a2'
        c.fillRect(x + 12, 0, 2, h)
        c.fillStyle = '#424447'
        c.fillRect(x + 30, 0, 2, h)
      }
    for (let i = 0; i < 2100; i++) {
      const x = rand() * w,
        y = rand() * h,
        r = rand() ** 3 * 125 + 3
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, rand() < 0.79 ? 'rgba(26,21,17,.096)' : 'rgba(255,230,200,.135)')
      g.addColorStop(1, 'rgba(28,16,14,0)')
      c.fillStyle = g
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let j = 0; j < 485; j++) {
      const x = rand() * w,
        y = j % 3 ? rand() * 80 : rand() * h
      const h1 = rand() ** 3 * 600 + 25
      const g = c.createLinearGradient(x, y, x, y + h1)
      g.addColorStop(0, 'rgba(36,25,15,.24)')
      g.addColorStop(1, '#29170c00')
      c.fillStyle = g
      c.fillRect(x, y, rand() ** 5 * 28 + 1, h1)
    }
    for (let i = 0; i < 24; i++) {
      let x = rand() * w,
        y = rand() * h
      c.strokeStyle = 'rgba(20,14,12,.43)'
      c.lineWidth = rand() + 0.41
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 32; j++) {
        x += rand() * 14 - 6
        y += rand() * 10 - 1
        c.lineTo(x, y)
      }
      c.stroke()
    }
    const shade = c.createLinearGradient(0, 0, 0, h)
    for (const [y, v] of [
      [0, 0.61],
      [0.14, 0.08],
      [0.5, 0],
      [0.8, 0.07],
      [1, 0.71]
    ]) {
      shade.addColorStop(y, 'rgba(14,10,9,' + v + ')')
    }
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
    grain(c, w, h, 38)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.x = repeat
  return material(0xffffff, 0.91, 0.02, { map, bumpMap: map, bumpScale: 0.053 })
}

export function hazard() {
  const map = canvasTexture(128, 768, (c, w, h) => {
    c.fillStyle = '#282728'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#deb050'
    for (let i = -1; i < 6; i++) {
      c.beginPath()
      c.moveTo(0, i * 154 + 100)
      c.lineTo(w, i * 154)
      c.lineTo(w, i * 154 + 77)
      c.lineTo(0, i * 154 + 177)
      c.fill()
    }
    const rand = seeded(14)
    for (let i = 0; i < 3000; i++) {
      c.fillStyle = rand() < 0.7 ? '#24181488' : '#a0988055'
      c.fillRect(rand() * w, rand() * h, rand() * 4, rand() * 6)
    }
    grain(c, w, h, 44)
  })
  return material(0xffffff, 0.68, 0.13, { map })
}

export function sign(text, bg = '#302d29', ink = '#eae0cb', small = '', glow = 0.06) {
  const w = text.length > 5 ? 768 : 384,
    h = 256
  const map = canvasTexture(w, h, (c, w, h) => {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
    c.lineWidth = 5
    c.strokeStyle = ink
    c.strokeRect(9, 9, w - 18, h - 18)
    c.textAlign = 'center'
    c.fillStyle = ink
    c.font = '900 ' + (small ? 147 : 199) + 'px Arial'
    c.fillText(text, w / 2, small ? 157 : 197, w - 66)
    if (small) {
      c.font = 'bold 43px Arial'
      c.fillText(small, w / 2, 219, w - 52)
    }
    grain(c, w, h, 27)
  })
  return material(0xffffff, 0.61, 0.09, {
    map,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: glow
  })
}

export function flareMap() {
  return canvasTexture(192, 192, (c) => {
    const g = c.createRadialGradient(96, 96, 0, 96, 96, 96)
    for (const [p, a] of [
      [0, 1],
      [0.05, 0.82],
      [0.14, 0.36],
      [0.35, 0.105],
      [0.65, 0.03],
      [1, 0]
    ])
      g.addColorStop(p, 'rgba(255,255,255,' + a + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 192, 192)
  })
}
let spriteTex
export function glow(parent, x, y, z, color, w, h, opacity = 0.4) {
  spriteTex ??= flareMap()
  const mat = new T.SpriteMaterial({
    map: spriteTex,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: T.AdditiveBlending
  })
  const o = new T.Sprite(mat)
  o.position.set(x, y, z)
  o.scale.set(w, h, 1)
  parent.add(o)
  return o
}
