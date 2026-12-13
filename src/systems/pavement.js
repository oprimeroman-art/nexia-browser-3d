import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { noiseMap } from '../game/textures.js'
import { mesh, vec, pi } from '../game/parts.js'

const shader = {
  uniforms: {
    color: { value: null },
    textureMatrix: { value: null },
    tDiffuse: { value: null },
    noiseTex: { value: null },
    car: { value: vec() },
    walker: { value: vec() },
    carYaw: { value: 0 },
    brake: { value: 0 }
  },
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 projected;
    varying vec3 worldPos;
    void main(){
      projected=textureMatrix*vec4(position,1.);
      worldPos=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse,noiseTex;
    uniform vec3 car,walker;
    uniform float carYaw,brake;
    varying vec4 projected;
    varying vec3 worldPos;
    float rect(vec2 p,vec2 size,float blur){
      vec2 d=abs(p)-size;
      return 1.-smoothstep(-blur,blur,max(d.x,d.y));
    }
    float joint(float x,float w){
      float a=abs(x-round(x));
      return 1.-smoothstep(w,w+fwidth(x),a);
    }
    float pool(vec2 p,vec2 radii){p/=radii;return 1./(1.+dot(p,p));}
    void main(){
      vec2 p=worldPos.xz;
      vec3 view=cameraPosition-worldPos;
      float dist=length(view),fres=pow(1.-clamp(normalize(view).y,0.,1.),3.);
      vec4 n=texture2D(noiseTex,p*.112);
      vec4 fine=texture2D(noiseTex,p*.493);
      float grit=fine.a*.6+n.a*.4;
      float mottled=.34*n.r+.235*n.g+.16*n.b+.114*fine.g+.067*grit+.084*fine.b;
      float wet=smoothstep(.435,.572,mottled);
      float garage=rect(p-vec2(0.,.70),vec2(5.5,7.1),.024);
      float nearBay=rect(p-vec2(0.,.70),vec2(5.1,7.21),1.81);
      float noise=clamp(.24+grit*.75+fine.b*.32+n.g*.18,.25,1.52);
      float seam=max(joint(p.x/2.75,.0028),joint((p.y+.40)/2.28,.0029))*garage;
      float marks=rect(vec2(abs(p.x)-1.81,p.y),vec2(.047,4.92),.009)*garage;
      marks+=rect(vec2(abs(p.x)-1.509,abs(p.y)-4.861),vec2(.342,.047),.008)*garage;
      float highway=1.-garage;
      float axle=abs(p.x)-.72;
      float concreteBreak=joint((p.y+.3*n.g+.15*n.b+.04*n.a)/8.86,.0012);
      concreteBreak+=joint((p.x-.4*n.r+.08*n.b+.04*n.a)/5.7,.0019);
      float apron=rect(p-vec2(0.,.71),vec2(2.93,11.771),.16)*highway;
      float transverse=rect(vec2(p.x,abs(p.y-.7)-10.88),vec2(3.21,.087),.018);
      float caution=rect(vec2(abs(p.x)-2.89,abs(p.y-.7)-9.),vec2(.278,1.63),.018);
      caution*=step(.5,fract(1.43*(abs(p.x)+abs(p.y-.7))));
      float manhole=abs(length(mod(p+vec2(7.7,4.62),vec2(19.,23.))-vec2(9.5,11.5))-.478);
      float divider=rect(vec2(p.x,mod(p.y,5.)-2.5),vec2(.054,1.237),.025)*smoothstep(21.,27.,abs(p.y))*(1.-smoothstep(43.,48.,abs(p.y)));
      float runoff=abs(p.x)-5.9;
      float roadEdge=rect(vec2(runoff,0.),vec2(.067,1.),.018)*smoothstep(21.,26.,abs(p.y))*(1.-smoothstep(42.,47.,abs(p.y)));

      float laneX=abs(p.x)-46.;
      float laneZ=min(abs(abs(p.y)-53.),abs(abs(p.y)-17.5));
      float dash=rect(vec2(laneX,mod(p.y,5.)-2.5),vec2(.068,1.31),.023)*smoothstep(6.,7.,laneZ);
      dash+=rect(vec2(abs(p.y)-53.,mod(p.x,5.)-2.5),vec2(.066,1.34),.023)*smoothstep(6.,7.,abs(laneX));
      dash+=rect(vec2(abs(laneX)-6.3,0.),vec2(.069,1.),.018)*smoothstep(7.,8.,laneZ);
      dash+=divider+roadEdge;
      dash+=rect(vec2(abs(p.y)-59.5,0.),vec2(.069,1.),.018);
      vec3 light=vec3(.034,.051,.082);
      vec2 dp=vec2(min(abs(abs(p.x)-6.),abs(abs(p.x)-40.)),min(abs(abs(p.y)-10.),min(abs(abs(p.y)-26.),abs(abs(p.y)-44.))));
      light+=vec3(.175,.284,.424)*pool(dp,vec2(2.71,4.21));
      vec3 amber=vec3(.41,.241,.121),cold=vec3(.16,.211,.292);
      vec3 bayLight=vec3(.035,.027,.02)+amber*pool(p-vec2(-2.81,.17),vec2(2.31,4.117))
                  +cold*pool(p-vec2(2.05,1.64),vec2(2.51,4.15));
      light=mix(light,bayLight,nearBay);
      vec3 albedo=mix(vec3(.23,.236,.253),vec3(.476,.427,.365),garage);
      albedo=mix(albedo,vec3(.975,.571,.116),marks*smoothstep(.16,.65,grit));
      albedo+=vec3(.492,.437,.322)*dash*smoothstep(.21,.57,grit)*highway;
      albedo*=noise*(.7+fine.g*.41+n.b*.2);
      albedo+=vec3(.59,.378,.15)*(transverse+caution)*smoothstep(.15,.66,grit);
      albedo*=1.-.57*highway*(1.-smoothstep(.013,.031,manhole));
      albedo*=1.-seam*.77;
      albedo*=1.-.36*concreteBreak*(.34+.66*highway)*smoothstep(.36,.6,fine.g);
      albedo*=1.-.45*apron*rect(vec2(axle,0.),vec2(.11,1.),.12);

      float track=rect(vec2(abs(p.x)-.712,0.),vec2(.12,1.),.08)*garage;
      albedo*=1.-track*(.13+.16*fine.b);
      vec2 r=p-car.xz;
      float cs=cos(carYaw),sn=sin(carYaw);
      vec2 q=vec2(r.x*cs-r.y*sn,r.x*sn+r.y*cs);
      vec2 ray=vec2(abs(q.x)-.56,q.y-2.17);
      float cone=smoothstep(-.105,.91,ray.y)*(1.-smoothstep(7.,19.,ray.y))*
          (1.-smoothstep(.2+ray.y*.14,.567+ray.y*.499,abs(ray.x)));
      light+=vec3(1.34,.961,.527)*cone/(1.+.037*ray.y*ray.y);
      light+=vec3(.81,.021,.009)*pool(vec2(ray.x,q.y+2.42),vec2(.48,.62))*(.67+brake*1.72);
      vec3 col=light*albedo*(1.-wet*.435);
      // Scatter the mirrored image with two spatial frequency bands.
      vec2 uv=projected.xy/projected.w;
      vec2 bump=(n.ba-.5)*.81+(fine.ba-.5)*1.02+(n.gr-.5)*.24;
      vec2 scale=mix(vec2(.019,.084),vec2(.005,.019),wet)*min(1.,9./dist);
      vec2 rippled=uv+bump*scale;
      float level=1.84-wet*1.32;
      vec3 mirror=textureLod(tDiffuse,rippled,level).rgb*.5;
      mirror+=textureLod(tDiffuse,rippled+vec2(.0009,scale.y*.28),level+.4).rgb*.25;
      mirror+=textureLod(tDiffuse,rippled-vec2(.0009,scale.y*.28),level+.4).rgb*.25;
      mirror=min(mirror,vec3(8.));
      float strength=(.108+.47*wet+.27*fres)*(.691+grit*.38);
      col+=mirror*strength*(1.-.56*seam);
      float under=rect(q,vec2(.789,2.127),.638);
      float wheels=rect(vec2(abs(q.x)-.71,abs(q.y-.05)-1.26),vec2(.149,.198),.19);
      float feet=rect(p-walker.xz,vec2(.191,.142),.308);
      float contact=rect(q,vec2(.717,1.944),.23);
      col*=1.-.74*under;
      col*=1.-.69*contact;
      col*=1.-.92*wheels;
      col*=1.-.824*feet;
      float haze=1.-exp(-.000169*dist*dist);
      gl_FragColor=vec4(mix(col,vec3(.047,.079,.13),haze),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
}
export function pavement(scene) {
  const floor = new Reflector(new T.PlaneGeometry(260, 260), {
    textureWidth: 768,
    textureHeight: 448,
    multisample: 0,
    clipBias: 0.001,
    shader
  })
  const buffer = floor.getRenderTarget()
  buffer.texture.generateMipmaps = true
  buffer.texture.minFilter = T.LinearMipmapLinearFilter
  const uniforms = floor.material.uniforms
  uniforms.noiseTex.value = noiseMap()
  floor.rotation.x = -pi / 2
  scene.add(floor)
  const shadows = mesh(
    scene,
    new T.PlaneGeometry(30, 30),
    new T.ShadowMaterial({ opacity: 0.39 }),
    0,
    0.003,
    0
  )
  shadows.rotation.x = -pi / 2
  shadows.castShadow = false
  const previous = new T.Matrix4(),
    oldCar = vec(0, -20, 0)
  const reflect = floor.onBeforeRender
  let counter = 0
  floor.onBeforeRender = function (renderer, scene, camera) {
    // Reuse a still reflection when the camera is stationary.
    if (previous.equals(camera.matrixWorld) && oldCar.equals(uniforms.car.value) && counter++ % 24) return
    previous.copy(camera.matrixWorld)
    oldCar.copy(uniforms.car.value)
    reflect.call(floor, renderer, scene, camera)
  }
  return {
    floor,
    shadows,
    update(sim, car, person) {
      uniforms.car.value.copy(car.root.position)
      uniforms.walker.value.copy(person.root.position)
      if (!person.root.visible) uniforms.walker.value.x = 1000
      uniforms.carYaw.value = car.root.rotation.y
      uniforms.brake.value = sim.braking ? 1 : 0
      shadows.position.x = car.root.position.x
      shadows.position.z = car.root.position.z
    }
  }
}
