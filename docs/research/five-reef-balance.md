# Five-reef balance check

Internal playtest · December 14, 2026 · Combat version 3

**The five-reef route is ready for a human playtest.** Kelp gives players a chance to learn the fork before Ember, and a mixed roster can win without permanent bonuses. Temple still rewards a repeatable opening. The strongest evidence of repetition is on Ember, where a central defense reliably beats one particular spread defense.

The [wave table](../enemies-and-waves.md#current-browser-build) and [expedition rules](../expedition-rules.md#current-browser-build) describe what players get. Keep placement examples and these results internal.

## What changed during tuning

- **Temple** keeps the ten-dart opening. A mixed second wave and crabs on the third wave ask for a second investment before the final escort.
- **Kelp** sends 2, 3, 5, 7–8 and 8 swimmers down a shorter cut. Both groups return to a shared hook. The early shortcut gives a defense time to recover before the larger school arrives.
- **Ember** keeps the central saddle. The first two waves give a player time to buy fresh defenses. The tough first split is no longer the last reef of the expedition.
- **Mirror** initially let 57 of 58 arrivals finish without taking damage. Closer release times from the two gates made it possible for groups to arrive together. The final schedules also raised health to match the longer path and the available budget.
- **Crown** starts with three gates. We eased the early school and put more pressure on the last two waves. The final wave contains 42 swimmers in either draw.

## Full expeditions

We used the game's headless Trial with real rock collision, wave timing, shop offers and planting costs. The final check crossed 32 fixed strategies with 12 fresh expedition draws each. The draws were the low 32 bits of `(9201 + n) * 12345671` for `n` from 0 to 11. Each strategy saw the same draws. Repeated draws make comparisons easier but limit what we can infer about the full range of possible expeditions.

All started at Temple with 60 pearls, 10 health and no Catalysts. Strategies varied preferred recruits, blessing priorities, planting sites and whether to upgrade early or add more plants. They reacted to offers, budget and low health. They spent before waves, never sold or replanted, and made no mid-wave corrections. The later 95% refund change cannot affect these sequences. A separate sale check covers the cost of moving an upgraded guard.

| Reef | Entered | Took damage at least once | Cleared | Cleared among arrivals | Median opening pearls |
| --- | ---: | ---: | ---: | ---: | ---: |
| Temple | 384 | 0 | 384 | 100% | 60 |
| Kelp | 384 | 130 | 353 | 92% | 125 |
| Ember | 353 | 204 | 270 | 76% | 165 |
| Mirror | 270 | 108 | 212 | 79% | 196 |
| Crown | 212 | 130 | 156 | 74% | 223 |

The median successful expedition took about 21 minutes of combat at 1×, excluding time spent choosing, planting and reading. These are outcomes for scripted strategies. They cannot measure enjoyment or predict a player's chance to win. Later reefs inherit survivors, their rosters and their remaining seed health.

**Which approaches survived?** The 156 victories included 33 different final rosters and 32 distinct combinations actually planted across the expedition. All nine species were planted in at least one win. In 126 wins the player planted four species, in 26 they planted three, and in four they planted only Coral. 140 winners upgraded at least one turret. The other 16 finished with level-one plants. The Coral-only strategies won 4 of 48 attempts and skipped shopping. Changing the roster and the shop policy together prevents attributing the gap to Coral alone.

## Testing the player's observations

**Temple.** Three recorded two-wave clears used a single maxed Coral at full seed health. We repeated each opening with the same Catalysts and placement against the new Temple, upgrading before waves one and two. Across all 81 four-blessing sequences per spot, the lone Coral never cleared. With Deep Current, Spring Tide, Long Fronds and Deep Current, adding a second Coral at (10, 1) and upgrading it once before wave three cleared at all three spots. This is a higher investment requirement. The same pair could still become a rote solution.

**Ember.** We paired four mixed strategies with the 12 draws. The earlier two reefs, Ember starting resources, first planting and purchase policy matched in each pair. The central plan kept the next plants around the saddle. The other placed the next two guards on the outer paths. Subsequent income and healing choices could diverge after a leak.

| Same 48 starts | Both cleared | Only central cleared | Only spread cleared | Neither cleared |
| --- | ---: | ---: | ---: | ---: |
| Ember | 16 | 27 | 0 | 5 |

That is 43 central clears and 16 spread clears. It is evidence for the value of this spot against one alternative. Keep the center legal. [Returning to Temple](returning-to-temple.md) records the open design questions.

## What to watch in the next human session

1. When does the player change their first purchase after reading a forecast?
2. On Kelp, do they notice the shortcut before the third wave? Can they recover if they miss it?
3. Do Mirror and Crown reward different purchases or just more of the same build?
4. When a player wants to reposition, do they understand the sale price and still make the move?
