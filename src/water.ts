import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { bounds, sceneryBounds } from './layout.ts'
import type { Turret } from './game.ts'
import type { HazeRange } from './cameraBounds.ts'
import { noiseGLSL, sunlightGLSL } from './textures.ts'
import { turretLight } from './turretLight.ts'

// Sample in linear space. Only the brightest pigments feed the bloom pyramid.
// The game interface stays outside the color grade.
export function water(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.PerspectiveCamera,
  initialBounds = bounds,
  bloom: 'wide' | 'compact' = 'wide',
) {
  const shelf = sceneryBounds(initialBounds)
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType
  const gl = renderer.getContext() as WebGL2RenderingContext
  const counts = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    hdr ? gl.RGBA16F : gl.RGBA8,
    gl.SAMPLES,
  ) as Int32Array | null
  const samples = counts?.length ? Math.min(2, counts[0]) : 0
  const frame = new T.WebGLRenderTarget(1, 1, { type, samples, depthTexture: new T.DepthTexture(1, 1) })
  const levels = Array.from(
    { length: 5 },
    () => new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false }),
  )
  const vertexShader = 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
  const down = new T.ShaderMaterial({
    uniforms: {
      source: { value: frame.texture },
      pixel: { value: new T.Vector2() },
      extract: { value: false },
    },
    vertexShader,
    depthTest: false,
    depthWrite: false,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D source;
      uniform vec2 pixel;
      uniform bool extract;
      vec3 sampleLight(vec2 offset){
        vec3 c=texture2D(source,vUv+pixel*offset).rgb;
        if(extract){
          float peak=max(max(c.r,c.g),c.b);
          c*=smoothstep(${hdr ? '.76,1.65' : '.63,.99'},peak);
        }
        return c;
      }
      void main(){
        vec3 c=sampleLight(vec2(-1.,-1.))+sampleLight(vec2(-1.,1.))+sampleLight(vec2(1.,-1.))+sampleLight(vec2(1.,1.));
        gl_FragColor=vec4(c*.25,1.);
      }`,
  })
  let lights = turretLight(initialBounds)
  // Favor tight blur levels to keep gaps between teeth and vents readable.
  // The wide mix remains available for comparison in the specimen viewer.
  const [near, small, medium, large, far] = bloom === 'compact'
    ? [0.27, 0.28, 0.19, 0.12, 0.08]
    : [0.14, 0.23, 0.34, 0.47, 0.62]
  const compose = new T.ShaderMaterial({
    uniforms: {
      irradiance: { value: lights.texture },
      source: { value: frame.texture },
      depth: { value: frame.depthTexture },
      clock: { value: 0 },
      hazeRange: { value: new T.Vector3() },
      projectionInverse: { value: camera.projectionMatrixInverse },
      cameraWorld: { value: camera.matrixWorld },
      extent: { value: new T.Vector2(shelf.x, shelf.z) },
      ...Object.fromEntries(levels.map((l, i) => ['blur' + i, { value: l.texture }])),
    },
    vertexShader,
    depthTest: false,
    depthWrite: false,
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D source,depth,irradiance,blur0,blur1,blur2,blur3,blur4;
      uniform mat4 projectionInverse,cameraWorld;
      uniform vec2 extent;
      uniform vec3 hazeRange;
      uniform float clock;
      ${noiseGLSL(0.1031)}
      ${sunlightGLSL}
      // Look through the water above the reef. Project onto a horizontal
      // layer so light stays in the water when a swimmer crosses beneath it.
      vec3 waterLight(vec3 world){
        vec3 camera=cameraWorld[3].xyz;
        vec3 ray=world-camera;
        float layer=min(camera.y*.65,hazeRange.y*.31);
        vec2 p=camera.xz+ray.xz*(camera.y-layer)/max(.01,-ray.y);
        float light=sunlight(p,clock)*(.45+.55*vUv.y);
        vec3 deep=vec3(.0015,.014,.045);
        return deep+vec3(.004,.046,.076)*light+vec3(.009,.045,.043)*light*light;
      }
      // All inputs are single-level textures. Explicit LOD keeps sampling
      // independent of derivatives where the sky borders solid geometry.
      vec3 litReef(vec3 world, vec3 normal, float distanceToEye){
        vec4 surface=textureLod(source,vUv,0.);
        vec3 c=surface.rgb;
        float haze=hazeRange.z*smoothstep(hazeRange.x,hazeRange.y,distanceToEye);
        normal*=inversesqrt(max(dot(normal,normal),1e-14));
        vec2 uv=.5+.5*(world.xz+.45*normal.xz)/extent;
        vec3 spill=textureLod(irradiance,uv,0.).rgb;
        float height=1.-smoothstep(.55,2.8,abs(world.y-.8));
        // Use the planted light pools as a soft mask. Leave swimmer bodies
        // and clear water outside the extra diffusion.
        float swimmer=1.-smoothstep(.02,.98,surface.a);
        float pool=smoothstep(.012,.18,max(spill.r,max(spill.g,spill.b)));
        float scatter=haze*pool*height*(1.-swimmer);
        // Limit isolated bright pixels on moving silhouettes. A continuous
        // luminous edge still has a bright neighbor and retains its color.
        bool bright=max(c.r,max(c.g,c.b))>.05;
        float rim=0.;
        if(bright || scatter>.01 || swimmer*haze>.01){
          // Widen and rotate the same four samples to soften the light
          // between branches without another blur pass.
          vec2 d=1./vec2(textureSize(source,0));
          float spread=haze*(.79-.22*swimmer)-scatter*.15;
          vec2 h=d*vec2(1.+spread*.44,spread);
          vec2 v=d*vec2(-spread,1.+spread*.44);
          vec4 left=textureLod(source,vUv-h,0.);
          vec4 right=textureLod(source,vUv+h,0.);
          vec4 up=textureLod(source,vUv+v,0.);
          vec4 down=textureLod(source,vUv-v,0.);
          c=min(c,max(max(left,right),max(up,down)).rgb+.04);
          vec4 average=(left+right+up+down)*.25;
          float softness=bright ? haze*.84-scatter*.03 : max(scatter,swimmer*haze)*.78;
          c=mix(c,min(average.rgb,c+.12+.22*scatter),softness);
          // Use the neighboring body coverage to soften fins and catch
          // blue light on silhouettes, including overlapping schools.
          float coverage=1.-min(average.a,1.);
          rim=swimmer*(1.-coverage);
          swimmer=mix(swimmer,coverage,haze*.77);
        }
        vec3 bloom=${near}*textureLod(blur0,vUv,0.).rgb+${small}*textureLod(blur1,vUv,0.).rgb+
          ${medium}*textureLod(blur2,vUv,0.).rgb+${large}*textureLod(blur3,vUv,0.).rgb+${far}*textureLod(blur4,vUv,0.).rgb;
        c+=bloom*${hdr ? '.36' : '.6'};
        float reflectance=sqrt(dot(min(c,1.),vec3(.25,.55,.20)));
        c+=spill*height*(.075+.65*reflectance+.24*min(c,1.));
        // Roll off only the highlights to preserve color in glowing tips.
        c=min(c,.68)+.32*(1.-exp(-max(vec3(0.),c-.68)*3.125));
        if(haze>0.){
          // Keep the cloudy patches anchored to the reef while panning.
          float mist=reefNoise(world.xz*.073+clock*vec2(.012,.006));
          vec3 water=waterLight(world);
          // Let the light of planted colonies, attacks and currents carry
          // farther than the creatures swimming underneath them.
          float glow=smoothstep(.32,.96,max(c.r,max(c.g,c.b)));
          float trail=smoothstep(.18,.40,min(c.g,c.b)-c.r);
          // Red light fades first. Preserve the color of planted colonies
          // and the shrine while submerged plate corals recede into blue.
          float lamp=max(pool,smoothstep(.04,.24,min(bloom.r,bloom.g)));
          float depth=haze*(1.-lamp);
          c*=1.-depth*vec3(.59,.055,.14);
          float density=haze*(.67+.23*mist-(.08+.23*lamp)*max(glow,trail)*(1.-swimmer));
          // Trade some direct light for a faint halo in the water. Cap it
          // so a bright volley cannot wash out neighboring turrets.
          c=mix(c,water,mix(density,1.,.36*scatter));
          c+=scatter*(.18*min(bloom,vec3(.35))+.045*spill);
          vec3 shape=water*.32+vec3(.001,.013,.022)+rim*vec3(.005,.046,.07);
          c=mix(c,shape,swimmer*smoothstep(.34,.98,haze)*.84);
        }
        return c;
      }
      void main(){
        // Keep derivatives outside the depth branch for silhouette normals.
        float z=texture2D(depth,vUv).x;
        vec4 eye=projectionInverse*vec4(vUv*2.-1.,z*2.-1.,1.);
        vec3 world=(cameraWorld*vec4(eye.xyz/eye.w,1.)).xyz;
        // Sample toward the facing side of each surface so ledges catch more
        // light on the side nearest the colony. Preserve contact shadows.
        vec3 normal=cross(dFdx(world),dFdy(world));
        float coverage=0.;
        vec3 c=vec3(0.);
        if(z<.999999){
          c=litReef(world,normal,-eye.z/eye.w);
          coverage=1.;
          vec2 delta=abs(world.xz)-extent;
          float outside=length(max(delta,0.))+min(max(delta.x,delta.y),0.);
          // The most intrusive edge is 4.65 units in plus up to 3.175
          // units of noise displacement. Both fades are flat beyond 8.
          if(outside> -8.){
            float vapor=.68*reefNoise(world.xz*.24+clock*vec2(.014,.008))+.32*reefNoise(world.xz*.63-clock*.012);
            float overhead=smoothstep(33.,60.,cameraWorld[3].y);
            float edge=outside+(vapor-.5)*(1.35+overhead*5.);
            float fade=1.-smoothstep(-3.8,2.05,edge);
            vec3 fog=vec3(.001,.024,.069)*(.5+vapor);
            float darkness=1.-smoothstep(-2.65-overhead*2.,1.35+overhead*2.,edge);
            coverage=darkness*darkness;
            c=mix(fog,c,fade)*coverage;
          }
        }
        // Continue the water column beyond the terrain in screen space.
        if(coverage<1.){
          vec2 p=vUv-.5;
          float mist=reefNoise(p*7.+clock*.007);
          float beams=reefNoise(vec2(p.x*47.-p.y*12.,clock*.025));
          float light=(.38+.62*vUv.y)*(.55+.65*mist+.36*beams*beams);
          vec2 cell=p*vec2(95.,60.)-clock*vec2(.021,.048);
          float spark=step(.965,grain(floor(cell)))*(1.-smoothstep(0.,.13,length(fract(cell)-.5)));
          vec3 deep=vec3(.002,.034,.065)*light+vec3(.11,.46,.44)*spark;
          c+=deep*(1.-coverage)*(1.-1.45*dot(p,p));
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  })
  const quad = new FullScreenQuad(down)
  const dim = new T.Vector2()
  function resize() {
    renderer.getDrawingBufferSize(dim)
    frame.setSize(Math.max(1, dim.x), Math.max(1, dim.y))
    for (const layer of levels) {
      dim.set(Math.max(1, Math.floor(dim.x / 2)), Math.max(1, Math.floor(dim.y / 2)))
      layer.setSize(dim.x, dim.y)
    }
  }
  function render(time: number, turrets: readonly Turret[] | null, view = camera, haze?: HazeRange) {
    // Menu, victory and model review cameras use the original clear water.
    compose.uniforms.hazeRange.value.set(haze?.near ?? view.far, haze?.far ?? view.far + 1, haze?.strength ?? 0)
    compose.uniforms.irradiance.value = lights.update(turrets, time)
    renderer.setRenderTarget(frame)
    renderer.render(scene, view)
    compose.uniforms.projectionInverse.value = view.projectionMatrixInverse
    compose.uniforms.cameraWorld.value = view.matrixWorld
    quad.material = down
    let source = frame
    for (const layer of levels) {
      const first = source === frame
      const delta = first ? 0.5 : 1.2
      down.uniforms.source.value = source.texture
      down.uniforms.extract.value = first
      down.uniforms.pixel.value.set(delta / source.width, delta / source.height)
      renderer.setRenderTarget(layer)
      quad.render(renderer)
      source = layer
    }
    compose.uniforms.clock.value = time
    renderer.setRenderTarget(null)
    quad.material = compose
    quad.render(renderer)
  }
  function setBounds(extent: typeof bounds) {
    lights.texture.dispose()
    lights = turretLight(extent)
    const next = sceneryBounds(extent)
    compose.uniforms.extent.value.set(next.x, next.z)
    compose.uniforms.irradiance.value = lights.texture
  }

  // Compile materials with the water pass's render target active, then restore
  // the previous target synchronously before the caller awaits readiness.
  function compile(object: T.Object3D = scene, view: T.Camera = camera) {
    const previous = renderer.getRenderTarget()
    renderer.setRenderTarget(frame)
    try {
      return renderer.compileAsync(object, view, scene)
    } finally {
      renderer.setRenderTarget(previous)
    }
  }

  function releaseTargets() {
    frame.dispose()
    for (const layer of levels) {
      layer.dispose()
    }
    lights.texture.dispose()
  }

  return { resize, render, setBounds, compile, releaseTargets }
}
