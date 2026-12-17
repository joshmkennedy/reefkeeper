# What changes a defense?

Combat v19, gameplay source `0c09dfb`. These are offline observations, with no Catalysts, no model calls and no changes to game balance. The quick pass took 37–47 seconds on the development machine. A 192-attempt Crown survey at 350 pearls took 85 seconds. Runtime depends on how early defenses fail.

## Run the comparisons

Use Node 24. The [study](../../tools/agent/balance/choiceStudy.ts) runs the game's fixed-step combat and the [existing scripted buyers](../../tools/agent/pace.ts). Add `--json` with `npm run --silent choices --` to save individual results, including the source revision. The default commands print tables.

| Question | Command |
| --- | --- |
| Which choices change a wave? | `npm run choices` |
| Does a close result hold on other draws? | `npm run choices -- --reef crown --wave 8 --budgets 400` |
| Same check with a different starter | `npm run choices -- --reef ember --wave 7 --opener drum --layout spread --budgets 360` |
| How does a team spend through all ten waves? | `npm run choices -- --reef crown --layout compact --budgets 185,223,260,390` |
| What if it spreads out? | `npm run choices -- --reef crown --layout spread --budgets 223,350,390` |
| What if it holds 37 pearls until wave two? | `npm run choices -- --reef crown --budgets 260 --reserve 37:2` |
| Do players following a draft rule win more often? | `npm run choices -- --campaign --group decisionCheck01 --count 8` |

A reef survey accepts any authored reef, one opener and a comma-separated list of layouts. It defaults to Coral, compact and 390 pearls. Set a budget suitable for the reef under study. Each variable reef uses [32 seeds](../../tools/agent/experiments.ts), one per school schedule. Temple uses one. These draws do not exhaust possible blessing or combat rolls. A single wave can repeat the same school across many draws.

Campaigns start at Temple. Omit `--group` for a fresh random group. Keep the printed group to replay that draw. Count is per opener per policy. The four policies share initial draws, plans and placement assignments. Different picks can change subsequent offers, resources and decisions. Use a fresh group for confirmation after tuning.

## 1. Hold positions and upgrades fixed

The [wave fixtures](../../tools/agent/balance/choices.ts) use the same plant slots in order, repeating opener, support, opener, third species. The reference team uses Tide Anemone and Spore Pod. The script buys on legal sites before adding prior blessings. It replays that order for every alternative and leaves any savings unspent. It starts the selected wave with 10 health and the prior combat blessings available on that seed, preferring haste, power, then reach. These are hypothetical defenses. The wave check does not require the player to survive earlier waves or draw a specific card.

Three openers × four placements × three budgets × three encounters gives 108 boards per choice. Crown wave 1 uses seed 106 and 185/223/260 pearls. Ember wave 7 uses seed 963 and 360/470/580. Crown wave 8 uses seed 106 and 400/540/680. Each later budget buys a complete board from scratch. All 648 results repeated, including leak counts, trigger counts and the closest kill's remaining distance along its route.

| Change to the reference | Clears / 108 | No leaks | Gained clears | Lost clears | More / less health |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tide + Spore, no card | 69 | 46 | — | — | — |
| Add Pressure Bloom | 73 | 51 | 4 | 0 | 10 / 0 |
| Add Giant Bloom | 72 | 48 | 3 | 0 | 6 / 0 |
| Replace Spore with Snapreed | 67 | 41 | 0 | 2 | 1 / 16 |
| Replace Spore with Reef Maw | 64 | 32 | 0 | 5 | 2 / 24 |
| Replace Tide with Sunwell Sponge | 52 | 34 | 0 | 17 | 6 / 26 |

Pressure Bloom activated on 60 boards and Giant Bloom on 104. Head to head, Pressure won two that Giant lost and lost one that Giant won. Count both directions. A mutation can trigger many times while leaving the outcome unchanged.

For the unmutated reference, moving from compact to pairs lost 3 of 27 matched cases, spread lost 9 and gate lost 15. None gained a clear. Compact favors the Crown junction. Gate favors one entrance even on multi-gate maps. Urchin placement prefers Solitude in every layout. The sites favor the reference roster and two of the three encounters are on Crown. These are sensitivity checks, not universal species rankings.

**Close cases.** At 400 pearls on Crown wave 8, compact Coral with Pressure Bloom held on one health on 2 of 32 draws. Every other treatment lost all 32. On Ember wave 7 at 360 pearls with spread Drum, either Bloom saved the same two draws and all unmutated setups lost. Both examples were chosen after seeing the quick results. Both were sensitive to blessing combinations.

## 2. Let the buyer respond to prices and range

Each Crown attempt starts with 10 health. It buys through ten waves or defeat with the same rotation and mixed upgrade rule. Each species uses its own reach and upgrade costs. Budgets below 377 stress scarce resources. In the new expedition group, Crown entrants carried 377–432 pearls.

| Formation and pearls | Tide + Spore | Pressure | Giant | Tide + Reed | Tide + Maw | Sponge + Spore |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Compact 185 | 31 | 31 | 31 | 29 | 32 | 9 |
| Compact 223 | 32 | 32 | 32 | 32 | 32 | 24 |
| Compact 260 | 32 | 32 | 32 | 32 | 2 | 30 |
| Compact 390 | 32 | 32 | 32 | 32 | 32 | 32 |
| Spread 223 | 0 | 0 | 0 | 0 | 0 | 0 |
| Spread 350 | 12 | 12 | 12 | 5 | 1 | 0 |
| Spread 390 | 32 | 32 | 32 | 1 | 7 | 1 |

Each cell counts clears out of 32. The three Spore comparisons share identical purchases through every common wave. Neither card changed which of the 224 cases cleared. Pressure activated in 163, Giant in 224. The reference cleared 171. At 390 pearls, compact Snapreed finished without leaks 32 times, Spore 10, Maw twice and Sponge + Spore 31. Spore kept its advantage when the script spread out.

**Spending order matters.** At 260 pearls, compact Maw lost 18 times on wave 7, 11 on wave 8 and once on wave 9. Reserving 37 pearls through wave 1 restored 32/32 clears with 28 untouched seeds. Releasing on wave 4 gave the same counts. On seed 963 the immediate buyer planted a second Tide on wave 1 and upgraded the first Coral to level 3 on wave 7. Waiting one wave funded that upgrade on wave 2 on every draw. Several later purchases also changed. This isolates the saving policy, not the contribution of any single upgrade.

The JSON budget table gives the lowest **tested** clearing wallet per setup, with null for no clear. More money can change purchase order. Avoid inferring an exact price threshold or using a binary search.

## 3. Check real expedition choices

The fresh group `decisionCheck01` ran 24 seeds across four [adaptive policies](../../tools/agent/climb/play.ts). Five seeds per policy ended before recruitment. Compare with the earlier [48-seed group](climb-results.md#version-19-draft-decisions).

| Draft policy | Earlier wins / 48 | New wins / 24 |
| --- | ---: | ---: |
| Follow original plan with fallbacks | 24 | 10 |
| Random legal recruit or mutation | 24 | 14 |
| Fill missing roles, then follow plan | 33 | 13 |
| Fill missing roles, then favor linked mutations | 31 | 12 |

On the new draws, filling roles gained two and lost three against random picks. Favoring linked cards gained none and lost one against filling roles. The earlier advantage of filling roles needs more evidence. Random drafting still uses a skilled placement and spending script. It cannot stand in for random play or human difficulty.

**Next decision.** Keep turret values steady. Compare a small change to the payoff for overlapping a Tide slow and a Spore blast on marginal defenses. Include a competing card, separated coverage, a different starter and a second viable spending order. Require a measurable choice between the two cards on real offers before changing the live game. Leave comfortable wins and poor fits in the sample.

## 4. Does longer control make Pressure Bloom a better pick?

**Recommendation for a playtest.** Keep Tide at 52% slow and Spore at 23 base damage. Try the existing Pressure Bloom effect plus a colony bonus of 10% longer slows, pins and holds. Only the simulation used this bonus. The browser still uses v19. The small gain and the spending effects below make this a candidate for player testing.

### Real offers and shared starting conditions

The [Bloom study](../../tools/agent/studies/bloomStudy.ts) screens 50,000 draws per opener per group. Take Tide first if possible, otherwise Spore, then buy the missing partner from Kelp's initial shop. Count draws containing both Bloom cards in the free evolution after Kelp. The first group found 134 out of 150,000 and the confirmation group found 122 out of 150,000. These figures depend on this particular early route. Players can find either card separately or later.

Play the first 12 matches per opener per group from Temple without Catalysts. One lost before the draft. For each of the 71 survivors, restore the same Kelp snapshot twice, select each actual offer, and play Ember. Alternate compact and spread layouts, crossing both with mixed and even spending. Keep the same reserve rule for both branches. Stop before another evolution can change the build.

```sh
node tools/agent/studies/bloomStudy.ts
node tools/agent/studies/bloomStudy.ts --bank
node tools/agent/studies/bloomStudy.ts --group confirm
node tools/agent/studies/bloomStudy.ts --group confirm --bank
```

These commands use the checked-out combat rules. Each writes one JSON record per seed and the screened seeds to stderr. To reproduce a duration treatment in an isolated copy of v19, condition it on owning Pressure Bloom. In [Game](../../src/game.ts) multiply the Tide pulse duration including Deep Hold before comparing with an existing slow, the Tide Pool slow, and the initial successful Clam and Maw hold timers by 1.10 or 1.20. Apply once per new effect. Keep the +25% Spore damage against slowed swimmers. Leave route contact, Orchid pull, hold immunity, eel stuns and slow strength unchanged. Only Tide is present in these three-species expedition branches.

**Regular spending** reinvests every wave above a reserve of 13% of total investment and available pearls on Ember. Current Pressure Bloom, current Giant Bloom and +10% Pressure Bloom each cleared 71/71. **Saving** buys the opening, then reinvests only after a leak. Results count Ember clears, not expedition wins.

| Mutation while saving | First group / 35 | Confirmation / 36 | Total / 71 | Compact / 35 | Spread / 36 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Giant Bloom | 19 | 22 | 41 | 27 | 14 |
| Current Pressure Bloom | 21 | 24 | 45 | 32 | 13 |
| Pressure Bloom +10% duration | 22 | 25 | 47 | 33 | 14 |
| Pressure Bloom +20% duration | 21 | 24 | 45 | 31 | 14 |

Against current Pressure Bloom, +10% improved ending health on 16 draws and reduced it on one. It gained two clears and lost none. +20% gained those same two and lost two others. Giant Bloom still beat +10% on two spread draws. These small differences across selected seeds cannot establish population win rates.

**Replay the spending decision.** Force the buyer to spend on the same waves before crediting a card for changing a result.

- Drum Kelp, seed `2295576988`, spread, even upgrades. The current card lost on wave 7. Both duration bonuses reached wave 8, allowing reinvestment and a clear with two health. Skipping that purchase lost on wave 8.
- Glass Urchin, seed `3438147442`, compact, mixed. Longer slows caused an earlier leak, triggering a wave 7 purchase. Forced to shop on wave 7, today's card also cleared, with ten health.
- Glass Urchin, seeds `1371451502` and `241200729`, compact, even. At +20%, preventing a wave 6 leak delayed spending until too late. All three versions won when allowed to reinforce on wave 7. The two losses do not show that +20% was intrinsically weaker.

### Paired controls

- **Base stats.** On the 108 fixed defenses above, lowering Tide's slow from 52% to 50% cut Pressure clears from 73 to 69, Tide + Reed from 67 to 66 and Tide + Maw from 64 to 62. Lowering Spore damage from 23 to 22 left the unmutated team at 69. Raising Pressure's bonus to 40% and Giant's extra radius to 1.5 with that cut gave 73 and 70 clears respectively. On the first saving group that combination won 18/35 with Pressure and 19/35 with Giant. Removing blast falloff for slowed targets with Pressure or large swimmers in Giant's enlarged blasts at the original stats gave 17/35 and 22/35 respectively.
- **Duration.** Current, +10% and +20% Pressure cleared 73, 72 and 73 of the 108 fixed defenses. On the full spread Crown survey at 350 pearls, the same three versions cleared 12, 14 and 14 of 32. Both changes gained two wins and lost none. Compact Crown at 390 pearls stayed at 32/32, with ten untouched seeds for each version.
- **Four species.** Use the same single-wave preparation and blessing priority with a rotation of Coral, Tide, Spore, then Clam or Maw. Cross all 32 draws with Ember wave 7 spread at 470 pearls and Crown wave 8 compact at 540. Run all 128 cases on each duration. All cleared. With Clam each bonus improved health on ten draws and worsened it on three. Maw health stayed identical. Measured gaps between successive holds on one swimmer stayed at least one second within fixed-step tolerance. A swimmer was pinned at most three times by Clam or held four times by Maw. These fixtures check repeated control on surviving defenses and give limited evidence about difficulty.

## Is Tide crowding out the choice of mutation?

**Keep the current base duration.** Shortening Tide mostly hurt other recruits. The stronger Pressure Bloom saved two spread Crown defenses, but the earlier test of a 10% duration bonus on the card alone saved the same two. There is no evidence here that we need to charge every Tide team for that benefit.

### What changed in the simulator

Four conditions, using combat v19 at `7893fa5`. These were temporary copies of the game. No Catalysts, price changes, changes to rewards, starter adjustments or new cards.

| Condition | Tide slow duration | Clam pin and Maw hold duration |
| --- | ---: | ---: |
| Current | 100% | 100% |
| Short | 90% | 100% |
| Shorter | 80% | 100% |
| Short with a stronger Pressure Bloom | 90% × 1.20 = 108% with the card, 90% otherwise | 120% with the card, 100% otherwise |

Keep the 52% slow and Pressure Bloom's existing 25% Spore damage bonus. Apply the Tide multiplier to a fresh pulse including its enemy counter and Deep Hold bonus before the maximum with an existing timer. Apply it to a new Tide Pool slow too. For the stronger card, extend successful Clam and Maw holds once when created. Leave the one-second immunity, Orchid movement, crossing effects and stun timers alone. Only the four-species check below combines holds with Pressure Bloom.

Repeat the 108 boards above with an additional swap of Clam for Spore. All 648 previously recorded wave results matched before adding the extra swap. The control group of Sponge and Spore was identical throughout. The last column is a separate diagnostic that keeps Tide's pulse damage and removes its slow.

| Partner alongside Tide and the starter | Current | Short | Shorter | Stronger card on Short | No slow |
| --- | ---: | ---: | ---: | ---: | ---: |
| Spore without a card | 69 | 68 | 68 | 68 | 53 |
| Spore with Pressure Bloom | 73 | 70 | 69 | 73 | — |
| Spore with Giant Bloom | 72 | 68 | 69 | 68 | — |
| Snapreed | 67 | 63 | 62 | 63 | 47 |
| Reef Maw | 64 | 60 | 60 | 60 | 46 |
| Cradle Clam | 55 | 53 | 51 | 53 | 38 |

The stronger card won five boards that unmutated Short lost. Against today's Pressure Bloom it changed zero winners. Snapreed and Maw each lost four existing clears on Short with no new wins. No-slow runs show Tide itself matters even when a small duration adjustment does very little.

### When damage lands

Count each swimmer at the start of each movement step (1/60 s). Assign held first, then slowed, then crossing, then free. No crossing-only time occurred on the fixed boards. At each injury count actual HP lost, capped at remaining HP. Count a protecting manta's share in its own state. Tide's own pulse applies slow before dealing damage. These shares describe timing and cannot establish how much damage the slow caused.

| Current fixed boards | Free / slowed / held time | Free / slowed / held damage |
| --- | --- | --- |
| Tide + Spore | 82.4 / 17.6 / 0% | 43.2 / 56.8 / 0% |
| Tide + Spore with Pressure Bloom | 82.7 / 17.3 / 0% | 42.8 / 57.2 / 0% |
| Tide + Snapreed | 82.5 / 17.5 / 0% | 41.7 / 58.3 / 0% |
| Tide + Maw | 81.4 / 17.6 / 1.0% | 37.8 / 56.2 / 6.0% |
| Tide + Clam | 80.4 / 18.5 / 1.0% | 32.1 / 63.4 / 4.5% |

Pool enemy-seconds across the boards. For unmutated Spore, cutting 20% took average slowed time from 187 to 166 enemy-seconds per board. The share of damage delivered against slowed swimmers went from 56.8% to 54.2%.

Coverage depends on the layout. On Ember while saving without a mutation, swimmers were slowed for 86.1% of their time within exactly one Tide's radius and 97.3% inside two or more. At the 20% cut these fell to 81.7% and 93.3%. Across the fixed boards the corresponding current figures were 91.1% and 87.9%. Enemies, waves and positions differ between zones. Overlap alone does not guarantee a better result.

Repeat the four-species check above on each condition. All 128 boards per condition cleared. At current duration about 70% of held time already overlapped a running slow for both Clam and Maw. With the stronger card, average enemy-seconds held per board rose from 6.55 to 8.06 for Clam and from 9.21 to 10.49 for Maw. Clam improved final health on ten boards and hurt it on three. Maw changed none. The shortest gap between holds stayed at least a second within step tolerance.

As an extra check, shorten Clam and Maw by the same percentage as Tide on the fixed boards. At 10% and 20% respectively, Maw cleared 59 and 60 boards and Clam cleared 53 and 51. There was little additional change from shortening the holds.

### Ember and the timing of a purchase

Freeze the 71 earned Ember entries in the two groups above. Use the same starting health, pearls, seed, opener, rotation, layout and spending style. Replaying the two live cards while banking reproduced all 142 previous records, including trigger counts, leak timing, health and remaining pearls. Omitting the card is a hypothetical comparison. Only the two real cards were available to choose between in this test. Apply duration changes from Ember onward to isolate the fight.

Run the existing study with the new fixed reinforcement option to compare the two cards on the current checkout. Each branch buys the opening and can buy again only before the listed waves. For multiple waves use a comma-separated list such as `--reinforce 5,8`. The player can afford different items if kills differ.

```sh
node tools/agent/studies/bloomStudy.ts --reinforce 8
node tools/agent/studies/bloomStudy.ts --group confirm --reinforce 8
```

Reinvesting every wave above the reserve cleared all 71 entries in **every condition**, including no mutation and a 20% shorter slow. A buyer who spends only after a leak can be fooled by one clean wave. Of the eight extra wins across the three card choices with Short versus Current, five also won under current rules given the winning purchase schedule. For Shorter this happened on 12 of 15 gains. These counts include multiple cards on the same seed.

The stronger card's single gain over today's Pressure Bloom while saving was seed `3438147442`. It leaked three health on wave six and reinforced before seven. Current Pressure Bloom stayed clean through six, waited and died on seven. Buying before seven with today's card finished with all ten health. The scripted response explains this win.

### Paired reef clears

Each cell lists **no card / Pressure Bloom / Giant Bloom**. The fourth row changes only Pressure Bloom relative to Short. Crown uses the Coral team with the existing 32 school schedules and regular spending, spread at 350 pearls or compact at 390. Both budget and placement differ between Crown columns.

| Condition | Ember after leaks / 71 | Ember before wave 8 only / 71 | Crown spread / 32 | Crown compact / 32 |
| --- | --- | --- | --- | --- |
| Current | 38 / 45 / 41 | 28 / 31 / 28 | 12 / 12 / 12 | 32 / 32 / 32 |
| Short | 38 / 47 / 43 | 29 / 32 / 29 | 12 / 12 / 12 | 32 / 32 / 32 |
| Shorter | 40 / 43 / 38 | 28 / 30 / 28 | 8 / 8 / 9 | 32 / 32 / 32 |
| Short with stronger Pressure Bloom | 38 / 46 / 43 | 29 / 31 / 29 | 12 / 14 / 12 | 32 / 32 / 32 |

With reinforcement fixed before wave eight, the stronger card and today's Pressure Bloom won exactly the same Ember seeds. In spread Crown, two wins survived the board check. On seed `24` today's card lost wave seven. On `2147483914` it lost wave ten. The stronger card finished both with two health, with identical purchases through the losing wave. The prior +10% duration bonus without a base cut won the exact same 14 Crown draws.

These are selected situations, not player win probabilities. Use new draws to confirm a candidate. For a sharper test of a mutation, measure how long a fixed budget holds before the next purchase, then let the player adapt. Always compare the same starting health, boards and reinforcement windows before attributing a win to a card.

## Kelp bounty and the Ember opening

On December 16, 2026, we tested whether someone who spent down in Kelp could still afford a viable opening in Ember. Combat 22 raises the Kelp completion bounty from 110 to 130 pearls. Older expeditions keep their original payout.

We varied the opening wallet on combat 21 at `c89f2be`. Each budget had 432 matched Ember starts with six health, six rosters, 12 seeds, three layouts (compact, spread, pairs) and two upgrade plans (after four or eight plants). No Catalysts, shop support, healing, sales or mid-wave purchases. The scripts prioritized haste, power, then reach.

| Opening pearls | Survived wave 1 | Cleared Ember |
| --- | ---: | ---: |
| 110 | 60 | 17 |
| 130 | 192 | 162 |
| 140 | 228 | 177 |

At 130 all 432 scripts could open with four plants instead of three. The next ten pearls added only 15 more clears. These scripts test a tight budget. They do poorly with some placements, especially crowded Urchins, and cannot estimate a player's chance of winning.

In the Urchin replay for seed `3438147442`, the extra pearls changed the opening purchases. Waiting for a leak used to lose on Ember wave seven. On combat 22 that policy clears with eight health. Reinforcing before wave six prevents the leak. Both versions are covered in `tests/choices.test.ts`.

Of the 100 balance cases, seven standalone Kelp clears and 13 expeditions first changed at the wave-ten Kelp payout. The same five expeditions won. Two seed 313 losses moved in opposite directions on Crown (save from wave nine to seven, skip from five to six). The 1,071 lane checks and all school schedules stayed unchanged.
