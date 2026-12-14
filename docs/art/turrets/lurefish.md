# Lurefish · model concept

**Status: visual proposal v2, December 13, 2026.** The requested organism and role are confirmed exploration scope. Its anatomy, palette, three-stage progression, poses, scale and rendering budgets below are proposals. This is artwork and construction guidance, not a completed 3D asset or implemented gameplay.

[Back to roster](README.md) · [Full concept sheet](lurefish-sheet-v2.png) · [Exact generation prompt](prompts.json)

![LUREFISH: base model views, proposed upgrades, poses and overhead studies](lurefish-sheet-v2.png)

## Role and silhouette

Confirmed role to communicate: **Attract or briefly divert enemies into a chosen area.**

A squat indigo anglerfish rests on paired foot fins with a blunt face, coral cheeks, short fan tail and one tall arched stalk ending in a teal-white teardrop. Grounded animal silhouette; the lure remains the only lantern.

## Proposed upgrade appearance

The current game supports levels 1–3. Use the same stage count for this visual exploration; no new upgrade mechanics or branch names are approved.

| Stage | Structural change |
| --- | --- |
| Base | Simple arching stalk and folded tail. |
| Stage 2 | Thicker stalk support sheath, two-lobed dorsal ridge and broader tail. |
| Stage 3 | Double-curved hook stalk, larger single lure, three-lobed dorsal crest and wider stabilizing foot fins. |

## Construction and motion

**Relative scale:** Proposed body length 0.8× Arc Coral height; lure arch rises to roughly 0.95×. Body and feet remain within a fixed planting envelope; reserve flexible stalk clearance. Target-area radius is undecided.

**Major mesh parts/materials:** Opaque body/head; eyes; paired articulated foot fins; short tail; a two- or three-segment curved stalk; separate teardrop core and opaque collar. Avoid mouth/teeth detail that dominates the friendly reef tone.

**Idle → ability → recovery:** Idle stalk bob and gill motion → stalk flick toward chosen patch while body braces → stalk folds back and relaxes. No pursuit or bite animation is implied.

**Origin, direction and footprint:** A small chosen-area ring, a dashed original route and short curved diversion communicate the role. These are sheet annotations, not approved runtime UI or pathfinding rules. Eligible enemies, attraction strength and duration remain open.

**Browser proposal:** Proposed 4–7k triangles, one opaque skin plus emissive lure. Keep lure glow local and do not use a dynamic point light per fish. Animate a simple stalk chain; replace fine fin membranes with opaque silhouette ribbons at distance. These are starting budgets, not measured performance results. Share materials and avoid adding per-tower dynamic lights; use the existing baked tower-light approach as the reference when implementation is authorized.

## Visual review still needed

Keep lure clear above neighboring crowns without making the fish huge. A later blockout should test whether brief attraction can be understood without drawing permanent path lines.

The sheet includes three-quarter, front, side/back volume studies and small overhead comparisons. Its overhead studies are painted approximations, not captures from the running game; they do not prove actual zoom readability, placement clearance, animation timing or performance. Fine surface detail should be simplified when blocking out a real model.
