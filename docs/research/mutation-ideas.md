# Reefkeeper · What grows next?

[Try two choices in the browser](mutations.html) · [Research and sources](mutation-references.md) · [Run progression](run-progression.md)

**I’d try Storm Relay, Stowaway and Borrowed Tide first.** They give three different answers to the same problem. You’ve built a great defense at the inlet. Now four jellies are about to hatch beyond it. Can your investment upstream help?

These are December 13 design proposals. The browser example compares nine possible plans, with a hypothetical clear bounty of 60 pearls and two surviving level-one Corals. Its shop shows two offers and the option to save in order to isolate that decision. The [hatch](level-design.md) is an experimental encounter. The observations below use existing combat. None of the new effects has been balanced or played.

## Three ways to protect the far bend

**Storm Relay · Stay with Coral.** Link a sender to a receiver during preparation. Each third consecutive direct hit on one swimmer sends a spark to the receiver. Its next primary strike within six seconds gains a bonus, even against a different swimmer. Keep one waiting spark. A new one replaces it. The bonus cannot send another spark. Draw a brief flash between the two plants and show a bright bead at the receiver. The sender keeps its own [third-hit discharge and normal chain](../turret-decisions.md).

Put the sender where a crab stays in range. Put the receiver at the hatch on First. Now a slow fight at the inlet can power a fast one much farther away. If both Corals fire into one group, the bonus might land immediately but leave the hatch undefended. If the inlet clears too quickly, the second Coral fights alone. This is the first mutation I’d put up against recruiting an entire new species.

**Stowaway · Recruit Spore Pod.** After a blast, one survivor grows a visible bud. The next direct Coral strike on that carrier bursts the bud around it. Try a half-strength blast with no new buds, one bud per swimmer, expiring at wave end. Prefer the original target if alive, otherwise the survivor closest to the seed in the blast. A Pod can turn an escaping giant into a delivery vehicle.

Set the Pod to Strong upstream of a bend. Move Coral to where the crab catches a second school. Put the two plants too close together and you burst the bud before the groups meet. A strong enough Pod can kill the entire school, in which case there is nothing to deliver. Buying the 35-pearl Pod and this illustrative 25-pearl mutation spends the whole bounty. Staying flexible means passing it up.

**Borrowed Tide · Recruit Tide Anemone.** Buy a single use. Pick one Tide and a patch of water, then divert its next pulse to that patch. The original plant pays its ordinary cooldown and skips its home pulse. In the first test, fire when a swimmer enters the patch and the plant is ready. Let the player cancel before release and preview both circles. This works as a prepared ambush without precise touch timing.

Leave Tide beside the inlet Coral. Steal one pulse for the hatch when the downstream Coral needs time. The crab is now free to move. If that is too risky, a second Anemone costs 20 pearls at today's prices. A 10-pearl consumable earns its place only if saving those ten pearls matters.

## Further picks with the existing trio

| Offer | Player-facing rule to try | Where it changes the plan |
| --- | --- | --- |
| **Forked Current** · Relay upgrade | A waiting spark powers the first jump of the receiver’s next chain to full damage instead of boosting the primary hit. It is spent even if there is no jump. | Set the receiver to Strong so a large target conducts into the school. Avoid against isolated giants. |
| **Hold Fast** · single use | Preserve a waiting spark until the next shot, even through one wave break on this reef. | Bank an early charge for a later hatch. Offer only to a linked pair. |
| **Tripwire** · Tide | The first eel stun each wave triggers one immediate extra pulse if the plant survives the crossing. It still takes damage and the full stun. | Risk the edge of an eel route. Show the eel forecast before offering it. |
| **Low Water** · Tide | The last swimmer released from a pulse leaves a short-lived pool that slows the next newcomer. Pools cannot make pools. | The slow travels with the group. Place Tide upstream so the pool forms near the next bend. |
| **Early Bloom** · single use | Aim a Pod’s first blast at a chosen patch within range. It holds fire until a swimmer enters. Cancel to resume normal targeting. | Reserve a shot for a hatch while a distracting crab swims by. |
| **Pressure Valve** · Pod | The first boosted swimmer hit by a blast leaves a smaller blast at that spot a moment later. One echo per shot. | Let a manta speed the group into danger. A fast pack might escape the echo. |
| **Rush of Water** · single use | Mark a short stretch before combat. The first school through it gets a brief speed boost and the usual vulnerability to area attacks. | Speed enemies up on purpose to feed Pressure Valve. A missed blast sends them toward the seed faster. |
| **Castaway** · any plant | Once per wave, move a surviving plant to a legal spot. It keeps health, stun, charge and cooldown. | Rescue an uncovered gate at the cost of opening a hole in the original defense. Adapted from the [earlier transplant idea](tactical-play.md). |

Pressure Valve and Rush of Water build on a particularly useful [existing rule](../../src/game.ts#L89). A level-one Pod’s base 23 becomes 13.8 against a cruising puffer and 32.2 during a boost, before other upgrades. A normal shot can leave a puffer alive to dash. A well-timed pulse or blast can then exploit the dash. A player-created current should use the same chevrons and the same single vulnerability bonus.

## A reward for the ground itself

**Fossil Bed.** Choose one patch of seabed during preparation on each reef. The first organism planted there leaves one trait for a different species that later replaces it. A Coral leaves a charged first strike, Tide a slowing first hit, and Pod a small splash on the first hit. Start with one activation per wave. For a Tide replacement, only the pulse’s nearest target receives the inherited effect. Show the imprint before the swap.

The first plant must survive a complete wave there. Selling or moving a replacement never refreshes the imprint. Keep the mutation for the run and choose a fresh location when the reef changes. Test this more involved idea after the basic draft works. [Emberward’s runes](https://store.steampowered.com/app/2459550/Emberward/) suggest giving the location its own upgrade. The experiment here is whether players will deliberately spend a wave growing an ideal spot.

## Make the shop part of a build

[How Many Dudes? gives Finance Dude separate reasons to hold cash and spend on restocks](https://howmanydudes.com/en/dudex/finance). Try one of these conflicting rewards in a run. Each one changes the value of a future purchase.

| Offer | Rule | What the player gives up |
| --- | --- | --- |
| **Pearl Shield** | Before a wave, lock 30 pearls. Block the first point of seed damage. Return the deposit at wave end. | That is a full Coral unavailable for planting during the fight. A crab can still inflict its second point. |
| **Beachcomber** | The first paid shop refresh each visit washes one discarded card back ashore at half price alongside the new stock. Show which card will return before payment. | Refreshing for a discounted 25-pearl mutation saves only if the fee is less than the discount. Free refreshes never trigger it. |
| **Living Deposit** | Give the shop 20 pearls before leaving for a reef. Get 35 back only if you clear it. One deposit at a time. | You fight one defense short. Hide this offer if no later spending window remains. |
| **Rain Check** | Pass on a new species in a free draft and reserve it as the species slot of your next draft. You still have to choose it over a mutation then. | Securing a future Pod means missing a chance to discover a different species. Hide this on the last draft. |

Keep the clear bounty guaranteed. Show the resulting wallet before a player accepts a deal. Preparation refunds are already full, so buying and reselling plants should never generate rewards.

## Eight ideas for the concept roster

Use the [new organism concepts](../art/turrets/README.md) as future possibilities. Each mutation assumes the named organism has already joined this run.

| Organism and mutation | What happens | The interesting choice |
| --- | --- | --- |
| Venom Fan · **Second Dose** | A different Fan touching an already poisoned swimmer consumes the remaining poison in a small cloud. It cannot poison again until the original timer ends. | Overlap Fans to burst a school or space them for longer damage against giants. |
| Pistol Shrimp · **Bank Shot** | Choose one planted ally as a turning point in the firing line. The wave bends there, loses half its strength and cannot hit a swimmer twice. | A support plant can aim a shot around a fork. A straight channel still favors the full-strength shot. |
| Lantern Sponge · **Passing Light** | When a marked enemy dies before the light matures, pass the mark to the closest unmarked swimmer with its original timer, once. | Mark fragile escorts to pass light into the pack or pick a giant for reliability. |
| Nursery Clam · **Foster Brood** | Each guard that expires unused becomes one extra starting guard next wave. Cap the carry at one per Clam. | Station a guard near the seed as insurance, then move the saved guard to the next hatch. No waiting bonus on the final wave. |
| Cleaner Wrasse · **Stolen Current** | Removing a manta’s aura briefly speeds up the nearest allied plant’s attacks. One theft per manta. | Place Wrasse by a Coral for rapid fire or leave the escort alone to preserve the Pod’s boosted-target bonus. |
| Urchin Bed · **Bristle Trail** | The first contact leaves spines on a swimmer. The next time it is slowed or held, they break off in a small burst. | Tide and a Clam guardian can both trigger this. A player can use the same card in two different rosters. |
| Pearl Oyster · **Seed Pearl** | Leave one payout uncollected to grow a free temporary level-one copy of an adjacent plant next wave. The copy vanishes afterward and cannot be sold or copied. | Sacrifice money for a temporary second firing line at a dangerous moment. Exclude other Oysters. |
| Lurefish · **False Moon** | Show a second lure beyond the first. Only the lead swimmer switches to it. The others follow the original diversion. | Peel a manta away from its escort group, or separate a giant so Coral can concentrate. A blast build might prefer to keep them together. |

**A combination worth chasing later.** Put an Urchin Bed on one approach and a Clam near a busy kill site on another. Send a guard to hold a bristling carrier among its school. The guard sets off the spines. If the Clam never appears, recruit Tide to trigger them instead. This borrows the multiple routes to a payoff in [Mega Crit’s Regent preview](https://megacrit.com/news/2025-12-11-neowsletter-issue-17/). It also means an unlucky draft can still produce a satisfying build.

## Two checks against today’s combat

Run `node --experimental-strip-types docs/research/mutation-opportunities.mjs` from the repo root. The [observer](mutation-opportunities.mjs) uses the existing [simulation](../../src/game.ts), [rock checks](../../src/garden.ts) and [two-Coral Temple test](../../tests/game.test.ts#L177) at `ee14380`. These are scripted opportunities. Combat still uses the original chain and has no stronger third hit. Adding damage could change which targets live long enough to reach the receiver.

**Relay.** Plant Corals at (−4, −1) and (8, 0). Alternate upgrades starting on the left and choose the first blessing each time. Count every third consecutive primary shot at the same swimmer from the left Coral. Each creates one hypothetical spark. A newer spark replaces the old one and all expire at wave end. Compare two rules for the right Coral on First, using a six-second window.

| Left targeting | Sparks generated | Receiver must hit the original swimmer | Receiver can hit any swimmer |
| --- | ---: | ---: | ---: |
| First | 40 | 4 | 10 |
| Strong | 26 | 1 | 8 |

First produced zero handoffs in waves one and two under either rule. Later waves with First gave 5, 2 and 3 any-target opportunities. Extending the window from six to twelve seconds left the total at ten. The extra time cannot make the second plant fire if everything dies upstream. Test the simpler any-target rule before increasing its power. Current Strong reselects by remaining health each shot, so it can break a streak. An eventual lock-on rule could change those counts.

**Tripwire.** Use the same Corals on First. Upgrade only the left one after wave one. Buy Tide instead of the second upgrade before wave three. All four placements below are legal. Count each simulation step that extends the Anemone’s stun, including a lethal crossing. A stun refresh is not a new recovery.

| Anemone position | Stun timer extensions | Anemone HP at end | Seed HP at end |
| --- | ---: | ---: | ---: |
| Inlet (−20, −6) | 6 | 0 | 8 |
| Early bend (−6, 0) | 4 | 0 | 10 |
| Later bend (4, 1) | 1 | 22 | 10 |
| Beside that bend (5, 1) | 0 | 100 | 10 |

The first two sites lost the plant. The last two both defended the seed. A single bonus pulse could be irrelevant in an easy fight or encourage costly losses if players chase triggers. Try Tripwire as a situational shop item with visible exposure and the next eel wave shown. Skip it as a headline reward until players can read the risk.

## First playtest

Give players the same Kelp hatch forecast, two Corals and 60 loose pearls. Let them compare the three [opening choices](mutations.html), choose the shop purchase or save, and place their defense. For the first combat test, implement only the Relay, Stowaway and Borrowed Tide alternatives alongside the existing trio. Keep enemy timing and spendable funds identical between attempts.

Watch whether the second choice changes a placement or target order. Ask players to point out which swimmer carried the bud or which Coral spent the spark. Record unused effects, seed damage, pearls left and whether they voluntarily try a second plan. If everyone buys another plant, compare lower prices. If players buy a mutation but cannot see it fire, address the cue or the trigger before adding more cards.
