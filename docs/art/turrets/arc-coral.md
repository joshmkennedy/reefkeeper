# Arc Coral · rework model concept

**Status: confirmed attack direction; proposed visual treatment v2, December 13, 2026.** No gameplay or model changes implemented.

[Back to roster](README.md) · [Full rework sheet](arc-coral-sheet-v2.png) · [Exact prompt](arc-coral-prompt.txt)

![Arc Coral rework: model views, proposed growth, charge cues and chain diagrams](arc-coral-sheet-v2.png)

## Confirmed decisions

Ordinary attacks keep chaining. Shares of the initial hit are **100%, 25%, 15%, 10%** for enemies one through four; these are not successive multipliers. Later falloff and maximum chain length are open.

Every third consecutive hit on the same enemy produces a stronger, visibly distinct charge. A stronger chain resembling the existing attack is a candidate. The current 70% and 49% jumps are historical implementation reference, not an approved charged formula. No target-lock or target-change reset rule is established.

## Proposed model and upgrades

Retain the current orange-red branch fans, golden terminal corallites, fixed trunk and crustose irregular holdfast. The source already adds branches across three levels; this sheet explores more legible structural distinctions while retaining that family.

| Stage | Visual proposal |
| --- | --- |
| Base | Compact open candelabra with five or six offset branch fans. |
| Stage 2 | Two elevated lateral fork structures and a stronger shoulder silhouette. |
| Stage 3 | Three-pronged terminal crown with heavier asymmetric buttress branches. |

All three retain a compact planting footprint; crown overhang and actual neighboring-tower clearance still need a blockout. Proposed base scale is the reference **1.0×** used by the other model notes. These ratios are art guidance, not world-unit requirements.

## Charge buildup and discharge proposal

Three large terminal nodes become the readable charge cue: one lit after the first consecutive hit, two after the second, then all three discharge on the third. Branch fans gather inward as energy builds. This proposes a presentation of the confirmed cadence; it does not decide reset behavior or what happens when a target changes or leaves range.

Normal strikes use thin filaments with clearly weaker jumps. The third strike uses a white-gold spear-like arc and a short forked corona, plus a larger opening gesture of the branch fans. Make it distinguishable in grayscale and with bloom disabled. Avoid an ever-present luminous halo that hides the event.

Idle: independent slow branch drift. Attack: local recoil toward the chosen strike bearing. Charged attack: coordinated terminal opening. Recovery: branches relax and nodes dim; whether charge should visually persist after interrupted targeting remains open.

The candidate charged diagram illustrates stronger branching only. **Charge multiplier, charged-chain length/falloff and all charge/reset rules remain undecided.** Do not derive balance numbers from line width or brightness.

## Construction and browser guidance

Parts: static holdfast/trunk, grouped branch fans, modeled primary forks, sparse terminal-node meshes or vertex regions. Sample actual moving tips as attack origins. Existing `src/turretMotion.ts` already uses branch morph targets and sampled tip positions; preserve that approach as a useful implementation reference, not a requirement to replace the rig.

Use opaque vertex-colored skin with emissive tip regions. Bake minor corallites into color/detail; use geometry for the major terminal nodes and silhouette forks. Start around 6–10k visible triangles and a small shared material set as a proposed budget, then profile. Reuse pooled arc geometry; avoid point lights per tip. Extend the existing baked tower-light system only if implementation is later authorized.

## Visual review still needed

Check the three-node cue against background orange coral and dense combat. Confirm that stage-three shape is distinct from a larger base model, and that branch motion does not bury nearby enemies. Painted overhead studies are approximate camera checks, not live-browser validation. The chain percentages in the image are explanatory labels rather than a proposal for permanent in-game text.

Source of truth: [recorded decisions](../../turret-decisions.md). Optional Tide Anemone and Spore Pod reworks remain unapproved and are not part of this sheet.
