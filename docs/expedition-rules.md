# Expedition rules

Use the [glossary](../CONTEXT.md) for terminology and [Play locally](guide.md#play-locally) for controls. The rules below distinguish the agreed design from the current browser build and proposed tuning.

## Agreed expedition flow

1. **New expedition** opens the species picker, including after a win, defeat or restart. Choose Arc Coral, Drum Kelp or Glass Urchin to see Sunken Temple on the Reef Map. Back on this first map returns to the picker. **Defend reef** locks the chosen opener for all five reefs. The other two cannot join this expedition. Previous saves keep their original opener. Leaving before **Defend reef** preserves any active expedition. **Continue** opens the saved route.
2. Protect the local seed through ten waves. Each reef has its own seed, and they share one life force. Damage carries forward. Only Regenerative Bloom grants automatic recovery between reefs. Zero seed health ends the expedition in defeat.
3. Reclaim the reef when its seed has survived every wave. Earn a reef bounty in addition to pearls from defeated enemies. Reclaiming the final reef wins the expedition.
4. After each of the first four reefs, choose one free evolution from a random selection. Recruit a species or mutate one already on the roster. The next wave’s forecast stays hidden during this choice.
5. The ink retreats on the map, revealing the route to the next reef. Visit the shop if the map shows a stop, then defend the reef.

Victory, defeat or abandonment ends the expedition. The next expedition starts at the first reef with a fresh roster and budget. Unspent pearls, roster and mutations last for the expedition. Turrets, their upgrades, temporary support and combat blessings last at most one reef. Permanent progress is described under [Lineage](#lineage-and-essence).

## Expedition length and first victory

**Agreed targets.** A successful expedition should take **20–35 minutes** from the first reef through the last. Aim for the average new player to earn their first victory on their **third to fifth expedition**, including the winning expedition in that count. Both targets need playtesting.

Players learning the mechanics or experimenting with strategies may take considerably more than five expeditions to win. The target applies to the average across players.

**First defeats.** On the five-reef route, a first defeat on reef 2, reef 3, reef 4 or the final reef is a valid outcome. Track where players lose and what they learned. There is no target distribution across those reefs.

**Difficulty direction to test.** Winning on the first attempt should be exceptional. The final reef should challenge players to use what they learned on previous expeditions and reward the [Catalysts](#catalysts) they bought with Essence. Try balancing for a first victory with one or two Catalysts while leaving an exceptional defense capable of winning without them. No purchase requirement has been decided.

With 62 entries, discovering and integrating every entry can earn at most **186 Essence before the first victory**. The five Catalysts cost 72 in total. The remaining 186 require Flourished milestones. Test different first purchases so players can keep progressing whichever Catalyst they choose.

## Agreed reef planning

Each reef keeps its ecological theme and place in the difficulty curve. New expeditions draw one of [three authored layouts per reef](geography.md#replay--2124). The layout stays fixed for all ten waves and through a reload. The [enemy and wave design](enemies-and-waves.md) describes how the population varies and how the final wave brings the reef’s threats together.

Each new reef starts with an empty board. Check the route portraits and counts, spend pearls on planting and upgrades, then start the wave. See [reef geography](geography.md) for the reasoning and first playtest.

**Moving turrets.** Sell and replant to change positions. A preparation sale returns 95% of the pearls paid for that turret and its upgrades, rounded to the nearest pearl, with a minimum loss of 1 pearl. Combat sales return 70% until the last wave begins. During the final wave of each reef, you can still plant, upgrade and retarget turrets. Selling is locked.

## What the player keeps between reefs

- **Roster.** An expedition can have four species, including the chosen opener. Each recruitment uses one of the three remaining slots, whether free or purchased. Planting each new turret costs pearls. Selling or losing every turret of a species leaves that species on the roster.
- **Full roster.** Free evolutions offer eligible mutations until those run out, then the existing 20-pearl cache. Shops and refreshes offer mutations and temporary support. Older saves retain all recruited species and purchases. Unclaimed recruit offers on full rosters are replaced without a refresh fee. Default practice includes Arc Coral and all eight recruits. A custom practice roster can substitute a different opener.
- **Turrets and upgrades.** Leave them behind when the reef is reclaimed. On the next reef, buy level 1 turrets and upgrade each one individually.
- **Recruit offers.** Version 13 shuffles eight recruits. The first two reserved names appear after Temple, the third in the first Kelp shop, and the next three after Kelp, Ember and Mirror. An unavailable species falls back to an eligible recruit. Extra slots and other shop draws can repeat earlier offers.
- **Mutations.** A mutation applies to every current and future turret of the affected species for the rest of the expedition. Required partners must already be on the roster. Reserved slots choose an eligible owner uniformly, then weight a partner mutation 5 to 2 against an independent one. Flexible free slots give paired cards twice the usual weight. No draft guarantees a particular combination.
- **Pearls.** Plant, upgrade and restore individual turrets. Unspent pearls carry forward. Spending less on one reef can fund a stronger opening on the next.
- **Shells.** Pay for shop purchases and services. Carry any unused shells to the next shop. Both expedition balances reset when the expedition ends.

## Agreed shop design

The map has three shop stops, after reefs 1, 3 and 4. The free evolution comes first. The shop stays closed throughout a reef, including breaks between waves.

Opening the shop reveals three offers for free. Players spend shells to buy recruits, mutations or support, refresh the selection or repair seed health. The pearl balance stays available for planting, upgrading and restoring turrets.

## Current browser build

New expeditions use combat version 24. Saved runs keep their starting geography, including the first set of alternate layouts in version 23. Kelp pays 130 pearls on completion, up from 110 in versions 3–21. Previously saved expeditions keep their original reward. See the [Ember opening study](research/choice-study.md#kelp-bounty-and-the-ember-opening). A full victory spans 50 waves, 25 blessing choices, four free evolutions and three optional shops. The following values are before Catalysts.

**Arc Coral · Living Battery.** Every third consecutive hit on one swimmer still charges the lightning chain for 50% more damage. Separately, each turret attacking within 4.8 units feeds every other Coral in that radius. A full battery charges the next ordinary strike, leaves the three-hit sequence intact and then rests for 2 seconds. Battery strikes activate charged-strike abilities. Patient Hunter stays specific to the natural third hit. Stored power survives target changes and resets between waves.

One nearby Coral contributes 5.6% per regular attack. A recruit supplies its base attack interval in seconds × 11%, using 4 seconds for Clam regrowth. That gives recruits 10% more power per second of sustained fire at base speed. Haste creates more opportunities. Level and damage do not change the amount per attack. Each attack contributes once, including a natural third hit. Jumps, extra projectiles, lingering damage and battery discharges generate no additional charge. The [placement study](research/opener-balance.md#living-battery) covers the trade between upgrading and planting.

**Glass Urchin · Solitude.** Base range is 10.2 units. An Urchin with no other turret within 4.8 units lights its spines cyan and fires for 27 base damage every 1.58 seconds. Any other planted turret at or inside that radius changes the base to 24 damage every 1.75 seconds. The next shot checks the current neighbors. Existing charge and cooldown carry over. Upgrades, range bonuses and the 7-unit critical band never move the Solitude boundary. The inner ring turns amber for a crowded site. A placement preview can dim an existing Urchin without changing its combat stats until the plant lands.

**Reading the reef.** Placing or inspecting a Coral shows a dashed amber ring for Living Battery. The solid outer edge is attack range. The links count includes idle neighbors and has no cap. Only attacks contribute, and only one charged strike can be stored. The inspector shows the battery’s recovery separately from the three-hit streak.

Purple chevrons show an active slow and a green droplet shows poison. These symbols share a row above the health bar with the Orchid petal. The length of the fill always shows remaining health.

Mirage Orchid can strike swimmers on the dotted part of their route, starting one unit beyond the nearest point to the Orchid on that route. Each swimmer can be pulled once across all Orchids. While placing or inspecting one, a pink petal above the health bar identifies a swimmer already pulled. A fatal hit leaves no survivor to pull. A swimmer without a petal can still be out of range, upstream, held or temporarily immune.

| Reef | Routes | Swimmers per wave | Reef bounty | Shop after reclaiming |
| --- | --- | --- | --- | --- |
| Sunken Temple | One winding channel | 10, 17, 18, 20, 23, 27, 30, 34, 37, 41 | 85 pearls, 3 shells | Before Kelp |
| Kelp Chasm | One gate, Basin and North cut or South and North, shared final bends | 16, 19, 22, 25, 28, 32, 35, 39, 43, 48 | 130 pearls, 1 shell | No |
| Ember Atoll | One gate, North rim and South rim, late merge | 19, 23, 28, 32, 37, 41, 45, 49, 53, 57 | 130 pearls, 2 shells | Before Mirror |
| Mirror Shoals | West and East gates feed a shared channel | 22, 26, 30, 34, 39, 43, 47, 51, 55, 59 | 185 pearls, 2 shells | Before Crown |
| Crown Trench | Three gates converge at the seed, labeled West, Center and East or North, Center and South | 22, 27, 31, 36, 42, 46, 50, 54, 58, 62 | 100 pearls | Victory |

On Kelp waves nine and ten, crabs take the southern branch in place of jellies and Mantas take the northern branch in place of darts. The original layout calls these Basin and North cut. The northern branch takes longer in the second layout and both are equal in the third. Release times, sizes and potential pearl earnings stay the same. Expeditions through version 15 keep the earlier schools.

On the standard layout from version 16 onward, the east trench on Crown bends slightly closer to the center just before the seed. Earlier expeditions use the original route, rock positions and minimap, even if they have yet to reach Crown.

On Crown wave seven, two standard crabs and the last large crab enter through the center gate. The other seven crabs take the east route. Expeditions through version 14 keep the original ten on the east route. The same swimmers keep their [base speed](enemy-attributes.md#base-swim-speed) and their release times.

Every Stormcoil eel spawns with a shield that absorbs 90% of Arc Coral damage, including chained hits, or 80% of Drum Kelp and Glass Urchin damage. A recruit hit breaks the shield permanently on that eel. Stormcoils have 20% less base health than in version 13. A Sponge mark or Veil dose works immediately. The lightning on the eel goes out when its shield breaks. Four large Stormcoils first follow six Bone Eels down the east route on the final wave of Mirror Shoals. All eels in Crown Trench are Stormcoils from wave one. Evolution previews and Wave matchups flag the shield. The rule depends on each eel's encounters with turrets. Recruiting a species or planting it away from the action has no effect.

Temple has a fixed sequence. Each later reef draws one of two authored schools per wave for waves 1–5 from the expedition seed. Waves 6–10 use a fixed sequence on each reef. Alternatives have the same headcount and number of large swimmers, keeping the available pearl income equal. Swimmer types, timing and routes can change. Kelp introduces the shorter North cut with a small group. The routes reunite sooner than on Ember. Mirror and Crown can release groups from several gates at once. See [school definitions](../src/schools.ts) and [wave scheduling](../src/encounters.ts).

On wave 8, Ember releases the south darts at 8 seconds and the north eels at 13 seconds. Mirror opens both gates together, then sends eels at 24 seconds and darts at 30 seconds so faster swimmers catch the slower ones near the shared channel. Both schools keep their previous swimmers, routes, health and rewards. Existing expeditions retain their original timing.

Each blessing draw samples three of the five cards without replacement. At least one grants damage, speed or range. The expedition seed, reef and pick number determine the draw. Reloading, shopping and choosing a different card leave later draws unchanged. Even clears through wave 8 still pay 30 pearls and restore surviving turrets before preparation.

Enemy health follows a fixed curve independent of the cards offered or chosen. Waves 1 and 2 retain their previous health. Divide the original school health by one factor for each even wave already cleared, then round once. The factors are 1.18 on Temple and Kelp, 1.20 on Ember and 1.12 on Mirror and Crown. Enemy speed, group size and pearl payouts stay the same.

On entry the camera sweeps from the gate or gates to the seed, then centers at half zoom. A click, keypress or scroll interrupts it. Reduced motion skips the tour. A resumed battle opens paused. During preparation **M** fits the whole reef, **R** restores the centered view and the numbered gate buttons on Mirror and Crown match the route forecast.

Pulling back brings the seed into view. If you pan while zoomed out, the camera keeps your chosen view until you zoom back in. Water stays clear through the opening zoom. A light haze softens distant terrain as you pull back. Swimmers, enabled wakes, health bars and status markers stay visible even in the full reef overview. Distance affects only what you see. Turret targeting and damage stay the same.

| Feature | Playable behavior |
| --- | --- |
| Opening | One of Arc Coral, Drum Kelp and Glass Urchin, 60 pearls, zero shells and 10 shared seed health. |
| Income | Standard swimmers drop 1 pearl. Large swimmers drop 2. Each of waves 1–9 pays another 30 on survival. Wave 10 pays the reef bounty above instead. |
| Blessing | Choose one of three distinct random cards after waves 1, 3, 5, 7 and 9 on each reef. Cards can return on later draws. Damage or attack speed increases by 20%. Repeated bonuses multiply. Long Fronds adds 3 range on Ember and 1.3 elsewhere. These bonuses last for the rest of the reef. Instant choices grant 30 pearls or 20 pearls plus up to 4 health. |
| Sale | Preparation refunds 95% of the investment, with at least 1 pearl lost. Combat refunds 70%. Both round to the nearest pearl. Short expeditions retain full preparation refunds. |
| Repeat upgrades | If two turrets of that species are already at or above the target level on this reef, reaching it costs 18 extra pearls. Count planted turrets and restored reserves. Selling or losing one removes it from the count. The price never increases further. Planting always costs the base price. |
| Recovery | Seed health carries forward unchanged. New Bloom restores up to 4 health and a shop repair restores up to 2. |
| Evolution | Choose after Temple, Kelp, Ember and Mirror. The roster and owned mutations influence the offers. Eleven species, 51 mutations and four temporary supports are playable. |
| Shop timing | The map selects an open shop first. Select the reef to skip the shop, or return to the same stock until entering the reef. Kelp leads straight to Ember. |
| Shop budget | Saving every shell brings 3 to the first stop, 6 to the second and 8 to the last. The shop cannot use or convert planting pearls. |
| Shop inventory | Recruits and mutations cost 2 shells each. Support costs 1 and lasts for the upcoming reef. Borrowed Tide grants a single use during that reef. The initial three cards include a mutation, a recruit and a support when all are eligible. Full rosters keep the four-species limit. |
| Shop services | Refresh costs 1 shell. Sold slots stay sold. A refresh must change the stock and leave something affordable. One repair per visit restores up to 2 health for 1 shell. |

### Planting and upgrades

All prices are in pearls. Upgrade columns show the price of that step before mutation discounts and repeat fees.

**First mutation per species.** Starting with combat version 20, each species named on a mutation costs 6 fewer pearls to upgrade at either step for the rest of the expedition. A pair can cover both species at once. If one already has the discount, only the other gains it. Further mutations keep their listed effects. Planting prices stay fixed. A saved expedition keeps the prices from its original version. See the [mutation economy study](research/mutation-economy.md).

| Species | Plant at level 1 | Upgrade to level 2 | Upgrade to level 3 |
| --- | ---: | ---: | ---: |
| Arc Coral, Drum Kelp and Glass Urchin | 30 | 24 | 42 |
| Tide Anemone | 20 | 16 | 24 |
| Spore Pod | 35 | 28 | 42 |
| Sunwell Sponge | 20 | 13 | 19 |
| Reef Maw and Venom Veil | 30 | 19 | 29 |
| Snapreed | 35 | 22 | 34 |
| Cradle Clam and Mirage Orchid | 25 | 16 | 24 |

For example, one level 3 Arc Coral costs 96 pearls in total, 3.2 times the planting price. Its base hit deals 3.2 times the level 1 damage. Upgrading also extends its reach. These ratios describe the price and base hit, while actual damage depends on placement, targets and bonuses.

Only restored turrets enter reserve. Restore a destroyed turret during the next preparation on the same reef. Pay half the cost to buy a replacement now, rounded up. Include any repeat upgrade fees that would apply at each level. It returns to reserve with the restoration price as its new resale basis. Cancel before deployment to get the restoration payment back in full. Once you deploy it, the normal sale rates apply to that payment and any further upgrades.

After rewards, an expedition ends in defeat if the player has no turrets left to field and cannot afford to plant or restore one. There is no emergency pearl grant.

### Saving and taking chances

Buying a recruit before Kelp puts its eligible mutations in the pool for later evolutions and shops. The roster slot stays filled even if the desired card never appears. Spending the last shell on support helps on Kelp. Saving it leaves 4 at the shop before Mirror, enough for two 2-shell offers. Reclaiming Kelp and Ember adds 3 shells between those stops. Skipping the first shop leaves 6, but a particular recruit may never return.

Reopening a shop or reloading the page preserves offers, purchases, health repairs and the free refresh receipt. Shops reserve a support slot on the first visit, on a full final shelf and when a refresh leaves exactly one shell, subject to availability. The last map stop flags unspent shells only when the player has a legal purchase or service left.

When a free evolution or shop reserves a mutation slot, it draws an eligible species with equal probability, then draws one of that species’ eligible mutations. This keeps a species with one mutation in contention alongside species with several. Other open slots draw from individual cards. A shop refresh still favors unseen offers. Older combat rules retain the previous draw and the cards already on screen survive reloads.

### Colony bonuses and chance

Every mutation requires its listed species. Of the 51 cards, 31 have only the primary effect and 20 also grant a colony bonus. Bonuses apply immediately, including to future plantings. Players keep them without planting the owner on every reef. A new expedition resets both effects. See the [current catalog](research/mutation-table.html) and [comparison runs](research/colony-bonuses.md).

- Add matching damage percentages at impact. Measure distance from the live turret to each victim. Close means at most 4 units and distant means at least 7. Held includes Clam pins, Maw bites and Orchid pulls. Check for marks before a direct hit spends one.
- Add range percentages after flat bonuses. Add attack speed percentages together, including the firing Coral’s Overcharge, before applying the usual blessing and support multipliers. Overcharge lasts 2 seconds, with 6 seconds between starts per Coral. A new wave resets it.
- Forked Discharge and Spare Pearl each subtract 2 pearls from every upgrade. Both stack with the species discount. Repeat surcharges still apply. Sales use the amount paid. Restoration uses half the current replacement cost rounded up.
- Roll Burning Spore once per Pod blast. Each patch lasts 2 seconds and deals 10% of the blast’s base damage inside 2 units every half second. It stays at impact, can overlap another patch and does not apply poison.
- A fresh direct Veil dose with Fever Tide gets one 25% roll after the entire fan resolves. It can copy the dose onto one unpoisoned neighbor within 2.5 units. Refreshes and copies cannot spread. With Deep Saturation, renewing a direct dose from the same Veil refreshes the duration with up to two extra half seconds. All turrets deal 10% more damage to poisoned swimmers.
- Each chance uses the expedition seed, reef, wave, shot, victim and mutation. Resuming preserves the result. Earlier expeditions keep their draft pools, prices, card text and poison damage rules.

### Older expeditions

Versions through 20 use Arc Coral’s original three-hit charge alone.

Versions through 18 recover up to 2 health between reefs by default. Regenerative Bloom restores up to 3 total in both old and new expeditions.

Versions through 16 allow combat sales during the final wave for 70% of the investment.

Versions through 13 keep the 9.6-unit Urchin range, 155-pearl Mirror bounty on the five-reef route and the original Stormcoil health. Their shields, where present, only resist Arc Coral.

Combat versions through 9 keep the original Glass Urchin damage and interval at every spacing. Existing saves and replays keep their version.

Version 8 keeps Bone Eels throughout Mirror and introduces shields on Crown wave 6. Versions 6 and 7 keep unshielded Stormcoils. Version 6 also keeps the original wave eight timing on Ember and Mirror.

Combat versions 4 and 5 retain ten waves, the original enemy health and nine fixed blessing offers per reef.

Combat version 3 saves and recordings retain the same five reefs with five waves each, four blessings per reef and the reef bounty after wave 5.

Saved short expeditions and version 1 or 2 recordings keep the three-reef route. Temple has two waves, Kelp has three on its single route and Ember has three. The short map ends at Ember. A new expedition starts the five-reef route.

- A reef already underway retains its chart, combat rules, wave plan, quoted offers and blessing schedule. Version 2 Ember offers a blessing before planting and another after wave 2. Version 1 uses the original between-wave schedule.
- Short shell expeditions award 3 shells after Temple and 2 after Kelp. Their shops precede Kelp and Ember. Arc Coral upgrades cost 30 and 42 pearls before repeat fees. Kelp pays 135 pearls on version 2.
- A missing shell balance identifies a pearl shop. Zero shells is a valid shell balance. Pearl expeditions keep their original currency through the end, including one-wave boosts, the planting reserve, 24 and 36 pearl Coral upgrades and no repeat fees. Kelp pays 125 pearls on version 2 or 100 on version 1.

See the [expedition controller](../src/expedition.ts), [offers](../src/offers.ts) and [controller tests](../tests/expedition.test.ts) for implementation details.

## Lineage and Essence

Each turret species and mutation has a permanent Lineage Entry. Enemies are excluded. Reaching a milestone advances the Lineage and awards Essence once for that entry.

| Milestone | First qualifying event | Essence |
| --- | --- | ---: |
| Discovered | See the species or mutation, including in a free selection, in the shop or after a refresh. Passing it up still counts. | 1 |
| Integrated | Recruit the species or acquire the mutation through a free evolution or purchase. The effect need never trigger. | 2 |
| Flourished | Win an expedition with the species on the roster or the mutation acquired. | 3 |

Starting an expedition discovers all three openers and integrates the one selected. Backing out of the map earns nothing. Opening the main menu alone earns nothing. Shop stock counts only once the player opens the shop. Temporary support and pearl offers have no Lineage entries.

For example, seeing Stowaway in the shop and passing it up earns 1 Essence. Seeing it again earns nothing. Buying it later earns 2 more. Winning with it earns the final 3, even if it never triggered.

All three milestones complete an entry. Completing every entry completes the Lineage. With eleven species and 51 mutations, the collection has 62 entries and 186 milestones. Each entry awards 6 Essence, for a finite total of **372 Essence**. Lineage progress and unspent Essence persist across expeditions, including defeats. Spending Essence leaves recorded milestones intact.

Older saves carry forward the current expedition, recorded discoveries, owned species and mutations, and the most recent saved result. The game can only credit milestones supported by those records. Previously passed offers that were never stored cannot be recovered.

### First expedition example

A player starts with a fresh Lineage, skips the shop before Kelp and reaches Ember Atoll. By then they have reclaimed two reefs and chosen two free evolutions.

| Event | Essence gained | Total |
| --- | ---: | ---: |
| Discover three openers and integrate one | 3 + 2 | 5 |
| Reclaim Temple, see three new offers and take one | 3 + 2 | 10 |
| Reclaim Kelp, see one to three new offers and take one | 1–3 + 2 | 13–15 |

Kelp can repeat up to two offers the player passed over at Temple. Seeing a repeat earns no additional Essence for Discovered, but choosing it still earns 2 Essence for Integrated. If all three offers are new, the player reaches Ember with 15 Essence.

Even a defeat on Ember leaves enough for Tidal Shift (10 Essence). Future expeditions award only new milestones, so reaching the same reef again can earn zero additional Essence.

## Catalysts

Spend Essence between expeditions to unlock Catalysts. The player can view Lineage while an expedition is active. All purchased effects apply together to every future expedition. The following prices and effects are implemented for playtesting.

| Catalyst | Essence | Effect |
| --- | ---: | --- |
| Tidal Shift | 10 | The first successful shop refresh each expedition is free. The next refresh costs 1 shell. |
| Nutrient Upwelling | 12 | Start with 70 pearls. |
| Resilience | 14 | Start with 11 seed health and raise maximum health to 11. |
| Regenerative Bloom | 16 | Recover up to 3 health between reefs. Shop repairs still restore at most 2. |
| Adaptive Radiation | 20 | See up to four distinct free evolution options when eligible. Choose one. |

Unlocking all five costs 72 Essence. Completing the expanded Lineage leaves 96 Essence after those purchases. Acquiring every current Catalyst completes the game. Players can continue exploring builds voluntarily. Selectable Catalysts remain a possible later experiment.

## Achievements

**Planned.** Achievements celebrate feats independently of Lineage. Seeing every enemy type or reclaiming a reef with a single turret could earn an achievement. Achievements grant no pearls, Essence, Lineage progress or gameplay advantages.
