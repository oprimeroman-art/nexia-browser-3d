import { bay, units, limits, props, roads } from '../game/layout.js'

const $ = (q) => document.querySelector(q)
const key = (k) => '<kbd>' + k + '</kbd>'
const sym = (p) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'
const icon = (d) => sym('<path d="' + d + '"/>')
const icons = [
  sym(
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.6"/><path d="M12 6.4V12l-4.9 2.5M12 12l4.9 2.5"/>'
  ),
  icon('M2 5h20l-3 4H5L2 5Zm5 4-2 8m12-8 2 8M3 18h18'),
  icon('M3 17 10 5h4L7 17H3Zm8 0 7-12h3l-7 12z'),
  icon('m13 7 5-5 4 4-5 5m1 3L10 6l-2 2 1.5 1.5L3 16v5h5l6.5-6.5L16 16l2-2Z')
]
const rows = [
  ['Диски', 'Штатные', '5 спиц', 'Паутинка'],
  ['Спойлер', 'Нет', 'Лип', 'Спорт'],
  ['Винил', 'Нет', 'Линии', 'Штрихи'],
  ['Акценты', 'Сталь', 'Бордовый', 'Синий', 'Бронза']
]
const colors = ['#bec5ce', '#b53c34', '#5282be', '#ce914a']
const shortcuts = [
  ['W A S D', 'Ходьба или управление машиной'],
  ['Shift', 'Бег'],
  ['Мышь', 'Зажми и тяни для обзора'],
  ['← ↑ ↓ →', 'Поворот камеры'],
  ['Колесо', 'Расстояние до камеры'],
  ['E', 'Сесть или выйти после остановки'],
  ['T', 'Тюнинг в боксе'],
  ['S', 'Тормоз, затем задний ход'],
  ['Пробел', 'Ручник'],
  ['R', 'Вернуться с машиной в бокс'],
  ['H', 'Скрыть интерфейс'],
  ['M / F', 'Звук / полный экран'],
  ['F1', 'Управление и пауза']
]
function createMap() {
  const c = $('#map canvas').getContext('2d')
  const map = document.createElement('canvas')
  map.width = map.height = 860
  const m = map.getContext('2d')
  m.translate(430, 430)
  m.scale(6, 6)
  function block(x, z, w, d, tone) {
    m.fillStyle = tone
    m.fillRect(x - w / 2, z - d / 2, w, d)
  }
  block(0, 0, 2 * limits.x, 2 * limits.z, '#32383e')
  for (const z of roads.z) block(0, z, 114, 11, '#484e53')
  for (const x of roads.x) block(x, 0, 13, 130, '#484e53')
  for (const { x, z, w, d } of units) {
    block(x, z, w + 0.59, d + 0.59, '#686d72')
    block(x, z, w, d, '#181e24')
  }
  for (const [k, x, z, w, d] of props) if (k === 'crate' || k === 'skip') block(x, z, w, d, '#20272d')
  block(0, 0.7, 11, 14.2, '#262424')
  for (const s of [-1, 1]) {
    block(5.5 * s, 0.7, 0.62, 14.2, '#e4bc59')
    for (const z of [bay.back, bay.front]) block(s * 4.4, z, 2.4, 0.62, '#e4bc59')
  }
  function mark(x, z, rot, fill) {
    c.save()
    c.translate(x, z)
    c.rotate(rot)
    c.beginPath()
    c.moveTo(0, -18)
    c.lineTo(12, 13)
    c.lineTo(0, 8)
    c.lineTo(-12, 13)
    c.closePath()
    c.lineWidth = 4
    c.strokeStyle = '#171715'
    c.stroke()
    c.fillStyle = fill
    c.fill()
    c.restore()
  }
  return (sim) => {
    const foot = sim.mode === 'walk',
      car = sim.body.translation()
    const center = foot ? sim.ped.translation() : car
    const scale = foot ? 5.15 : 2.81
    c.fillStyle = '#14191f'
    c.fillRect(0, 0, 360, 360)
    c.save()
    c.translate(180, 180)
    c.rotate(sim.view)
    c.drawImage(
      map,
      -(430 / 6 + center.x) * scale,
      -(430 / 6 + center.z) * scale,
      (860 / 6) * scale,
      (860 / 6) * scale
    )
    if (foot) {
      c.save()
      c.translate((car.x - center.x) * scale, (car.z - center.z) * scale)
      c.rotate(-sim.driveYaw)
      c.fillStyle = '#fff'
      c.fillRect(-6, -11, 12, 22)
      c.fillStyle = '#0f1117'
      c.fillRect(-4, 1, 8, 4)
      c.restore()
    }
    const distance = Math.hypot(center.x, center.z)
    if (distance * scale > 50) {
      const size = Math.min(scale, 132 / distance)
      c.save()
      c.translate(-center.x * size, -center.z * size)
      c.rotate(-sim.view)
      c.strokeStyle = '#ffcb49'
      c.lineWidth = 4
      c.beginPath()
      c.moveTo(-14, -3)
      c.lineTo(0, -14)
      c.lineTo(14, -3)
      c.lineTo(14, 11)
      c.lineTo(-14, 11)
      c.closePath()
      c.stroke()
      c.fillStyle = '#ffcb49'
      c.fillRect(-7, -4, 14, 14)
      c.restore()
    }
    c.save()
    c.translate(0, -155)
    c.rotate(-sim.view)
    c.font = '900 22px Arial'
    c.fillStyle = 'white'
    c.textAlign = 'center'
    c.fillText('С', 0, 8)
    c.restore()
    c.restore()
    mark(180, 180, foot ? 0 : sim.view - sim.driveYaw + Math.PI, '#ffcc42')
  }
}
function createDial() {
  const svg = $('#gauge')
  const xy = (a, r) => [90 + Math.cos(a) * r, 90 + Math.sin(a) * r].join(',')
  const angle = (i) => Math.PI * (0.73 + (i / 60) * 1.54)
  const arc = 'M' + xy(angle(0), 84) + ' A84 84 0 1 1 ' + xy(angle(60), 84)
  let marks = ''
  for (let i = 0; i <= 60; i++) {
    const color = i > 50 ? '#f75b3b' : i % 5 === 0 ? '#fff' : '#ffffff65'
    marks +=
      '<path stroke="' +
      color +
      '" stroke-width="' +
      (i % 5 === 0 ? 1.9 : 0.82) +
      '" d="M' +
      xy(angle(i), 78) +
      ' L' +
      xy(angle(i), i % 5 === 0 ? 68 : 74) +
      '"/>'
  }
  svg.innerHTML =
    marks +
    '<path stroke="#ffffff40" stroke-width="3" d="' +
    arc +
    '"/><path id="needle" pathLength="120" stroke="#ffca37" stroke-width="4" d="' +
    arc +
    '"/>'
}
export function hud(sim, actions) {
  const buttons = $('#buttons'),
    map = createMap()
  createDial()
  for (const id of ['sound', 'full', 'save', 'cancel'])
    $('#' + id).onclick = () => {
      actions[id]()
      document.activeElement?.blur()
    }
  for (const id of ['help', 'close', 'resume']) $('#' + id).onclick = actions.guide
  $('#keys').innerHTML = shortcuts
    .map(([k, label]) => '<div>' + key(k) + '<span>' + label + '</span></div>')
    .join('')
  $('#options').innerHTML = rows
    .map(
      ([name, ...opts], i) =>
        '<div class="part"><h3>' +
        icons[i] +
        name +
        '</h3><div>' +
        opts
          .map(
            (name, j) =>
              '<button data-row="' +
              i +
              '" data-id="' +
              j +
              '" title="' +
              name +
              '" aria-label="' +
              name +
              '">' +
              (i === 3 ? '<i style="background:' + colors[j] + '"></i>' : name) +
              '</button>'
          )
          .join('') +
        '</div></div>'
    )
    .join('')
  const parts = [...document.querySelectorAll('#options button')]
  for (const b of parts)
    b.onclick = () => {
      actions.change(+b.dataset.row, +b.dataset.id)
      b.blur()
    }
  let timer = 0,
    mode,
    tip,
    lastEnabled,
    place
  function sound(on) {
    if (lastEnabled === on) return
    lastEnabled = on
    $('#sound').innerHTML = icon(
      'M4 9h4l5-4v14l-5-4H4z' + (on ? 'M16 8q4 4 0 8m2-11q7 7 0 14' : 'M16 9l6 6m0-6-6 6')
    )
    $('#sound').setAttribute('aria-pressed', String(on))
  }
  sound(false)
  const hint = (code, word, highlight = false) =>
    '<div class="' + (highlight ? 'active' : '') + '">' + key(code) + '<span>' + word + '</span></div>'
  return {
    sound,
    toast(s) {
      $('#toast').textContent = s
      clearTimeout(timer)
      timer = setTimeout(() => ($('#toast').textContent = ''), 1700)
    },
    tune(values) {
      for (const b of parts) {
        const selected = values[+b.dataset.row] === +b.dataset.id
        b.classList.toggle('chosen', selected)
        b.setAttribute('aria-pressed', String(selected))
      }
    },
    tick() {
      if (mode !== sim.mode) {
        mode = sim.mode
        $('#hud').className = mode
      }
      if (mode === 'tune') return
      map(sim)
      const p = mode === 'drive' ? sim.body.translation() : sim.ped.translation()
      const label =
        Math.abs(p.x) < 5.5 && p.z > bay.back && p.z < bay.front
          ? 'БОКС 07'
          : Math.abs(p.x) > 40 || Math.abs(p.z) > 46
            ? 'ОБЪЕЗДНАЯ'
            : p.z > 24
              ? 'АВТОБАЗА'
              : p.z < -20
                ? 'СКЛАДЫ'
                : 'ВНУТРЕННИЙ ДВОР'
      if (label !== place) {
        $('#location').innerHTML = 'ГСК «СЕВЕР» <span>/</span> ' + label
        place = label
      }
      let line = ''
      if (mode === 'drive') {
        const speed = Math.round(Math.abs(sim.velocity) * 3.6)
        $('#speed').textContent = speed
        $('#gear').textContent =
          sim.velocity < -0.22 ? 'R' : speed === 0 ? 'N' : Math.min(5, 1 + Math.floor(speed / 23))
        $('#needle').setAttribute('stroke-dasharray', Math.max(1, speed) + ' 120')
        if (speed <= 3) line = hint('W A S D', 'Ехать', true) + hint('E', 'Выйти')
        else if (speed < 15) line = hint('S', 'Тормоз') + hint('Пробел', 'Ручник')
      } else {
        line = sim.near ? hint('E', 'Сесть за руль', true) : hint('W A S D', 'Идти', true)
        if (!sim.near && !sim.canTune) line += hint('Shift', 'Бег')
        if (!sim.near && sim.canTune) line += hint('ЛКМ', 'Обзор')
      }
      if (sim.canTune) line += hint('T', 'Тюнинг')
      if (line !== tip) {
        buttons.innerHTML = line
        tip = line
      }
    }
  }
}
