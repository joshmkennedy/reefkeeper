# From a click to a saved expedition

[Handbook](handbook.md) · [Tooling](tooling.md) · [Performance history](performance.md)

Read this when deciding where a change belongs. Paths in this guide are relative to [src](../src/) unless indicated. The walkthrough follows a new combat 21 expedition at `fd9c208`. Look up the active versions before diagnosing another build.

## Trace the state

| Boundary | Owner | What crosses it |
| --- | --- | --- |
| Browser entry | [boot.ts](../src/boot.ts), [session.ts](../src/session.ts) | The history route loads its own viewer. Normal startup prepares the save or practice session before importing the 3D game. |
| Browser orchestration | [main.ts](../src/main.ts) | Owns the renderer, active Expedition and Game references, input, history, audio, clocks, pause, transitions and redraw. Follow `action`, `plant` and the animation loop for command order. |
| Interface | `menu/menu.ts`, `menu/atlas.ts`, `menu/lineage.ts`, `hud.ts`, `expeditionPanels.ts`, `combatReport.ts` | Present offers, costs, range, previews and outcomes. Use the same legality and pricing methods as the action, including keyboard and drag paths. |
| Expedition | [expedition.ts](../src/expedition.ts), [expeditionTypes.ts](../src/expeditionTypes.ts) | Owns route index, colony, current Game, draft, shop and result. Carries health, wallet, roster and mutations. Settles the reef and changes boards. |
| Reef simulation | [game.ts](../src/game.ts), `rooted.ts`, `species.ts`, `combatStats.ts` | Owns time steps, spawns, paths, placement, targeting, damage, statuses, purchases, leaking swimmers, blessings and combat events. Keep this path usable from Node. |
| Draft and progression | `offers.ts`, `mutations.ts`, `rewards.ts`, `lineage.ts` | Draws and requirements, temporary benefits, bounty and persistent discovery. Follow the effect into combat or pricing to verify it actually works. |
| Board | `layout.ts`, `alternateCharts.ts`, `combat23Charts.ts`, `previousCharts.ts`, `schools.ts`, `encounters.ts`, `random.ts` | Chart and routes, authored groups, seed-dependent choices, releases, variants and previews. A preview and its actual wave must agree. |
| Presentation | `actors.ts`, `creatures.ts`, `turretMotion.ts`, `attackEffects.ts`, `impactTiming.ts` | Read simulation state and events to show movement, reactions and attacks. Keep transient graphics out of saves and gameplay RNG. |
| Environment | `scenery.ts`, `garden.ts`, `temple.ts`, `world.ts`, `water.ts`, `turretLight.ts` | Generate physical surroundings, lighting and composite. Navigation uses `navigation.ts` and `cameraBounds.ts`. Check `rockFootprints.ts` and `gardenClearance.ts` when art changes legal sites. |

**Common wrong turns.** The playable route follows `Expedition` and `expeditionTypes.ts`. The old `campaign.ts` has its own tests. For blessing odds and timing, follow `rewards.ts` into Game. For the card image and text treatment, follow `blessings.ts` and `relics.ts`. A missing shell wallet can identify a legacy pearl shop. Zero shells in a current wallet means the player spent them.

### One wave, three clocks

1. A command enters through the HUD, pointer or keyboard. The game checks legality. For a drag, the frame loop samples the latest pending position and release tests its own coordinates. Keep the visible warning, actual placement and headless legality in agreement.
2. `Expedition.start()` starts combat. The browser calls `Expedition.update(dt * speed)`. `Game.update` accumulates time and advances in **1/60 second** steps. The [headless Trial](../tools/agent/play.ts) drives the same underlying rules. A standalone Game can select legacy combat 1. Use Expedition for a current-rules reproduction and check the resulting version.
3. [frameClock.ts](../src/frameClock.ts) schedules active frames at 60 Hz and ambient at 30 Hz, skips repeated still frames and clamps elapsed time to 0.1 s. Hidden, blocked and lost-context paths stop work. Background time should never advance a battle on return. A fully covering Reef Map skips the 3D pass. [Render scale](../src/renderScale.ts) reduces supersampling during sustained slow play. The camera, HUD and pointer still use CSS pixels.
4. The simulation can resolve a hit before its visible projectile arrives. `impactTiming.ts` and the actor presentation delay the visible reaction and death to contact where needed. Traveling attacks already resolved on contact need no second delay. Avoid changing simulation damage timing to fix a visual mismatch.
5. `Expedition.settle` handles loss, stranding, bounty, recovery, evolution and victory. A settled wave triggers a checkpoint immediately. Wait for the last visible death and one unscaled visible second before revealing the next action. [waveTransition.ts](../src/waveTransition.ts) guards the entrance for 500 ms with choices or 250 ms otherwise. Pointer activation needs a fresh press. Check held keys, a press before reveal with release afterward, and 2× speed.

### Reef changes stay on the same page

Trace `arriveAtMap` → `saveArrival` → `preparer.prepare` → `switchScenery` in [main.ts](../src/main.ts). Follow new game, continue and practice paths separately through their own callers, including `openBoard`. A new opener becomes a commitment at **Defend reef**. Backing out of selection must preserve the old expedition.

- [sceneryPrep.ts](../src/sceneryPrep.ts) snapshots map data for one reusable [module worker](../src/sceneryWorker.ts). It builds garden and temple arrays and transfers their buffers. It coalesces matching work, ignores stale replies and falls back to building on the main thread if unavailable. Keep worker data transferable and update the transfer list for new buffers.
- [Garden life](../src/gardenLife.ts) chooses one grown colony in view every 15–30 seconds of unpaused play. [Garden tiles](../src/garden.ts) record vertex ranges and tube openings during generation. When a gesture leaves the camera view, advance its clock without updating its pose. Restore modified geometry once at the end, even offscreen. Omit the camera to disable gestures for reduced motion.
- Continuous motion uses the same camera-culled tiles. The garden vertex shader blends toward a second pose for tendrils, bells, kelp edges, sea star arms and urchin spines. The worker transfers displacement and phase once in four signed bytes per vertex on tiles with moving parts. Other tiles use a constant zero attribute. Keep roots fixed and scale this motion by colony growth and the same reduced-motion setting.
- On a different map, dispose navigation and HUD bindings and terrain-owned resources. Keep the renderer, canvas, audio, water composite, actor pools and animation loop. Rebind bounds, camera, portraits, HUD and input to the new map. Refresh shadows and frame timing. Verify that selections, targeting, dying actors and drags cannot carry over.
- [Swimmer warmup](../src/swimmerWarmup.ts) prepares one lit model at a time during idle periods using the water render target. Start cancels pending work without waiting for compilation. The cache lasts for one WebGL context.
- Menu compilation includes the polyp. On boards that skip it, use idle time after the upcoming school or a paused wave to prepare the polyp if the reef has a suitable tube and motion is enabled. Reset preparation when changing scenery or losing the WebGL context. On context loss, release scene buffers and water targets while keeping the scene attached for restoration.
- [Navigation](../src/navigation.ts) recalculates the haze range on resize and sets a shared haze strength as the player zooms. [Actors](../src/actors.ts) use the swimmer's camera-space depth for wakes and bars. [Water](../src/water.ts) uses the depth texture per pixel and reuses the highlight filter's neighbors for softening. [Live swimmer materials](../src/marine.ts) mark opaque bodies with zero alpha in the intermediate target. Keep translucent fins and portraits on their original blending paths. Only the gameplay camera supplies a haze range.
- Shared objects can outlive one reef. Check ownership in [scenery.ts](../src/scenery.ts) before disposing a texture. Returning to the same map also exercises a path that skips terrain rebuilding. Test both, including interrupted warmup and a worker failure.

## Four identities to record when reproducing a bug

| Identity | Where to look | Why |
| --- | --- | --- |
| Served build | [tools/revision.ts](../tools/revision.ts), [Vite config](../vite.config.mjs), local play history | Short Git revision plus a digest of sorted paths and contents of JS, TS and CSS under src. A preview serves a built directory. Changing source does not rebuild it. The digest excludes docs, static assets and harness code. |
| Rules and chart | `game.combatVersion`, `chartVersion`, `routeFor`, `chartVersionFor` | A current browser can resume older prices, routes, waves, offers or effects. A chart and combat version have different lifetimes. |
| Run and conditions | History run ID, seed, mode, Lineage effects, entry wallet, roster, wave, action times | Practice, automated checks, natural expeditions and forced loadouts answer different questions. A seed alone cannot reproduce player decisions. |
| Save revision | [save.ts](../src/save.ts), [session.ts](../src/session.ts) | A concurrency check for competing tabs. It is independent of the build and combat version. |

**Layout selection.** `chartVersionFor(version, reef, seed)` selects each reef separately. Combat 24 draws from `currentCharts(reef)` with chart 4 for the original, 7 for the second, and 8 for the third except Mirror, which keeps chart 6. Combat 23 still draws from 4, 5 and 6. Versions through 22 use a fixed chart. The first map preview and Defend share a pending seed. On arrival, save the active chart. Validate it against the seed and reef before loading. Keep the chart IDs and geometry stable for replays. New paths also need corresponding overhead images in `public/charts` for the atlas, minimap and recaps.

**Save ownership.** Session queues checkpoints after actions, at settlement and about once per second during combat. It handles retries, another tab replacing the record and explicit temporary tab storage. Save code validates stored and incoming records and checks the revision when updating IndexedDB. Preserve the detached snapshot across async writes. Practice runs separately. Verify a failed save, tab return and interrupted transition before changing this flow.

**Evidence ownership.** `recordPlay.ts` and `playtest.ts` feed the local journal or the separate [remote campaign summary](remote-playtests.md). The summary passes through `remoteSchema.ts` and `remoteDelivery.ts` to [the Worker](../worker/index.ts). `history.ts`, `historyReplay.ts` and `playtestReport.ts` help reconstruct decisions. The [journal](playtesting.md) can have gaps and is separate from progress. Never recover a save by guessing from a partial log. The in-game turret report uses `combatStats.ts` and `combatReport.ts`. Verify individual and species totals, including sold or destroyed plants.

## Change recipes

| Change | Implementation checks | Focused tests under [tests](../tests/) (append `.test.ts`) |
| --- | --- | --- |
| New persistent rule | Decide if old runs must retain prior behavior. Follow the version list and dispatch in `expeditionTypes.ts`. Preserve legacy defaults. Trace snapshot, validation, restore, replay and agent starts. | save, checkpoint, expedition, expeditionCombat, agentPlay, playtest |
| Species or mutation | Registration and requirements → natural offers and cap → effect and cost → inspector, report, Lineage and visible cue. Check missing partner, stacked modifiers, timing, reset and save midway. | offers, recruitment, mutationCombat, openerCombat, rooted, lineage, combatEvents |
| Route or school | Version the chart when required. Check actual route length, swift turns, crossing damage, preview counts, gates, terrain clearance and camera. Recheck changed balance rows. | routes, layout, swimSpeed, crossings, placement, gardenClearance, navigation, reefProgression |
| New effect or model | Follow `openers/`, `organisms/`, `rootedModels.ts`, `openerEffects.ts`, `rootedEffects.ts` or `enemies/`. Compare silhouettes, poses, glow and release timing in [real combat](performance.md). | actorUpdates, actorView, turretMotion, turretLight, openerEffects, rendering, waveTransition |
| Transition, HUD or input | Exercise title, fresh selection, resume, repeat map visits, practice exit, focus, hidden tab, 1× and 2×. Look for duplicate handlers and a stale scene. | menu, atlas, navigationInput, focus, sceneryPrep, frameClock, waveTransition |

Run the relevant tests first, then the [full checks](tooling.md). A passing simulation cannot verify browser storage, WebGL, an input race or the player's understanding of an effect.
