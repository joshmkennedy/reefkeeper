# Nursery Clam · model concept

**Status: visual proposal v1, December 13, 2026.** The requested organism and role are confirmed exploration scope. Its anatomy, palette, three-stage progression, poses, scale and rendering budgets below are proposals. This is artwork and construction guidance, not a completed 3D asset or implemented gameplay.

[Back to roster](README.md) · [Full concept sheet](nursery-clam-sheet-v1.png) · [Exact generation prompt](prompts.json)

![NURSERY CLAM: base model views, proposed upgrades, poses and overhead studies](nursery-clam-sheet-v1.png)

## Role and silhouette

Confirmed role to communicate: **Turn nearby kills into guardian crabs deployed downstream.**

A broad low rose/terracotta scalloped shell shelters a turquoise cushioned mantle. The shell opens horizontally; shallow nursery pockets replace a central pearl. A rose-and-turquoise guardian crab with blunt shield foreclaws is part of the reference.

## Proposed upgrade appearance

The current game supports levels 1–3. Use the same stage count for this visual exploration; no new upgrade mechanics or branch names are approved.

| Stage | Structural change |
| --- | --- |
| Base | Simple scalloped roof, three shallow nursery pockets. |
| Stage 2 | Paired high side scallops and two raised mantle cradles. |
| Stage 3 | Three reinforced roof ridges and a broad cushioned apron. |

## Construction and motion

**Relative scale:** Proposed open-shell width 1.2× Arc Coral height, height 0.6×. Guardian body width roughly one-quarter the clam width, to be checked against existing enemy crabs. Stage growth should reinforce the shell rather than enlarge the gameplay footprint.

**Major mesh parts/materials:** Lower fixed valve; upper valve with rear hinge; opaque mantle with a few deformable pocket lobes; short holdfast. Guardian: carapace, two foreclaws, grouped legs, eye stalks. Maintain an allied color/material family without making identification depend only on hue.

**Idle → ability → recovery:** Slow hinge breathing → lift roof and open one cradle as guardian exits the lower lip → settle and close pockets. Guardian walks with a small grouped leg cycle and raises its shield claws while waiting.

**Origin, direction and footprint:** Faint inward motes suggest local defeats feeding the nursery; a dotted downstream route shows one guardian's deployment destination. Trigger counts, guardian caps, waiting behavior and destination selection remain open.

**Browser proposal:** Proposed clam 4–7k triangles; guardian 1–2k at close LOD and a simpler distance form. Reuse/instance guardian geometry and pool arrival motes. Shell and mantle should be opaque; nacre comes from color and specular response. These are starting budgets, not measured performance results. Share materials and avoid adding per-tower dynamic lights; use the existing baked tower-light approach as the reference when implementation is authorized.

## Visual review still needed

Keep the nursery visibly empty of a pearl. Its guardian must remain distinguishable from enemy crabs at gameplay zoom; shape, station association and any future marker need a real browser check.

The sheet includes three-quarter, front, side/back volume studies and small overhead comparisons. Its overhead studies are painted approximations, not captures from the running game; they do not prove actual zoom readability, placement clearance, animation timing or performance. Fine surface detail should be simplified when blocking out a real model.
