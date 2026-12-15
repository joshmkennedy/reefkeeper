# Opening species in 3D · December 15, 2026

## Full roster lighting study

[Open the roster](http://127.0.0.1:4197/tools/openers.html?view=roster) · [Roster capture](review/roster.png) · [Spore Pod](review/spore.png) · [Sunwell Sponge](review/sponge.png) · [Reef Maw](review/maw.png)

The viewer now shows the three openers and eight revised recruits at all three growth stages. The recruits use their existing attack motion without projectile effects. Choose **Original recruits** to swap the eight models in place. In a single recruit view, **Compare** puts the game model on the left and the study on the right under the same lighting.

Each species has luminous tissue that follows the model as it moves. Spore Pod, Sunwell Sponge and Reef Maw also have a softer limit on peak brightness to preserve dark openings and gaps between teeth. Compare [compact bloom](http://127.0.0.1:4197/tools/openers.html?view=roster&pose=0) with [wide bloom](http://127.0.0.1:4197/tools/openers.html?view=roster&pose=0&bloom=wide) at the same pose. Both use the revised materials. The playable expedition now uses compact bloom and all eleven models. The viewer keeps the original recruits for comparison. See [materials and art direction](../materials.md) for the next experiments.

## Earlier three-model review

The captures and judges' comments below predate the roster and lighting changes.

[Open the trio](http://127.0.0.1:4197/tools/openers.html) · [Watch Comet](http://127.0.0.1:4197/tools/openers.html?view=comet) · [Compare at reef scale](review/08-reef.png)

![Three studies firing along separate lanes](review/trio-volley.png)

These are interactive WebGL studies built against the game's water and seabed. The viewer uses a close shadow camera, an extra warm light and scripted attacks at fixed targets. At the time of this review the expedition still started with Arc Coral. The [current rules](../../../expedition-rules.md) include a choice of three openers.

| Selected painting | Motion | Body triangles at levels 1 / 2 / 3 |
| --- | --- | --- |
| [Arc Coral A · Staghorn](arc-a.png) | The forks gather, bend toward the target and converge on a charged discharge. The base stays planted. | 31,682 / 34,866 / 38,050 |
| [Drum Kelp B · Tide Drum](kelp-b.png) | Six paddles take turns striking a flexible sac. Its siphon opens into a stream of water and foam. | 22,444 / 23,452 / 24,460 |
| [Glass Urchin C · Comet](urchin-c.png) | The sapphire plume draws away from the target for 590 ms, holds for 113 ms and sweeps forward in 47 ms. It releases one needle, opens into a fan and drifts back. | 35,132 / 37,042 / 38,814 |

Counts include the substrate and exclude attacks, shadow passes and viewer lighting. These counts describe the reviewed meshes before combat integration. The viewer knows the next release time in advance. The live rig anticipates approaching targets and checks for a surviving target again at release.

## Capture setup

Run `npm run dev -- --host 127.0.0.1 --port 4197 --strictPort --bypass-lock` from the repo root. Select a specimen, drag to orbit, scroll to zoom, or scrub to pause. **Attack** restarts the sequence. **½ speed** slows playback. **Reef view** and the final `reef` argument below now show all eleven species at the selected level. The earlier reef capture used five existing level-two turrets for comparison.

Use the [desktop review process](../../../ui-review.md) on a separate origin. Start at [the paused frame](http://127.0.0.1:4197/tools/openers.html?pose=0). At 1280 × 800 in Neuron capture each settled pose with `window.sampleOpener(view, seconds, 2, 'sapphire', reef)`. The last argument defaults to false. Preserve the original PNGs. Show both judges the selected paintings followed by the ten renders in order. Ask them to assess silhouettes, anatomy, attachments, materials, illumination, game-scale readability and attack poses. Review real-time motion separately.

| View | Seconds | PNG names in order |
| --- | --- | --- |
| 0 | 0 | [01-trio](review/01-trio.png) |
| 1 | 3.87, 4.03 | 01-gather, 02-staghorn |
| 2 | 1.084, 1.173 | 03-lift, 04-tap |
| 3 | 0.02, 3.88, 3.954, 4.045 | 05-trail, [05-wind](review/05-wind.png), 06-bundle, [07-sling](review/07-sling.png) |
| 0 with reef enabled | 0 | [08-reef](review/08-reef.png) |

The volley at 4.025 s was checked separately after judging. It shows the three firing lanes. The judges saw stills of the individual strikes and resting groups.

## Independent reviews

Local changes on `3f4296e` in `src/openers/`, `tools/openers.*`, `tools/opener-effects.ts`, `tests/openers.test.ts` and `tsconfig.json`. The review used GPT-6.3 Astra and Gemini 4 Neon. Scores are polish / AAA aesthetic / overall.

| Round | Astra | Gemini | Findings and response |
| --- | --- | --- | --- |
| 1 | 7.1 / 5.9 / 7.2 | 6.8 / 6.2 / 6.6 | Exploratory only. The nine renders mixed levels, missed gather and showed an earlier jet during lift. Standardized level two, captured first lift, added gather, curved the branches and refined the plume and needle. |
| 2 | 7.4 / 6.3 / 7.6 | 7.6 / 7.1 / 7.4 | Shared bases, waxy bulbs and a thin jet. Differentiated the bases, added amber highlights, curled the fronds, bent the spines and added visible tube feet and spray. |
| 3 | 7.6 / 6.7 / 7.8 | 7.7 / 7.3 / 7.5 | Strengthened relief and moving shadows, opened coral sockets, dimmed overlapping strands, shaped scalloped margins, deepened sac compression and connected the spray with a transparent stream. |
| 4 | 7.5 / 6.6 / 7.6 | 8.2 / 7.6 / 7.9 | Both identified Comet's anticipation and single shot. The main remaining objections concern Staghorn's bead-like bulbs, Tide Drum's rigid jet, partially hidden paddle contact and overly bright bundled filaments. |

**The set has not passed the council.** The fourth round split on the material changes. Keep the readable pullback and release. A larger improvement probably needs hand-shaped transitions at the branch junctions and a closer look at light transmission through wet tissue. Check any material change at gameplay distance before adding more close-up geometry.

All 385 tests passed, including pose reversibility, independent animation on shared geometry, moving emission points and effect capacity and expiry. The production build passed with the existing chunk-size warning. The studio remains a separate development entry point.

<details>
<summary>Review task identifiers</summary>

Each task ID joins the following prefix to the corresponding suffix below.

`node:delegated-task:command%3Amcp%3A458a2d39-9269-47e6-967c-18820c1d8ab9%3Adelegate-task%3A`

- `reef-3d-1LrNWk-r1-gpt-6.3-astra`
- `reef-3d-1LrNWk-r1-gemini-4-neon`
- `reef-3d-1LrNWk-r2-gpt-6.3-astra`
- `reef-3d-1LrNWk-r2-gemini-4-neon`
- `reef-3d-1LrNWk-r3-gpt-6.3-astra`
- `reef-3d-1LrNWk-r3-gemini-4-neon`
- `reef-3d-1LrNWk-r4-gemini-4-neon`
- `reef-3d-1LrNWk-r4-gpt-6.3-astra`

</details>
