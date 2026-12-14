import { stageDarts } from './dart-study.js'
import { stageCrab } from './crab-study.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createModel, species } from './models.js'
import { modelFile } from './stages.js'
import { votes } from './votes.js'

const find = (s) => document.querySelector(s)
const water = find('#water')
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(33, 1, 0.05, 70)
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(1.7, window.devicePixelRatio))
water.append(renderer.domElement)
const control = new OrbitControls(camera, renderer.domElement)
control.enablePan = false
control.minDistance = 2.1
control.maxDistance = 20
control.maxPolarAngle = Math.PI * 0.49
const ocean = new T.Color(0x042736)
scene.fog = new T.FogExp2(ocean, 0.039)
scene.add(new T.HemisphereLight(0xd1faff, 0xb46789, 1.55))
function light(color, power, x, y, z) {
  const sun = new T.DirectionalLight(color, power)
  sun.position.set(x, y, z)
  scene.add(sun)
}
light(0xffeadb, 2.05, -4, 6, 4)
light(0x65eaff, 3.25, 2, 4, -4)
light(0x92baff, 1.1, 6, 0, 2)
const pool = new T.PointLight(0xffffff, 1.5, 3.8)
pool.position.set(0.1, 0.74, 0.5)
scene.add(pool)

const time = { value: 0 }
// Distant sun shafts fade out before they compete with the luminous tissue.
const backdrop = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    transparent: true,
    uniforms: { time },
    vertexShader: `
    varying vec2 coord;
    void main() {
      coord=uv;
      gl_Position=vec4(position.xy,1.,1.);
    }`,
    fragmentShader: `
    varying vec2 coord;
    uniform float time;
    void main(){
      float a=coord.x-.19*coord.y+.009*sin(time);
      float lit=pow(.5+.5*cos(a*41.+sin(a*86.)),5.)+.45*pow(.5+.5*cos(a*119.),8.);
      float power=lit*pow(coord.y,2.)*(1.-smoothstep(.02,1.,abs(coord.x-.29)));
      gl_FragColor=vec4(.21,.82,.88,.09*power);
    }`,
  }),
)
backdrop.frustumCulled = false
backdrop.renderOrder = -4
scene.add(backdrop)
const floor = new T.Mesh(
  new T.PlaneGeometry(90, 90),
  new T.ShaderMaterial({
    uniforms: { time, tone: { value: pool.color } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
    varying vec3 p;
    void main() {
      vec4 world=modelMatrix*vec4(position,1.);
      p=world.xyz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
    fragmentShader: `
    varying vec3 p;
    uniform float time;
    uniform vec3 tone;
    float wave(vec2 uv) {
      return sin(uv.x*2.3+sin(uv.y*3.4)+.18*time)+cos(uv.y*2.1+cos(uv.x*2.2-.15*time));
    }
    void main() {
      vec2 P=p.xz;
      float d=length(P);
      float k=wave(P)+.49*wave(P*2.31);
      float grain=fract(sin(dot(floor(P*220.),vec2(127.1,311.7)))*43758.5453);
      float lines=pow(1.-abs(sin(k*.87)),7.);
      vec3 c=vec3(.004,.062,.079)*(.78+grain*.35+k*.1+lines*.57);
      c+=tone*.14*exp(-1.12*d*d);
      c*=.24+.76*smoothstep(.27,1.45,d);
      gl_FragColor=vec4(c,1.-smoothstep(2.9,8.,d));
      #include <colorspace_fragment>
    }`,
  }),
)
floor.rotation.x = -Math.PI / 2
floor.renderOrder = -3
scene.add(floor)
const stones = new T.Group()
scene.add(stones)
const rock = new T.IcosahedronGeometry(1, 0)
for (let i = 0; i < 90; i++) {
  const angle = i * 2.4,
    r = 0.46 + 1.59 * Math.sin(i * 21.2) ** 4
  const pebble = new T.Mesh(
    rock,
    new T.MeshStandardMaterial({ color: [0x10343c, 0x195059, 0x404057, 0x133f4b][i % 4], flatShading: true }),
  )
  pebble.position.set(r * Math.sin(angle), 0.004, r * Math.cos(angle))
  pebble.rotation.y = i
  const s = 0.018 + 0.081 * Math.cos(4 * i) ** 4
  pebble.scale.set(1.45 * s, s * 0.76, s)
  stones.add(pebble)
}
const dust = new T.BufferGeometry()
const locations = Array.from({ length: 900 }, (_, i) => 5 * Math.sin(i * 311.67 + 13) + (i % 3 === 1 ? 2 : 0))
dust.setAttribute('position', new T.Float32BufferAttribute(locations, 3))
const particles = new T.Points(
  dust,
  new T.PointsMaterial({ color: 0x94fffc, size: 0.017, opacity: 0.38, transparent: true, depthWrite: false }),
)
scene.add(particles)

const tones = ['#57ffd9', '#eead42', '#b0f05d', '#42cbff', '#ffc350', '#ff547f']
const models = new Map()
let stage = 2
let model
// Keep the glow attached to the moving tissue. The exported models also have
// emissive materials, independent of this viewer's soft optical scatter.
const haze = document.createElement('canvas')
haze.width = haze.height = 128
const ctx = haze.getContext('2d')
const falloff = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
for (const [stop, alpha] of [
  [0, 0.86],
  [0.13, 0.57],
  [0.35, 0.22],
  [0.67, 0.045],
  [1, 0],
]) {
  falloff.addColorStop(stop, 'rgba(255,255,255,' + alpha + ')')
}
ctx.fillStyle = falloff
ctx.fillRect(0, 0, 128, 128)
const texture = new T.CanvasTexture(haze)
const poseCrab = stageCrab(scene, texture)
const poseDarts = stageDarts(scene)
function getModel(index, stage) {
  const key = modelFile(species[index][0], stage)
  if (models.has(key)) {
    return models.get(key)
  }
  const entry = createModel(index, false, stage)
  const { root } = entry
  const bulbs = []
  root.traverse((mesh) => {
    if (!mesh.isMesh) {
      return
    }

    const { emissive } = mesh.material
    const intensity = Math.max(emissive.r, emissive.g, emissive.b)
    if (intensity < 0.28 || mesh.material.transparent) {
      return
    }

    const material = new T.SpriteMaterial({
      map: texture,
      color: emissive,
      opacity: 0.32,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
    const sprite = new T.Sprite(material)
    mesh.geometry.computeBoundingSphere()
    const radius = mesh.geometry.boundingSphere.radius
    sprite.position.copy(mesh.geometry.boundingSphere.center)
    const size = Math.min(0.88, 0.37 + radius * 0.98)
    const ratio = mesh.scale
    sprite.scale.set(size / ratio.x, size / ratio.y, 1)
    sprite.renderOrder = 4
    bulbs.push([mesh, sprite])
  })
  for (const [mesh, sprite] of bulbs) {
    mesh.add(sprite)
  }
  models.set(key, entry)
  return entry
}
let index = 0,
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
let active = true,
  slow = false,
  phase = 0
let overhead = false
const select = (button, value) => button.setAttribute('aria-pressed', String(value))
function resetView(top = false) {
  overhead = top
  const fit = [1.77, 1.49, 1.59, 1.95, 1.68, 1.62][index]
  const scale = Math.max(1, fit / camera.aspect)
  const offset = [1.07, 0.54, 0.36, 1.61, 1.04, 0.91][index]
  // Use a common camera for all stages so an upgrade keeps its apparent size.
  const h = model.height + [0.16, 0.12, 0.21, 0.13, 0.3, 0.17][index]
  control.target.set(offset, top ? 0.54 : h, [0, 0.08, 0.74, 0, 0, 0][index])
  const dir = top
    ? new T.Vector3(0, 1, 0.09)
    : new T.Vector3(
        [0.11, 0.31, 0.12, 0.13, 0.26, 0.12][index],
        [0.43, 0.87, 0.37, 0.42, 0.55, 0.36][index],
        1,
      )
  camera.position
    .copy(control.target)
    .addScaledVector(dir.normalize(), (top ? 8.4 : [7.02, 6.66, 7.74, 7.62, 7.25, 7.19][index]) * scale)
  control.update()
  select(find('#above'), top)
}
function resize() {
  camera.aspect = water.clientWidth / water.clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(water.clientWidth, water.clientHeight)
  resetView(overhead)
}
new ResizeObserver(resize).observe(water)

const slug = (s) => s.toLowerCase().replaceAll(' ', '-')
const tabs = species.map(([name], i) => {
  const button = document.createElement('button')
  button.innerHTML = '<i></i>' + name
  button.style.setProperty('--tone', tones[i])
  button.onclick = () => {
    location.hash = slug(name)
  }
  find('nav').append(button)
  return button
})
for (const { name, astra, gemini, lead, sum } of votes) {
  const row = find('tbody').insertRow()
  for (const label of [name, astra, gemini, lead, sum]) {
    row.insertCell().textContent = label
  }
}

const stages = [...document.querySelectorAll('#stages button')]
for (const button of stages) {
  button.onclick = () => {
    stage = Number(button.dataset.stage)
    choose(true)
  }
}
function choose(keepTime = false) {
  if (model) {
    scene.remove(model.root)
  }
  index = Math.max(
    0,
    species.findIndex(([name]) => slug(name) === location.hash.slice(1)),
  )
  model = getModel(index, stage)
  const { root, name, role, description } = model
  scene.add(root)
  pool.color.set(tones[index])
  if (!keepTime) {
    phase = 0
    slider.value = '0'
  }
  tabs.forEach((b, i) => select(b, i === index))
  stages.forEach((b) => select(b, Number(b.dataset.stage) === stage))
  find('h2').textContent = name
  find('#role').textContent = role
  find('#description').textContent = description
  const file = modelFile(name, stage)
  find('#download').href = 'glb/' + file
  find('#download').download = file
  if (!keepTime) {
    resetView(overhead)
  }
}
function buttons() {
  find('#play').textContent = playing ? 'Pause' : 'Play'
  select(find('#idle'), !active)
  select(find('#ability'), active)
  select(find('#slow'), slow)
}
function start(action) {
  phase = 0
  active = action
  playing = true
  buttons()
}
find('#play').onclick = () => {
  playing = !playing
  buttons()
}
find('#idle').onclick = () => start(false)
find('#ability').onclick = () => start(true)
find('#slow').onclick = () => {
  slow = !slow
  buttons()
}
find('#above').onclick = () => resetView(!overhead)
find('#home').onclick = () => resetView()
control.addEventListener('start', () => {
  overhead = false
  select(find('#above'), false)
})
const slider = find('input')
slider.oninput = () => {
  playing = false
  phase = slider.valueAsNumber / 1000
  buttons()
}
window.addEventListener('hashchange', () => choose())
choose()
resize()
buttons()
let previous = performance.now()
function draw(now) {
  const dt = Math.min(0.1, Math.max(0, (now - previous) / 1000))
  previous = now
  const duration = active ? 3 : 4
  if (playing) {
    phase = (phase + (dt * (slow ? 0.5 : 1)) / duration) % 1
    slider.value = String(Math.round(1000 * phase))
  }
  find('#clock').textContent = (phase * duration).toFixed(2) + ' / ' + duration + '.00 s'
  model.pose(phase, active)
  poseCrab(phase, active && [0, 1, 4].includes(index), index)
  poseDarts(phase, index, active)
  time.value = phase * Math.PI * 2
  particles.rotation.y = 0.036 * Math.sin(time.value)
  particles.position.y = 0.06 * Math.cos(time.value)
  renderer.render(scene, camera)
  find('#notice').hidden = true
  requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
