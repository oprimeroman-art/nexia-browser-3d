// N150 shell. Coordinates are in metres, nose at +Z, tyre centres at y=.291.
// Loft the pressed panels between cross sections, leaving real wheel openings.
import {writeFile} from 'node:fs/promises'
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {group,material,surface} from '../src/game/parts.js'

const car=new T.Scene()
car.name='Nexia_N150'
function finish(name,c,r,m,extra){
  const mat=material(c,r,m,{side:T.DoubleSide,...extra})
  mat.name=name
  return mat
}
const paint=finish('Obsidian',0x101217,.205,.48)
const glass=finish('Smoked_glass',0x213342,.093,.26,{transparent:true,opacity:.43,depthWrite:false})
const rubber=finish('Trim',0x0d1016,.57,.07)
const wheelWell=finish('Liners',0x09090c,.94,.0)
const profile=[
  // z, half width, hood / belt height, bottom, crown
  [-2.156,.681,.872,.282,.024],[-2.139,.735,.903,.265,.025],
  [-2.066,.775,.921,.236,.028],[-1.85,.803,.92,.212,.031],
  [-1.52,.818,.914,.196,.035],[-1.2,.821,.9,.188,.045],
  [-.96,.821,.89,.181,.036],[-.65,.819,.882,.178,.028],
  [.2,.819,.866,.178,.026],[.72,.821,.848,.178,.038],
  [.93,.823,.845,.183,.042],[1.28,.826,.83,.19,.04],
  [1.65,.819,.804,.19,.036],[1.888,.799,.78,.197,.036],
  [2.002,.77,.764,.199,.037],[2.078,.733,.748,.209,.037],
  [2.118,.674,.722,.218,.048],[2.129,.56,.707,.224,.051]
]
function sample(z){
  const i=profile.findIndex(p=>p[0]>=z)
  if(i<=0)return profile[i===0?0:profile.length-1]
  const a=profile[i-1],b=profile[i]
  return a.map((v,k)=>T.MathUtils.lerp(v,b[k],(z-a[0])/(b[0]-a[0])))
}
const sections=profile.map(p=>p[0])
const edges=[]
for(const axle of [-1.21,1.31]){
  const edge=[]
  for(let i=0;i<=26;i++){
    const angle=Math.PI*i/26
    const z=axle-.345*Math.cos(angle)
    edge.push(z)
    sections.push(z)
  }
  edges.push(edge)
  sections.push(axle-.352,axle+.352,axle-.38,axle+.38)
}
function side(z){
  let [,w,y,b,h]=sample(z)
  const axle=z<0?-1.21:1.31
  const t=(z-axle)/.345
  const arch=Math.abs(t)<=1.00001
  if(arch){
    b=.284+(z<0?.288:.354)*Math.sqrt(Math.max(0,1-t*t))
    if(z<0)b=Math.min(.57,b+.023)
    w+=.006
  }
  const ridge=Math.max(b+.024,.512+.008*(1-z))
  return [[w-.032,b,z],[w-.015,b+.021,z],[w-.011,b+.044,z],
    [w-.005,(b+ridge)/2+.019,z],[w-.002,ridge,z],[w-.001,ridge+.018,z],
    [w,ridge+.034,z],[w,(ridge+y)/2+.022,z],[w-.01,y-.058,z],[w-.022,y-.024,z],
    [w-.038,y-.004,z],[w-.066,y+.006,z],[w-.11,y+.014,z],
    [w-.154,y+.011,z],[w-.191,y+.018,z],[w*.54,y+h*.89,z],[w*.24,y+h,z],[0,y+h*1.03,z]]
}
const skin=group(car)
skin.name='Pressed_steel'
const rows=sections.sort((a,b)=>a-b).map(z=>{
  const half=side(z)
  return half.slice(0,-1).map(([x,y,z])=>[-x,y,z]).concat(half.reverse())
})
surface(skin,paint,rows,true)
for(const [row,flip] of [[rows[0],true],[rows.at(-1),false]]){
  surface(skin,paint,[row.map(([x,y,z])=>[x,.248,z]),row],flip)
}
for(const s of [-1,1]){
  for(const edge of edges){
    const lips=edge.map(z=>{
      const [x,y]=side(z)[0]
      return [[s*(x+.002),y+.024,z],[s*(x-.004),y,z],[s*(x-.02),y-.005,z],[s*.55,y,z]]
    })
    surface(skin,paint,lips.map(r=>r.slice(0,3)),s===1)
    surface(skin,wheelWell,lips.map(r=>r.slice(2)),s===1)
    surface(skin,wheelWell,lips.map(r=>[r[3],[s*.55,.18,r[3][2]]]),s===1)
  }
}
// Rounded wraparound bumpers, with a lowered lip below the radiator.
for(const s of [1,-1]){
  const face=s===1 ?
    [[0,2.218],[.31,2.21],[.53,2.183],[.68,2.126],[.762,2.059],[.799,1.984],[.824,1.87],[.825,1.712],[.824,1.68]]:
    [[0,2.227],[.33,2.222],[.59,2.198],[.723,2.164],[.783,2.109],[.805,1.988],[.815,1.83],[.816,1.62], [.815,1.585]]
  const path=face.slice(1).reverse().map(([x,z])=>[-x,z]).concat(face)
  const bumper=path.map(([x,z])=>{
    const f=s===1, edge=Math.abs(x)>.80
    const top=f?.511:.535
    const bottom=f?.158:.206
    const lines=[[bottom+.015,-.054],[bottom,-.006],[bottom+.009,.012],[bottom+.035,.012],
      [bottom+.052,.004],[.355,.018],[top-.081,.024],[top-.056,.027],[top-.036,.022],
      [top-.019,.013],[top-.012,.001],[top,-.044],[top+.003,-.104]]
    return lines.map(([y,o])=>[x+(edge?Math.sign(x)*o*.53:0),y,s*(z+(edge?0:o))])
  })
  surface(skin,paint,bumper,s===1)
}
const roof=group(car)
roof.name='Roof_and_pillars'
const cap=[[-.997,.607,1.30],[-.927,.619,1.345],[-.79,.627,1.369],[-.57,.63,1.385],
  [-.26,.625,1.389],[-.054,.62,1.38],[.077,.609,1.357],[.122,.59,1.333]]
surface(roof,paint,cap.map(([z,w,y])=>[-1,-.988,-.95,-.83,-.55,0,.55,.83,.95,.988,1].map(t=>[w*t,y-.041*Math.pow(t,6)-.022*t*t,z])),true)
const windows=group(car)
windows.name='Glazing'
for(const s of [-1,1]){
  const wx=(y,z)=>s*(.775-(y-.88)*.306-.022*z*z)
  const sheet=(mat,profile,offset=0)=>{
    const layers=[]
    for(let i=0;i<=5;i++){
      const q=i/5
      layers.push(profile.map(([z,y,Z,Y])=>{
        const u=(1-q)*z+q*Z,h=(1-q)*y+q*Y
        return [wx(h,u)+s*offset,h,u]
      }))
    }
    surface(mat===glass?windows:roof,mat,layers,s===1)
  }
  sheet(glass,[[-1.32,.93,-1.3,.963],[-1.05,.92,-.936,1.244],[-.957,.916,-.81,1.292],
    [-.3,.9,-.322,1.321],[-.25,.899,-.244,1.322],[.38,.889,-.05,1.31],
    [.48,.887,.061,1.274],[.769,.883,.72,.926]])
  sheet(paint,[[-1.594,.906,-.99,1.28],[-1.507,.902,-.917,1.31],[-1.312,.912,-.819,1.291]],.004)
  sheet(paint,[[.662,.867,.014,1.307],[.72,.863,.083,1.308],[.83,.849,.126,1.315]],.008)
  sheet(rubber,[[-.343,.884,-.354,1.332],[-.234,.886,-.266,1.331]],.003)
  sheet(rubber,[[-1.073,.896,-1.031,1.244],[-1.04,.895,-.994,1.245]],.003)
  sheet(paint,[[-1.525,.884,-1.43,.94],[-1.04,.871,-1.04,.94],[-.24,.863,-.24,.9],[.739,.837,.74,.886]],.002)
  sheet(paint,[[-1.154,1.145,-.977,1.304],[-.96,1.256,-.865,1.349],
    [-.78,1.292,-.78,1.369],[-.4,1.314,-.4,1.387],[-.05,1.31,-.05,1.379],[.056,1.284,.09,1.344]])
}
for(const f of [true,false]){
  const sheet=[]
  for(let i=0;i<=8;i++){
    const u=i/8,row=[]
    for(let j=0;j<=16;j++){
      const k=j/8-1
      const w=f?.764-.161*u:.707-.116*u
      const y=f?.857+.499*u:.919+.426*u
      const z=f?.906-.808*u:-1.58+.679*u
      row.push([k*w,y-k*k*(.006+.042*u),z-(f?1:-1)*k*k*(.096-.058*u)])
    }
    sheet.push(row)
  }
  surface(windows,glass,sheet,!f)
  surface(roof,rubber,sheet.map(row=>[row[0],row[1].map((v,i)=>T.MathUtils.lerp(row[0][i],v,.18))]),!f)
}
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){
    this.result=await blob.arrayBuffer()
    this.onloadend()
  }
}
const data=await new GLTFExporter().parseAsync(car,{binary:true})
await writeFile(new URL('../src/assets/nexia.glb',import.meta.url),new Uint8Array(data))
console.log('Nexia body GLB:',data.byteLength,'bytes')
