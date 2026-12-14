# Cleaner Wrasse · model concept

**Status: visual proposal v1, December 13, 2026.** The requested organism and role are confirmed exploration scope. Its anatomy, palette, three-stage progression, poses, scale and rendering budgets below are proposals. This is artwork and construction guidance, not a completed 3D asset or implemented gameplay.

[Back to roster](README.md) · [Full concept sheet](cleaner-wrasse-sheet-v1.png) · [Exact generation prompt](prompts.json)

![CLEANER WRASSE: base model views, proposed upgrades, poses and overhead studies](cleaner-wrasse-sheet-v1.png)

## Role and silhouette

Confirmed role to communicate: **Disrupt escorts and remove enemy buffs.**

One slender silver/royal-blue fish with a bold ivory stripe hovers above a rooted blue crescent cleaning station with stout ivory horns. The station gives a persistent planted landmark; the fish has no tether.

## Proposed upgrade appearance

The current game supports levels 1–3. Use the same stage count for this visual exploration; no new upgrade mechanics or branch names are approved.

| Stage | Structural change |
| --- | --- |
| Base | Short swept dorsal fin; simple two-horn crescent. |
| Stage 2 | Taller dorsal crest and forked tail; station gains a central notch ridge. |
| Stage 3 | Long swept fin and strongly forked tail; two elevated station arches. |

## Construction and motion

**Relative scale:** Proposed fish length 0.75× Arc Coral height; station width 0.8×. Hover less than half the Coral height above the floor. Treat the station as the footprint; dash envelope and movement rules are still design proposals.

**Major mesh parts/materials:** Station/holdfast; fusiform fish body with modeled silhouette stripe boundaries or vertex colors; tail section and large fin ribbons. Prioritize a bold longitudinal stripe over fine scale texture.

**Idle → ability → recovery:** Short local hover/orbit → brief cleaning dash and body/tail stroke → curved return to station. A simple spine chain or two body morphs plus tail yaw is sufficient. Dash distance is not a confirmed mechanic.

**Origin, direction and footprint:** A short white/cobalt sweep breaks an escort's dotted buff halo into fading segments. Avoid damage bolts or medical symbols. Buff selection, suppression duration and interaction with boosted-enemy counters remain open.

**Browser proposal:** Proposed 3–5k triangles including station, one opaque material plus optional fin edges. Avoid broad transparent fins. Reuse body geometry across stages with silhouette attachments where feasible; no permanent particle trail. These are starting budgets, not measured performance results. Share materials and avoid adding per-tower dynamic lights; use the existing baked tower-light approach as the reference when implementation is authorized.

## Visual review still needed

Fish without station can resemble an enemy dart. Inspect their overlapping silhouettes later; make station visible even while fish dashes. One fish per station is an art proposal, not a gameplay cap.

The sheet includes three-quarter, front, side/back volume studies and small overhead comparisons. Its overhead studies are painted approximations, not captures from the running game; they do not prove actual zoom readability, placement clearance, animation timing or performance. Fine surface detail should be simplified when blocking out a real model.
