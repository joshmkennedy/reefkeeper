# Lantern Sponge · model concept

**Status: visual proposal v1, December 13, 2026.** The requested organism and role are confirmed exploration scope. Its anatomy, palette, three-stage progression, poses, scale and rendering budgets below are proposals. This is artwork and construction guidance, not a completed 3D asset or implemented gameplay.

[Back to roster](README.md) · [Full concept sheet](lantern-sponge-sheet-v1.png) · [Exact generation prompt](prompts.json)

![LANTERN SPONGE: base model views, proposed upgrades, poses and overhead studies](lantern-sponge-sheet-v1.png)

## Role and silhouette

Confirmed role to communicate: **Mark an enemy to amplify a later allied attack.**

A squat blue-black pear with a thick fluted rib cage, amber front window and deep chimney mouth. Side/back studies retain solid sponge structure rather than a glowing glass vessel.

## Proposed upgrade appearance

The current game supports levels 1–3. Use the same stage count for this visual exploration; no new upgrade mechanics or branch names are approved.

| Stage | Structural change |
| --- | --- |
| Base | One amber window within a compact pear-shaped rib cage. |
| Stage 2 | Two vertically separated window lobes and split upper crown. |
| Stage 3 | Three inset facets within a broad buttressed shoulder and tall center chimney. |

## Construction and motion

**Relative scale:** Proposed base height 0.75× Arc Coral; base width 0.8×. Mature shoulders widen inside a compact shared planting envelope. Preserve the overhead chimney/shoulder shape with the window dimmed.

**Major mesh parts/materials:** Opaque sponge outer shell with modeled chimney and major flutes; inset amber core; short root lobes; sliding or deforming window ribs. Bake fine pores rather than adding individual holes across the body.

**Idle → ability → recovery:** Low-frequency window breathing → ribs part and a directed marking flick issues from the front window → ribs partially close. A small squash/stretch is enough; the root stays fixed.

**Origin, direction and footprint:** Proposed mark sequence: outline diamond, filled primed diamond, then removal on an allied hit. Use a shape change as well as brightness. Maturation delay, expiry, eligible attacks and whether a diamond is appropriate in-world remain open.

**Browser proposal:** Proposed 3–6k triangles and two materials. Make the outer shell opaque. The inset core can use an emissive opaque surface first; reserve shallow translucency for close inspection if performance permits. No per-window point lights. These are starting budgets, not measured performance results. Share materials and avoid adding per-tower dynamic lights; use the existing baked tower-light approach as the reference when implementation is authorized.

## Visual review still needed

The generated stage-three overhead form has multiple chimney-like lobes; simplify to three strong buttresses in a blockout. Keep its amber window distinct from Pearl Oyster's white pearl.

The sheet includes three-quarter, front, side/back volume studies and small overhead comparisons. Its overhead studies are painted approximations, not captures from the running game; they do not prove actual zoom readability, placement clearance, animation timing or performance. Fine surface detail should be simplified when blocking out a real model.
