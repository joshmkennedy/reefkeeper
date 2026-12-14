# When is a second bend worth the pearls?

**Test the first big purchase, just after wave one.** The current game already supports spreading out. The problem is that an excellent cluster can achieve the same result, and by wave five the player can afford both strategies.

## What the simulation shows

I replayed the [five legal build scripts](../../tests/reefBattles.test.ts) against the [combat and economy rules](../../src/game.ts) at `ee14380`. All five won without losing seed health. The first four share the same purchases and take the first blessing each time. Crown Trench has a different opening and finishes preparation for wave five with 15 pearls left.

On the first four reefs, a perfect run earns **211 pearls before wave five**. That's 60 at the start, 71 kills and four payouts of 20. These scripts take no cash blessings.

| Before wave | Pearls available | Purchase | Left |
| --- | ---: | --- | ---: |
| 1 | 60 | Arc Coral and Tide Anemone | 10 |
| 2 | 40 | Spore Pod | 5 |
| 3 | 42 | Arc Coral II | 18 |
| 4 | 55 | Spore Pod II | 27 |
| 5 | 74 | Arc Coral III | 38 |

A coral's final upgrade costs 36. A second pod costs 35. The tested build could **buy both and still keep three pearls**. The 33 possible final-wave kills arrive later, too late to influence that opening decision.

### Change only the final purchase

I replayed the first four scripts, keeping the existing three plants in place. For expansion I tried ten distant locations per reef.

| Final purchase | Cost | Wins | Wins at full health |
| --- | ---: | ---: | ---: |
| Nothing | 0 | 2 of 4 | 1 of 4 |
| Arc Coral III in the cluster | 36 | 4 of 4 | 4 of 4 |
| Another Arc Coral far away | 30 | 40 of 40 | 15 of 40 |
| Another Spore Pod far away | 35 | 40 of 40 | 40 of 40 |

These handpicked build scripts and high-coverage sites establish viable alternatives. Player win rates and optimal strategies remain unknown. Arc Coral III buys 10.8 extra damage per direct hit before bonuses plus range and health. Two distant attacking positions can catch different groups, while the upgraded coral can keep exploiting the existing slow. The game awards the same single pearl per kill anywhere and already refunds the full investment during preparation. Relocation is cheap in pearls but costs attention.

**Reproduction.** Use Node's TypeScript support and the test harness's `Game.start()` and `update(180)` per wave. Scan X then Z from the negative map bounds in steps of two. Exclude blocked or exposed sites and sites within 20 units of the first coral. Sum the number of sampled route points within 8.1 units across all routes, counting shared segments per route. Require over 100 points on at least one route and use the ten highest totals for both kinds. I also checked all 40 sites against [generated rock footprints](../../src/garden.ts). The sample favors pod reach. Human interest and camera effort remain unmeasured.

## Should larger maps start with more pearls?

**Budget for independent fronts.** A long winding channel can still funnel every swimmer through one close bend. A second entry can create an immediate reason to buy a third defense. Use [the routes](../../src/layout.ts) and wave preview to judge how many fronts are worth covering.

| Opening policy | Effect to test | Watch for |
| --- | --- | --- |
| Fixed grant on a particular reef | At 80, two Arc Corals and an Anemone can cover two entries. At 85, the full three-species combination is available immediately. | A player can also spend every extra pearl in the strongest cluster. At 85 the original post-wave-one pod decision disappears. |
| Earned head start | Defending a prior reef could unlock a one-time choice on later reefs between an extra 20 starting pearls and a different opening benefit. Keep the choice available on retries. | A mandatory win already unlocks the next map, so an automatic permanent grant for that same win plays like a fixed grant. Requiring perfect clears would favor players least in need of help. |
| Move 20 forward | Start with 80 and move the first clear's 20 to preparation. A perfect run still has 90 cumulative pearls by wave two before blessings. | The first reward can feel empty. A gentler version moves 10 from each of the first two payouts, restoring parity by wave three. |

First test the 80-pearl advance on Mirror Shoals against the current 60. Check whether players actually defend both approaches and whether they still have a meaningful purchase after wave one. Compare against a full extra 20 only if the opening feels better but the following wave feels starved. Keep this test separate from the oyster incentive.

## Proposed single-reef experiment

On Kelp Chasm, put an oyster in each of two widely separated bends. Before wave two, preview **“Hit three swimmers at each bend to get 10 of next wave’s pearls early.”** Count distinct enemies struck inside each visible stretch. They can be different swimmers. The oysters open automatically and the minimap shows progress. Retain free placement. No collection clicks, recurring chores, new currency or permanent power.

Why 10? After a clean opening with Deep Current, the player has 40 pearls. They can upgrade both original defenses for 24 + 16 or plant a pod for 35 and keep five. In the pod case a perfect second wave normally leaves 42. The early payout makes that **52**, exactly enough to upgrade both the coral and pod for 24 + 28 before the crabs arrive. Show the reduced wave-three payout upfront. Both paths have identical cumulative income after wave three.

I checked the opportunity separately by buying the first pod at those distant sites for wave two. All ten Kelp locations hit seven distinct swimmers each and the seed took no damage. Upgrading the original pair also cleared wave two perfectly. These results support testing a choice here. The oyster zones and payout are proposals and have not been simulated.

Compare the current map with the same wave and the advance. Ask players what they gave up, what they could buy earlier, and whether they would do it again. Track how often the second stretch actually fires, where people spend the 10, and how often they sell immediately after payout. **Drop the incentive** if players intentionally let enemies escape an effective defense, feel obliged to move every time, or routinely have no use for the advance. Avoid adding random offers to this first comparison.

## Why try an advance?

- [Ironhide's balance notes](https://www.ironhidegames.com/News/Details/532) explain how placing more towers, changing income and adjusting waves interact. Keeping the total payout fixed isolates timing.
- [Legion TD 2's manual](https://preview.legiontd2.com/manual/) describes spending gold on immediate fighters or workers that generate resources. Reefkeeper can test a short-term investment with its existing pearl supply.
- [Dome Keeper's developers](https://store.steampowered.com/app/1637320/Dome_Keeper/) put the return trip to safety in tension with seeking more resources. Here the wager is which stretch to defend before the next pack, with no extra harvesting loop.
