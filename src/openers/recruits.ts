import * as T from 'three'
import { instance, offset, radial, seeded, Surface, tau, wave, type Ring } from '../marine.ts'
import { rootedModel } from '../rootedModels.ts'
import { rooted, type Rooted, type Species } from '../species.ts'
import { sporePod, tideAnemone } from './crowns.ts'
import { bioluminescent } from './bioluminescence.ts'
import { cos, sin, PI, tissue, type Stage } from './tissue.ts'

export type Recruit = Exclude<Species, 'coral'>

// Keep the recognizable species colors. Pigment, the brightest organs and
// the reflected color on the sand have different jobs in the water pass.
export const colors = {
  anemone: [0x551546, 0xb83d96, 0xff87cd],
  spore: [0x124437, 0x548e35, 0xc7fc59],
  sponge: [0x732436, 0xe1641a, 0xffc353],
  maw: [0x102e36, 0x09856e, 0xef4528],
  veil: [0x241855, 0x7131b3, 0xb8f430],
  reed: [0x15275b, 0x1556a5, 0x4de7fb],
  clam: [0x4a2449, 0x9c5365, 0x63ffc9],
  orchid: [0x411638, 0xac1858, 0xfa7495],
} satisfies Record<Recruit, number[]>

// Work in rest space to keep highlights and markings attached as the jaw,
// fan, petals and mantle move. Retain the combat mesh and all tip locations.
const markings = {
  sponge: `
    float holes = smoothstep(.72,.975,sin(q.x*1.7+sin(q.z))*cos(q.y*1.84+sin(q.x)+q.z));
    outgoingLight *= 1.-detail*(.68*holes+.12*fibre);
    outgoingLight += vec3(.13,.047,.01)*ridge*detail;
  `,
  maw: `
    float ribs = sin(32.*p.z + 5.*p.x + 1.2*sin(q.y*.81));
    outgoingLight *= .92+detail*(.19*ribs+.22*ridge);
    outgoingLight += vec3(.19,.026,.006)*max(0.,ribs)*vColor.r;
  `,
  veil: `
    float scales = smoothstep(.1,.96,cos(62.*length(p.xy)+sin(16.*p.z)));
    outgoingLight += mix(vec3(.032,.007,.094), vec3(.105,.24,.02),step(.44,vColor.g))*detail*scales;
  `,
  reed: `
    float striation = sin(57.*p.y-28.*p.x+3.*sin(p.z*11.));
    outgoingLight *= .92+detail*.18*striation;
    outgoingLight += vec3(.03,.26,.37)*edge*smoothstep(.14,.9,vColor.b);
  `,
  clam: `
    float nacre = .5+.5*cos(length(p.xz)*68.+p.y*15.+2.*cell);
    outgoingLight += (.08+.31*edge)*mix(vec3(.16,.03,.24),vec3(.04,.39,.3),nacre);
  `,
  orchid: `
    float grainLine = cos(21.*p.y+32.*p.z+1.3*sin(26.*p.x));
    outgoingLight *= .93+detail*(.16*grainLine+.15*fibre);
    outgoingLight += vec3(.37,.044,.13)*edge*vColor.r;
  `,
}

function surface(kind: Rooted) {
  const mat = tissue.clone()
  mat.side = T.DoubleSide
  mat.customProgramCacheKey = () => 'recruit-' + kind
  mat.onBeforeCompile = (shader, renderer) => {
    tissue.onBeforeCompile(shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float organ = smoothstep(.93,2.51,vColor.a);
      float height = smoothstep(.06,1.21,p.y);
      outgoingLight *= (.72 + .21*height + .34*organ);
      outgoingLight += organ * .43 * vColor.rgb;
      ${markings[kind]}
      #include <opaque_fragment>
    `,
    )
  }
  return bioluminescent(kind, mat)
}

const materials = new Map<Rooted, T.MeshPhongMaterial>()

// Each colony grows from an uneven reef ledge. Its still parts stay in
// their own shared buffer so turning to fire cannot rotate the rocks.
function bed(kind: Recruit, stage: Stage) {
  const s = new Surface()
  const [dark, mid, light] = colors[kind]
  const random = seeded(mid)
  const width = kind === 'clam' || kind === 'maw' ? 0.76 : kind === 'orchid' ? 0.67 : 0.54
  const stone = [0x3e434b, 0x59434a, 0x426351, 0x493657, 0x4d5960]
  s.oval([0, 0.044, 0], [width, 0.215, width * 0.88], 0x3e3c48, 0.05, 24, (p, c, a) => {
    p.y += 0.038 * sin(7 * a)
    c.multiplyScalar(0.66 + random() * 0.42)
  })
  for (let i = 0; i < 42; i++) {
    const a = i * 2.39996
    const w = 0.044 + 0.098 * random() ** 2
    const p = radial(a, width * (0.58 + 0.49 * random()), 0.037)
    s.oval(p, [w, w * 0.83, w * 1.04], stone[i % 5], 0.11, 7, (v, c) => {
      v.y += w * (random() - 0.5) * 0.33
      c.multiplyScalar(0.7 + random() * 0.53)
    })
  }
  // Curved buttresses continue the pigment of the stem into the rock.
  for (let i = 0; i < 13; i++) {
    const a = (tau * i) / 13
    const r = width * (0.73 + 0.31 * random())
    const w = 0.06 + 0.035 * random()
    s.sweep(
      [
        [radial(a, 0.09, kind === 'anemone' ? 0.53 : 0.32), w * 1.41, dark],
        [radial(a + 0.16, 0.21, 0.234), w * 1.44, mid, 0.12],
        [radial(a - 0.07, r * 0.7, 0.14), w * 0.98, dark],
        [radial(a, r, 0.028), w * 0.79, stone[i % 5]],
        [radial(a + 0.063, r + 0.058, -0.041), 0, stone[i % 5]],
      ],
      8,
    )
  }

  if (kind === 'anemone') {
    s.sweep(
      [
        [[0, 0.12, 0], 0.31, dark],
        [[0, 0.42, 0], 0.29, mid],
        [[0, 0.58, 0], 0.44, 0x791d62, 0.24],
        [[0, 0.67, 0], 0.41, 0xbb4788, 0.48],
        [[0, 0.64, 0], 0.22, 0xe08989, 0.31],
        [[0, 0.68, 0], 0.11, 0xffb99c, 0.81],
        [[0, 0.56, 0], 0.06, 0x371342],
        [[0, 0.53, 0], 0, 0x241536],
      ],
      72,
      (p, c, a) => {
        const fold = cos(18 * a)
        p.x *= 1 + 0.06 * fold
        p.z *= 1 + 0.06 * fold
        c.multiplyScalar(0.84 + 0.33 * fold)
      },
      true,
    )
  }

  const n = 6 + stage * 2
  for (let i = 0; i < n; i++) {
    const a = 2.4 * i
    const r = width * (0.72 + random() * 0.31)
    const h = 0.145 + random() * 0.19
    if (kind === 'sponge' || kind === 'spore') {
      // Clusters of hollow, tapered filter chimneys.
      const w = (kind === 'sponge' ? 0.058 : 0.033) + 0.02 * random()
      const tip = radial(a + 0.12, r + 0.079, h + 0.055)
      s.sweep(
        [
          [radial(a, r * 0.81, 0.04), w * 1.19, dark],
          [radial(a + 0.035, r, h * 0.69), w * 1.43, mid, 0.26],
          [offset(tip, a, -0.02, -0.049), w * 0.85, mid, 0.44],
          [tip, w, light, 0.85],
          [offset(tip, a, 0, 0.003), 0.72 * w, mid, 0.4],
          [offset(tip, a, -0.025, -0.068), 0, dark],
        ],
        10,
        undefined,
        true,
      )
    } else if (kind === 'clam') {
      // Small stepped oyster shells line the hinge.
      const p = radial(a, r, 0.086)
      for (let j = 0; j < 3; j++) {
        s.oval(
          offset(p, a, -j * 0.025, j * 0.036),
          [0.127 - 0.019 * j, 0.041, 0.105],
          j === 2 ? 0xc68179 : dark,
          0.14,
          10,
          (v, c, t) => {
            v.y += 0.024 * cos(5 * t)
            c.multiplyScalar(0.86 + 0.19 * sin(6 * t))
          },
        )
      }
    } else if (kind === 'veil' || kind === 'anemone') {
      const base = radial(a, r, 0.043)
      for (let j = 0; j < 3; j++) {
        const bud = offset(base, a + j * 2.11, 0.06, (j === 0 ? 1 : 0.61) * h)
        const w = 0.036 + random() * 0.03
        s.sweep(
          [
            [base, w, dark],
            [offset(bud, a, -0.026, -0.105), w * 0.88, mid],
            [bud, w * 0.21, mid],
          ],
          7,
        )
        s.oval(bud, [w, w * 1.37, w], j === 0 ? light : mid, j === 0 ? 0.87 : 0.3, 7)
      }
    } else {
      // Curled sepals under the orchid, red feelers around the trap
      // and an upright blue rosette under Snapreed's blades.
      const leaf: Ring[] = []
      const reed = kind === 'reed'
      const length = reed ? 0.62 + 0.34 * random() : kind === 'maw' ? 0.21 + random() * 0.22 : h + 0.18
      for (let j = 0; j <= 12; j++) {
        const u = j / 12
        const v = sin(u * PI)
        const angle = a + 0.25 * u + 0.115 * v
        const p = radial(angle, 0.2 + (r - 0.11) * u + 0.14 * v, 0.075 + length * u - 0.082 * u ** 4)
        const w = kind === 'maw' ? 0.034 * (1 - u) : (0.021 + 0.074 * v) * (1 - u ** 4)
        leaf.push([p, w, j < 4 ? dark : j < 10 ? mid : light, 0.1 + 0.77 * u ** 3, w * 0.38])
      }
      s.sweep(leaf, 7, (_, c, t) => c.multiplyScalar(0.87 + 0.32 * cos(t * 3)))
      if (kind === 'maw') {
        s.oval(leaf[12][0], [0.023, 0.035, 0.023], light, 1.23, 6)
      }
    }
  }
  return s.mesh(tissue)
}

export function recruit(kind: Recruit, stage: Stage) {
  const base = instance('study:foot:' + kind + stage, () => [bed(kind, stage)]).actor
  if (rooted(kind)) {
    const model = rootedModel(kind, stage)
    const mesh = model.root.children[0].children[0] as T.Mesh
    const mat = materials.get(kind) ?? surface(kind)
    materials.set(kind, mat)
    mesh.material = mat
    model.root.add(base)
    return model
  }

  const { root, actor } = instance('study:' + kind + stage, () => {
    const moving = kind === 'anemone' ? tideAnemone(stage) : sporePod(stage)
    moving.material = bioluminescent(kind, tissue)
    return [moving]
  })
  // The motion rig expects a fixed body followed by its deforming crown.
  const crown = actor.children[0]
  actor.add(base, crown)
  return {
    root,
    animate(time: number) {
      wave(crown, (time + root.position.x * 0.63 + root.position.z) * (kind === 'anemone' ? 1.835 : 1.09))
    },
  }
}
