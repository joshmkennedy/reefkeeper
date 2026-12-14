# Reefkeeper · What belongs on the next bend?

**December 13 update:** The [recorded turret decisions](../turret-decisions.md) supersede the suggestion below to remove base Coral chaining. Normal attacks retain weak chains at 100%, 25%, 15% and 10% of initial damage; every third consecutive hit on one enemy produces a stronger, visibly distinct charge. Its exact charged-chain behavior remains open. The original research follows for context. [Concept-art brief](../turret-concept-art-brief.md).

**Give Arc Coral one clear job first.** Test rapid fire on one target. Reserve branching lightning for an optional evolution. Compare the opening dart school with a later crab pack before deciding how much damage to give back.

The developer examples below document mechanics at the time of publication. The Reefkeeper designs and numbers are playtest proposals. None has been tested here.

## 1. Arc Coral · Hold one target

In [Element TD 2’s Obelisk preview](https://steamcommunity.com/games/1018830/announcements/detail/4974778582465729525), the longer a beam stays on a target, the larger the explosion if that target dies under the beam. An ally can land the killing hit. If the target escapes, the player loses the burst.

**Try for 30 pearls.** Keep Arc’s rapid rhythm and remove both jumps. Reward every third consecutive hit on the same swimmer with a stronger single strike. Show three tips lighting up. Changing targets loses progress.

Set **Strong** at a long curve with a Tide Anemone. A fast school can slip past while the Coral works on a crab. Station another Coral on **First** downstream or save for a Spore Pod. Use Strong to select a new target, then hold it until it dies, leaves range or the player changes priority.

## 2. Venom Fan · Buy time for a dose

In [Bloons TD 6 v28.0](https://steamcommunity.com/games/960090/announcements/detail/3022470585961944742), Ninja Kiwi removed stacking from Ezili’s damage over time because of interactions with other systems. The team also adjusted damage and duration at various levels.

**Try for 25 pearls.** A Fan gives swimmers three seconds of poison as they cross its fronds. A fresh dose must wait for the old one to end. Show the expiration point as a fading trail on the path.

An early Fan plus a downstream Coral costs 55. A second Fan where the first dose expires can replace the Coral on longer routes. A hatch close to the egg leaves too little time for poison. Try a direct hit there instead.

## 3. Lantern Sponge · Prime a later strike

[Ironhide’s Sorcerer Mage guide](https://support.ironhidegames.com/support/solutions/articles/4000223662-sorcerer-mage-skills-breakdown-kingdom-rush-battles-tower-guide) describes an armor curse that improves allied attacks. Ironhide recommends spreading the mages to affect more enemies.

**Try for 20 pearls.** The Sponge deals no damage. It paints one swimmer with a light that becomes bright after two seconds and fades three seconds later. The next hit from a Coral or Pod consumes the light for bonus damage on that swimmer. Marks cannot stack.

Mark a crab before the fork for a focused Coral or catch a marked escort in a Pod blast at the merge. Too close and the attacker misses the bright window. Too far and the mark can expire. Show both ends of the window before planting.

## 4. Nursery Clam · Turn one fight into protection for the next

[Ironhide’s Necromancer guide](https://support.ironhidegames.com/support/solutions/articles/4000223656-necromancer-tower-skills-breakdown-raise-the-dead-in-kingdom-rush-battles) ties skeleton production to enemies dying in range. Placement depends on where kills happen.

**Try for 25 pearls.** Every three nearby defeats send a tiny guard crab to a chosen bend farther along the route. It catches one swimmer briefly, then lets go. Only one guard can wait at a time. Unused guards disperse after the wave.

Plant the Clam beside a Pod that clears schools. Send guards to hold stragglers in range of a distant Coral. A lone giant as the first arrival leaves the Clam powerless. Check whether players move the guard to cover a hatch or always send it to the egg.

## What Arc Coral does today

At `ee14380`, [Arc Coral](../../src/game.ts) deals 8 base damage every 0.56 seconds. Two free jumps can add 5.6 and 3.92 before modifiers. The jumps search within 5.2 units of the previous victim, even beyond the Coral’s own range. A full chain can deliver 17.52 damage across three swimmers. These figures exclude modifiers and overkill. Each hit also checks the crab and puffer bonus.

I replayed the [five reference plans](../../tests/reefBattles.test.ts) with [the research probe](probe.mjs). After each 1/60-second step, I counted Coral events in `game.fired`. Each `fromTower` event starts a shot. Count the following Coral events until the next direct shot as its jumps. All five scripts finished at full health.

| Kelp Chasm | Direct shots | Reached a second swimmer | Reached a third |
| --- | ---: | ---: | ---: |
| Wave 1 | 20 | 11 | 1 |
| Wave 2 | 26 | 17 | 7 |
| Wave 3 | 46 | 28 | 7 |
| Wave 4 | 45 | 37 | 22 |
| Wave 5 | 60 | 55 | 42 |

Across the five reefs, 727 of 1,339 shots jumped at least once and 420 jumped twice. These counts explain why the visual and tactical role can change with density. They do not establish that Coral wins too often.

**Why target priority matters.** Repeat Kelp with just the Coral set to Strong throughout. On wave five, both policies fired 60 direct shots. Grouping consecutive shots by target ID produced 11 complete groups of three on First and eight on Strong. Strong rechecks remaining health every shot. A tower that rewards staying on one crab should visibly hold that target until it dies or leaves range. Let a deliberate priority change break the lock.

**Opening check.** On Kelp wave one, using the garden’s rock checks, the reference entrance at (−23, −20), default targeting and no other purchases, a lone Coral took 11.9 seconds and a lone Pod took 10.3 seconds. Both kept 10 health. Adding Tide at (−23, −22) gave 10.9 and 10.3 seconds respectively. Test a mixed wave to judge specialization. The opening alone masks it.

## Proposed roster and builds

Keep free placement and the 60-pearl opening for the comparison. Preserve the existing prices of 30 for Coral, 20 for Tide and 35 for Pod. Give each defense a distinct reason to occupy a particular stretch.

| Organism | Where to put it | What it gives up |
| --- | --- | --- |
| Arc Coral | A long bend for sustained, rapid single-target fire. Try a bright third hit on one target. Offer chain lightning later as an alternative that loses the third-hit bonus and weakens the initial hit. | A school can slip by while it holds one target. |
| Tide Anemone | On the faster arm before a junction to synchronize packs, or inside a Pod’s blast zone to keep them there. Try negligible damage. | Every slow costs pearls that could have bought damage. A mistimed delay can pull a school apart. |
| Spore Pod | A meeting point. Telegraph the landing spot and keep the 0.35-second flight. Try an echo that trades initial damage for a second blast at that spot. | Speed changes can leave the second blast hitting empty water. |
| Venom Fan | Across the inlet. Coat each passing swimmer once for three seconds. Another Fan can reapply after expiry. | Late placement wastes ticks. Closely spaced Fans waste doses. |
| Pistol Shrimp | Along a straight channel. One narrow pressure wave passes through a line of swimmers. Rotate it freely in preparation. | A tight bend or scattered pack ruins the angle. |
| Cleaner Wrasse | Between the gate and the first fork. Strip one escort’s speed aura for a few seconds. | Safer passage can cost a Pod its bonus against accelerated enemies. |
| Lantern Sponge | Before a fork. Prime a later hit on a priority target. | The mark fades if the target swims too long between towers. |
| Nursery Clam | At a reliable kill site. Every third local kill sends one temporary guard to a chosen downstream bed, capped at one. | A giant arriving first leaves the nursery empty. |

A path-spanning Fan borrows a placement idea from [Emberward](https://store.steampowered.com/app/2459550/Emberward/). [Isle of Arrows](https://store.steampowered.com/app/1946970/Isle_of_Arrows/) guarantees categories of draws within a randomized sequence. [Ironhide removed individual tower leveling](https://www.ironhidegames.com/News/Details/522) after players reported grind. For Reefkeeper, let discoveries widen the choice of traits and keep every organism ready to try.

### Four experiments for one familiar map

- **The ambush.** Tide holds the leaders for Pod splash. Add a second Tide upstream only if the trailing pack is too fast. If the escort is boosting puffers, try keeping it alive for impact.
- **The hunt.** Hold a giant with Tide while a focused Coral commits. Put another Coral on First at a later bend. On a short route, trade the second Coral for an early Pod against swarms.
- **The long swim.** Tag swimmers with a Fan, wait for the dose to expire, then reapply. A second build consumes the remaining poison early with a Coral. Test the former against long lanes and the latter against a late hatch.
- **The nursery.** Aim a Shrimp down the opening straight. Its kills feed a Clam that sends guards to the hatch. If jellies hatch before the opening pack dies, invest in direct coverage instead.

### How players keep experimenting

Show the next wave before every pick. After wave one, offer a play style. On later clears, deal one mutation for that style, a crossover and a recovery option. A Pod player facing a giant can take a second explosion, let a Coral consume a mark left by the Pod, or take pearls. Keep ordinary plants available and refunds full during preparation. Let retries reproduce the same forecast and offers. Change both on a fresh run. A short recap should identify which hits landed, which effects expired and where the first leak got past.

First compare the existing trio with the focused Coral on the same Kelp wave three, holding the Pod and Tide fixed. Use teal or gold charge cues with a distinct third pulse. Try the same comparison on a large school. Then test the Fan with one fixed poison timer. Look for players switching positions, targeting or evolutions to solve a different threat. If every defense still wants the entrance, try the [forecast hatch](level-design.md) before adding more towers. These are proposals. None of the redesigned organisms has been simulated or playtested.
