# Give the next bend a job

> Historical study. The [geography decisions](../geography.md) keep arrivals at visible gates and retire the hatch proposal.

**First experiment — Kelp Chasm, wave 3.** Four of the existing jellies hatch from a visible egg ribbon in the far kelp. In a simulation, replanting one Spore Pod downstream preserved four extra seed health and finished the wave faster. The player can still win the wave by keeping the original cluster. The interesting question is whether the player sees an opportunity to outsmart the hatch.

This is a proposal for the [five-reef campaign](../guide.md#how-an-expedition-works). All experiments used the simulation at `ee14380` in memory. No changes to the playable game or human playtests are represented here.

## What happens today

I replayed the [five scripted runs](../../tests/reefBattles.test.ts) through [Game](../../src/game.ts) at 60 simulation steps per second. Each killed all 104 swimmers and finished at full health.

| Reef | Earliest to latest kill along a route, all waves | Wave 5 wait for first shot at 1× |
| --- | ---: | ---: |
| Sunken Temple | 1.1–10.6% | Under 0.1 s |
| Kelp Chasm | 0.6–5.6% | Under 0.1 s |
| Ember Atoll | 0.8–15.2% | Under 0.1 s |
| Mirror Shoals | 57.9–87.3% | 31.4 s |
| Crown Trench | 88.1–99.95% | 32.5 s |

The [authored layouts](../../src/layout.ts) sample each route at ten points per world unit. For the table I retained enemy references before each step, recorded distance divided by route length when health reached zero, and timed the first nonempty `game.fired` each wave. The [companion probe](probe.mjs) measures the farthest *living* swimmer, so its figures can differ by one step.

Ember's shared inlet runs about 30 units. No kill happened beyond roughly 22 units. The entire fork could vanish without affecting this solution. Conversely, Crown has three distinct approaches and still lets one cluster hit all three near the seed. Adding lanes alone can move the obvious spot downstream and increase waiting. These runs establish one viable strategy. Player preferences still need testing.

## Change one thing and try to break it

Kelp's wave 3 has four crabs, six eels and seven jellies. Keep the first three jellies on the main route. Start the final four from the bend at **(11.9, −12.5)**, 65% down the route. Keep all spawn times, health, rewards, tower levels and stats. In preparation, show four developing silhouettes on a kelp frond, a matching minimap symbol, and “4 jellies hatch here this wave.” Selecting the symbol previews the remaining path. Let the player decide where to intercept them.

| Same investment | Current wave 3 | With hatch | Pearls after hatch wave |
| --- | ---: | ---: | ---: |
| Entrance cluster | 10 HP · 21.9 s | 6 HP · 29.1 s | 51 |
| Move only the Pod to (18, 7) | 10 HP · 84.5 s | 10 HP · 26.8 s | 55 |
| Move everything to the far bend | 10 HP · 84.3 s | 10 HP · 84.3 s | 55 |

**Why this is worth testing.** Today's split defense delivers the same result as camping the gate and takes almost four times as long. The hatch gives the Pod a dense pack to intercept while the other defenses stay busy. An all-downstream cluster remains effective, with a 17.1-second wait for its first attack. If players settle on that solution, address the waiting and reward upstream play before adding more surprise entrances.

**Reproduction.** Use Kelp's test opener through wave 2 with Deep Current and Spring Tide. In a temporary simulation, give `Game` two routes, the original and `original.slice(1136)`. Immediately after each start, set every queued spawn to route 0 except wave 3's zero-based indices 11–14 in the hatch case. This bypasses round-robin assignment for the experiment. Replant during preparation at full refund. In Arc, Tide, Pod order use (−23, −20), (−23, −22), (−21, −22) or the downstream set (20, 11), (20, 9), (18, 7). Upgrade Arc once. I checked placement using [the garden's rock footprints](../../src/garden.ts). Of 83 legal, unexposed integer Pod positions within x 14–23 and z 5–14, **59** saved all health in 26.8–27.1 seconds. The bend offers room to improvise. This comparison covers one build and one wave.

## Five different reasons to look around

These are alternatives to prototype individually. Keep free placement, five waves and a single protected seed.

| Reef | Proposed decision | Counterplay and risk |
| --- | --- | --- |
| Sunken Temple | Keep the forgiving opening. In wave 2, let a few jellies bud from a ruined arch halfway along the channel, near (−3, −9). Telegraph the arch during preparation. | Hold the opening pair and add a Pod on the next bend, move the pair, or accept a small leak. Try two jellies first so learning costs at most two health. |
| Kelp Chasm | Try the four-jelly hatch above. Let the emptied ribbon blossom permanently for the run when all four are intercepted. | Preserve cash by moving a defense or spend to add one. Show the existing full refund clearly. Never require rapid dragging between two distant screens. |
| Ember Atoll | Let the player open one of two warm vents before wave 4. The chosen rim releases part of an existing pack there and sends a stream of glowing plankton toward the outlet. | Optional wager. Clear those swimmers before they reach the merge at (18, 4) to earn one blessing reroll. Ignore both vents for the usual wave. This tests attraction to the branches without increasing base difficulty. |
| Mirror Shoals | Forecast two arrival times at the narrows. Let the player slow one loop with a kelp curtain before the wave. Show the revised arrival times immediately. | Synchronize the packs for a Pod blast or separate them for concentrated Arc fire. If timing changes never affect the outcome, drop the curtain. |
| Crown Trench | Preview a manta-led group on one approach and a fast school on another. Place an oyster bed upstream of each of those final bends. Let the player awaken one bed. | Intercept the chosen group before it passes the bed to earn one seed heal, or defend the seed directly. Use this only when healing has value. Keep the third lane predictable. |

## Why these ideas made the shortlist

- [Rogue Tower's developer](https://store.steampowered.com/app/1843760/) explicitly connects path length with separating arrivals or combining them for area damage. Mirror can offer this choice through current timing on its existing loops.
- [Defense Grid 2 lead designer John Daud](https://blog.playstation.com/2014/10/09/defense-grid-2-on-ps4-how-to-build-a-tower-defense-game/) describes moving level sections and optional spending to alter terrain. One vent choice can make Ember interactive without a construction system.
- [Subset Games](https://subsetgames.com/itb.html) exposes incoming actions before the player commits in *Into the Breach*. A distant hatch needs an equally legible warning before wave start.
- [Porta-Tower](https://store.steampowered.com/app/2180950/) makes moving towers an active part of defense. In Reefkeeper, unlimited combat relocation could reward chasing one pack with one tower. Start with the existing between-wave refund.
- [Isle of Arrows](https://store.steampowered.com/app/1946970?l=english) ties economic and adjacency benefits to different tiles. An adjacent damage bonus here could reinforce the very cluster we're investigating. Reward a local accomplishment instead.

These sources document mechanics. They cannot tell us whether Reefkeeper players will enjoy them.

## Desktop playtest

Give six players two versions of the same Kelp preparation save, alternating which version they see first. Keep the towers, budget and blessings identical. Before starting, ask where they expect trouble. Allow a retry without coaching. Log first shot, longest gap between attacks, health, actual damage dealt by each location, and any camera scramble. Ask which version they would replay and why.

A useful early signal would be four players spotting the hatch unaided and explaining a deliberate response, including the decision to take the hit. Watch for players searching the map in panic, resenting a tax on the same Pod, or parking everything at the seed. If those dominate, try the optional Ember wager before multiplying hatches. Only randomize between clearly marked, pretested sites once the deterministic version works.
