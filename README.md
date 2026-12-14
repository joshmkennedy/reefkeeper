# Reefkeeper

A beautiful 3D underwater tower defense game, playable in a web browser. The project is an opportunity to explore GPT 6.3 Astra's game-building capabilities while making something worth playing.

## Play locally

Protect each reef’s seed on an eight-wave expedition from **Sunken Temple** to **Kelp Chasm** and **Ember Atoll**. The first reef has two waves, the next two have three each. Use a WebGL 2 browser, Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Choose **New expedition** and then **Defend reef**. On your first expedition you start with 60 pearls, 10 seed health and Arc Coral. Drag a card onto the seabed, or select it and click to plant. Inspect a turret to upgrade, sell or change its target. Hover over **Upgrade** or focus it with the keyboard to preview its new reach. Start the wave when ready.

### Review a playtest

Local development and preview builds record your games on this computer. Press **F** on the reef to flag a moment. Open **Settings → Open local play history** to review placements, decisions, leaks, wave results and mutation activations. See [playtest history](docs/playtesting.md) for reports and storage. For a fixed practice reef with all nine species and a separate budget, open `/?practice=kelp`.

Select a recorded game and choose **Turret report** beside the replay slider to compare completed waves, including losses. Earlier recordings without turret counters still have their replay.

### Test balance with agents

Run `npm run arena -- bench` for a fast offline Ember comparison. Use `npm run arena -- codex --models=gpt-6.1-terra --efforts=high` for a fresh random expedition without a browser. See [agent playtesting](docs/agent-playtesting.md) for controlled loadouts, matched seeds, replay and watching a wave in the browser.

### How an expedition works

- **Earn pearls.** Standard swimmers drop 1 pearl. Large swimmers drop 2. Survive an intermediate wave for 30 more. Reclaim Temple or Ember for 100 pearls, or Kelp for 135. Between reefs the connected seeds recover up to 2 shared health.
- **Choose a blessing.** Temple and Kelp offer a choice between waves. On Ember, check both incoming schools and choose before planting, then choose again after wave two. You still earn the first wave’s 30 pearls. Long Fronds adds 3 range on Ember and 1.3 elsewhere. Damage, range and attack speed blessings last until this reef ends. Pearls and healing take effect immediately.
- **Choose one free evolution.** After reclaiming Temple and Kelp, recruit a new species or mutate one on your roster. Mutations apply to all current and future turrets of the affected species for the rest of the expedition.
- **Build a roster of up to four species.** Arc Coral takes the first slot. Once you recruit three more species, free evolutions and shops stop offering recruits. You can still plant multiple turrets of each species for pearls. Selling or losing a turret keeps its species on your roster.
- **Spend shells in the reef shop.** Reclaim Temple for 3 shells and Kelp for 2. A recruit or mutation costs 2. Spend 1 on support for the upcoming reef, a seed repair or a refresh. Save any number for the next shop. Entering Ember closes the last shop.
- **Choose when to commit.** Recruiting early makes that species’ mutations eligible for later draws. You may never see a particular card. Passing up a recruit leaves a roster slot open and more shells for later, but the same recruit might never return.
- **Plant fresh on each reef.** Keep your roster, mutations, unspent pearls and shared seed health. Every turret starts at level 1 and costs pearls to plant. Buy upgrades again on each reef. During the next preparation you can restore a destroyed turret for half its current replacement price, rounded up. Place it from reserve or sell it for the restoration cost.
- **Compare upgrades.** Arc Coral costs 30 to plant, 30 to reach level 2 and 42 to reach level 3. Once two turrets of a species have reached a level, each additional one costs 18 extra pearls to reach that level. Levels 2 and 3 count separately. The upgrade button includes the extra cost.
- **Resume or start over.** Pause to return to the main menu. **Continue** opens the map at your saved reef. The browser saves commands, wave transitions and periodic combat checkpoints locally. A resumed battle opens paused. Closing the browser abruptly can lose progress since the last checkpoint. When the seed falls or you cannot field a turret, the expedition ends. A new expedition always starts at Temple.

The reefs keep their landmarks between expeditions. Kelp and Ember draw schools each run. During preparation, Ember shows the swimmers headed for each rim. A saved reef retains its layout, wave plan, prices, combat rules and blessing timing until the next reef. Expeditions started before shells keep their pearl shops through the end of that expedition.

### Advance your Lineage

Open **Lineage** from the main menu or the expedition recap. Each species and mutation earns Essence once at each milestone. See it offered to earn 1, recruit or acquire it for 2 more, then win with it for another 3. Starting your first expedition integrates Arc Coral and earns the first 3 Essence. Your Lineage and unspent Essence survive defeat.

Between expeditions, spend Essence on **Catalysts** in Lineage. All unlocked effects apply together in future expeditions. The [five Catalysts](docs/expedition-rules.md#catalysts) cost 72 Essence in total. Completing all 24 entries earns 144 Essence. Progress stays in this browser. In temporary mode it lasts only until you close the tab.

### Controls and tactics

- **Placement** — An amber base marks a turret on the route. Each swimmer damages it once and slows by 35% for 0.8 seconds. Another crossing during that time still costs the next turret health without extending the slow. Tide’s stronger slow takes precedence. Eels briefly stun turrets they cross. Surviving turrets recover between waves.
- **Inspect a turret** — Select a plant to check its effect in combat. Downstream guides show where Cradle Clam and Mirage Orchid can catch passing swimmers. Spore Pod hits hardest near the center of its blast.
- **Arc Coral** — Normal strikes chain for 100%, 25%, 15% and 10% damage. Every third consecutive strike on the same target delivers a visibly charged attack.
- **Counters** — Select the crab beside the wave number to see enemy stats and plan your defense. Arc Coral hits crabs and puffers harder. Spore Pods hit jellies and mantas harder. Tide Anemones slow darts and eels for longer, giving nearby turrets more time to fire.
- **Game speed** — Select **1×** or **2×** beside the wave number to change the simulation speed.
- **Enemy abilities** — Puffers resist area damage until they dash, when area attacks deal 40% extra damage. The nearest manta within 4.5 units takes 25% of a sheltered swimmer’s damage, up to its remaining health.
- **Mobile** — Play in landscape. On supported touch browsers the game requests fullscreen and landscape orientation when you enter the reef. If the browser keeps the screen upright, turn the device or choose **Continue in portrait**.
- **Mouse or touch** — Drag to pan, right-drag to orbit, and scroll or pinch to zoom. Click or drag on the minimap to travel. On multi-entry maps, tap a numbered gate above the minimap to visit it. Click seed health to find the seed.
- **Keyboard** — Use WASD or arrow keys to pan, + and − to zoom, M for the whole reef and R to reset. Use the number keys for turret cards, Space to start or pause, and Esc to cancel a selection or pause when nothing is selected.
- **Shot previews** — Before a wave, select a planted turret and hover over a lit route dot. See Arc Coral’s first jump range, Spore Pod’s blast area, Venom Veil’s fan or Snapreed’s path. Mirror Fan adds a violet rear sweep. Giant Bloom adds a dashed outer ring for large targets. The preview leaves the target priority unchanged.
- **Turret report** — Press T or select the bar chart to pause combat and compare species. Expand a row to see each turret and select its map pin to find it. Filter by reef or wave. The report follows the expedition through saves and stays available on the result screen. On localhost, **Save CSV** exports one row per turret per wave in the current filter.
- **Reading the report** — An attack is one activation, even if it sends two shots. Effects count the swimmers affected or charges used. Mutation triggers count actual benefits such as a rear dose or a second mark use. Hover over a counter for its definition. Damage counts health removed, with the extra damage from marks credited to Sunwell Sponge. The finishing attack gets the kill.
- **Live numbers** — On desktop, select a turret during a wave to watch its damage and kills since planting. Select those numbers to open the report at that turret. Upgrades keep its totals. Selling and planting again starts a new row.
- **Explore** — Pause and choose Explore reef to look around without the combat controls. This option is also available after a win.
- **Checks** — Run `npm test` for the simulation and `npm run build` for type checking and a production bundle. Use `npm run preview` to serve that bundle locally.

## Research and build notes

- [State of play · December 13, 2026](docs/state-of-play.md) and [turret attributes](docs/turret-attributes.md)
- [Shared vocabulary](CONTEXT.md) and [expedition rules and design decisions](docs/expedition-rules.md)
- [Enemies and waves · design decisions](docs/enemies-and-waves.md) and [current enemy attributes](docs/enemy-attributes.md)
- [Reef geography and replayability](docs/geography.md) and [design workbook](docs/research/geography-workbook.md)
- [First playable, milestones and browser checks](docs/first-playable.md)
- [Game design and balance](docs/game-design.md)
- [Turret decisions and concept-art scope](docs/turret-decisions.md)
- [What makes reclaiming a reef feel rewarding?](docs/research/reclaiming-a-reef.md)
- [Expedition progression design draft](docs/research/run-progression.md)
- [Expedition implementation research](docs/research/run-implementation.md)
- [24 mutation and ability specifications](docs/research/mutation-specs.md)
- [Interface research and design rationale](docs/ui-research.md)
- [Desktop UI review · approved screens, capture shortcuts and judge procedure](docs/ui-review.md)
- [Lighting study and performance targets](docs/lighting.md)
- [Engine comparison and asset workflow](docs/technology.md)
- [GPT-6.3 Astra game examples and source review](docs/examples.md)

The original brief follows. The expanded map, free placement, draggable cards and minimap supersede the initial diorama layout. The playable expedition uses authored encounters, fifteen mutations and four temporary supports. Mirror Shoals and Crown Trench remain available as simulation layouts. Additional species remain proposals.

## Confirmed direction

- Browser play is essential.
- Strong 3D art direction and visual beauty are central goals.
- Underwater reef tower defense is the chosen concept.
- Roguelike and deck-building ideas appeal to the player and should inform exploration.
- Blender may be used to design models and assets, subject to the project's tooling instructions.
- Begin with research, planning, and exploration before implementation.

## Working concept

You are the keeper of a small luminous organism in the ruins of a flooded temple. Plant living defenses to protect it from waves of strange sea creatures. As you survive, your defenses transform the ruins into a flourishing bioluminescent reef.

Building an effective defense should also make the world more beautiful. A successful expedition ends with a reef that feels alive, shaped by your choices.

### Proposed game loop

1. Inspect the approaching wave and the routes through the ruins.
2. Choose organism or ability cards and spend a limited growth resource.
3. Plant, improve, or combine living defenses.
4. Watch the wave unfold, using a small number of active abilities if they improve the experience.
5. Earn a reward and choose how the reef evolves before the next wave.
6. Survive the final wave or begin another expedition with different choices.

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
