# Reefkeeper materials and art direction

December 15, 2026 · Revisit this when improving the look of the game, its art direction or its models.

## What to preserve

The [approved model study](openers/models.md) is the reference for silhouettes, the three growth stages and attack poses. Keep the cobalt Glass Urchin distinct from the purple recruits. Its plume winds back slowly before the snap. Leave roots planted as branches and paddles move. Give each species a recognizable source of light on its body, visible through water without a UI outline.

Keep bright details sharp up close. The dark spaces inside Spore Pod folds, between Sunwell Sponge pores and between Reef Maw teeth are part of the design. Favor a narrow glow around those structures. Keep an eye on white clipping, merging halos and sudden flashes. The viewer has a warmer key light and closer shadows than the live reef.

**December 23, 2026.** At a distance the turret tips looked too sharp against the hazy reef. The [water pass](../../../src/water.ts) now softens the light inside planted turrets’ existing light pools as haze increases. Compare the same frame near and far before changing emission on individual models. See the [diffusion check](../../audits/dec23-lag.md#turret-light-in-haze).

Glass Urchin's Solitude state adds cyan light to its spines and moving plume. The shell stays dark. A crowded specimen retains the original cobalt glass. Keep this persistent change distinct from the two charged tips and the brief critical strike. Compare both states together in Temple practice with `?practice=temple&roster=urchin,anemone,spore&pearls=500`.

## Material experiments to try after integration

These are proposals. Start with one specimen per treatment and check the result during play.

| Experiment | First specimen | What the player should see |
| --- | --- | --- |
| Thin surface translucency | Drum Kelp paddles, Mirage Orchid petals, fins and membranes | A thin edge catches light from behind as it bends. The thick rib stays opaque. |
| Subsurface scattering | Reef Maw and Tide Anemone | Light softens into nearby fleshy tissue while the mouth and spaces between arms stay dark. Try a thickness mask before adding a render pass. |
| Surface variation | Sponge, Clam, Kelp and Coral | Porous sponge absorbs light, shell has a curved gloss, kelp shows lengthwise fibers and coral has a rough calcified skeleton. Vary the highlights as the camera moves. |
| Bioluminescent attack response | Arc Coral and Glass Urchin | A pulse travels up branches or through spines as the strike gathers. Connect it to the actual attack clock and charge. It should subside after firing, losing a target, upgrading or pausing. |

## How to judge a change

Use the same scene, camera and pose for each comparison. Check a single level-one plant, a fully grown one, then a crowded mixed group in combat. Inspect placement ghosts, portraits, normal play distance and the farthest overview on a dark and a bright reef. Watch an attack at normal and accelerated speed. Look for a readable silhouette, a clear source of damage and visible swimmers underneath.

Measure frame time, draw calls and triangles in the same crowded scene. Keep the cheaper treatment when the difference disappears at gameplay scale. Recheck water, seed, enemy and environment lighting before changing a scene-wide setting. Use the [desktop review guide](../../ui-review.md) for captures.

## First integration measurements

On December 15, 2026, a desktop WebGL check used Crown Trench at 1280 × 800 CSS pixels, seed 106, overview camera, wave one. The stress setup used 1,200 practice pearls to plant 20 level-two turrets near the center entrance, five each of Coral, Anemone, Pod and Sponge. This deliberately exceeds a typical expedition budget.

- Before the wave, displaying base rings only for selected and exposed plants reduced the scene from 235 to 215 draw calls. The danger marker stays visible on the route.
- With ten swimmers present the scene submitted 322 draw calls and 1,684,250 triangles. A warm series of 30 water composites with a one-pixel synchronous readback on the same scene took a median 10.3 ms. The count comes from the scene pass before the full-screen water passes. The timing includes those passes and excludes simulation, animation updates and DOM work. Background-tab frame scheduling varied substantially. This measurement cannot predict live FPS on another device.
- A separate synthetic volley of 20 simultaneous charged attacks measured only effect geometry. Batching glints reduced Urchin and Coral effects from 23 draws to 4 each. Lower-detail foam drops reduced Drum from 90,720 to 23,520 triangles at two draws.

For the next pass, repeat the scene at the same camera and measure active play on a foreground tab as well. Keep the [model viewer](openers/models.md) for close inspection.
