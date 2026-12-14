# How Many Dudes? · progression, roster and shop research

Checked December 13, 2026. Evidence memo for the proposed Reefkeeper run redesign. Sources below belong to developer Butterscotch Shenanigans. This is documentation research, not a hands-on playthrough, and makes no Reefkeeper implementation decisions.

## Findings that matter most

The reference separates choosing the types in a run, modifying those types, assigning a major item to a type, and spending cash on improvements or recovery. Its documented examples support strong interactions between these layers rather than progression based only on larger stats. The current [official overview](https://howmanydudes.com/en) describes Relics as battle-rule changes, Trinkets as act-boss rewards assigned to a Dude Type, and higher challenge tiers and alternate run modes.

### Selecting a team changes later rewards

The developer's [release player guide](https://blog.bscotch.net/post/how-many-dudes-guide/) describes five Flyer slots. Posting a type adds its seven personal Relics and its family's eight Relics to the available pool; shared family entries enter only once. A broader family mix therefore dilutes specific personal Relics. Daily Dude and Rematch pre-post five Flyers; Ensemble permits a partial selection. This supports distinguishing run type access from the number of individual units recruited. The exact ordinary-run Flyer offer count and recruitment schedule were not established from current primary documentation.

### Bonuses have several scopes

| Layer | Verified behavior | Primary source |
| --- | --- | --- |
| Dude ability | A type has its own starting stats and ability. For example, Ninja critical hits create bouncing shurikens. | [Dude Types](https://howmanydudes.com/en/dudex/dude) |
| Personal Relic | Changes a named type's mechanics. Hunter's Blade adds Ranger stats and an extra Magic Arrow trigger on critical hits. | [Hunter's Blade](https://howmanydudes.com/en/dudex/r_hunters_blade) |
| Family or universal Relic | Relics also have family and universal categories; some effects benefit the whole team. | [Relic index](https://howmanydudes.com/en/dudex/relic) |
| Trinket | One bound Trinket per Roster Dude Type per run. A Wielder is every Dude of that type, so this is type-wide rather than equipment on one individual. | [Trinkets](https://howmanydudes.com/en/dudex/trinket), [Wielder definition](https://howmanydudes.com/en/dudex/dudex_term) |
| Combat consumable | Gives direct intervention: healing, movement, damage or recovery. | [Consumables](https://howmanydudes.com/en/dudex/consumable) |

The Relic index verifies both simple stat gains and changes to triggers, targeting, survivability, summoning and economy. Avoid describing every Relic as affecting every Dude: many name a specific type.

### The shop and economy

| Verified rule | Why it matters structurally | Primary source |
| --- | --- | --- |
| The Merchant stocks Relics; cash can be spent on Relics and consumables. | A run has a spending layer beyond free reward choices. | [Developer guide](https://blog.bscotch.net/post/how-many-dudes-guide/), [Coupon](https://howmanydudes.com/en/dudex/r_coupon) |
| Restocking generates new inventory. Loyalty Card reduces its price by $25 and makes the first restock free. | Searching for another offer competes with purchasing power. | [Loyalty Card](https://howmanydudes.com/en/dudex/loyalty_card) |
| Pocket Dice can reroll Flyer, Relic and Trinket stashes, boss modifiers, and Merchant inventory. | Some control over randomness is itself a consumable resource. | [Consumables](https://howmanydudes.com/en/dudex/consumable) |
| Coupon gives stocked Relics a 15% chance of a half-price sale. Heart Boxers gives a 25% chance of a free restock when inventory is stocked. | Bonuses can change purchasing decisions as well as combat. | [Coupon](https://howmanydudes.com/en/dudex/r_coupon), [Heart Boxers](https://howmanydudes.com/en/dudex/r_heart_boxers) |
| Each Finance Dude produces $3 after battle. | Team selection can itself generate income. | [Dude Types](https://howmanydudes.com/en/dudex/dude) |

The [developer guide](https://blog.bscotch.net/post/how-many-dudes-guide/) also describes three Business Dude investment opportunities per run, each returning double the invested cash later. It explicitly frames saving versus immediate purchases as a survival tradeoff.

**Not verified:** current shop slot counts, item locking, base reroll price or price escalation, exact merchant frequency, full reward offer composition, and whether any specific shop item is guaranteed. These should not be copied into Reefkeeper specifications as established reference mechanics.

### Run length, loss and persistent progression

The [official glossary](https://howmanydudes.com/en/dudex/dudex_term) defines easier fights as lower-paying alternatives to harder fights. Boss fights occur every 20 rounds until round 100 and every round thereafter. Knocked-out units become unconscious; this is a recovery state rather than permanent individual death. Summoned Dudes disappear after battle and are separate from the persistent-within-run roster.

The [developer guide](https://blog.bscotch.net/post/how-many-dudes-guide/) names Tier 1's round-105 G.O.A.T. as the early completion goal and describes collection stars and tier rewards. This research does not establish a general permanent-currency shop, permanent starting-money upgrades, or turret-like unit unlock purchases in How Many Dudes. Those remain possible Reefkeeper ideas, not verified features of this reference.

## Historical evidence: do not confuse with current rules

The developer's January 2026 [demo update](https://blog.bscotch.net/post/how-many-dudes-demo-update-v01/) added collection-milestone rewards that grant starting Pocket Dice for future runs. This is direct evidence of persistent control over early randomness, although exact current thresholds and rewards have not been checked.

That update also lists Flyer rounds 2, 4, 9, 13 and 17, restocking the first merchant on round 5, increased later-game Relic prices, and seeded round-end rewards to prevent reload rerolls. It confirms returning to the main menu or starting over after a lost run. These are explicitly historical demo details; they do not establish today's precise cadence or complete loss/reset rules.

## Boundaries for the Reefkeeper discussion

The supported comparison is a run assembled through type choices, relevant modifiers, major type-bound rewards, and an economy that competes for spending. Reefkeeper can compress those decisions into a handful of reefs without copying the reference's round count. This memo does not establish how Reefkeeper should carry towers, pearls or health between reefs, nor how permanent discoveries should be earned. Those need explicit design choices and playtesting.

No gameplay, preview, server, save data or production changes were made for this research.
