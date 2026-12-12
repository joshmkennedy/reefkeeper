# Lighting a playable reef

The brief calls for a beautiful 3D underwater defense game that runs in a browser. This study proposes a look, a rendering budget and a way to test them. The settings below are starting points for comparison. They describe neither measured performance nor a list of shipped features.

## The first view

From a high, oblique angle, frame the entrance against a dark break in the ruins. Lead the eye along pale worn stone to a warm, luminous seed. Let the brightest patch of light on the floor stop just short of it. Place branching coral and the darkest broken pillars near the edges. Behind them, silhouettes should dissolve into blue-green water.

Keep moving patterns off the markers. Reserve a crisp, continuous outline for a selected site, distinct shapes for attacks, and short flashes for hits. A slow wave of light across stone should never look like an incoming attack. As the reef grows, brighten the tips of new branches and add color to their bases. Keep the path and its immediate edges clear.

## Building the light

1. **Shape the ruins.** Aim a cool directional light from above and behind the left side of the arena. Fill shadows with a blue hemisphere light over an indigo ground color. Test rough, nonmetallic stone with a slightly lighter top and dark seams. Bake crevice shading into vertex colors on procedural meshes or an occlusion map on authored ruins. A [light map](https://threejs.org/docs/pages/MeshStandardMaterial.html) can store fixed illumination, but it needs texture memory, mapped surfaces and another bake after changes. Keep light from new organisms dynamic.
2. **Anchor the pieces.** Start with soft, dark contact patches under moving creatures and planted defenses. They work well on flat paving but can hang over ledges. If pillars look weightless, test one tightly framed 1024² directional shadow map. Include only substantial static casters, disable [automatic shadow updates](https://threejs.org/docs/pages/LightShadow.html), and redraw when a caster or light moves. Refreshing every frame adds a depth render of the casters. Avoid shadowed lights on individual organisms.
3. **Give the water depth.** Begin with [distance fog](https://threejs.org/docs/pages/Fog.html) close to the color of the background. Set its near distance around the back of the playable route and fade out the most distant ruins. Check the farthest pad at maximum zoom out. [Exponential fog](https://threejs.org/docs/pages/FogExp2.html) is an alternative for a less abrupt transition but also softens the foreground. Keep a few drifting motes visible against the darker water.
4. **Move the sunlight.** [GPU Gems describes animated projected caustics](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-2-rendering-water-caustics). Try one seamless grayscale web sampled twice in world XZ at different scales and directions. Start at one tile per 30 and 47 seconds. Weight the highlights by the upward-facing normal and sun exposure. Fade them in cracks, on vertical surfaces and near the route. This approximation stays anchored during camera motion. It adds texture reads on receiving surfaces and needs no water simulation.
5. **Suggest shafts through openings.** Use a few tapered, feathered strips aligned with the light, behind the playable area. Test depth, disable depth writes, add very little color and fade at grazing views. Large overlaps waste fill rate and bleach silhouettes. [Screen-space scattering](https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process) can respond to occluders, but repeated image samples cost bandwidth and objects at screen edges can cause flicker. Only prototype a reduced-resolution occlusion pass if the strips break during orbit.
6. **Make the seed glow.** [Emission](https://threejs.org/docs/pages/MeshStandardMaterial.html) makes a surface appear bright independently of scene lighting. Add a radial halo and a separate warm pool on nearby stone to suggest light spilling out. A single short-range unshadowed light is worth comparing when creatures pass close to the seed. Give translucent enemies an opaque colored core, rim highlights and one thin blended shell. Check overlapping shells from both sides. [Object sorting](https://threejs.org/docs/pages/WebGLRenderer.html) cannot solve every intersection, and [physical transmission](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) adds per-pixel work.
7. **Protect color and contrast.** Light in linear space, mark color textures as sRGB and masks as data. Compare Neutral and ACES filmic tone mapping at fixed exposure. Grade first through materials, lighting and fog. Look for separation between coral pink, orange and the warm seed even in highlights. For optional HDR bloom, compare a [blurred mip chain](https://threejs.org/docs/pages/UnrealBloomPass.html) at threshold 1.1, strength 0.3 and radius 0.2 against local halos alone. Raise emission on selected tips until they cross the luminance threshold. Finish with [OutputPass](https://threejs.org/docs/pages/OutputPass.html) for one tone map and sRGB conversion. Composite the interface separately.

## Browser and quality choices

Start with [Three.js WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html), which requires [widely available WebGL 2](https://developer.mozilla.org/en-US/docs/Web/API/WebGL2RenderingContext). Check [context availability](https://threejs.org/docs/pages/WebGL.html) and show a clear compatibility message on failure. Keep direct drawing available if the [floating-point render targets](https://developer.mozilla.org/en-US/docs/Web/API/EXT_color_buffer_float) needed for HDR are unavailable.

[WebGPU](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API) requires a secure context and browser and device support still varies. [WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html) can fall back to WebGL 2. Consider it for a node-based lighting experiment if profiling identifies a need. Custom [onBeforeCompile](https://threejs.org/docs/pages/Material.html) work is specific to WebGLRenderer, so isolate caustic code if using that hook.

| Proposed preset | Pixel ratio cap | Lighting cost to test |
| --- | ---: | --- |
| Light | 1 | Contact patches, one caustic sample, local halos, no shafts |
| Standard | 1.5 | Two caustic samples, sparse shafts, compare cached shadows |
| High | 2 | Trial HDR bloom and one dynamic shadow map separately |

Doubling pixel ratio quadruples the number of pixels at a fixed window size. First remove expensive full-screen effects, then lower resolution. Keep gameplay indicators and the seed readable at every setting.

## First lighting study

Before finishing the asset set, stage one broken arch, two pads, a bend in the path, the seed and a group of overlapping enemies. Freeze time and capture identical frames with base shading, then fog and caustics, then shafts and local glow, then HDR bloom. Repeat from the strategic view, a low side angle and the closest supported zoom. Record a slow orbit to catch sorting, clipping and shimmer.

- **Visual check.** At normal play size, trace the whole route, distinguish an empty pad from an occupied one and locate the seed immediately. Repeat in grayscale. In motion, follow an enemy through the brightest shaft and identify its hit, slow and defeat. Reject a pass if any of those cues disappear.
- **Performance check.** Warm up for 10 seconds, then replay the same crowded 30 seconds three times per preset. Record device, browser, viewport, drawing-buffer size, median and 95th-percentile frame interval, draw calls and triangles across all passes. Frame intervals include scheduling and CPU work. They do not isolate GPU time. Target 60 fps on a laptop at 1440 × 900 with p95 below 20 ms, and 30 fps on a phone with p95 below 36 ms. Retest on actual devices before setting defaults.
- **Open decisions.** Which devices define the minimum tier? How low can the camera travel without revealing flat shafts? Does HDR bloom improve the final wave enough to justify its cost? Keep the simplest version that passes the comparison.
