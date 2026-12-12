import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { bounds } from './layout.ts'
import type { Tower } from './game.ts'
import { towerLight } from './towerLight.ts'

// Sample in linear space. Only the brightest pigments feed the bloom pyramid.
// The game interface stays outside the color grade.
export function water(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType
  const gl = renderer.getContext() as WebGL2RenderingContext
  const counts = gl.getInternalformatParameter(
    gl.RENDERBUFFER,
    hdr ? gl.RGBA16F : gl.RGBA8,
    gl.SAMPLES,
  ) as Int32Array
  const samples = counts.length ? Math.min(2, counts[0]) : 0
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
  const lights = towerLight()
  const compose = new T.ShaderMaterial({
    uniforms: {
      irradiance: { value: lights.texture },
      source: { value: frame.texture },
      depth: { value: frame.depthTexture },
      clock: { value: 0 },
      projectionInverse: { value: camera.projectionMatrixInverse },
      cameraWorld: { value: camera.matrixWorld },
      extent: { value: new T.Vector2(bounds.x, bounds.z) },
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
      uniform float clock;
      float hash(vec2 p){
        vec3 k=fract(vec3(p.xyx)*.1031);
        k+=dot(k,k.yzx+33.33);
        return fract((k.x+k.y)*k.z);
      }
      float mist(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 c=texture2D(source,vUv).rgb;
        // Limit isolated bright pixels on moving silhouettes. A continuous
        // luminous edge still has a bright neighbor and retains its color.
        if(max(c.r,max(c.g,c.b))>.05){
          vec2 d=1./vec2(textureSize(source,0));
          vec3 horizontal=max(texture2D(source,vUv+vec2(d.x,0.)).rgb,texture2D(source,vUv-vec2(d.x,0.)).rgb);
          vec3 vertical=max(texture2D(source,vUv+vec2(0.,d.y)).rgb,texture2D(source,vUv-vec2(0.,d.y)).rgb);
          c=min(c,max(horizontal,vertical)+.04);
        }
        vec3 bloom=.14*texture2D(blur0,vUv).rgb+.23*texture2D(blur1,vUv).rgb+
          .34*texture2D(blur2,vUv).rgb+.47*texture2D(blur3,vUv).rgb+.62*texture2D(blur4,vUv).rgb;
        c+=bloom*${hdr ? '.36' : '.6'};
        float z=texture2D(depth,vUv).x;
        vec4 eye=projectionInverse*vec4(vUv*2.-1.,z*2.-1.,1.);
        vec3 world=(cameraWorld*vec4(eye.xyz/eye.w,1.)).xyz;
        // Sample toward the facing side of each surface so ledges catch more
        // light on the side nearest the colony. Preserve contact shadows.
        vec3 normal=cross(dFdx(world),dFdy(world));
        normal*=inversesqrt(max(dot(normal,normal),1e-14));
        vec2 uv=.5+.5*(world.xz+.45*normal.xz)/extent;
        vec3 spill=texture2D(irradiance,uv).rgb;
        float height=1.-smoothstep(.55,2.8,abs(world.y-.8));
        float reflectance=sqrt(dot(min(c,1.),vec3(.25,.55,.20)));
        c+=spill*height*(.075+.65*reflectance+.24*min(c,1.));
        // Roll off only the highlights to preserve color in glowing tips.
        c=min(c,.68)+.32*(1.-exp(-max(vec3(0.),c-.68)*3.125));
        vec2 delta=abs(world.xz)-extent;
        float outside=length(max(delta,0.))+min(max(delta.x,delta.y),0.);
        float vapor=.68*mist(world.xz*.24+clock*vec2(.014,.008))+.32*mist(world.xz*.63-clock*.012);
        float edge=outside+(vapor-.5)*1.35;
        float fade=1.-smoothstep(-3.8,2.05,edge);
        vec3 fog=vec3(.001,.024,.069)*(.5+vapor);
        float darkness=1.-smoothstep(-2.65,1.35,edge);
        c=mix(fog,c,fade)*darkness*darkness;
        if(z>=.999999){
          c=vec3(0.);
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  })
  const quad = new FullScreenQuad(down)
  const dim = new T.Vector2()
  function resize() {
    renderer.getDrawingBufferSize(dim)
    frame.setSize(dim.x, dim.y)
    for (const layer of levels) {
      dim.set(Math.max(1, Math.floor(dim.x / 2)), Math.max(1, Math.floor(dim.y / 2)))
      layer.setSize(dim.x, dim.y)
    }
  }
  function render(time: number, towers: readonly Tower[], view = camera) {
    lights.update(towers, time)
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
  return { resize, render }
}
