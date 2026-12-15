import * as T from 'three'
import type { Form } from './tissue.ts'
import type { Recruit } from '../species.ts'

// Sample in the undeformed animal's coordinates. The pigment's fourth
// channel tags light-bearing anatomy independently of surface opacity.
// Keep the brightest points large enough to survive the water bloom filter.
type Organism = Form | Recruit
const patterns: Record<Organism, string> = {
  anemone: `
    // A magenta band just below each pink stinging tip.
    float band = smoothstep(.49,1.21,lamp);
    glow = vec3(1.,.008,.61) * (band*1.71 + .37*smoothstep(.23,.9,lamp));
  `,
  spore: `
    // The inner fold is yellow and the rows of blisters are green.
    float lip = smoothstep(1.72,2.04,lamp)*smoothstep(.31,.8,pigment.g);
    float belly = smoothstep(.23,.65,pigment.g)*smoothstep(.19,.46,lamp);
    glow = vec3(.22,1.,.019)*belly*.29 + vec3(.58,1.,.034)*lip*.79;
  `,
  sponge: `
    // Light leaks down the folded mouth and out through golden pores.
    float mouth = smoothstep(1.12,2.13,lamp)*smoothstep(.22,.59,pigment.g);
    glow = vec3(1.,.33,.009) * (mouth*1.05 + .19*smoothstep(.34,.89,lamp)*pigment.r);
  `,
  maw: `
    // A hot red seam along the trap and warmer highlights inside its teeth.
    float seam = smoothstep(.95,1.32,lamp)*smoothstep(.59,.97,pigment.r);
    glow = vec3(1.,.041,.012)*seam*.89 + vec3(.94,.31,.01)*smoothstep(1.88,2.71,lamp);
  `,
  veil: `
    // Keep the violet net distinct from the chartreuse venom sacs.
    float sacs = smoothstep(.29,.76,pigment.g);
    glow = mix(vec3(.42,.009,1.),vec3(.55,1.,.012),sacs)*smoothstep(.57,2.38,lamp)*1.65;
  `,
  reed: `
    // A pale blue midrib runs inside each of the snapping blades.
    float vein = smoothstep(.24,.89,pigment.g);
    glow = vec3(.015,.28,1.)*smoothstep(.62,1.81,lamp)*.87 +
      vec3(.031,.88,1.)*vein*smoothstep(.61,1.9,lamp)*1.32;
  `,
  clam: `
    // The mantle and lip are luminous, leaving the upper shell dark.
    float mantle = smoothstep(.19,.83,pigment.g);
    glow = vec3(.018,1.,.64)*mantle*smoothstep(.26,1.65,lamp)*1.67;
  `,
  orchid: `
    // Rose on the petal margins, gold at the lure and stamens.
    float fringe = smoothstep(.45,1.49,lamp)*smoothstep(.19,.84,pigment.r);
    glow = mix(vec3(1.,.008,.139),vec3(1.,.48,.025),smoothstep(.09,.42,pigment.g))*fringe*1.78;
  `,
  staghorn: `
    // Fine orange conduits feed the amber reservoirs at the tips.
    float amber = smoothstep(.17,.32,pigment.g);
    glow = vec3(1.,.063,.002)*smoothstep(.23,.84,lamp)*.81 +
      vec3(1.,.39,.012)*amber*(.29+.37*smoothstep(1.,2.2,lamp));
  `,
  drum: `
    // Emerald photosites on the frond margins surround a cyan pressure sac.
    float margin = smoothstep(.17,.63,pigment.r)*smoothstep(.32,.71,pigment.g);
    float sac = smoothstep(.29,.77,pigment.b)*smoothstep(.16,.57,pigment.g);
    glow = vec3(.19,1.,.09)*margin*1.43 + vec3(.008,.82,.74)*sac*1.24 +
      vec3(.004,.61,.22)*smoothstep(.04,.3,pigment.g)*.47;
  `,
  comet: `
    // Blue spine tips, cold glass in the plume. Leave room for the
    // higher emission already built into the densely bundled strike.
    float cool = smoothstep(.24,.82,pigment.b);
    float spine = smoothstep(.22,.87,lamp)*(1.-smoothstep(1.2,2.1,lamp));
    glow = (pigment*vec3(.65,.79,1.)+vec3(.009,.054,.29))*cool*(.21+.88*spine);
    // Ice-blue light follows the pigmented spines through the windup.
    // Keep the shell dark and the brightest strands of the lash distinct.
    float filament = cool * smoothstep(.29,.77,lamp) * (1.-smoothstep(1.35,2.45,lamp));
    glow += solitude * filament * vec3(.22,2.24,2.7);
  `,
}

export const glowTime = { value: 0 }

const materials = new WeakMap<T.MeshPhongMaterial, Map<Organism, T.MeshPhongMaterial>>()
const solitary = new WeakMap<T.Material, T.MeshPhongMaterial>()

// The two sets share one shader program and all geometry. Swapping a mesh's
// material leaves the other Urchins and the portrait template untouched.
export function solitaryGlass(material: T.Material) {
  return solitary.get(material)!
}

export function bioluminescent(kind: Organism, base: T.MeshPhongMaterial) {
  const cache = materials.get(base) ?? new Map<Organism, T.MeshPhongMaterial>()
  const existing = cache.get(kind)
  if (existing) {
    return existing
  }

  const material = base.clone()
  const hot = kind === 'spore' || kind === 'sponge' || kind === 'maw'
  material.customProgramCacheKey = () => 'glow:' + kind + ':' + base.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    base.onBeforeCompile(shader, renderer)
    if (kind === 'comet') {
      shader.uniforms.solitude = { value: 0 }
      shader.fragmentShader = 'uniform float solitude;\n' + shader.fragmentShader
    }
    shader.uniforms.glowTime = glowTime
    shader.fragmentShader =
      'uniform float glowTime;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      {
        vec3 pigment = max(vec3(0.),vColor.rgb);
        float lamp = max(0.,vColor.a);
        vec3 glow;
        ${patterns[kind]}
        // One soft breath over the full preview loop. The brightest
        // organs stay legible through every phase, including pause.
        float breath = .93+.07*sin(glowTime*1.163553 - 3.2*skinPosition.y + skinPosition.x);
        outgoingLight += glow * breath;
        // Compress peak radiance before the water pass samples it for
        // bloom. Scale all channels together to keep the pigment's hue.
        float peak = max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
        float excess = max(0., peak-1.08);
        float limit = ${hot ? '1.28' : '2.64'};
        outgoingLight *= 1. - (excess * excess) / (max(.001,peak) * (limit+excess));
      }
      #include <opaque_fragment>
    `,
      )
  }
  if (kind === 'comet') {
    const bright = material.clone()
    bright.customProgramCacheKey = material.customProgramCacheKey
    bright.onBeforeCompile = (shader, renderer) => {
      material.onBeforeCompile(shader, renderer)
      shader.uniforms.solitude.value = 1
    }
    solitary.set(material, bright)
  }
  cache.set(kind, material)
  materials.set(base, cache)
  return material
}
