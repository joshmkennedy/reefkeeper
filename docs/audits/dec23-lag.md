# Camera, placement and wave hitches

**December 23, 2026.** The player reported sluggish panning, zooming, planting and combat on desktop and mobile. The deployed HTML identified build `dc866e1.dcd7be5af6` (combat 22). The local production build of that commit emitted the same entry asset, `index-Dw3PG-T_.js`. This predates the alternate charts. We reproduced intermittent stalls and found a separate limit on busy boards under CPU throttling. No comparison here establishes when the problem began.

## What blocked the frame

The strongest desktop evidence points to first use of swimmer shaders. In one Crown finale, the median interval between game frames was **16.7 ms**. Four intervals exceeded 50 ms. The slowest was **569.8 ms**. Three synchronous WebGL program log queries in that frame occupied 135, 132 and 293 ms. The full scene render and water passes took 565.7 ms of the 566.3 ms callback, including that wait.

| Simulation time | First appearance in school 84 | Callback duration | Time inside rendering |
| ---: | --- | ---: | ---: |
| 0.02 s | Crab and Manta | 193.7 ms | 190.5 ms |
| 1.73 s | Large Manta | 157.4 ms | 154.1 ms |
| 4.72 s | Jelly | 566.3 ms | 565.7 ms |
| 7.12 s | Large Jelly | 172.6 ms | 171.7 ms |

A separate Chrome trace during a wave-one pan captured 162 ms in a GPU command wait inside a WebGL program query immediately after linking. The animation callback took 170 ms. That verifies a blocking graphics call. It does not separate driver compilation time from waiting on earlier GPU work. A repeat in the same browser had a 17.7 ms worst interval during that pan.

The [menu warmup](../../src/main.ts) compiles the scene before these swimmers exist. [Portrait creation](../../src/actors.ts) uses different lighting. The first [live swimmer](../../src/actors.ts) gets [modified materials](../../src/marine.ts) when it spawns. Precompiling portraits alone cannot guarantee those programs are ready.

## Temporary experiment

Before wave start, enumerate distinct species and size variants from [planWave](../../src/encounters.ts), build one model of each for its actual stage, apply `lightSwimmer`, select the [water render target](../../src/water.ts), call `renderer.compileAsync(group, camera, scene)`, restore the prior target and await readiness. The experiment ran only in a disposable build. It kept the existing resolution, shaders, lighting, shadows and game speed.

| Crown wave 10, first 5.6 seconds of wall time | Frames | Median interval | p95 | Worst | Intervals above 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| First observation | 272 | 16.7 | 19.7 | 569.8 | 4 |
| Repeat in same browser | 335 | 16.7 | 17.7 | 39.5 | 0 |
| Experiment A, prepare first | 337 | 16.7 | 17.4 | 17.8 | 0 |
| Experiment B, normal | 335 | 16.7 | 17.5 | 44.9 | 0 |
| Experiment C, normal | 336 | 16.7 | 17.6 | 41.6 | 0 |
| Experiment D, prepare first | 336 | 16.7 | 17.3 | 17.8 | 0 |

Intervals are in milliseconds, measured between callback starts for frames the game actually rendered. Each A–D run launched a new browser. System shader caches can persist. The 570 ms outlier did not repeat in either control. Preparation took 70 and 51 ms elapsed, including 26 and 19 ms of synchronous setup. A shipping change should spread that setup across available idle time, prioritize the next school, and avoid delaying Start. Check for late work after map changes and resource retention. Compare actual output and first-use behavior on another device before shipping.

## Controls and saves

- On a six-tower Crown board, a traced preparation pan had 58 frames and a 17.5 ms p95 interval. Zoom had 57 frames and a 17.6 ms p95. Touch and wheel event timestamps include browser input scheduling. These runs cannot measure finger-to-display latency.
- Practice created an AudioContext on first card press, taking 182 ms in one trace. In a regular new expedition the same work happened on Defend, including one 249 ms call. It can explain a first interaction hitch. Repeated drops do not create a new context.
- Three new Temple expeditions on the release bundle accepted a Coral before and during wave one. The two sound-on runs and one muted run each made 12 IndexedDB writes including initialization. No main-thread task over 50 ms was recorded during those gestures. One sound-on run had an unexplained 900 ms gap in browser animation callbacks later during observation, without a matching long task. This does not establish a save issue or rule out large late-game checkpoints.
- [Frame pacing](../../src/frameClock.ts) intentionally caps idle scenes at 30 Hz and active scenes at 60 Hz. Dragging, wheel input and waves already request active pacing. Some tap and hover feedback can still wait for an idle frame. These limits alone cannot explain the long stalls.

## Reproduction

Use an isolated profile, local production assets from the deployed commit and no Catalysts. Block playtest uploads. Host was an Apple M1 on AC power, macOS 26.6.1, Chrome 159.0.8154.113 headless with ANGLE Metal. Desktop used a 1440 × 900 viewport, DPR 2 and 2000 × 1250 drawing buffer. Reduced motion skipped camera tours. No physical phone was measured.

For Temple, start a new Coral expedition with seed 106. Drag from the card to 62% across and 48% down the viewport. Start wave one at 1×. After about two seconds pan left, zoom in and out and drag a second Coral to 40% across and down. For timing the release bundle, observe animation callbacks, long tasks, WebGL calls, audio creation and IndexedDB puts from the browser.

For the stress fixture, use `/?practice=crown&seed=106&combat=22&roster=coral,anemone,spore,sponge&pearls=1200&check`. In the instrumented production build, cycle those four species, upgrading each once. For candidate index i starting at zero, round the x and z components of a point with radius 2√i and angle 2.4i radians, using sine for x and cosine for z. Skip rejected placements. Stop at 20 towers. Set the practice wave to 10, switch to overview, start at 2× and sample the first 5.6 seconds. The direct wave jump omits previous waves, upgrades earned through play and shader warming from earlier encounters. It concentrates first-use costs. For the moving camera trial, return to the opening view, pan, zoom, then drag Coral with the wave active. Record callback timing around simulation, navigation, actors, HUD and rendering. These timings measure main-thread work including synchronous waits. They do not measure GPU completion or displayed frames.

## Crowded touch interaction

A separate stress test used the same Mac, 844 × 390 CSS pixels, DPR 3, a 1266 × 585 drawing buffer, Chrome touch emulation and 4× CPU throttling. The GPU was still the M1. At up to 60 swimmers, a tower drag after panning and zooming produced a 36.3 ms median interval and 66.3 ms p95. Omitting the entire WebGL composite for diagnosis reduced those to 16.8 and 28.4 ms. That removes the picture and changes how far the simulation progresses, so this is only a workload check.

To isolate actor updates, repeat with the full composite. Return to the opening camera at 5.6 seconds, wait 3.1 seconds and drag Coral across the board for 36 touch moves. Alternate toggles between two normal runs. Record the time inside the swimmer loop separately from the renderer.

| Diagnostic run | Peak swimmers | Frames | Median frame interval | p95 interval | Median swimmer loop |
| --- | ---: | ---: | ---: | ---: | ---: |
| Normal | 60 | 91 | 28.4 | 55.0 | 7.2 |
| Skip swimmer bar updates | 59 | 93 | 20.1 | 36.3 | 3.2 |
| Skip swimmer animation | 60 | 91 | 22.5 | 45.9 | 3.0 |
| Normal repeat | 60 | 89 | 27.0 | 49.6 | 6.7 |

Times are in milliseconds. The preview stage, including the route coverage calculation, took 0.1–0.2 ms at the median in these runs. A slow drag can reflect the cost of the rest of the moving scene. The diagnostic toggles remove visible information or motion. Keep both in the game. Test caching unchanged status updates and reducing off-camera animation work independently, then check health, damage cues, re-entry into view and rapid release on a physical phone. The tests do not isolate a particular CSS change or a regression against an older release.

## Local changes and verification

The player confirmed the slowdown began before the alternate charts. Keep the original Crown route for comparisons. These development checks use local production bundles with temporary timing probes, Chrome on the M1, combat 22, seed 106, no Catalysts and sound off.

### Avoid repeated style recalculation

The browser can recalculate pending styles when code reads the viewport between two health bar writes. Read the dimensions once before updating any bars, including when the camera moves. Each frame still uses the current viewport.

In an 844 × 390 touch viewport at 4× CPU throttling, set up the crowded board above, start wave ten at 2×, reset the camera after 5.6 seconds, then pan, zoom and drag Coral for 50 touch moves. Divide the change in Chrome's `RecalcStyleCount` by the number of rendered frames during the drag. With adaptive resolution enabled in both runs, the count fell from 29.64 to 1.33 per frame. The 95th percentile of the actor update fell from 35.6 to 10.5 ms. Both samples covered 118 frames and reached 60 swimmers. Rendering and browser work still take time outside that loop.

### Limit the cost of sustained slow frames

[Render scale](../../src/renderScale.ts) samples active play for at least 1.5 seconds and limits the weight of isolated stalls. Below 45 frames per second it reduces the drawing buffer by up to 20% in each dimension, once per busy period. It only reduces supersampling. Existing pixel limits still apply on large displays. This can soften the water and 3D models. The HUD and pointer coordinates stay at the original CSS size.

With every other animation callback suppressed during a camera move, the drawing buffer changed from 1266 × 585 to 1012 × 468 and recovered after three seconds of quiet play. The canvas stayed at 844 × 390 CSS pixels. This verifies the switch and recovery. The throttled drag was still CPU limited, and resolution alone made little difference in that case.

### Prepare swimmer materials in idle time

[Swimmer warmup](../../src/swimmerWarmup.ts) prepares the next school first and uses the same lighting and water render target as live play. Each idle job builds one swimmer, starts compilation, immediately restores the previous render target and disposes the temporary rig when the job settles. Starting a wave cancels further jobs. Hiding the tab or switching boards also cancels scheduled work. Restoring a WebGL context clears the preparation cache.

In two local Chrome runs at 960 × 540, use the first six towers from the fixture and play Crown wave one at 2×. Count WebGL `linkProgram` calls in the first 5.6 seconds of combat. Before warmup there were nine calls. With warmup there was one. The run with warmup had no program queries above 5 ms during that window. Both runs linked additional programs when zooming and dragging. This checks when work happens. Driver caches and the smaller viewport limit conclusions about frame rate on a full-size display.

For a separate start check, plant a Coral and hold the promise returned by the first idle `compileAsync` open in the test harness. Start entered combat synchronously and swimmers advanced while that promise remained unresolved. A fast start can still reach a shader before the driver finishes it.

### Skip work on hidden swimmers and unchanged bars

[Actor updates](../../src/actors.ts) keep swimmer position and height current for attacks. A sphere around the model and its ground shadow determines when to skip the animation. Each visible bar uses one shared view projection. Health and status nodes are created on first display and unchanged classes, positions and fills are left alone. [Regression checks](../../tests/actorUpdates.test.ts) exercise an eel and crab returning to view, status changes while hidden, large silhouettes and viewport resizing. Recheck the bounds when changing models or animation reach.

Repeat the crowded drag with the same scripted inputs and no diagnostic toggles. The baseline includes the chart changes on the original combat 22 route. The second run also includes shader preparation, adaptive resolution, viewport caching and the swimmer changes. Both peaked at 60 swimmers during the drag.

| Crown wave ten, throttled touch emulation | Baseline p95 frame interval | With rendering changes |
| --- | ---: | ---: |
| Pan | 31.3 ms | 20.0 ms |
| Zoom | 28.3 ms | 21.0 ms |
| Drag Coral | 74.0 ms | 39.6 ms |

The drag averaged 23.8 and 38.4 rendered frames per second respectively. These are single runs. Gesture duration, camera position and the exact simulation frame can vary with browser scheduling. The drag still falls short of 60 fps on this fixture. No physical phone or deployed build has been verified with these changes.

Scheduling speculative portraits on the board added two preparation tasks of 91 and 131 ms that included PNG encoding. Keep that extra portrait work in the menu. A repeat of the preparation step after this adjustment had neither task. The synthetic creation of all twenty upgraded towers in one batch still produced a 351 ms task.

### Input and frame pacing

The [frame clock](../../src/frameClock.ts) wakes on the next animation callback after an interaction and stays active for 300 ms after the last wake. A still scene or clock reset clears the window. Shader preparation and render scaling use the same active state. Idle mouse motion over the reef leaves the clock at ambient speed unless the pointer is driving a preview.

On Temple in local Chrome, place a Coral by selecting its card and then tapping the board. Drag another Coral onto the board and release after one move. For both mouse and emulated touch, the recorded world coordinates matched the projected release points, and the clock returned to ambient after each gesture. Automated checks cover minimap input, pinch, HUD controls, hover previews, and budgets at 60, 90, 120 and 144 Hz.

The final Crown wave-one desktop repeat at 960 × 540 again linked one program in the first 5.6 seconds. The worst interval during that window was 17.3 ms. A later pan still had a 49.5 ms interval. Recheck on a full-size display with cold caches and on a physical phone.

### Combined build

Both final runs use all three agents’ fixes, the shared viewport read, adaptive resolution and the menu-only limit on extra portraits. Repeat the same 50-move Crown test. Both runs reached 60 swimmers during placement.

| Throttled touch emulation | Baseline | Combined run 1 | Combined run 2 |
| --- | ---: | ---: | ---: |
| Pan p95 interval | 31.3 ms | 20.5 ms | 20.0 ms |
| Zoom p95 interval | 28.3 ms | 27.2 ms | 19.8 ms |
| Drag p95 interval | 74.0 ms | 44.4 ms | 35.6 ms |
| Average drag frame rate | 23.8 fps | 31.6 fps | 42.5 fps |
| Longest zoom interval | 56.7 ms | 75.6 ms | 59.2 ms |

The first combined run coincided with more background CPU activity. The comparison cannot isolate its effect. Both runs improved typical slow frames during placement. Neither eliminated occasional zoom stalls. All rates describe game callbacks in Chrome on the Mac. Physical phone frame delivery, touch latency and the live site remain unverified.

## Distance haze check

The [distance haze](../geography.md#exploration--1720) uses the existing depth and color samples in the water pass. The earlier desktop study faded every object by one camera distance. This version uses the actual depth across the board. A first visual check found that the direction marks almost disappeared on Crown, so the final version softens their edges across pixels and carries more of their cyan light through the haze.

Compare local production builds of the December 23 working tree immediately before and after adding haze. Both include the layout and performance changes above. Use Chrome on the M1 with ANGLE Metal, DPR 1, reduced motion, sound off and no Catalysts. Use the crowded fixture above on Temple with the first 12 upgraded turrets. Start wave ten at 1×, advance seven seconds in 1/60-second steps and run live at normal maximum pullback. Count renderer calls across 95 game frames and measure animation timestamps after the first six frames. Drag another Coral onto a legal spot.

Both desktop runs at 1040 × 650 used seven render calls per game frame. The median and p95 frame intervals were 16.7 ms in each run. One touch-emulated run at 844 × 390 with haze gave the same result. All three drops matched the projected release coordinates. This short, refresh-limited check does not establish GPU cost or physical phone performance.

For the initial visibility check, before tuning mid-range haze, we froze the same setup after nine seconds on Temple. With haze, nine swimmer bars visible at normal maximum pullback became zero. At the opening view seven were visible. Focusing the camera on a swimmer restored nearby bars and wakes. Also check Kelp at 13 seconds, Ember and Mirror at 16 and Crown at 17. All five reefs hid swimmer bars at maximum pullback and restored them up close. Watch for missed attacks and rejected drops during a real expedition.

## Turret light in haze

The first haze treatment left bright tips sharply outlined from far away. Dimming them alone retained the cutout edges. A wider blur lost gaps in the branches. The final shader uses the existing pools of light on the reef to widen and rotate four neighboring samples in deep water, then blends a little bloom back into the haze. The same shader still draws the whole scene in one final composite.

On the same M1 and Chrome setup, compare the local haze build before and after this adjustment. Plant the twelve upgraded Temple turrets from the distance check. Use the original and revised water shaders on the same color, depth, light and bloom buffers. Compare the 420 × 382 region starting at (310, 109) at normal maximum pullback, 1.46 times the opening distance, and after centering on the first Coral. The distant tips were softer and dimmer. The two close-up crops were pixel identical. Also check a single level-one and level-three Coral.

For the moving check, start Temple wave ten at 1× and advance 15 seconds at 60 steps per second. At maximum pullback, record 63 animation callbacks and discard the first six. With 18 swimmers at the end, the old and new scene renders each reported 201 calls and about 1.32 million triangles. Median frame intervals were 16.7 ms in both runs, with p95 of 16.7 and 16.8 ms respectively. These short desktop samples do not measure GPU headroom. The revised shader also ran on Crown at 844 × 390 in Chrome touch emulation. Check a physical phone for cost when many light pools overlap.

The mid-range adjustment scales the depth effect for water, lights, wakes and swimmer bars together. With the twelve-turret Temple setup at 1040 × 650, compare the same crop against full strength and against clear water. At maximum pullback the crop matched the previous effect pixel for pixel. At 1.46 times the opening distance, 12.7% of the previous haze remained. At 1.37 times the opening distance the crop matched clear water pixel for pixel.

## Marine snow and water depth

The original pullback left swimmers dark and sharply outlined. The revised water shader samples the coverage of neighboring pixels to scatter a little blue light along silhouettes. A floating layer of soft light above the reef moves relative to the bottom during a pan. The player rejected diagonal streaks. Keep the pools of light irregular and diffuse.

The existing dust draw now includes a sparser, higher layer of slowly sinking particles. Both layers drift sideways. The higher particles catch the changing light and fade before they can grow large near the camera. This adds vertex and fragment work without another render pass. Swimmer bars fade earlier. Damaged turret warnings retain at least half opacity so a player can still spot a threatened colony.

For the atmosphere review, capture Chrome at 1280 × 800, DPR 1, reduced motion, with the crowded fixture above. Let the turrets grow before advancing combat. Use wave ten at 15 seconds on Temple with twelve upgraded turrets and at 19 seconds on Crown with twenty. On Temple compare normal maximum pullback with 1.565, 1.46 and 1.24 times the opening distance, resetting the camera before each zoom. The particle positions vary between loads.

The gameplay atmosphere council reviewed the title as a reference and the five gameplay views above. On the third round, local build `8cfd90b.7b33f94532` passed with Astra at 8.7 / 8.5 / 8.6 and Neon at 8.2 / 8.4 / 8.3 for polish, AAA aesthetic and overall. This version further attenuates red light on unlit scenery, softens the drifting particles and removes dark frames while the bars fade. In a separate six-second dive the bars appeared progressively, though quickly. Crown’s upper-left school can still resemble a pale ribbon from a distance.

On the same build, Chrome touch emulation at 844 × 390 and DPR 1 gave median animation intervals of 16.7 ms over 64 samples on each reef at full pullback. The p95 was 16.8 ms on Temple and 16.7 ms on Crown. Both ran at normal speed after the frozen capture. This short check is refresh-limited. Verify power use and sustained frame pacing on a physical phone.
