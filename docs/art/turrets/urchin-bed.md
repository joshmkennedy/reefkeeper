# Urchin Bed · model concept

**Status: visual proposal v1, December 13, 2026.** The requested organism and role are confirmed exploration scope. Its anatomy, palette, three-stage progression, poses, scale and rendering budgets below are proposals. This is artwork and construction guidance, not a completed 3D asset or implemented gameplay.

[Back to roster](README.md) · [Full concept sheet](urchin-bed-sheet-v1.png) · [Exact generation prompt](prompts.json)

![URCHIN BED: base model views, proposed upgrades, poses and overhead studies](urchin-bed-sheet-v1.png)

## Role and silhouette

Confirmed role to communicate: **Damage enemies that pass directly over it.**

A low triangular colony of three charcoal-plum tests embedded in sand, with sparse ivory/lavender upward spines. Three distinct dark core masses survive top-down reduction. It should read as a hazardous ground bed rather than a blossom.

## Proposed upgrade appearance

The current game supports levels 1–3. Use the same stage count for this visual exploration; no new upgrade mechanics or branch names are approved.

| Stage | Structural change |
| --- | --- |
| Base | Three low tests with sparse tapered primary spines. |
| Stage 2 | Flattened lance spines and ridged core plates, joined by crustose ground. |
| Stage 3 | Double crown of broad primary spears, short secondary teeth and heavier core plates. |

## Construction and motion

**Relative scale:** Proposed total width 1.1× Arc Coral height; spine-tip height under 0.4×. Keep a flat shared ground footprint through all stages. Contact-plane illustration is conceptual; do not infer a new enemy swim height.

**Major mesh parts/materials:** One colony base; three low spherical test shells; a small reusable primary-spine mesh and a cheaper secondary-spine set. Merge static spines per colony if the chosen motion allows it; do not make hundreds of independent objects.

**Idle → ability → recovery:** Small idle breathing → primary spine ring flexes upward/outward on overhead contact → damped return. Use one or two colony morphs or a few shared spine groups, not a bone per spine.

**Origin, direction and footprint:** Tiny contact accents only where the passing swimmer crosses the bed; effect footprint stays over the colony. No ranged spikes or large radial pulse. Hit cadence, damage, placement on lanes and repeated-contact handling are open.

**Browser proposal:** Proposed 3–6k triangles total; 6-sided primary spines and simplified distant spikes. Opaque surfaces. At distance keep the three cores and a few large white spines rather than noisy thin geometry. These are starting budgets, not measured performance results. Share materials and avoid adding per-tower dynamic lights; use the existing baked tower-light approach as the reference when implementation is authorized.

## Visual review still needed

Low beds may disappear behind enemies and tall neighbors. Future browser review must check contact readability and selection feedback. The sheet's dashed footprint is a concept diagram, not approved placement UI.

The sheet includes three-quarter, front, side/back volume studies and small overhead comparisons. Its overhead studies are painted approximations, not captures from the running game; they do not prove actual zoom readability, placement clearance, animation timing or performance. Fine surface detail should be simplified when blocking out a real model.
