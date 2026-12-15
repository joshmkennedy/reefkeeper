# Reefkeeper playtest notes

> This historical milestone describes the original free-placement prototype. For current play, see the [expedition guide](../README.md#how-an-expedition-works).

## Free-placement build

The [map](../src/layout.ts) spans 54 by 32 units. The route winds for approximately 98 units from the western gate to the eastern seed. Use [camera and minimap controls](../src/navigation.ts) to move between them. [Game design](game-design.md) describes the placement limits, priorities and tested strategies.

The seabed has a rippled sand channel, soft caustics and arrows. [Water rendering](../src/water.ts) adds bloom around bright tissue and uses scene depth to fade the perimeter to black. The controls stay outside the lighting pass.

The ten simulation tests include a full five-wave win. Local browser checks covered free placement by pointer drag and card selection, overlap and seed rejection without payment, info panels, target selection, minimap travel, zoom, the first reward and the edge fade. Desktop viewport resizing covered portrait and landscape layouts. Performance and physical touch input still need device testing.

## Original fixed-site prototype

The rest of this document records the earlier prototype and its measurements. The fixed-site instructions only apply to that build.

The [original brief](../README.md#confirmed-direction) leaves the mechanics open. This build tests one idea. When a player chooses a good spot for a living defense, they should be able to see why it worked and enjoy the change it made to the reef.

### Milestones

1. **A readable arena.** Build the gate, seed, one curved lane and planting sites. Look from the opening camera and a lower orbit. The first lighting pass exposed a shader compilation problem. After fixing it, the arch and seed were visible at opposite ends of the lane. The launch camera places the buy controls below the action.
2. **A meaningful placement.** Keep the route fixed and compare equal spending in different positions. Two coral placements covering the central bends can win where a pair on the outside fails. Keep testing the difference as balance changes.
3. **A complete run.** Add the other defenses, wave previews, rewards, growth and both endings. Let a player sell between waves without losing pearls, so a mistaken placement is reversible. Keep the offers fixed while testing this economy.
4. **Playtest before expanding.** Ask a first-time player to find the seed and predict the reach of a defense. Watch whether they buy an upgrade without coaching and can explain a leak. Record which choices change on a second run. Consider a randomized draft if the same opening and rewards win too consistently. A second arena, saved progression and a deck remain open choices.

### How the build fits together

- [Layout](../src/layout.ts) supplies a sampled curve and nine planting sites. [Combat](../src/game.ts) runs at 60 simulation steps per second and can run without a browser.
- [World](../src/world.ts) paints moving highlights on the floor and paving with a world-space shader. A directional light casts a cached 1536-pixel shadow map from the temple. Cool ambient light, local contact shadows, a warm point light, translucent shafts, motes and additive sprites shape the depth. The build uses direct WebGL 2 rendering. Full-screen bloom and alternate tone maps remain experiments in the [lighting study](lighting.md).
- [Temple](../src/temple.ts), [reef](../src/garden.ts) and [creatures](../src/creatures.ts) generate their geometry locally. The cards use portraits rendered from the same models. Progress changes the scenery, while planting sites, species and upgrade levels determine the main silhouettes.
- [Actors](../src/actors.ts) connect combat to the 3D scene. [Controls](../src/main.ts) and the [HUD](../src/hud.ts) handle camera movement, payments, the next wave and starting over. The build caps display density at 1.5 and the render buffer at approximately 2.5 million pixels.
- [Tests](../tests/game.test.ts) cover the economy, deterministic timing, leaked enemies, reward transitions, a full win, strategy differences and delayed spore damage.

### Reproduce the browser checks

Run `npm run build`, then `npm run preview`. Start with a fresh page. Each plus sign must line up with a gold ring before moving the camera. Drag and zoom, use the crosshair to reset, and try the following.

- **Win.** Place Arc Coral at site 4 and Tide Anemone at site 7, using the button accessibility labels. These are the two central sites inside the bends. Choose the first blessing after each wave. Plant Spore Pod at site 6 after wave one. Upgrade the coral, then the pod, then the coral again after waves two through four. Check for a victory at full health.
- **Loss.** Restart, plant a coral, start the wave, then sell immediately. All ten darts can reach the seed. Play again and verify ten health, sixty pearls, nine empty sites, normal speed and an empty route.
- **Controls.** Try both site-first and card-first placement. Pause during combat, explore the reef, return and resume. Compare the overview at desktop, phone portrait and phone landscape sizes. Check whether the top bar or build controls cover any planting sites.

Browser frame intervals can include preview scheduling and stalls outside the game's rendering work. Use a foreground device for the full timing study in [lighting.md](lighting.md). Human playtesting and a physical phone check remain open.

### Local observations on December 12, 2026

The production preview completed the mixed-defense run above using the on-screen controls at 2× speed. It ended with 10 health. Explore reef opened from the victory dialog. Returning and playing again cleared the enemies, restored the starting resources and reset speed to 1×. An earlier browser pass verified the immediate-sale loss and reset. All seven automated simulation tests passed.

The 1280 × 800 preview reported Apple M1 via ANGLE Metal. In one 351-interval sample during wave five, median frame time was 16.7 ms and the 95th percentile was 67.1 ms. Later samples had gaps around 500 ms. The collaborative preview also stopped delivering regular frames between some interactions. The cause is unresolved. These samples fall short of the proposed smoothness target and cannot separate preview scheduling from game or GPU work. Next, profile the same wave in a foreground browser with a performance trace and compare the cost of shadows, resolution and overlapping translucent enemies. In dense groups the jellyfish can also hide a crab beneath them.

I checked layouts at 375 × 667 and 844 × 390 by resizing the desktop browser. Physical touch input and mobile GPU performance still need testing.
