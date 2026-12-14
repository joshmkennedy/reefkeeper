# Pistol Shrimp · model concept

**Status: visual proposal v1, December 13, 2026.** The requested organism and role are confirmed exploration scope. Its anatomy, palette, three-stage progression, poses, scale and rendering budgets below are proposals. This is artwork and construction guidance, not a completed 3D asset or implemented gameplay.

[Back to roster](README.md) · [Full concept sheet](pistol-shrimp-sheet-v1.png) · [Exact generation prompt](prompts.json)

![PISTOL SHRIMP: base model views, proposed upgrades, poses and overhead studies](pistol-shrimp-sheet-v1.png)

## Role and silhouette

Confirmed role to communicate: **Aim a narrow piercing pressure wave along a channel.**

Ivory/copper segmented shrimp with one dominant snapping claw, a recessed cyan hinge slit and a small folded opposite claw. Six planted walking legs and a shallow burrow establish a fixed station. Tail fan and asymmetric claw remain readable overhead.

## Proposed upgrade appearance

The current game supports levels 1–3. Use the same stage count for this visual exploration; no new upgrade mechanics or branch names are approved.

| Stage | Structural change |
| --- | --- |
| Base | Rounded crescent claw and compact tail. |
| Stage 2 | Larger flattened claw with one dorsal keel; two-lobed tail brace. |
| Stage 3 | Broad chisel-like crescent claw with layered ridges, thicker elbow and three-lobed tail brace. |

## Construction and motion

**Relative scale:** Proposed body length including claw 1.3× Arc Coral height, body height 0.55×. Keep the burrow footprint constant. Reserve clearance ahead of the claw at all rotations; visual overhang is separate from any eventual placement rule.

**Major mesh parts/materials:** Static burrow; cephalothorax and abdomen shells; articulated tail; dominant upper claw and hinged lower pincer; small claw; grouped legs; simplified antenna ribbons. Do not mirror the dominant claw into a second weapon.

**Idle → ability → recovery:** Root yaw for aiming, a dominant pincer hinge and a small body recoil. Idle/cock open → snap shut → spring back and reopen. Keep feet braced; use a few leg groups rather than a full walking rig.

**Origin, direction and footprint:** Sample the pressure slit/closing claw as the origin. One slender pressure lens travels straight through gray swimmer stand-ins. The illustration depicts piercing direction; reach, width, rotation rules and hit timing are undecided.

**Browser proposal:** Proposed 6–10k visible triangles, shared opaque shell material plus one emissive slit. Bake small shell ridges; render the pressure line with one pooled ribbon or mesh, avoiding long chains of transparent bubbles. These are starting budgets, not measured performance results. Share materials and avoid adding per-tower dynamic lights; use the existing baked tower-light approach as the reference when implementation is authorized.

## Visual review still needed

The snap must read as a pressure event rather than a laser held on continuously. Confirm the largest claw does not hide nearby low towers or make stage two and three too similar.

The sheet includes three-quarter, front, side/back volume studies and small overhead comparisons. Its overhead studies are painted approximations, not captures from the running game; they do not prove actual zoom readability, placement clearance, animation timing or performance. Fine surface detail should be simplified when blocking out a real model.
