import * as T from 'three'
import { bounds, floorDrop, level, seed, reefs } from './layout.ts'

// Keep the channels easy to read against each reef's mineral deposits.
const waters = {
  temple: { fog: 0x053762, basin: [1, 1, 1], sand: [1, 1, 1] },
  kelp: { fog: 0x064a4e, basin: [0.83, 1.18, 0.8], sand: [1.1, 1.14, 0.79] },
  ember: { fog: 0x18345a, basin: [1.3, 0.73, 0.89], sand: [2.35, 1.04, 0.81] },
  mirror: { fog: 0x06527a, basin: [0.98, 1.18, 1.28], sand: [1.62, 1.29, 1.14] },
  crown: { fog: 0x16265a, basin: [1.32, 0.7, 1.08], sand: [1.55, 0.81, 1.22] },
}
const water = waters[level.id]
const sandSize = new T.Vector2(bounds.x + 6, bounds.z + 6).multiplyScalar(2)

const clock = { value: 0 }
const caustics = `
uniform float elapsed;
varying vec3 location;
float caustic(vec2 pos) {
  vec2 p = pos * 2.65;
  float t = elapsed * .20;
  p += .5 * sin(p.yx * 1.24 + t) + .28 * cos(p.yx * 2.3 - t);
  vec2 a = sin(p + cos(p.yx + t));
  vec2 b = sin(p.yx * 1.3 - t + sin(1.4*p));
  float f = abs(a.x*a.y + b.x*b.y*.55);
  return 1. - smoothstep(0., .25, f);
}`

function radial() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, 'white')
  gradient.addColorStop(0.5, '#ffffff99')
  gradient.addColorStop(1, '#ffffff00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(canvas)
}

const soft = radial()
const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
export function shadow(width: number, depth: number) {
  const m = new T.Mesh(
    plane,
    new T.MeshBasicMaterial({
      map: soft,
      color: 0x000b20,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  )
  m.scale.set(width, 1, depth)
  return m
}

// Bake a soft sand channel and the shade around the reef ledges once.
function seabed() {
  const surface = document.createElement('canvas')
  surface.width = sandSize.x * 20
  surface.height = sandSize.y * 20
  const ctx = surface.getContext('2d')!
  ctx.translate(surface.width / 2, surface.height / 2)
  ctx.scale(20, -20)
  ctx.fillStyle = '#152232'
  ctx.fillRect(-sandSize.x / 2, -sandSize.y / 2, sandSize.x, sandSize.y)
  // A single stroke per width avoids bright seams where currents rejoin.
  ctx.beginPath()
  for (const lane of level.lanes) {
    ctx.moveTo(lane[0].x, lane[0].z)
    for (const p of lane) {
      ctx.lineTo(p.x, p.z)
    }
  }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (let i = 16; i >= 1; i--) {
    ctx.strokeStyle = 'rgba(255,160,88,.12)'
    ctx.lineWidth = 0.8 + i * 0.19
    ctx.stroke()
  }
  for (const p of reefs) {
    const r = p.radius * 2
    const shade = ctx.createRadialGradient(p.x, p.z, 0, p.x, p.z, r)
    shade.addColorStop(0, '#040718')
    shade.addColorStop(0.46, '#030618bd')
    shade.addColorStop(1, '#03071a00')
    ctx.fillStyle = shade
    ctx.fillRect(p.x - r, p.z - r, 2 * r, 2 * r)
  }
  const map = new T.CanvasTexture(surface)
  const material = new T.MeshStandardMaterial({ roughness: 1 })
  material.onBeforeCompile = (s) => {
    s.uniforms.elapsed = clock
    s.uniforms.channel = { value: map }
    s.uniforms.span = { value: sandSize }
    s.uniforms.rim = { value: new T.Vector2(bounds.x - 2, bounds.z - 2) }
    s.uniforms.basinTint = { value: new T.Vector3().fromArray(water.basin) }
    s.uniforms.sandTint = { value: new T.Vector3().fromArray(water.sand) }
    s.vertexShader =
      'varying vec3 location;\n' +
      s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nlocation=position;')
    s.fragmentShader =
      caustics +
      `
      uniform sampler2D channel;
      uniform vec2 span, rim;
      uniform vec3 basinTint, sandTint;
      float grain(vec2 p) {
        vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float reefNoise(vec2 p) {
        vec2 i=floor(p);
        vec2 f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(grain(i),grain(i+vec2(1.,0.)),f.x),mix(grain(i+vec2(0.,1.)),grain(i+1.),f.x),f.y);
      }
    ` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=location.xz;
      float rockTint=reefNoise(p*.39);
      float coarse=reefNoise(p*1.4);
      float fine=reefNoise(p*5.5);
      float detail=reefNoise(p*22.);
      float sand=grain(floor(p*106.));
      vec3 mask=texture2D(channel,.5+(p+vec2(fine-.5,coarse-.5)*.52)/span).rgb;
      float trail=smoothstep(.16,.81,mask.r+.085*(fine-.5)+.05*detail);
      float r=p.y*17.+3.*sin(p.x*1.35+.48*p.y)+coarse*4.+.7*fine+rockTint*5.;
      float bed=.57+.38*coarse+.23*fine+.2*detail+.22*sand+.13*sin(r)+.04*cos(2.*r);
      float web=caustic(p*.62+elapsed*.014)*(.65+.25*sin(p.x*.83+p.y+elapsed*.28));
      float glint=caustic(p*.43-elapsed*.01);
      // Broad, soft bands of refracted light move across the sand.
      float tide=p.y*2.45+p.x*.71-elapsed*.68+1.5*rockTint;
      float crest=sin(tide+.8*sin(p.x*1.35+elapsed*.32)+coarse*.9);
      float ripple=smoothstep(.34,1.,crest)*(.5+.5*sin(p.x*.67+p.y*.52+elapsed*.31));
      vec3 deep=mix(vec3(.002,.009,.041),vec3(.006,.096,.145),rockTint);
      vec3 shoal=mix(vec3(.024,.117,.173),vec3(.115,.31,.31),coarse);
      vec3 base=mix(deep*basinTint,shoal*sandTint,trail*.93);
      float edge=1.-smoothstep(0.,5.,max(abs(p.x)-rim.x,abs(p.y)-rim.y));
      diffuseColor.rgb=mix(vec3(.002,.017,.039),base,edge)*bed*min(1.,mask.b*5.4)
        * (vec3(.77,.95,1.07)+vec3(.13,1.25,1.6)*(web*.20+glint*.05+ripple*.078));
    `,
      )
  }
  return material
}

function buildRoute(scene: T.Scene) {
  const tracks: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (const lane of level.lanes) {
    // Center arrow repetitions between junctions, keeping the fork itself clear.
    const intervals = Math.max(1, Math.round((lane.length - 1) / 40))
    for (let i = 0; i < lane.length; i++) {
      const a = lane[Math.max(0, i - 1)]
      const b = lane[Math.min(lane.length - 1, i + 1)]
      const theta = Math.atan2(b.z - a.z, b.x - a.x)
      const p = lane[i]
      const n = tracks.length / 3
      const along = level.lanes.length === 1 ? i * 0.1 : 2 + (i * intervals * 4) / (lane.length - 1)
      for (const side of [-1, 1]) {
        tracks.push(p.x - side * Math.sin(theta), 0.046, p.z + side * Math.cos(theta))
        uvs.push(along, side)
      }
      if (i > 0) {
        indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(tracks, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  const current = new T.ShaderMaterial({
    uniforms: { elapsed: clock },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    blending: T.AdditiveBlending,
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      varying vec2 v;
      uniform float elapsed;
      void main(){
        float y=abs(v.y);
        float arrow=abs(mod(v.x+.85*y+2.,4.)-2.);
        float chevron=(1.-smoothstep(.032,.064,arrow))*(1.-smoothstep(.16,.29,y));
        float wave=.58+.10*cos(v.x*.43-elapsed*.92);
        // Short streaks flow with the lane, fading out before the next bend.
        float drift=v.x-elapsed*1.12;
        float side=v.y-.24*sin(drift*1.58)-.12*sin(v.x*2.17-elapsed*.83);
        float width=max(.075,fwidth(side));
        float flow=(1.-smoothstep(0.,width,abs(side)))*(.075/width);
        float streak=smoothstep(.18,.97,sin(drift*.93+.4*sin(v.x*1.4)));
        gl_FragColor=vec4(.28,.91,1.,chevron*wave*.71+.062*flow*streak);
      }`,
  })
  scene.add(new T.Mesh(geometry, current))
}

function atmosphere(scene: T.Scene) {
  const width = 2 * (bounds.x + 5)
  const depth = 2 * (bounds.z + 5)
  const count = Math.round((6700 * width * depth) / (64 * 42))
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < positions.length; i += 3) {
    positions.set([(Math.random() - 0.5) * width, Math.random() * 8, (Math.random() - 0.5) * depth], i)
  }
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.BufferAttribute(positions, 3))
  const motes = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms: { elapsed: clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float elapsed;
      varying float light;
      void main(){
        vec3 p = position;
        float grain = fract(position.z);
        float phase = position.x*.52 + position.z*.31;
        p.y = mod(p.y + elapsed * (.075 + .15 * fract(position.x)), 8.);
        // Suspended grains drift with the surge at different depths.
        p.x += .8*sin(elapsed*.32+phase)+.27*sin(p.y+elapsed*.54+p.z);
        p.z += .39*cos(elapsed*.39+p.y*.62+phase);
        vec4 mv = modelViewMatrix * vec4(p,1.);
        // A mote drifting through the camera used to grow to hundreds of pixels
        // before clipping out of view. Fade it well before the near plane.
        float depth = max(.1, -mv.z);
        float size = (46. + grain*83.) / depth;
        gl_PointSize = clamp(size, 3., 9.);
        float visibility = smoothstep(2., 7., depth) * smoothstep(.45, 2.7, size);
        float shimmer = .24+.075*sin(phase+p.y+elapsed*.79);
        light = shimmer * sin(p.y*.3927) * visibility;
        gl_Position = projectionMatrix * mv;
      }`,
      fragmentShader: `varying float light;
      void main(){
        float radius=length(gl_PointCoord-.5);
        float softness=1.-smoothstep(.02,.5,radius);
        gl_FragColor=vec4(.38,.91,1.,light*softness);
      }`,
    }),
  )
  scene.add(motes)
  const beams = new T.Group()
  for (const [x, z, width] of [
    [-24, -7, 3.4],
    [-21, -6, 1.25],
    [-20, -1, 4],
    [-18.4, -2, 1.45],
    [-15, -5, 2.5],
    [-14.1, -3, 0.8],
    [-12, 5, 3],
    [-10, 4, 2],
    [12, -8, 3],
    [14, -5, 1.4],
    [17, 1, 3],
    [20, 3, 1.2],
    [22, 2, 4],
    [18, 9, 2],
    [-10, -5, 2],
    [-8.9, -5, 1],
    [-5, -1, 3],
    [-3.5, -2, 0.8],
    [2, -3, 3.5],
    [4, -4, 1],
    [7, -2, 1.7],
  ]) {
    const geo = new T.PlaneGeometry(width, 14)
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) + 7
      pos.setXYZ(i, pos.getX(i) * (1.4 - y * 0.062) - y * 0.52, y - 0.2, -y * 0.28)
    }
    const beam = new T.Mesh(
      geo,
      new T.ShaderMaterial({
        uniforms: { elapsed: clock },
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        forceSinglePass: true,
        vertexShader:
          'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 v; uniform float elapsed;
      void main(){
        float x = v.x + sin(elapsed*.21+v.y*.9)*.06;
        float shafts = .55+.2*sin(x*17.+elapsed*.32)+.15*cos(x*34.-elapsed*.23)+.1*sin(x*60.);
        float f = smoothstep(0.,.24,v.y)*(1.-smoothstep(.72,1.,v.y))*(1.-smoothstep(.02,.44,abs(x-.5)));
        gl_FragColor = vec4(.054,.52,.86,f * shafts * .058);
      }`,
      }),
    )
    beam.position.set((x * bounds.x) / 27, 0, (z * bounds.z) / 16)
    beams.add(beam)
  }
  scene.add(beams)
}

export function createWorld(scene: T.Scene) {
  scene.background = new T.Color(0x020c1d)
  const sun = new T.DirectionalLight(0xb1faff, 2.12)
  const radius = Math.hypot(bounds.x, bounds.z)
  sun.position.set(-21, 39, -15).setLength(Math.max(47, radius + 8))
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  const width = Math.max(34, radius + 2)
  const height = Math.max(32, radius)
  Object.assign(sun.shadow.camera, {
    left: -width,
    right: width,
    top: height,
    bottom: -height,
    near: 1,
    far: 2 * sun.position.length() + 2,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.038
  sun.shadow.bias = -0.0004
  sun.shadow.radius = 3
  const seedLight = new T.PointLight(0xffbd52, 6, 4)
  seedLight.position.set(seed.x, 1.6, seed.z)
  scene.add(new T.HemisphereLight(0xa1eaff, 0x41489c, 1.43), sun, seedLight)
  const sand = new T.PlaneGeometry(sandSize.x, sandSize.y, sandSize.x * 2, sandSize.y * 2).rotateX(
    -Math.PI / 2,
  )
  const positions = sand.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      z = positions.getZ(i)
    const h = Math.sin(x * 2 + z) * Math.cos(z * 1.73)
    positions.setY(i, 0.014 * h - 0.01 - floorDrop(x, z))
  }
  sand.computeVertexNormals()
  const floor = new T.Mesh(sand, seabed())
  floor.receiveShadow = true
  scene.add(floor)
  buildRoute(scene)
  atmosphere(scene)
  const fog = new T.Fog(water.fog)
  scene.fog = fog
  return (time: number, distance: number) => {
    clock.value = time
    const wide = T.MathUtils.smoothstep(distance, 25, 62)
    fog.near = distance + 1.5 + wide * 16
    fog.far = distance + 17 + wide * 22
  }
}
