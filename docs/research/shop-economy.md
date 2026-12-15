# What is a shell worth?

Internal playtest notes, 14 December 2026. Keep the examples and placement plans out of player-facing copy. [Expedition rules](../expedition-rules.md) describe the playable version.

**Recommendation from the three-reef test.** Keep the three-shell opening, the two-shell Kelp reward and the current Catalyst prices. Watch what players do with the third shell. Saving can buy a second look at a mutation. Spending can protect a fragile defense. Neither guarantees the next draw.

| Question | Evidence |
| --- | --- |
| Does the shop help? | [Adapting to offers](#which-change-drove-the-improvement) won 226 of 256 attempts. Passing both shops won 154. |
| Can the bet fail without ending the game? | [Early recruits](#what-happens-without-seeing-the-next-draw) missed their planned mutation on 74 arrivals. The player won 58 of them. |
| Does trying new species carry forward? | [Exploring](#what-carries-over-to-the-next-expedition) acquired a median of 20 different entries in eight games. Skipping the shops acquired eight. |
| What remains too strong? | [One central placement](#can-a-good-opening-make-the-last-shop-irrelevant) can clear Ember with or without purchases after a frugal Kelp defense. |

## The decision we want

A player sees a promising recruit. Taking it now secures the species and makes its mutations eligible, at the cost of a roster slot and two shells. The third shell buys help for Kelp or another look at the last shop. If the player waits, the desired recruit can disappear. If the player commits, its payoff can fail to appear. A different team should still have a chance.

The previous economy made a different question dominate. Buying a recruit cost pearls twice, first to unlock it and again to put it in the water. The two purchases came out of the same opening defense. In the previous build, on the same 256 expedition draws, a team failed all three Ember opening blessings on 35 draws after passing at the last shop and 54 after buying. The median planting budget fell from 144 to 134.

## Picking a shop budget

An early comparison used 84 draws and six shopping policies on each draw. Each policy played from Temple through the real combat simulation. Policies tried recruiting early, waiting for an offer, searching for a partner, banking, spending and adapting. Each row contains 504 attempts. This comparison preceded the final support duration and Coral price changes. The observations repeat the same schools and are useful for comparison, not as estimates of player win rates.

| Shells after Temple and Kelp | Wins | Winning trios | Paid recruits or mutations used |
| --- | ---: | ---: | ---: |
| 3 then 2, carry all | 395 | 52 | 92% |
| 3 then 3, carry all | 403 | 52 | 87% |
| 2 then 3, carry all | 397 | 45 | 92% |
| 3 then 3, expire on entry | 389 | 48 | 95% |
| 3 then 3, mutations cost 3 | 395 | 49 | 92% |
| 3 then 3, recruits cost 3 | 403 | 47 | 92% |

A recruit counted as used if it attacked at least once. A mutation needed a recorded trigger. A winning trio required three species firing on Ember. Buying a fourth species solely to fill the roster earned no extra credit in either measure.

The sixth shell yielded eight more wins but no additional winning trios. It let a player buy three permanent cards. Five shells allow two permanent cards and one smaller purchase. The first shop now reserves a one-shell option so saving the odd shell competes with something visible. No refresh can charge the last shell when that would leave nothing affordable. The shop never guarantees a particular partner or mutation.

## When the bet fails

These cases use the real draws, purchases, wave transitions and checkpoint path in [the expedition tests](../../tests/expedition.test.ts). They can be repeated offline.

- **Draw 80.** Recruit Spore Pod for free, buy Snapreed and carry one shell. Take Tide Anemone after Kelp. One refresh reveals Rising Crest. Buying Spring Tide at the first shop instead leaves the same Rising Crest visible but one shell out of reach.
- **Draw 313.** Follow the saving line. Rising Crest misses both the free draw and both affordable looks at the final shop. Deep Hold is a legal alternative.

## How long should support last?

One-wave boosts had little effect on the choice to save. We tested the same 144 draws with three lean Kelp plans, including one that fielded just the purchased recruit. Against the saving policy, buying one-wave help saved zero of those 432 defenses. Extending the boosts to two waves saved three. Extending them through the reef saved 13 with no reverse losses in that sample. This stress test intentionally includes fragile plans. Borrowed Tide remains a single-use order.

On a different 112 draws with fixed banks and no mid-wave spending, extending support raised wins from 54 to 65 for an early recruiter who saved one shell, and from 50 to 54 for a player who spent it immediately when possible. Both could buy support at the final shop. Skipping both shops stayed at 22 wins. The benefit of an early purchase depends on which reef is actually dangerous.

## What a third upgrade should cost

A separate stress test put nothing but Arc Coral on the board, skipped both shops, invested in level 3 and tried four locations on each of 48 draws. That plan won 191 of 192 attempts under the previous prices. With Arc Coral upgrades at 30 and 42 pearls and a Kelp payout of 135 it still won 92. The final rule brings that to 30. A player who changes placement, purchases or upgrade order can get different results.

We then gave the same single-species plan access to the new shop. Buying at the final stop took the plan to 108 wins. Looking for Coral mutations at both stops gave 113, including 41 of 48 at the inlet and only 4 of 48 near the finish. Specialization remains viable with investment. The player gives up chances to acquire and develop other species.

We kept the opening pair affordable. Planting two Corals costs 60. Clearing wave one without leaks and taking Pearl Cache pays 12 in drops, 30 for the wave and 30 from the blessing, exactly enough to fully upgrade one. Once two turrets of the same species reach a level, the next one costs 18 more to reach that level. Restored reserves count, destroyed plants do not. A third level 2 Coral costs 48 to upgrade from level 1. It can still be the first to reach level 3 for 42.

### Choosing the rule

The first 64 draws of the existing [Ember sample](ember-draws.json) supplied four trios apiece. We replayed the same plan after disabling each species’ attacks separately, keeping the original cost and position. We also replaced every planting with one species, trying each of the four roster members at its own cost. A **joint win** means all three silencing tests and all four replacement tests lost. This is evidence that those partners mattered for that plan. A different solo placement could still work.

| Kelp payout and upgrade rule | Wins / 256 | Winning trios | Joint wins |
| --- | ---: | ---: | ---: |
| 125, fixed | 123 | 43 | 53 |
| 130, fixed | 137 | 47 | 46 |
| 135, fixed | 155 | 49 | 42 |
| 135, price all three original species at 100% and 140% of planting cost | 127 | 44 | 54 |
| 135, raise only Spore Pod to those rates alongside Arc Coral | 138 | 46 | 52 |
| 135, extra 15 on the second and later level 3 upgrades of each species | 136 | 45 | 58 |
| 135, extra 8 after the first of each species at each level | 139 | 44 | 70 |
| **135, extra 18 after the first two of each species at each level** | **155** | **49** | **68** |

The last two rows make solo replacements harder. The last one kept the same number of winning trios as fixed prices. In a second comparison across 104 different draws and four shopping policies, the two-copy rule and fixed prices each won 55% with fixed planting sites and no mid-wave spending. With trained sites and mid-wave spending the two-copy rule won 76% and fixed prices won 75%.

### All 256 matched draws

The table includes the 64 draws used for tuning. These are replayed alternatives from the same roster. A player gets to play one of them. Each plan buys the first recruit at the two free evolutions and at the first shop, leaves the second shop alone, then tries a different trio. Each trio has its own previously selected placement and investment order.

| Measure | Previous pearl shop | Shell shop, fixed upgrades | Shell shop, final upgrades |
| --- | ---: | ---: | ---: |
| Reached Ember | 256 | 255 | 255 |
| Winning defenses | 570 / 1,024 | 656 / 1,020 | 656 / 1,020 |
| Distinct winning trios out of 84 | 68 | 73 | 73 |
| Wins needing all three species | 461 | 436 | 436 |
| Wins with no successful solo replacement | 279 | 214 | 348 |
| Joint wins | 249 | 175 | 273 |
| Distinct trios with a joint win | 47 | 41 | 50 |
| Arrivals with no winning trio tested | 39 | 21 | 21 |

There is a tradeoff. More defenses can coast without one partner firing than in the previous build. When all three do matter, it is harder for a single species to substitute for them. Switching trios after Kelp rescued 76 draws on which keeping the same three would have lost.

The matched shop check used one preselected team per draw and tried each opening blessing separately. A player who passed or took the first available mutation at the final shop had the same median opening balance of 162 pearls. On the 255 arrivals, 29 lost with every blessing after passing and 23 after buying. The old figures were 35 and 54 on 256 arrivals. This comparison includes the upgrade and income changes. The within-build difference isolates a purchase.

## What happens without seeing the next draw?

The final comparison used 256 fresh draws. Each policy played all three reefs from 60 pearls, 10 health, no Catalysts and Arc Coral alone. Each started by taking the first free recruit. The first three policies targeted the same recruit visible in the first shop and one specific mutation for it. None saw later offers. Planning used a previously trained bank for each trio, a small placement offset, a mix of blessing choices and opportunities to invest during combat.

| Strategy | Wins / 256 | Distinct winning trios | Target acquired | Target triggered | Wins without the target |
| --- | ---: | ---: | ---: | ---: | ---: |
| Recruit early, save one shell | 213 | 54 | 180 | 173 | 58 / 76 |
| Recruit early, buy immediate help when available | 197 | 53 | 144 | 143 | 89 / 112 |
| Wait and try to get that recruit later | 211 | 54 | 62 | 61 | 154 / 194 |
| Adapt to the current offer | 226 | 48 | — | — | — |
| Favor new discoveries | 208 | 34 | — | — | — |
| Skip both shops | 154 | 25 | — | — | — |

- The early saver found the target 95 times in the free evolution, 46 on the first shelf at the last shop and 39 after spending the saved shell to refresh. Of 113 refreshes, 39 found the target. Of 180 acquisitions, 173 recorded an actual trigger.
- Two defenses fell on Kelp before the second evolution. In the other 74 misses, the desired card never appeared in the offers this policy saw. All 74 recruits attacked on Ember. Each player acquired another mutation and 58 won. This is the distinction between missing the planned upgrade and wasting the recruit.
- Immediate help meant buying speed, damage or range when possible. It spent the spare shell in 244 runs. Saving alone won 21 matched draws and spending alone won five. The later purchases can differ as a result, so these reversals compare complete strategies.
- Waiting left a roster slot available. The intended recruit eventually joined in 200 expeditions and fired in 197. A player interested in a particular mutation had a much stronger reason to recruit early than a player simply hoping to clear Ember.
- Across all six policies, 65 distinct three-species teams won with every member attacking on Ember. Of those, 38 omitted Arc Coral. Each of the nine species appeared in at least 17 winning combinations. These are overlapping sets of teams.
- Repeating the test at fixed planting sites on 192 more draws, with no mid-wave spending, yielded 135 wins for adapting, 125 for recruiting and saving one shell, 98 for immediate help, 96 for waiting, 119 for discovery and 56 for skipping both shops. Under the previous prices, adapting and skipping won 63 and 53 respectively. The old policies could spend planting money at the shop. The opening-blessing comparison above holds purchases more tightly controlled.

### Which change drove the improvement?

We crossed the shop rules with the defense prices on the same 256 fresh draws. The defense change combines Coral prices, the repeat upgrade fee and the Kelp bounty. The shop change combines currency, budget, prices, stock and support duration. We held back 120 pearls for planting at each stop in the pearl-shop comparison. In these runs the adaptive policy followed visible pair and mutation offers, with no access to later draws.

| Shop | Defense prices | Adapt and shop | Skip | Won only by shopping | Won only by skipping | Winning trios when shopping |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Pearls | Previous | 139 | 134 | 32 | 27 | 37 |
| Pearls | New | 141 | 154 | 17 | 30 | 28 |
| Shells | Previous | 222 | 134 | 96 | 8 | 47 |
| Shells | New | 226 | 154 | 78 | 6 | 48 |

Keeping the tower changes alone left this player better off skipping. With either set of defense prices, the new shop rewarded buying. The underlying school and expedition seed match across rows. Offer pools can diverge as a consequence of shop rules and prior decisions. The 120-pearl reserve helped a player who waited to recruit under the previous rules, from 23 wins to 100. It left the adaptive player's result at 139. These are comparisons of specific decisions, with no claim that 120 was the optimal reserve.

### Starting with a specific pair in mind

A second sample assigned one of four desired pairs before the first draft on each of 224 draws. The same assignment and school were used for three policies. If the desired pair couldn't be formed, each policy could pivot. The first shop never guaranteed a specific recruit.

| First-shop policy | Recruited both | Both fired on Ember | Wins with both firing | All victories |
| --- | ---: | ---: | ---: | ---: |
| Search now, refreshing as necessary | 104 | 100 | 86 | 172 |
| Save all shells | 107 | 101 | 86 | 178 |
| Take a matching recruit if visible, otherwise save | 116 | 110 | 96 | 188 |

There is a weak spot in the last row. Of the attempts with both members attacking, Tide Anemone and Spore Pod won 28/28, Cradle Clam and Snapreed won 34/34 and Sunwell Sponge and Reef Maw won 24/25. Mirage Orchid and Venom Veil won only 10/23. Pair assignments, third species and exact placements differ, so the numbers don't establish an intrinsic power ranking. The first follow-up is to vary their placement and investment order.

## What can a player do with three shells at the last shop?

We returned to the 255 arrivals from the matched roster comparison. Each had spent two shells on a recruit and saved one. All 1,020 plans retained the same team, starting pearls, placement policy and school. We changed only which visible cards the player bought. Support meant a damage, attack speed or range boost. We skipped Borrowed Tide since these plans couldn't aim it. A mutation qualified only if all its required species were in that trio. The player never refreshed. An unavailable purchase was skipped.

| Last shop purchase | Wins / 1,020 | Different winning trios | Losses turned into wins | Wins turned into losses | Arrivals with no winning trio tested |
| --- | ---: | ---: | ---: | ---: | ---: |
| Pass | 656 | 73 | — | — | 21 |
| Support | 796 | 77 | 146 | 6 | 12 |
| Applicable mutation | 707 | 76 | 54 | 3 | 15 |
| Both when available | 830 | 79 | 177 | 3 | 6 |

All three species attacked in all 177 new wins in the last row. Attack timing and targeting can change when a boost is applied, so a few defenses also got worse.

Both cards were available for 877 plans. In 22 cases, buying the pair won where either purchase alone lost. Holding onto that last shell buys something real even when the mutation the player wanted is already visible. Support alone won 683 of those 877 trials, against 612 for the matching mutation alone. The script chose its trio ahead of the purchase. This favors a general boost over a mutation that rewards rethinking the layout. Watch whether players buy a mutation with their last two shells if a general boost costs one.

### What separated a weak plan from a weak trio?

Eleven trios never cleared in the original 1,020 attempts that passed at the final shop. We searched again at 162 pearls with each opening blessing, six stretches of water, six planting orders and two upgrade patterns. This gives 72 plans per blessing. Four schools chose each example. Four other schools and small position offsets checked those choices. We then replayed them on the actual arrivals without adding pearls or buying more cards.

| Trio | Actual arrivals won with at least one revised plan | Useful opening |
| --- | ---: | --- |
| Arc Coral, Sunwell Sponge, Venom Veil | 7 / 32 | Damage or range |
| Tide Anemone, Sunwell Sponge, Venom Veil | 5 / 6 | Range |
| Tide Anemone, Sunwell Sponge, Cradle Clam | 2 / 2 | Range |
| Cradle Clam, Mirage Orchid, Snapreed | 2 / 7 | Pearls or damage |

For the remaining seven trios we repeated the isolated search with damage and range openings at 192 and 222 pearls. Arc Coral with Veil and either Clam or Orchid found wins at 192. Arc Coral with Clam and Orchid found one training win at 222. These larger budgets are diagnostic only.

The four other trios were the four ways to pick three from Sunwell Sponge, Cradle Clam, Mirage Orchid and Venom Veil. None won in the extra-budget study. The shop can still change the outcome on specific draws, and we have not exhausted every site, target preference, mutation or fourth recruit. Test whether players recognize a missing damage source and can pivot before raising everyone's income again.

## What carries over to the next expedition?

A separate group of 160 matched draws tried the early recruit and save policy with different permanent unlocks. These comparisons assume the player already owns the listed perks.

| Catalysts active at launch | Target mutation taken | Target triggered | Victories |
| --- | ---: | ---: | ---: |
| None | 122 | 117 | 138 |
| Tidal Shift | 140 | 136 | 141 |
| Adaptive Radiation | 124 | 119 | 137 |
| Both offer perks | 141 | 137 | 140 |
| Nutrient Upwelling and Resilience | 122 | 118 | 143 |
| All five | 141 | 137 | 141 |

Tidal Shift made the bet more reliable without guaranteeing it. Adaptive Radiation gives another choice at evolution, whose value depends on what a player does with that choice. The small differences in victories are insufficient to rank all five unlocks.

We also started 36 fresh profiles per policy, each playing the same sequence of eight expeditions across policies. The following medians use the order that buys Tidal Shift first and saves for Adaptive Radiation next. Essence here means total earned, including any already spent. An integrated entry counts once even after a victory.

| Shopping policy | Entries acquired by game 8 | Essence by game 8 | All five Catalysts by game 4 | All five by game 8 |
| --- | ---: | ---: | ---: | ---: |
| Seek new entries | 20 | 112 | 86% | 100% |
| Adapt to offers | 17 | 99 | 56% | 100% |
| Skip shops | 8 | 46 | 0% | 0% |

A second 24-profile stress test withheld upgrades and mid-wave spending on Ember. With the same purchase order, explorers still reached a median of 64 Essence after eight expeditions despite winning only 4% of attempts. Skipping the shops gave 32 Essence and zero wins. These players can keep progressing through first discoveries and acquisitions after losses. Each entry still pays only once per milestone.

### Should the permanent unlocks cost more?

The current five prices are 10, 12, 14, 16 and 20. A trial kept the first two at 10 and 12, then charged 18, 24 and 32. That raised the total from 72 to 96. We tested 64 profiles over six expeditions, with two shopping styles and three purchase orders. One order saved for Tidal Shift first, one for Adaptive Radiation and one for extra pearls and health.

| Measure | Current prices | Higher prices |
| --- | ---: | ---: |
| Total wins across repeated sequences of 2,304 games | 1,790 | 1,783 |
| Winning trios with all three attacking, pooled across orders | 50 | 54 |
| Explorers owning every Catalyst by game 6, Tidal Shift first | 64 / 64 | 47 / 64 |
| Adaptive shoppers owning every Catalyst by game 6, Tidal Shift first | 62 / 64 | 18 / 64 |
| Explorers owning every Catalyst after eight low-win games, Tidal Shift first | 6 / 24 | 0 / 24 |

Keep the current prices for this playtest. The four additional trios are interesting, but they appeared across repeated plays of the same draws. The more expensive set requires at least 24 Essence from victories even after every discovery and integration. It would also reprice previous purchases. The decision to revisit is how to keep earning meaningful choices after the first five unlocks, especially for experienced players who exhausted them early.

## Can a good opening make the last shop irrelevant?

The desktop check played a new random expedition, draw 3830013264. Its one Catalyst was Tidal Shift. We used the free refresh and spent two shells on Twin Suns following the free Sponge recruit. Kelp began with 121 planting pearls. We finished it with one shell still banked. We took Maw at the free evolution, then reopened the same save in the production build before buying Snapreed and a range boost. Ember began with 199 pearls. The shop left both planting balances intact.

Two Maws, a Sponge and a Snapreed at the saddle between the two rims cleared every Ember wave without losing health. Maw finished 58 swimmers and Snapreed 31. The Sponge boosted 108 hits including 25 Twin Suns activations on Ember. The whole expedition ended with 10 health and 177 pearls. Replaying all 46 decisions with the journal's rounded coordinates reproduced every end-of-wave wallet and health total.

**A trigger isn't proof the purchase was necessary.** We omitted each of the three purchases in turn, including combinations. Without a purchased Snapreed, Arc Coral took the same spot. One upgrade had to wait. All eight versions of this draw still won with full health.

Next, we isolated Ember and replayed the same decisions against all eight schools at three budgets. Each school had the original layout plus three small random offsets, keeping an original spot whenever its offset was illegal. The full plan had Twin Suns, Snapreed and the range boost. The alternate used Arc Coral in Snapreed's spot and skipped both bonuses. We held unaffordable upgrades until the next preparation.

| Starting pearls | Full plan wins / 32 | Full health | Alternate wins / 32 | Full health |
| --- | ---: | ---: | ---: | ---: |
| 199 | 32 | 32 | 32 | 32 |
| 164 | 32 | 32 | 32 | 30 |
| 145 | 32 | 32 | 27 | 4 |

Saving pearls on Kelp and finding a placement that covers both rims can overwhelm the differences among purchases. This is a useful case to watch in human sessions. It also gives a losing player a way to recover after missing a recruit.

### Is the saddle always the best place?

We took the same four-turret investment order to three sites, with 164 pearls, no mutations, no purchased support and no mid-wave spending. For each of 84 trios, we tried each member in the two repeat positions. The two other members occupied the remaining slots in roster order. Damage and speed were the two blessings. Each plan faced the same eight schools. All three members fired in every win.

| Site | Wins / 2,016 | Trios with a win | Trios with an order that beat all eight schools |
| --- | ---: | ---: | ---: |
| Central saddle | 493 | 52 | 27 |
| Entrance | 335 | 41 | 20 |
| Finish | 275 | 48 | 10 |

Eight trios that failed every central trial found at least one win at the finish. Four won only at the saddle. Tide Anemone, Mirage Orchid and Venom Veil could beat every school there and lost every trial at the other two sites. The desktop team of Maw, Snapreed and Sponge could beat every school at all three sites with the right order.

The next question is how to make the entrance and finish as attractive for different investments. One test would change the arrival times on the two rims while holding the wallet, enemy mix and shop fixed. Look for schools that reward splitting a team and others where covering both routes from the saddle is worth the risk. Keep the prices fixed during this comparison.

## How to check the decisions again

Use the [desktop review picker](../ui-review.md) on its dedicated development origin. **First shop** starts before the purchase. **Saved**, **spent** and **miss** stop before the last refresh. Visit the shop and refresh once. The paired cases should preserve planting money even when the same mutation is now unaffordable. The direct tests in `tests/expedition.test.ts` cover the same forks and an unused free refresh.

The roster comparison reused the 84 plans trained at `76d092a` with `rosterStudy.ts current 155 6` and the seeds checked into [ember-draws.json](ember-draws.json). Freeze those plans before comparing prices. Training new plans on a later build gives a different question. The frozen JSONL in this study had SHA-256 `8b971f76b1f87e3729b326ac3cb8c8812783c688afb4c57b22cc6808a411233b`. The following commands use an existing plan file and a fresh output directory for each revision.

```sh
out=$(mktemp -d)
study=tools/agent/studies
draws=docs/research/ember-draws.json
node --experimental-strip-types "$study/rosterReplay.ts" "$plans" 2 "$draws" wide > "$out/rosters.jsonl"
node --experimental-strip-types "$study/rosterControls.ts" "$plans" "$out/rosters.jsonl"
node --experimental-strip-types "$study/openingReplay.ts" "$plans" "$draws" wide > "$out/openings.jsonl"
node --experimental-strip-types "$study/openingReplay.ts" report "$out/openings.jsonl"
```

The old economy used `b330b78` and the new one used the gameplay rules in `5367a03`. The extra comparisons used local, untracked trial parameters and real combat. Random 32-bit expedition draws were generated once and shared across policies in each comparison. A new live expedition still draws randomly. The existing [arena](../agent-playtesting.md) can replay saved action sequences. The review picker can also start from any recorded wave without Catalysts. Mid-wave decisions are yours once that wave starts.

### Checks on the committed game

- All 1,536 action sequences from the six-policy comparison replayed on `5367a03`. The 12,113 waves matched their recorded health totals. Every outcome, final pearl balance, roster, mutation list and set of species attacking on Ember matched. Independently accounting for 3,927 shop actions reproduced the shell balances.
- A traversal of 24 starting shop situations reopened 5,573 saved states. It covered purchases, repairs, free and paid refreshes, injured and healthy seeds, zero balances and attempts to spend too much.
- The production browser check resumed a save made by the preceding build. Starting from 286 pearls, a 15-pearl recruit and a 5-pearl refresh left 266. Reopening the browser kept that balance and the sold slot. Starting fresh uses shells.

### Next human playtest

- On the first shop screen, check whether the player understands how many shells they can bring to Ember and how many pearls they will have to plant.
- Record a planned recruit or mutation before the second free evolution. After the run, distinguish an offer that never appeared from one that was too expensive, a deliberate pivot or a card that never triggered.
- Compare how often a player reaches for support, spends the last shell on a refresh or keeps it through Kelp. Look for players who always make the same purchase regardless of incoming enemies.
- Check the [local balance report](../playtesting.md) for actual spending, paid recruits, later mutations and activation. Ask directly what the player was hoping to find. The event log alone can't establish intent.

The scripted players reuse learned sites, can react at fixed times during combat and replay the same authored schools. Their win rates describe those policies. They establish that several choices can pay off and that mistakes can cost a run. Human difficulty, enjoyment, clarity and the urge to play again still need human playtests.
