# Reefkeeper · turret concept-art review

[Materials and art direction](materials.md) · Start here for future model, lighting and aesthetic improvements.

[Opening species in 3D](openers/models.md) · Staghorn, Tide Drum and Comet have interactive three-stage studies. See their attack poses, full roster and earlier review results.

**December 15 · Opening species** — [Compare the nine designs](openers/index.html) or [view the contact sheet](openers/overview.png). Each column shows three alternatives for a single species. The small poses describe motion during an attack. See the [design study](../../research/core-starters.md) and [image prompts](openers/prompts.json).

**Complete draft art package · December 13, 2026 · awaiting Josh's visual review.** Ten selected generated concept sheets: one roster overview, eight individual new-turret sheets, and one Arc Coral rework sheet. Every new turret has a base model concept and two proposed upgrade appearances, model-reference views, poses, overhead studies and construction notes. Images are concept art, not completed 3D models or implemented gameplay.

[Open the offline visual gallery](index.html) · [Roster overview](00-roster-overview-v1.png) · [Generation prompts](prompts.json) · [Refinement prompts](refinement-prompts.json) · [Image manifest](manifest.json)

![Eight new turrets with the existing trio as visual context](00-roster-overview-v1.png)

## Confirmed scope and proposed choices

The eight organisms and their roles are confirmed **visual-exploration scope**, as recorded in [turret decisions](../../turret-decisions.md). Approval to explore the roster does not settle costs, stats, upgrade mechanics, production priority or implementation.

Arc Coral keeps normal chaining at **100%, 25%, 15%, 10% of initial damage** for enemies one through four. Every third consecutive hit on the same enemy creates a stronger, visibly distinct charge. Maximum normal-chain length, later falloff, charge damage/formula and target-change/reset behavior remain open. The charged sheet labels stronger chaining as a **candidate**.

All new anatomy, color assignments, scale ratios, materials, poses, three-stage progressions, station arrangements and rendering budgets in this package are **proposals for review**. Three stages follow the current game's levels 1–3; they do not approve new upgrade rules. No evolution branches are proposed here. Ability annotations explain roles and do not establish timings, range, target rules or UI.

## Coverage checklist

A check means the draft artifact exists and was visually inspected; it does not mean Josh approved it or that browser behavior was tested. Upgrade views are the middle band of each new-turret sheet; Coral's are its second section. Model notes link back to their images and explicitly list unresolved decisions.

| Organism / notes | Selected concept and upgrades | Base + volume views | Base → 2 → 3 | Overhead | Idle / ability / recovery | Construction + open decisions |
| --- | --- | --- | --- | --- | --- | --- |
| [Venom Fan](venom-fan.md) | [Open sheet](venom-fan-sheet-v1.png) | ✓ | ✓ | ✓ | ✓ | ✓ |
| [Pistol Shrimp](pistol-shrimp.md) | [Open sheet](pistol-shrimp-sheet-v1.png) | ✓ | ✓ | ✓ | ✓ | ✓ |
| [Lantern Sponge](lantern-sponge.md) | [Open sheet](lantern-sponge-sheet-v1.png) | ✓ | ✓ | ✓ | ✓ | ✓ |
| [Nursery Clam](nursery-clam.md) | [Open sheet](nursery-clam-sheet-v1.png) | ✓ | ✓ | ✓ | ✓ | ✓ |
| [Cleaner Wrasse](cleaner-wrasse.md) | [Open sheet](cleaner-wrasse-sheet-v1.png) | ✓ | ✓ | ✓ | ✓ | ✓ |
| [Urchin Bed](urchin-bed.md) | [Open sheet](urchin-bed-sheet-v1.png) | ✓ | ✓ | ✓ | ✓ | ✓ |
| [Pearl Oyster](pearl-oyster.md) | [Open sheet](pearl-oyster-sheet-v1.png) | ✓ | ✓ | ✓ | ✓ | ✓ |
| [Lurefish](lurefish.md) | [Open sheet](lurefish-sheet-v2.png) | ✓ | ✓ | ✓ | ✓ | ✓ |
| [Arc Coral](arc-coral.md) | [Open sheet](arc-coral-sheet-v2.png) | ✓ | ✓ | ✓ | ✓ | ✓ |

- [x] Coherent eight-turret overview.
- [x] Existing orange Arc Coral, magenta Tide Anemone and lime Spore Pod shown as context.
- [x] Nursery Clam guardian-crab front/side reference and downstream deployment illustration.
- [x] Arc Coral charge buildup, distinct discharge, normal chain shares and candidate charged chain.
- [x] Stable project paths and reproducible prompt record.
- [x] No gameplay/model implementation, commits or preview/server changes.

## Art direction and construction proposal

Use opaque primary masses, natural coralline holdfasts, dark teal ambient fill and small local emissive regions. Differentiate each role through silhouette: a fan plane, asymmetric claw, lantern pear, low scalloped nursery, fish-and-crescent station, triangular spike bed, vertical oyster cup, and grounded fish with a lure arch. Keep the established orange/magenta/lime trio recognizable. The overview's side-view icons are silhouette motifs; the individual sheets provide the actual overhead studies.

New upgrades alter geometry before adding brightness. The three stages should stay within one planted site; exact collision, overhang and neighbor clearance remain open. Proposed relative dimensions and triangle ranges are in each model note and need blockout/profile evidence. Fine pores, shell ridges and small corallites in the illustrations are material inspiration, not a requirement to model every detail.

The existing rendering uses opaque vertex-colored surfaces, limited membrane transparency, morph targets and sampled attack tips. The notes recommend extending that economical approach and the baked tower-light system if implementation is later authorized. No measured performance claim is made.

## Review gate and known limits

The next decision is visual: choose which silhouettes and upgrade changes to keep, then revise the selected concepts before authorizing model blockouts.

Review especially:

- Fan edge-on visibility and its final crown width.
- Shrimp stage-two versus stage-three claw shape and forward clearance.
- Sponge crown simplicity and front-window visibility.
- Nursery guardian identification against hostile crabs.
- Wrasse station visibility while the fish dashes.
- Urchin readability under passing enemies.
- Oyster pearl visibility from rear/orbit angles.
- Lurefish arch clearance and the short diversion cue.
- Coral's three terminal-node charge cue against orange scenery.

The overhead studies and gray swimmers are painted approximations, not live game-camera captures or exact world scales. Sheets contain separate views generated as concept references; they are not dimensionally exact orthographic blueprints. Tower clusters, actual enemy overlap, fog, grayscale readability, motion timing, placement clearance and device performance still require later model/browser validation.

Tide Anemone and Spore Pod have context appearances only; no rework/evolution decision for either is implied. Earlier research suggestions remain proposals where they conflict with neither current decisions nor this brief.

## Selected sheets

### Venom Fan

[Model notes and open decisions](venom-fan.md) · [Full-size sheet](venom-fan-sheet-v1.png)

![Venom Fan model reference and upgrades](venom-fan-sheet-v1.png)

### Pistol Shrimp

[Model notes and open decisions](pistol-shrimp.md) · [Full-size sheet](pistol-shrimp-sheet-v1.png)

![Pistol Shrimp model reference and upgrades](pistol-shrimp-sheet-v1.png)

### Lantern Sponge

[Model notes and open decisions](lantern-sponge.md) · [Full-size sheet](lantern-sponge-sheet-v1.png)

![Lantern Sponge model reference and upgrades](lantern-sponge-sheet-v1.png)

### Nursery Clam

[Model notes and open decisions](nursery-clam.md) · [Full-size sheet](nursery-clam-sheet-v1.png)

![Nursery Clam model reference and upgrades](nursery-clam-sheet-v1.png)

### Cleaner Wrasse

[Model notes and open decisions](cleaner-wrasse.md) · [Full-size sheet](cleaner-wrasse-sheet-v1.png)

![Cleaner Wrasse model reference and upgrades](cleaner-wrasse-sheet-v1.png)

### Urchin Bed

[Model notes and open decisions](urchin-bed.md) · [Full-size sheet](urchin-bed-sheet-v1.png)

![Urchin Bed model reference and upgrades](urchin-bed-sheet-v1.png)

### Pearl Oyster

[Model notes and open decisions](pearl-oyster.md) · [Full-size sheet](pearl-oyster-sheet-v1.png)

![Pearl Oyster model reference and upgrades](pearl-oyster-sheet-v1.png)

### Lurefish

[Model notes and open decisions](lurefish.md) · [Full-size sheet](lurefish-sheet-v2.png)

![Lurefish model reference and upgrades](lurefish-sheet-v2.png)

### Arc Coral

[Model notes and open decisions](arc-coral.md) · [Full-size sheet](arc-coral-sheet-v2.png)

![Arc Coral model reference and upgrades](arc-coral-sheet-v2.png)

## Provenance and validation

Created with the **built-in image_gen tool** using the imagegen skill. The overview was generated first, then used as the reference image for each individual sheet. Arc Coral and Lurefish received one targeted diagram correction each; their selected images are v2. Their v1 sheets remain as superseded drafts and are not the selected review images. Exact initial and refinement prompts are saved alongside the artwork.

Read before designing: [AGENTS.md](../../../AGENTS.md), [original brief](../../guide.md#original-brief-and-early-proposals), [decisions](../../turret-decisions.md), [brief](../../turret-concept-art-brief.md), [research](../../research/turret-pitches.md), [organism geometry](../../../src/creatures.ts), [motion](../../../src/turretMotion.ts), [materials](../../../src/marine.ts), [tower light](../../../src/turretLight.ts), and [upgrade logic](../../../src/game.ts). Existing appearance was inspected in [the saved current UI detail image](../../ui-history/12-current/06-detail.png); no live preview was changed.

Validation checks PNG signatures/dimensions, complete expected-image coverage, selected image hashes, and local links. Source, tests, browser runtime, deployment and human acceptance are separate claims: this package changes documents and artwork only, with no gameplay test or live-browser claim.
