# Reefkeeper

A beautiful 3D underwater tower defense game, playable in a web browser. The project is an opportunity to explore GPT 6.3 Astra's game-building capabilities while making something worth playing.

## Play locally

Explore five reefs with free placement, three living defenses and five waves per level. Each of the six enemy species has a standard and a larger, slower form. All six species have a distinct appearance and name on each reef. Open Counters to see which forms are coming. It runs in a WebGL 2 browser. Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Choose **Continue** to open the **Reef Map**. Start at Sunken Temple and defend the seed through all five waves to lift the fog and reveal the route to the next reef. You can replay any defended reef. The browser saves campaign progress locally on victory.

Use the arrow keys and Enter or click a reef and choose **Defend reef**. Settings controls sound effects, enemy markers and title camera motion. To leave a run, pause and choose **Main menu**. Choose **Continue** and then **Resume** on the active reef to pick up where you left off, including any pending blessing. Confirming a level change or refreshing clears the active run.

Drag a defense card onto the seabed, or select the card and then click to plant. Read its info button for damage, attack interval, range and special effects. Orange dots show how much of the route a defense can reach. Hover over **Upgrade** or focus it with the keyboard to preview the new reach. The solid circle marks current range and the dashed circle shows the next level. Start the wave when ready. Select a planted organism to upgrade or sell it, or change which enemy a coral or spore pod targets. Each surviving wave before the last offers a choice of three blessings. Select the medallions in the lower right to review the blessings you’ve picked.

- **Placement** — An orange ring at the base means enemies swim over that spot and damage the defense once per crossing. Surviving defenses recover between waves. Eels briefly stun defenses they cross, marked by a yellow pause symbol.
- **Counters** — Select the crab beside the wave number to see enemy stats and plan your defense. Arc Coral hits crabs and puffers harder. Spore Pods hit jellies and mantas harder. Tide Anemones slow darts and eels for longer, giving nearby towers more time to fire.
- **Game speed** — Select **1×** or **2×** beside the wave number to change the simulation speed.
- **Speed boosts** — Puffers resist area damage until they dash. Mantas speed up nearby swimmers. Blue chevrons mark a window when blasts and pulses deal 40% extra damage, even to puffers.
- **Mobile** — Play in landscape. On supported touch browsers the game requests fullscreen and landscape orientation when you enter the reef. If the browser keeps the screen upright, turn the device or choose **Continue in portrait**.
- **Mouse or touch** — Drag to pan, right-drag to orbit, and scroll or pinch to zoom. Click or drag on the minimap to travel. On multi-entry maps, tap a numbered gate above the minimap to visit it. Click seed health to find the seed.
- **Keyboard** — Use WASD or arrow keys to pan, + and − to zoom, M for the whole reef and R to reset. Use 1–3 for defenses, Space to start or pause, and Esc to cancel a selection or pause when nothing is selected.
- **Explore** — Pause and choose Explore reef to look around without the combat controls. This option is also available after a win.
- **Checks** — Run `npm test` for the simulation and `npm run build` for type checking and a production bundle. Use `npm run preview` to serve that bundle locally.

## Research and build notes

- [First playable, milestones and browser checks](docs/first-playable.md)
- [Game design and balance](docs/game-design.md)
- [Interface research and design rationale](docs/ui-research.md)
- [Lighting study and performance targets](docs/lighting.md)
- [Engine comparison and asset workflow](docs/technology.md)
- [GPT-6.3 Astra game examples and source review](docs/examples.md)

The original brief follows. The expanded map, free placement, draggable cards and minimap supersede the initial diorama layout. The current build uses fixed waves and blessing offers to test strategy. Random drafts and deck construction remain open.

## Confirmed direction

- Browser play is essential.
- Strong 3D art direction and visual beauty are central goals.
- Underwater reef tower defense is the chosen concept.
- Roguelike and deck-building ideas appeal to the player and should inform exploration.
- Blender may be used to design models and assets, subject to the project's tooling instructions.
- Begin with research, planning, and exploration before implementation.

## Working concept

You are the keeper of a small luminous organism in the ruins of a flooded temple. Plant living defenses to protect it from waves of strange sea creatures. As you survive, your defenses transform the ruins into a flourishing bioluminescent reef.

Building an effective defense should also make the world more beautiful. A successful run ends with a reef that feels alive, shaped by your choices.

### Proposed game loop

1. Inspect the approaching wave and the routes through the ruins.
2. Choose organism or ability cards and spend a limited growth resource.
3. Plant, improve, or combine living defenses.
4. Watch the wave unfold, using a small number of active abilities if they improve the experience.
5. Earn a reward and choose how the reef evolves before the next wave.
6. Survive the final wave or begin another run with different choices.

The card system, randomness, progression, resource economy, and active abilities are proposals to evaluate rather than settled requirements. Explore a focused first version without forcing every genre into it.

### Proposed visual identity

A jewel-like underwater diorama: blue-green depths, weathered temple stone, warm luminous coral, translucent creatures, drifting particles, swaying fronds, and moving patterns of light. Preserve clear enemy silhouettes and attack readability during combat.

An orbiting camera should support both strategic placement and close views of the organisms. The growing reef should provide the main visual payoff, with carefully chosen lighting and motion rather than effects everywhere.

### Candidate organisms

- Electric coral: a branching organism that arcs energy between nearby enemies.
- Grasping anemone: slows or holds enemies near a route.
- Spore launcher: sends luminous projectiles into groups.
- Drifting jellyfish: a possible later support or mobile-defense mechanic.

### Candidate first playable

One handcrafted arena, one protected seed, three defensive organisms, three enemy types, five waves, simple between-wave choices, and a complete win/lose/restart loop. This is a starting scope for planning, not an implementation commitment.

The first visual milestone should demonstrate a compelling camera view, lighting, materials, and living motion. The first gameplay milestone should prove that placement and upgrade choices matter. Both should work smoothly in a real browser.

## Research and planning

Investigate how people are producing impressive 3D web games with GPT 6.3 Astra: concrete examples, source code when available, prompts, asset workflows, iteration methods, and browser verification. Separate evidence from inference and promotional claims.

Recommend a web rendering/game stack, an asset pipeline, a practical art direction, and a staged implementation plan. Explore Blender alongside procedural geometry and suitable existing assets; obey AGENTS.md for every workflow.

Research and planning outputs should be saved under docs/ with linked sources and explicit open decisions.

### Lighting research priority

Lighting is a central research priority explicitly requested by the user. Investigate underwater light shafts, caustics, depth fog, bioluminescence, bloom, shadows, color grading, and translucent materials. Explain how they work together while preserving clear combat and placement feedback.

Compare browser-compatible techniques, baked versus dynamic lighting, practical approximations, quality settings, and performance costs. Recommend an early lighting prototype with clear visual and performance criteria before producing the full asset set.
