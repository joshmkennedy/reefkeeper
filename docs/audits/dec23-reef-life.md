# What does the living reef cost?

December 23, 2026 · Local production builds on an Apple M1 MacBook Air with 16 GB RAM, AC power, macOS 26.6.1 and headless Chrome 159.0.8154.113 using ANGLE Metal.

The new movements had a small effect on average frame pacing in this test. **The clearest improvement came from preparing the polyp material before its first appearance.** The [follow-up measurements](#after-optimization) cover the implementation with all movements enabled.

## Crowded wave

Compare three bundles derived from `8cfd90b`. The first already includes distance haze. The second adds the local water, marine snow and marker changes in actors, style, textures, water and world. The third adds both rounds of garden animation. Use separate browser contexts, intercept local production assets and block external requests. No Catalysts, reduced motion off. Run one browser at a time and rotate the build order.

Use the [Crown stress fixture](dec23-lag.md#reproduction) with practice seed 106, combat 22, chart 4, school 84, 20 level-two turrets and 2× speed. Set wave ten, reset to overview, allow 1.3 seconds after setup, and start. At 3.6 seconds reset to the opening view. Over the next 3.2 seconds pan and zoom through one cycle. For phase θ from 0 to 2π, move by (3 cos θ, 2 sin θ) units per second and multiply camera distance by exp(−0.55 Δt cos θ) per frame. All runs peaked at 45 swimmers.

Run three seven-second trials for each build and viewport. Desktop used 1440 × 900 CSS pixels at DPR 2 with a 2000 × 1250 buffer. Touch emulation used 844 × 390 at DPR 3 with a 1266 × 585 buffer and Chrome 4× CPU throttling after setup. Neither buffer scaled down. Both used the Mac GPU.

Measure intervals between game callbacks that rendered a frame, excluding gaps between runs. Pool intervals within each condition. Rate is interval count divided by total interval time. The 95th percentile marks the slowest 5% of intervals. Times are milliseconds. These measurements exclude display latency.

| Viewport and build | Intervals | Frames/s | Median | 95th | Worst | Over 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop · prior | 1,216 | 58.05 | 16.7 | 22.1 | 56.9 | 3 |
| Desktop · revised water | 1,217 | 58.10 | 16.7 | 21.9 | 59.2 | 3 |
| Desktop · water and reef life | 1,201 | 57.35 | 16.7 | 22.6 | 57.1 | 5 |
| Touch · prior | 1,253 | 59.81 | 16.7 | 17.8 | 36.8 | 0 |
| Touch · revised water | 1,255 | 59.86 | 16.7 | 17.7 | 38.9 | 0 |
| Touch · water and reef life | 1,254 | 59.86 | 16.7 | 17.6 | 40.0 | 0 |

During the desktop pan and zoom, the revised water averaged 56.04 frames/s with a 24.2 ms 95th percentile. Adding reef life yielded 55.31 frames/s and 25.3 ms. Over the full seven seconds the individual desktop runs ranged from 57.71 to 58.43 with water and 56.42 to 58.42 with reef life. The runs overlap. The difference is too small to establish a fixed penalty. These windows finish before the first scheduled gesture, so they capture continuous motion. Test occasional gestures separately.

## Constant motion and memory

On the same prepared overview, alternate the original garden shader and a cloned material with the flex attribute and its displacement code removed. Keep the existing broad sway and glow in both. Use the entire water composite, animated scenery, stationary towers and no swimmers. Warm both programs, then alternate order across ten pairs of nine frames. Exclude the first frame of each block, discard disjoint queries and read WebGL timer results asynchronously. Take the median difference of paired block medians.

| Scene | GPU time difference with flex | Draws before and after | Triangles before and after |
| --- | ---: | ---: | ---: |
| Crown desktop | +0.20 ms | 230 | 1,365,820 |
| Temple desktop, 12 turrets | −0.15 ms | 119 | 869,371 |
| Crown touch viewport, same GPU | −0.14 ms | 230 | 1,365,820 |

The paired results changed sign. Variation exceeded these small differences. The new motion uses the same batches and adds no per-frame pose upload. Turning on reduced motion sets the new displacement to zero but retains the attribute and shader.

Across all 15 current layouts, compare the typed arrays from `buildGardenData` before and after. The old index, vertex attributes and rock rims matched. The new four-byte attribute costs **1.26–2.24 MiB per prepared reef**, about 6.1–6.4% of the previous garden tile buffer bytes. Only 6–13% of vertices have nonzero displacement. A second prepared map can hold another set of arrays. These figures exclude site records, temporary allocations and graphics driver storage. They do not measure resident GPU memory.

Across six direct Crown practice launches per build, before throttling, median synchronous garden creation took 301 ms with revised water and 296 ms with reef life. Median time from navigation start to first gameplay render submission was 966 and 969 ms. There was no clear startup regression in these local samples. The normal expedition can prepare scenery in a worker. Gzipping the uninstrumented Vite JS assets individually added 3,430 bytes in total for reef life, including the scenery worker.

## Occasional gestures and first use

Force one gesture at a time in a disposable build. Compare steady draws and WebGL buffer updates after the first frame. The polyp added one instanced draw and 1,408 bytes of matrix updates per frame. Four bubbles added four draws. Moving a colony updated one existing buffer range, at most 6,048 bytes for the current layouts. In a separate CPU-only loop, repeat 160 updates at 1/60 second, discard three warmup batches and take the median of 15 batches. The largest measured median among the sampled gestures was about 0.013 ms per update. This excludes selection, rendering and first-use compilation.

For the first-use test launch Crown practice directly, then force the polyp 1.15 and 2.55 seconds into the same wave. Use six fresh contexts, alternating conditions in the order cold, prepared, prepared, cold, cold, prepared. The experiment awaited `composite.compile(polypMesh, camera)` before combat. This uses the normal water render target. Record program links, synchronous program-log queries and game callback duration.

| First appearance | Callback durations (ms) | Synchronous program-log waits (ms) |
| --- | --- | --- |
| Direct practice | 11.6, 22.5, 8.0 | 7.3, 18.0, 4.1 |
| Prepared ahead | 2.4, 3.9, 3.1 | 0.5, 0.6, 0.6 |

One unprepared interval reached 22.7 ms. Subsequent appearances linked no new program. Preparation itself took 11.8–12.4 ms elapsed with 1.0–1.4 ms of synchronous setup. Program queries can include waits on earlier GPU work. The normal menu already attempts scene compilation, so direct practice is a distinct case. Any follow-up should reuse idle time, preserve immediate wave start and check direct practice, menu entry and reef changes. The experiment did not change shipping behavior.

## After optimization

Compare the local animated build above with the optimized version, keeping both rounds of reef motion and the revised water enabled. Repeat the Crown fixture with three runs per condition. These are fresh measurements, including a fresh baseline. Let the game schedule its own idle work during the 1.3 seconds before combat. The test never waits for compilation to finish.

| Viewport and build | Intervals | Frames/s | Median | 95th | Worst | Over 50 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop · before | 1,163 | 55.55 | 16.7 | 25.2 | 79.1 | 8 |
| Desktop · after | 1,203 | 57.42 | 16.7 | 22.5 | 62.2 | 4 |
| Touch · before | 1,254 | 59.86 | 16.7 | 17.9 | 35.8 | 0 |
| Touch · after | 1,252 | 59.76 | 16.7 | 17.8 | 39.3 | 0 |

During the desktop pan and zoom the 95th percentile moved from 26.7 to 24.7 ms. The first baseline trial averaged 50.49 frames/s and accounted for six of the eight long frames. The other two averaged 57.86 and 58.29. The optimized trials ranged from 57.14 to 57.70. These overlap the earlier results and do not establish a sustained speedup. Touch emulation stayed near the refresh limit.

Repeat the separate forced-appearance test with a 360 ms stationary buffer check after the initial 1.3 seconds, then start combat. Each unoptimized first appearance linked a shader program. The three optimized first appearances linked none.

| First appearance | Callback durations (ms) | Synchronous program-log waits (ms) |
| --- | --- | --- |
| Before | 63.6, 10.7, 12.2 | 58.6, 6.4, 7.9 |
| After | 3.9, 3.6, 9.1 | 0.7, 0.6, 5.5 |

Switch from Crown to Temple, Kelp and back to Crown in the same practice session. Both Temple and Crown showed the visitor without a new link. The Kelp layout had no eligible tube and skipped preparation. Starting immediately can still leave work for first use if the browser offers too little idle time.

- Panning away from a gesture stops the pose writes. Tests cover returning mid-motion and restoring a modified colony once when it finishes offscreen. Continuous movement keeps the existing tile culling.
- The shrine now calculates its spiral in the vertex shader. In three stationary samples, the old build uploaded positions 11, 10 and 10 times. The new build uploaded none. Coral tip sampling is deferred until an effect needs a tip.
- Across the 15 current layouts, omitting empty displacement arrays saved 100–351 KiB per prepared reef. The remaining arrays use 1.10–1.90 MiB.
- For a visual check, freeze time and randomness on Crown, Temple and Kelp at 1120 × 700, DPR 1. All nine pairs of canvas images at three camera distances had identical RGB pixels. These captures cover scenery, separate from the crowded combat trials.

The remaining check is sustained combat on a physical phone, including heat, battery use, first appearance, tower dragging and repeated reef transitions. Touch emulation cannot measure those device costs.

## Pause and graphics recovery

In a separate Chrome run, enter Crown practice with the same seed and combat version. Start with reduced motion so the build phase skips the polyp, plant a Coral, start the wave, enable motion and pause manually. Chrome prepared the polyp while paused. Force WebGL context loss and restoration, then resize, resume and visit Kelp, Temple and Crown. Check that combat time stays frozen during recovery, the visitor prepares again and the first reef switch produces no WebGL errors.

The first run reported `INVALID_OPERATION` when deleting old buffers after restoration. Releasing GPU resources on context loss kept the scene attached and cleared the old cleanup handlers. The repeat run included the resize and completed with no WebGL errors. Kelp skipped visitor preparation and the other two reefs prepared their visitors after the upcoming school. This was a recovery check, separate from the frame timing samples.
