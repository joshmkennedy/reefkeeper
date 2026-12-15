# Why does the Crown cluster work?

Internal balance study on gameplay at `557676e`. See the [full balance matrix](balance-matrix.md), [case definitions](../../tools/agent/balance/cluster.ts) and [saved outcomes](../../tools/agent/balance/cluster-reference.json).

**Keep the cluster available while testing the contribution of Tide Anemone.** The original trio has a strong solution close to the seed. Snapreed can take the Pod's place there. Placement, upgrade timing and the ability to slow swimmers all warrant separate tests before changing a turret's base damage.

The [Anemone follow-up](anemone-balance.md) compares two reductions and a change to how repeated hits refresh the slow.

## Same board, different position or species

Start with 294 pearls and ten health. Plant Coral L3 at (1, 16), Anemone L2 at (3, 20), Pod L2 at (−1, 17), Coral L2 at (−2, 13) and Anemone L2 at (3, 15). The seed is at (0, 23). Moving all five one unit preserves their relative spacing. Each substitution replaces every copy of one species and keeps the original coordinates and levels. Pay real prices and carry any change forward. From wave two onward, the buyer continues with that lineup and can choose new sites.

| Opening | Pearls spent | Clears / 32 | No leaks / 32 |
| --- | ---: | ---: | ---: |
| Original trio | 285 | 32 | 32 |
| One unit west | 285 | 32 | 32 |
| One unit east | 285 | 32 | 32 |
| One unit toward the seed | 285 | 32 | 32 |
| One unit upstream | 285 | 24 | 0 |
| Reef Maw replaces Coral | 262 | 24 | 0 |
| Sunwell Sponge replaces Anemone | 279 | 0 | 0 |
| Snapreed replaces Pod | 279 | 32 | 32 |
| Original trio spread across approaches | 285 | 18 | 0 |

These are fixed sites selected for the original team. A poor substitution here can still be a strong recruit elsewhere. The spread comparison changes both the initial sites and the rule for choosing subsequent sites.

A separate diagnostic held the original team, prices and sites constant. In an isolated copy, change only the movement reduction from Tide Anemone (the `slowFraction` constant in `src/game.ts`). Rerun the control for each schedule. At the normal 52% reduction, all 32 clears were flawless. At 26%, all 32 still cleared but only eight were flawless. At zero, all 32 lost. These 64 additional runs isolate the movement effect. They do not establish an ideal tuning value.

## The purchase that changed the outcome

At 278 pearls, the usual buyer could afford a sixth plant, a second Pod, for 35 pearls. Waiting instead meant starting with five level-two plants and 35 pearls in reserve. Both defenses ended the first wave with **exactly the same health on every matched draw**. The eastern approach leaked either two Crabs or one Eel. That made the next decision especially important.

| Starting pearls | Opening spend | Opening or decision | Clears / 32 | No leaks / 32 |
| ---: | ---: | --- | ---: | ---: |
| 223 | 207 | Four level-two plants | 0 | 0 |
| 227 | 227 | Add a second Anemone | 24 | 0 |
| 243 | 243 | Upgrade that Anemone to level two | 32 | 0 |
| 259 | 243 | Same five plants, bank 16 | 32 | 0 |
| 278 | 278 | Add the second Pod | 0 | 0 |
| 278 | 243 | Bank 35 instead of buying the Pod | 32 | 0 |
| 278 | 278 | Buy the Pod, then upgrade the first Coral before other wave-two purchases | 24 | 0 |
| 284 | 278 | Add the second Pod, bank 6 | 4 | 0 |
| 285 | 285 | Upgrade the first Coral to level three instead of buying the Pod | 32 | 32 |
| 294 | 285 | Same level-three opening, bank 9 | 32 | 32 |

On draw 106 the extra Pod left 56 pearls for wave two. The buyer planted another Coral and Anemone, three eastern Crabs slipped through and the seed fell. The next comparison keeps the Pod and gives the first Coral's level-three upgrade priority before buying anything else.

Prioritizing the upgrade saved 24 of 32 runs. The other eight fell on wave five. Waiting to buy the Pod saved all 32. An extra purchase before the first wave changed what the buyer could afford and which action it picked next. The early leaks alone did not explain the losses.

These results describe a specific purchasing strategy. More money always leaves the cheaper plan available. A drop in clear rate at a higher budget is a reason to inspect the purchases made possible by the extra pearls.

## Reproduce the test

Each of 19 openings faces the same 32 legal Crown schedules once, covering both choices for each of the first five waves in every combination. Waves six through ten are fixed. These are isolated Crown starts. Every placement goes through the game's terrain and cost checks. No Catalysts, mutations, supports, mid-wave purchases or reloads. At each blessing, prefer attack speed, then damage, then range. The regular mixed buyer alternates planting and upgrading. This test measures the consequences of following those rules. It cannot estimate a human win rate or how often a player arrives with a particular purse.

- Run `npm run balance -- --cluster --check` for the 608 attempts. The check compares opening purchases, spending, outcomes and health at each wave for each seed. It's separate from the usual one-minute gameplay comparison.
- For a single comparison use `npm run balance -- --cluster --case=upgrade-278`. Other IDs include `control`, `budget-278`, `save-278`, `upstream`, `spread` and `reed-for-spore`. Add `--json` for the opening commands, schedules and first leaks.
- After reviewing an intentional change, `npm run balance -- --cluster --accept` reruns the full study and replaces only the Crown reference. Check the diff before committing it. The tables here record the original study.
