# Expedition performance audit follow-up

Historical snapshot of the three-reef build. Reef changes have stayed on the same page since `de37580`. See [performance history](../performance.md) for current transition and cleanup checks.

Checked against `24300b0` using Node 24 and a desktop WebGL 2 preview. This pass preserves the mesh detail, animation poses, wave balance, save cadence and player-facing effects. The results measure work submitted and data sizes. Frame time, GPU residency and battery life still need device profiling.

## Matched browser comparison

On each production build, open `/?practice=kelp&check` at 1280 × 800 CSS pixels with a 1920 × 1200 drawing buffer. Use the opening view and plant one Arc Coral at screen position (420, 355). Start the first wave and switch to the full reef view with M. Advance the animation clock by 100 ms per rendered sample. Count WebGL draws, including instanced calls, and triangles for all passes. The controlled clock is unsuitable for measuring FPS.

| Active swimmers | Draws before | Draws after | Triangles on both builds |
| ---: | ---: | ---: | ---: |
| 1 | 113 | 111 | 694,377 |
| 5 | 138 | 128 | 872,663 |
| 8 | 169 | 155 | 998,501 |
| 11 | 215 | 198 | 1,124,921 |

The last sample had six jellies and five puffers. Each swimmer saved one draw by joining its two wake arcs. Each jelly saved another by joining the skirt and tentacles with their existing motion weights. Transparent arcs now sort as a pair, so the shadow overlap can differ slightly at some angles.

## Other checks

- **Environment.** Static tiles no longer carry growth data. This removes 1,095,216 attribute bytes on Temple, 1,844,032 on Kelp and 2,066,784 on Ember. There is one additional garden shader variant. Geometry, growth data for live colonies and stone texture comparisons matched. Water retains derivatives at silhouettes and skips interior fog noise only beyond 8 units, covering the maximum 7.825-unit displacement at full zoom out.
- **Animation.** The four Watcher eyes share geometry. Their shared buffers save 425,736 bytes per template. Stormcoil requested 4,236 bytes per sampled frame on average over 600 frames, down from 8,192. Both are later forms outside the three-reef campaign. Combat and studio turret geometry, transforms and visibility matched over five pose samples at all 18 species and stage combinations.
- **Controls.** A simulated burst of 32 pointer moves before a frame produced one hit test plus one at release. The warning appeared centered at the requested horizontal position. Checked overview, reset, zoom, keyboard navigation, upgrade focus and tab return. A stationary camera test covers 60 updates.
- **Saves.** A Temple run resumed after a reload with 11 pearls, five enemies remaining and 10 health, then cleared the wave. Checks use read-only transactions. The battle snapshot is detached once. Both stored and candidate records still undergo validation. Practice skips campaign verification.

## What to measure next

Use [playtest history](../playtesting.md) to pick a busy encounter and placement that actually occur in play. Profile the same build, seed, view and wave on the target device. Compare CPU and GPU frame times before choosing between further geometry work, post-processing changes or model preparation. The previous audit used a different game build and viewport.

Keep the current water resolution, foliage shading, turret lighting, background fish and glint ordering until a visual comparison supports changing them. Double-sided opaque material alone does not establish twice the fragment cost. Template data is shared across swimmers. A hard reload between reefs also limits what the absence of explicit scene teardown can tell us about a leak. No sustained leak or specific FPS gain was established by this pass.
