# Reefkeeper play and development guide

A beautiful 3D underwater tower defense game, playable in a web browser. The project is an opportunity to explore GPT 6.3 Astra's game-building capabilities while making something worth playing.

**Working on Reefkeeper?** Start with the [developer handbook](handbook.md) for player goals, balance decisions and open questions. Jump to [architecture](architecture.md), [tools and commands](tooling.md), [performance history](performance.md) or [deployment](deployment.md).

## Play locally

Protect five reefs through ten waves each. The seeds share one health pool. Keep it alive through **Crown Trench** to win the expedition. Use a WebGL 2 browser, Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Choose **New expedition**, then pick Arc Coral, Drum Kelp or Glass Urchin to open the Reef Map. **Defend reef** locks in that species for all five reefs and enters Sunken Temple. Your first expedition starts with 60 pearls, 10 seed health and an empty board.

On the first expedition in a fresh browser save, the camera shows the seed, then the gate where enemies enter. Short prompts guide you through planting, inspecting a turret and starting wave one. Upgrading is optional. **Skip tutorial** dismisses the guide permanently for that save. If you leave mid-tutorial, **Continue** resumes it. Practice and later expeditions skip it.

The camera starts at half zoom and settles over the center after the tour. Click, scroll or press a key to take control immediately. Reduced motion skips the tour. Drag a card onto the seabed, or select it and click to plant. Inspect a turret to upgrade, sell or change its target. Sales close when the final wave of each reef starts. Hover over **Upgrade** or focus it with the keyboard to preview its new reach. Start each wave when ready.

### Review a playtest

Local development and preview builds record your games on this computer. Press **F** on the reef to flag a moment. Open **Settings → Open local play history** to review placements, decisions, leaks, wave results and mutation activations. See [playtest history](playtesting.md) for reports and storage. For a fixed practice reef with Arc Coral and all eight recruits, open `/?practice=kelp`. Compare the starters at Temple with `/?practice=temple&opening=drum` or test a particular roster with `/?practice=crown&roster=urchin,clam,reed`. Practice has a separate budget.

Select a recorded game and choose **Turret report** beside the replay slider to compare completed waves, including losses. Earlier recordings without turret counters still have their replay.

### Test balance with agents

Run `npm run choices` for 648 fixed wave replays without model calls. The [choice study](research/choice-study.md) compares placement, recruitment, mutations and spending, then checks full expeditions with real offers.

Run `npm run balance -- --lanes` for the short geography controls, or `npm run balance -- --check` to compare all named cases with the saved results. See the [test matrix](research/balance-matrix.md) and [balance guide](balance.md) for the questions, measured outcomes and larger comparisons.

Fresh simulations default to **no Catalysts**. For a separate comparison with every unlock, add `--catalysts=all` to `pace`, `board` or `codex` using the same seed.

Use `npm run arena -- pace --reef=ember` to compare waiting, investing and covering more of the route [wave by wave](agent-playtesting.md#test-the-pacing-of-an-authored-reef). Run `npm run arena -- bench` for the archived five-wave Ember comparison. Use `npm run arena -- codex --models=gpt-6.1-terra --efforts=high` for a fresh random expedition without a browser. See [agent playtesting](agent-playtesting.md) for controlled loadouts, matched seeds, replay and watching a wave in the browser.

### How an expedition works

The game saves each evolution and opens the next map in the same browser page. Each reef keeps its landmarks. From Kelp onward, the incoming schools vary by expedition. Check the portraits and counts for each route before starting a wave.

| Reef | Swimmer routes | Bounty after wave 10 | Next stop |
| --- | --- | --- | --- |
| Sunken Temple | One gate and one winding route | 85 pearls, 3 shells | Shop before Kelp |
| Kelp Chasm | The Basin and North cut rejoin for the final bends | 130 pearls, 1 shell | Straight to Ember |
| Ember Atoll | One gate splits into two long rims | 130 pearls, 2 shells | Shop before Mirror |
| Mirror Shoals | Two gates feed a shared channel | 185 pearls, 2 shells | Shop before Crown |
| Crown Trench | Three gates converge at the seed | 100 pearls | Victory |

- **Earn pearls.** Standard swimmers drop 1 pearl. Large swimmers drop 2. Survive each of waves 1–9 for 30 more. Wave 10 pays the reef bounty above.
- **Protect the seed.** Damage carries between reefs. Choose New Bloom or buy a repair to regain health. The Regenerative Bloom Catalyst automatically restores up to 3 health between reefs.
- **Choose one of three random blessings after waves 1, 3, 5, 7 and 9.** The same blessing can return on later waves. Resuming preserves the choices. Long Fronds adds 3 range on Ember and 1.3 elsewhere. Damage, range and attack speed bonuses last until this reef ends. Pearls and healing take effect immediately.
- **Choose one free evolution after each of the first four reefs.** Recruit a new species or mutate one on your roster. Mutations apply to all current and future turrets of the affected species for the rest of the expedition.
- **Build a roster of up to four species.** Your opener takes the first slot. The other two openers stay out of shops and evolution offers. Once you recruit three more species, free evolutions and shops stop offering recruits. You can still plant multiple turrets of each species for pearls. Selling or losing a turret keeps its species on your roster.
- **Spend shells in the reef shop.** The map selects the open shop first. A recruit or mutation costs 2 shells. Spend 1 on support for the upcoming reef, a seed repair or a refresh. You can reopen the shop until you enter the reef. Unspent shells carry forward. Entering Crown closes the last shop.
- **Check the mutation savings.** Each species’ first mutation cuts both upgrade prices by 6 pearls for the expedition. A pair can cover two species at once. Every mutation has a primary effect. Some also improve the entire roster, including future plantings.
- **Choose when to commit.** Recruiting early makes that species’ mutations eligible for later draws. You may never see a particular card. Passing up a recruit leaves a roster slot open and more shells for later, but the same recruit might never return.
- **Plant fresh on each reef.** Keep your roster, mutations, unspent pearls and shared seed health. Every turret starts at level 1 and costs pearls to plant. Buy upgrades again on each reef. During the next preparation you can restore a destroyed turret for half its current replacement price, rounded up. Place it from reserve or sell it for the restoration cost.
- **Move a turret.** Sell and plant again. Before a wave, you get back 95% of the price paid, including upgrades, rounded to the nearest pearl with a minimum cost of 1 pearl. Combat sales return 70% until the final wave begins. Selling is locked during the final wave. Hover over **Sell** to check the exact return.
- **Compare upgrades.** Before discounts, each opener costs 30 to plant, 24 to reach level 2 and 42 to reach level 3. If two turrets of the same species already meet or exceed the target level, the next upgrade to that level costs 18 extra pearls. Levels 2 and 3 count separately. The upgrade button includes discounts and extra costs.
- **Resume or start over.** Pause to return to the main menu. **Continue** opens the map at your saved reef or shop. A resumed battle opens paused. The browser saves commands, wave transitions and periodic combat checkpoints locally. Closing the browser abruptly can lose progress since the last checkpoint. **New expedition** opens the species picker, then the map at Temple. Back keeps your existing save until you choose **Defend reef**.

**Older saves.** Expeditions from the three-reef build still finish at Ember after eight waves. They keep the original single route through Kelp and their shop currency. Ongoing 25-wave expeditions keep five waves per reef. Earlier 50-wave saves keep their original nine blessing choices per reef and enemy health. Start a new expedition to play with the new draws. See [expedition rules](expedition-rules.md#older-expeditions) for earlier prices and blessing schedules.

### Advance your Lineage

Open **Lineage** from the main menu or the expedition recap. Each species and mutation earns Essence once at each milestone. See it offered to earn 1, recruit or acquire it for 2 more, then win with it for another 3. Starting your first expedition discovers the three openers and integrates the one you chose, earning 5 Essence. Your Lineage and unspent Essence survive defeat.

Between expeditions, spend Essence on **Catalysts** in Lineage. All unlocked effects apply together in future expeditions. The [five Catalysts](expedition-rules.md#catalysts) cost 72 Essence in total. Completing all 62 entries earns 372 Essence. Progress stays in this browser. In temporary mode it lasts only until you close the tab.

### Controls and tactics

- **Placement** — An amber base marks a turret on the route. Each swimmer damages it once and slows by 35% for 0.8 seconds. Another crossing during that time still costs the next turret health without extending the slow. Tide’s stronger slow takes precedence. Eels briefly stun turrets they cross. Surviving turrets recover between waves.
- **Inspect a turret** — Select a plant to check its effect in combat. Downstream guides show where Cradle Clam and Mirage Orchid can catch passing swimmers. Spore Pod hits hardest near the center of its blast.
- **Arc Coral** — Normal strikes chain for 100%, 25%, 15% and 10% damage. Every third consecutive strike on the same target is charged. Attacks by other turrets within 4.8 units also fill Living Battery. A full battery charges the next ordinary strike without interrupting the three-hit sequence.
- **Drum Kelp** — Attack speed increases after three and six hits. It can switch targets. A gap over 0.8 seconds resets the rhythm. Echo Beat extends that window to 1.6 seconds.
- **Glass Urchin** — Keep other turrets more than 4.8 units away for Solitude. Cyan spines mean stronger, faster shots. The inner placement ring turns amber when crowded. Every third hit in the blue band, at least 7 units away, deals double damage. Prism Strike raises this to 2.5×. Close hits preserve the charge. Both rhythm and charge reset between waves.
- **Counters** — Select the crab beside the wave number to see enemy stats and plan your defense. Arc Coral hits crabs and puffers harder. Spore Pods hit jellies and mantas harder. Tide Anemones slow darts and eels for longer, giving nearby turrets more time to fire.
- **Game speed** — Select **1×** or **2×** beside the wave number to change the simulation speed.
- **Enemy abilities** — Puffers resist area damage until they dash, when area attacks deal 40% extra damage. The nearest manta within 4.5 units takes 25% of a sheltered swimmer’s damage, up to its remaining health.
- **Mobile** — Play in landscape. On supported touch browsers the game requests fullscreen and landscape orientation when you enter the reef. If the browser keeps the screen upright, turn the device or choose **Continue in portrait**.
- **Mouse or touch** — Drag to pan, right-drag to orbit, and scroll or pinch to zoom. Click or drag on the minimap to travel. On multi-entry maps, tap a numbered gate above the minimap to visit it. Click seed health to find the seed.
- **Keyboard** — Use WASD or arrow keys to pan, + and − to zoom, M for the whole reef and R to recenter at half zoom. Use the number keys for turret cards, Space to start or pause, and Esc to cancel a selection or pause when nothing is selected.
- **Shot previews** — Before a wave, select a planted turret and hover over a lit route dot. See Arc Coral’s first jump range, Spore Pod’s blast area, Venom Veil’s fan or Snapreed’s path. Mirror Fan adds a violet rear sweep. Giant Bloom adds a dashed outer ring for large targets. The preview leaves the target priority unchanged.
- **Feedback** — Open Feedback from the turret report or expedition result. Review the text, add an optional comment, then copy it or download a text file. Cancel discards the comment. Nothing is sent.
- **Escapes** — When a swimmer reaches the seed, check the brief damage notice. Open the latest escape summary from Pause, the blessing screen, defeat or the turret report. Select a route to see the swimmers’ remaining HP and the seed health they took. A clean wave keeps the previous summary.
- **Turret report** — Press T or select the bar chart to pause combat and compare species. Expand a row to see each turret and select its map pin to find it. Filter by reef or wave. The report follows the expedition through saves and stays available on the result screen. On localhost, **Save CSV** exports one row per turret per wave in the current filter.
- **Reading the report** — An attack is one activation, even if it sends two shots. Effects count the swimmers affected or charges used. Mutation triggers count actual benefits such as a rear dose or a second mark use. Hover over a counter for its definition. Damage counts health removed, with the extra damage from marks credited to Sunwell Sponge. The finishing attack gets the kill.
- **Live numbers** — On desktop, select a turret during a wave to watch its damage and kills since planting. Select those numbers to open the report at that turret. Upgrades keep its totals. Selling and planting again starts a new row.
- **Explore** — Pause and choose Explore reef to look around without the combat controls. This option is also available after a win.
- **Checks** — Run `npm test` for the simulation and `npm run build` for type checking and a production bundle. Use `npm run preview` to serve that bundle locally.

## Research and build notes

- [Desktop roadmap · gameplay gaps, polish and finish checks](roadmap.md)
- [State of play · December 13, 2026](state-of-play.md) and [turret attributes](turret-attributes.md)
- [Shared vocabulary](../CONTEXT.md) and [expedition rules and design decisions](expedition-rules.md)
- [Enemies and waves · design decisions](enemies-and-waves.md) and [current enemy attributes](enemy-attributes.md)
- [Reef geography and replayability](geography.md) and [design workbook](research/geography-workbook.md)
- [Materials and art direction](art/turrets/materials.md)
- [Opener balance study](research/opener-balance.md)
- [First playable, milestones and browser checks](first-playable.md)
- [Game design and balance](game-design.md)
- [Turret decisions and concept-art scope](turret-decisions.md)
- [What makes reclaiming a reef feel rewarding?](research/reclaiming-a-reef.md)
- [Expedition progression design draft](research/run-progression.md)
- [Expedition implementation research](research/run-implementation.md)
- [24 mutation and ability specifications](research/mutation-specs.md)
- [Interface research and design rationale](ui-research.md)
- [Desktop UI review · approved screens, capture shortcuts and judge procedure](ui-review.md)
- [Lighting study and performance targets](lighting.md)
- [Engine comparison and asset workflow](technology.md)
- [GPT-6.3 Astra game examples and source review](examples.md)

## Original brief and early proposals

The rest of this document preserves the initial design discussion. The expanded map, free placement, draggable cards and minimap supersede the initial diorama layout. The playable expedition uses five reefs, authored encounters, eleven turret species, 51 mutations and four temporary supports. See [expedition rules](expedition-rules.md) for current decisions.

### Confirmed direction

- Browser play is essential.
- Strong 3D art direction and visual beauty are central goals.
- Underwater reef tower defense is the chosen concept.
- Roguelike and deck-building ideas appeal to the player and should inform exploration.
- Blender may be used to design models and assets, subject to the project's tooling instructions.
- Begin with research, planning, and exploration before implementation.

### Working concept

You are the keeper of a small luminous organism in the ruins of a flooded temple. Plant living defenses to protect it from waves of strange sea creatures. As you survive, your defenses transform the ruins into a flourishing bioluminescent reef.

Building an effective defense should also make the world more beautiful. A successful expedition ends with a reef that feels alive, shaped by your choices.

#### Proposed game loop

1. Inspect the approaching wave and the routes through the ruins.
2. Choose organism or ability cards and spend a limited growth resource.
3. Plant, improve, or combine living defenses.
4. Watch the wave unfold, using a small number of active abilities if they improve the experience.
5. Earn a reward and choose how the reef evolves before the next wave.
6. Survive the final wave or begin another expedition with different choices.

The card system, randomness, progression, resource economy, and active abilities are proposals to evaluate rather than settled requirements. Explore a focused first version without forcing every genre into it.

#### Proposed visual identity

A jewel-like underwater diorama: blue-green depths, weathered temple stone, warm luminous coral, translucent creatures, drifting particles, swaying fronds, and moving patterns of light. Preserve clear enemy silhouettes and attack readability during combat.

An orbiting camera should support both strategic placement and close views of the organisms. The growing reef should provide the main visual payoff, with carefully chosen lighting and motion rather than effects everywhere.

#### Candidate organisms

- Electric coral: a branching organism that arcs energy between nearby enemies.
- Grasping anemone: slows or holds enemies near a route.
- Spore launcher: sends luminous projectiles into groups.
- Drifting jellyfish: a possible later support or mobile-defense mechanic.

#### Candidate first playable

One handcrafted arena, one protected seed, three defensive organisms, three enemy types, five waves, simple between-wave choices, and a complete win/lose/restart loop. This is a starting scope for planning, not an implementation commitment.

The first visual milestone should demonstrate a compelling camera view, lighting, materials, and living motion. The first gameplay milestone should prove that placement and upgrade choices matter. Both should work smoothly in a real browser.

### Research and planning

Investigate how people are producing impressive 3D web games with GPT 6.3 Astra: concrete examples, source code when available, prompts, asset workflows, iteration methods, and browser verification. Separate evidence from inference and promotional claims.

Recommend a web rendering/game stack, an asset pipeline, a practical art direction, and a staged implementation plan. Explore Blender alongside procedural geometry and suitable existing assets; obey AGENTS.md for every workflow.

Research and planning outputs should be saved under docs/ with linked sources and explicit open decisions.

#### Lighting research priority

Lighting is a central research priority explicitly requested by the user. Investigate underwater light shafts, caustics, depth fog, bioluminescence, bloom, shadows, color grading, and translucent materials. Explain how they work together while preserving clear combat and placement feedback.

Compare browser-compatible techniques, baked versus dynamic lighting, practical approximations, quality settings, and performance costs. Recommend an early lighting prototype with clear visual and performance criteria before producing the full asset set.
