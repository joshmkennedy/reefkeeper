import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'

// White RGB keeps the soft edge from tinting a shadow or additive glow.
export function radialTexture(size: number, opacity: (distance: number) => number) {
  const pixels = new Uint8Array(size * size * 4).fill(255)
  const radius = size / 2
  for (let i = 0; i < size * size; i++) {
    const x = (i % size) + 0.5 - radius
    const y = Math.floor(i / size) + 0.5 - radius
    const d = Math.hypot(x, y) / radius
    pixels[4 * i + 3] = d >= 1 ? 0 : 255 * opacity(d)
  }

  const texture = new DataTexture(pixels, size, size)
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

// Fog and sediment use different frequencies for the same lattice hash.
export function noiseGLSL(x: number, y = x, z = x) {
  return `
    float grain(vec2 p) {
      vec3 q=fract(vec3(p.xyx)*vec3(${x},${y},${z}));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float reefNoise(vec2 p) {
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(grain(i),grain(i+vec2(1.,0.)),f.x),mix(grain(i+vec2(0.,1.)),grain(i+1.),f.x),f.y);
    }
  `
}
