# Performance history and regression checks

[Handbook](handbook.md) · [Runtime ownership](architecture.md) · [Tools](tooling.md)

**Protect responsive play and the appearance of the reef.** A quiet title screen, an immediate map, an accurate drop on a crowded bend and a smooth final volley expose different problems. Measure the one the player experienced. Preserve the comparison setup so another developer can repeat it.

## What changed and what the numbers mean

These are historical results from different builds. Each before/after comparison belongs to its own row. These numbers are useful reproduction points, never universal frame budgets. Inspect a change with `git show --stat REVISION` and follow the linked method.

| Date and revision | Evidence and change | Regression to watch |
| --- | --- | --- |
| Dec 12, 2026 · `f6d7f16` | Added a frame clock with separate active and ambient pacing and paused-frame coverage. | High-refresh displays driving idle work at full rate, or a hidden tab catching up combat. |
| Dec 12 · `2dc03c9` | [First validation](audits/validation.md) against the `7f6a45f` code with matched decorations. Crown overview draws fell **164 → 144**. Stationary buffer updates over ten frames fell **20 → 10**. Health fill style mutations over 65 frames fell **524 → 0**. | Per-frame writes to unchanged UI, dynamic lights or geometry. DOM writes alone cannot establish layout time. |
| Same comparison | Crown seabed triangles **59,904 → 14,976**. Light texture bytes per full upload **1,419,264 → 354,816**. Median clearance time for 13,306 calls **41.0 → 3.3 ms** across 11 warmed Node runs. | Rebuilding exhaustive lane searches, scaling textures with map size, changing where a plant can go. The microbenchmark isolates CPU work. |
| Dec 13 · `f898c9d` | [Expedition audit](audits/expedition-performance.md) against `24300b0`. Paired wakes and merged jelly parts reduced Kelp draws **215 → 198** with 11 swimmers at the same 1,124,921 triangles. Static Kelp tiles dropped 1,844,032 growth attribute bytes. Shared Watcher geometry saved 425,736 bytes per template. | Repeated per-actor draws, static geometry carrying live growth buffers, multiplying a shared template size by every swimmer. |
| Same comparison | The drag trial coalesced 32 moves to one frame hit test plus one on release. Save work retained both validations with one detached battle snapshot. | Missing a fast release, moving stationary bars or dropping concurrency checks for a small CPU saving. |
| Dec 14 · `de37580` | In-page travel replaced page reloads. The renderer survives reef changes. The earlier audit's assumptions about cleanup ended here. | Retained map resources, duplicate navigation handlers, stale shadows and higher memory after each round trip. |
| Dec 15 · `af91055` preview, `061823c` integration | [Material and effect study](art/turrets/materials.md#first-integration-measurements). Selective base rings cut pre-wave scene draws **235 → 215**. In an isolated 20-attack volley, glint batching cut Coral and Urchin effect draws **23 → 4** each. Drum drops fell **90,720 → 23,520** triangles at two draws. | A new glow adding a draw per spark, merged halos, lost on-route danger markers or a pulse that persists after upgrading. |
| Dec 15 · `3723d39` | One worker prepares transferable temple and garden buffers. Atlas assets, portraits and gameplay compilation can warm before use. Work can fall back to local construction. | A menu that looks ready but ignores input, duplicate startup work, stale worker replies or blocking the first combat frame. No matched latency figure is recorded here. |
| Dec 16 · `ff0df4b`, `fd9c208` | Hit presentation waits for visual contact. The wave transition protects input. Living Battery adds links, charge feedback and report events. | Measure the intentional end-of-wave hold separately from a long frame. Test chain reactions and repeated mixed volleys for visual clutter and pool growth. |
| Dec 23 · `dc866e1` | [Camera, placement and wave hitches](audits/dec23-lag.md). First-use WebGL program waits coincided with Crown swimmer arrivals. A temporary precompile experiment reduced the worst interval in two short comparisons. | Check cold and warm play separately, including drag feedback during crowded waves. Keep shader preparation off the input path. |
| Dec 23 · local | [Crowded drag and resolution checks](audits/dec23-lag.md#local-changes-and-verification). Warm swimmer shaders in idle time, skip offscreen animation, batch viewport reads and reduce supersampling under sustained load. Input wakes the frame clock for 300 ms. | Watch bar alignment after resizing, tower placement while panning and detail recovery after a wave. |
| Dec 23 · local | [Distance haze](audits/dec23-lag.md#distance-haze-check) reuses the water pass and fades enemy markers by depth. | Check turret targeting feedback and enemy detail on zoom-in, especially on a phone. |
| Dec 23 · local | [Turret light in haze](audits/dec23-lag.md#turret-light-in-haze) spreads distant highlights using existing water and bloom samples. | Check that nearby tips stay sharp and overlapping colonies keep their colors. |
| Dec 23 · local | [Marine snow and water depth](audits/dec23-lag.md#marine-snow-and-water-depth) add particles to the existing dust draw and diffuse light in the water pass. | Check distant schools, turret warnings and sustained phone frame pacing. |
| Dec 23 · local | [Reef animation measurements](audits/dec23-reef-life.md#after-optimization) found no shader links on three first polyp appearances after idle preparation. Skipping empty motion buffers saved 100–351 KiB per reef. Crowded-wave results varied between runs. | Check immediate wave starts and sustained play on a physical phone. |

The [initial audit](audits/performance-and-code-audit.md) contains hypotheses. Consult [the validation](audits/validation.md) before treating an estimate as measured. Double-sided geometry alone cannot establish twice the fragment cost. Buffer bytes do not measure total resident GPU memory. A controlled clock reveals work per sample and cannot establish live FPS.

## Reproduce a complaint

1. Identify the served build, combat and chart versions, browser, hardware, power mode, viewport in CSS pixels, drawing buffer size, device pixel ratio, zoom, camera, speed and run or practice seed. Record the wave, placements, levels and visible swimmer count. Use [local play history](playtesting.md) to find an actual busy moment.
2. Compare production builds in the foreground on the same machine. Keep the origin and profile effects in mind. Use disposable saves for repeated transitions. Separate first load, warm return and steady combat. Stop unrelated captures and any benchmark workers you started before timing.
3. For a hitch, capture a browser performance trace with screenshots. Measure input to visible response and input to first usable control separately. Check long tasks, allocations, layout and paint, worker messages, shader compilation and texture uploads. For continuous play, compare frame intervals and report sample count, median, p95 and worst stalls. A still map intentionally submits no steady 3D frames.
4. For equivalent scene work, compare WebGL draw and upload counts over the same passes, including instancing. If using renderer counters, account for resets across render passes. Keep instrumentation and synchronous readbacks out of the normal timing run. Compare like-for-like images or video before trading detail for speed.
5. Change one thing. Repeat the same path, then a second reef. Retain a smaller reproduction, a focused regression test where practical, and the outcome including any visual cost.

### Reference scenes

| Scenario | Reproduction | Readout |
| --- | --- | --- |
| Stationary Crown | 900 × 605 overview. Two Corals at (3, 20) and (−1, 18), one selected. Use the historical chart for direct comparison. | Draws, buffer updates in ten frames and health style changes during the opening approach at 2×. |
| Kelp school | `/?practice=kelp&check`, 1280 × 800 CSS, 1920 × 1200 drawing buffer. Original opening camera, Coral at screen (420, 355), first wave, M for overview. Historical samples advanced 100 ms at a time. | Count at 1, 5, 8 and 11 swimmers. The old 11-swimmer case had six jellies and five puffers. Match composition before comparing. |
| Crowded Crown | Practice, seed 106, 1,200 pearls, 1280 × 800 CSS, overview. Place five each of Coral, Anemone, Spore Pod and Sponge at level two near the center gate. Wave one, ten swimmers. | Historical **scene only** 322 draws and 1,684,250 triangles. The separate 10.3 ms median across 30 warm composites included a synchronous one-pixel readback and excluded simulation, animation and DOM. This is a stress fixture. |
| Map lag and lifetime | Cold title → opener → map → Defend. Compare returning to map, opening a shop during preparation, entering another reef, re-entering the same reef and exiting practice. Repeat after caches warm. | Time to respond, time to usable board, worker count, retained terrain, textures, listeners and canvas count. Look for continued growth after warmup. Compare worker success and fallback. |
| Visual stability | Idle title, bright and dark reefs, close and overview, drag across foliage, upgrade while selected, overlapping volleys and last kill at both speeds. | Check for single-frame sparks, stuck highlights, lost silhouettes, attack contact and accidental choice activation. Review motion as well as still frames. |

For a current chart, record equivalent legal placements if the historic ones no longer exist. Keep the changed setup with the new measurements. The old reports describe instrumentation used at the time. The repository has no single command that reproduces all of these browser traces.

## Guardrails in code

| Protect | Start with these [tests](../tests/) |
| --- | --- |
| Idle cadence, camera movement, pointer coalescing, paused time and safe input after a wave | `frameClock`, `navigation`, `navigationInput`, `waveTransition` |
| Shared wake and shadow geometry, bounded glint reuse, stable bar positions, texture falloff and supported water samples | `actorUpdates`, `actorView`, `rendering`, `turretLight` |
| Worker request reuse, one-time consumption, fallback, legal terrain and growth | `sceneryPrep`, `gardenClearance`, `gardenGrowth`, `placement` |
| Detached checkpoints, conflict protection, deterministic continuation and reporting | `save`, `checkpoint`, `expeditionCombat`, `playtest` |

For example, run `node --test tests/frameClock.test.ts tests/sceneryPrep.test.ts tests/actorUpdates.test.ts tests/rendering.test.ts`. These assertions protect behavior. Measure latency, memory and appearance separately in a browser.

## Record the next pass

Append a dated row above and link a report under [audits](audits/). Include the symptom, before and after revisions, exact reproduction and hardware, measurement scope and units, repeated samples, what stayed identical, visual comparison, regressions or rejected changes, and next unresolved question. If all you have is an inspection finding, label it a hypothesis. Preserve earlier results when the game or profiling method changes.
