# Reefkeeper audit follow-up

Reviewed the performance and code audit against the five-level build at `7f6a45f`, then compared two production builds with the same landscape additions. The earlier build had the new decorations and the original rendering and combat code. The second included the fixes below.

## Measurements

| Check | Before | After |
| --- | ---: | ---: |
| Draw calls per frame in Crown Trench overview, two Arc Corals and one selected | 164 | 144 |
| Buffer updates over ten stationary frames, same view | 20 | 10 |
| Health fill style mutations over 65 frames before the first hit | 524 | 0 |
| Crown seabed triangles | 59,904 | 14,976 |
| Crown light texture bytes per full upload | 1,419,264 | 354,816 |
| Crown drifting particles | 17,807 | 13,281 |
| Crown lane samples checked when placing scenery | 16,539,358 | 293,092 |
| Bytes in distinct typed arrays for both sizes of eel, manta and puffer | 2,482,912 | 1,392,572 |

The browser measurements used a 900 × 605 viewport, Crown Trench overview, two Arc Corals at (3, 20) and (−1, 18), and a controlled animation clock. WebGL method counters measured draws and buffer updates. A MutationObserver counted style writes while ten darts approached at 2× speed. These counts measure work submitted. A DOM write does not necessarily trigger synchronous layout. The audit's 1,800 writes per second assumes 30 visible enemies at 60 fps.

The last five rows reflect geometry, texture, generation and array counts. The clearance lookup took 41.0 ms before and 3.3 ms after in an isolated Node 24 replay of 13,306 calls, using the median of 11 warmed runs. Neither those timings nor the memory counts establish an overall frame rate, CPU percentage or GPU memory saving.

## Correctness findings

| Audit item | Validation and action |
| --- | --- |
| 1 | Storage access was already guarded in `src/menu/preferences.ts`. Added a regression test that throws a SecurityError on access. |
| 2–4 | Added guards for missing MSAA sample lists, invalid viewport sizes, failed plane intersections and projected depth. The raycast returns null on a miss. The caller could then dereference it. Forced a precision boundary on Crown's center path where 113.3 rounds to the final sample index before the endpoint check. Clamped the segment and tested that health drops only on exit. No ordinary playthrough reproduced that boundary or a mirrored click. |
| 5–6, 11 | Restored Explore camera shortcuts, including uppercase keys and post-win exploration. Kept active camera pacing during held-key and edge panning. A shared audio helper retries a suspended context on user gestures. Physical iOS audio interruption remains untested. |
| 7, 12–13 | A long frame could mark a leak as a kill, and the last kill lost its effect when the wave ended. Explicit kill positions and shot origins replace position guesses. Defeat removes the swimmer that reached the seed. |
| 8 | Menu rendering erased the tower light cache. The title now hides the light field while preserving the run. Restart still clears it. |
| 9 | Kept the title camera. Its horizontal position crosses the map boundary, but the shrine remained clear in the browser and in 810 sampled sightlines across levels and camera poses. |
| 10 | The wave guide already used the active game map. The inspector now uses exposure captured at planting. Static HUD elements use the chosen map. |
| 14–17 | Capture loss updates the HUD immediately. Guarded delegated click targets, short paths and gate height. Current authored routes are long enough for the old indices. Forced WebGL loss during a wave in the browser, observed the pause and notice, restored the context and completed the wave. |

## Performance and reuse findings

- **1–4.** Replaced per-frame serialization with targeted UI updates, switched health fills to transforms, cached coverage and replaced repeated actor searches and combat array filters. A separate replay compared 53,825 fixed simulation steps against the previous combat implementation across the five maps. The winning strategies produced matching phases, health, currency, rewards, targeting and combat outcomes.
- **5–8.** Batched the 21 shafts, shared shadow resources and removed default canvas MSAA. The offscreen scene still uses MSAA where supported. Reduced distant particle density, seabed subdivisions and light texture resolution while keeping the light radius.
- **9–10.** Counted 12 spline builds, including shared paths, and four generated shelf sets. Opening Sunken Temple now builds one spline. Map previews load the remaining curves as needed and cache each reef survey. The spatial grid preserved the geometry and texture hashes on all five maps.
- **11–13.** Shared geometry and morph buffers with separate pigmentation. Rendered portraits into one sheet, copied it once to a 2D canvas and deferred individual PNG encoding until requested. Released intermediate temple shapes. Those shapes had never been uploaded, so disposal alone offers no demonstrated GPU memory saving.
- **Reuse.** Shared the two existing random sequences, variant scale, radial falloff builder, shader noise, icons, guide text and combat constants. Kept the two limestone recipes separate because they encode different materials. Counted route traffic without generating a spawn list. Removed unused descriptions and formatted the garden code.

Run `npm test` and `npm run build` to check the simulation, geometry, input handling, UI helpers and production bundle. Browser measurements above are a separate check.
