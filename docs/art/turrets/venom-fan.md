# Venom Fan · model concept

**Status: visual proposal v1, December 13, 2026.** The requested organism and role are confirmed exploration scope. Its anatomy, palette, three-stage progression, poses, scale and rendering budgets below are proposals. This is artwork and construction guidance, not a completed 3D asset or implemented gameplay.

[Back to roster](README.md) · [Full concept sheet](venom-fan-sheet-v1.png) · [Exact generation prompt](prompts.json)

![VENOM FAN: base model views, proposed upgrades, poses and overhead studies](venom-fan-sheet-v1.png)

## Role and silhouette

Confirmed role to communicate: **Poison passing swimmers; damage over travel time.**

A single pierced jade fan on aubergine ribs, with ochre gland beads along its upper margin. The front/back are broad; the side is a fleshy narrow blade. Keep major holes open through the mesh.

## Proposed upgrade appearance

The current game supports levels 1–3. Use the same stage count for this visual exploration; no new upgrade mechanics or branch names are approved.

| Stage | Structural change |
| --- | --- |
| Base | One upright fan with a short broad holdfast. |
| Stage 2 | Second smaller fan staggered behind the first; paired enlarged marginal glands. |
| Stage 3 | Three stepped fans in a shallow crescent; thicker central veins and fewer larger glands. |

## Construction and motion

**Relative scale:** Proposed base height 0.95× Arc Coral; width 1.15×. Keep the rooted collision footprint fixed; the crown may overhang by up to roughly 15% at the final stage, subject to placement review.

**Major mesh parts/materials:** Holdfast and trunk; one membrane/rib mesh per fan; a small set of gland caps. Model the large fenestrations; bake minor pores. Use opaque membrane surfaces with modest subsurface color suggested by vertex gradients.

**Idle → ability → recovery:** Two or three weighted fan bends or morph poses, fixed roots. Idle ripple → forward flex with marginal droplets → backward return and deflated glands. Emit from sampled edge gland positions, not the center of the plant.

**Origin, direction and footprint:** A short droplet crossing at the frond margin and a fading trail on the swimmer. Trail length and tint encode dose age only as a visual proposal; duration, stacking and application rules remain open.

**Browser proposal:** Start around 4–7k visible triangles per base, under 10k for the mature form; an art budget proposal requiring profiling. Merge ribs and membranes where practical. Use a few pooled droplets, no layered alpha cloud or per-gland lights. These are starting budgets, not measured performance results. Share materials and avoid adding per-tower dynamic lights; use the existing baked tower-light approach as the reference when implementation is authorized.

## Visual review still needed

The vertical plane will look thin from some orbit angles. Check rear and edge-on views in a later blockout; broaden the trunk silhouette rather than making every fan camera-facing.

The sheet includes three-quarter, front, side/back volume studies and small overhead comparisons. Its overhead studies are painted approximations, not captures from the running game; they do not prove actual zoom readability, placement clearance, animation timing or performance. Fine surface detail should be simplified when blocking out a real model.
