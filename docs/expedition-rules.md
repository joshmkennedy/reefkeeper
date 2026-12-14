# Expedition rules

Use the [glossary](../CONTEXT.md) for terminology and [Play locally](../README.md#play-locally) for controls. The rules below distinguish the agreed design from the current browser build and proposed tuning.

## Agreed expedition flow

1. Start at the first reef with one basic species on the roster. Pausing, leaving and resuming continue the same expedition.
2. Protect the local seed. Each reef has its own seed, and they share one life force. The seeds recover some health between reefs. Any remaining damage carries forward. Zero seed health ends the expedition in defeat.
3. Reclaim the reef when its seed has survived every wave. Earn a reef bounty in addition to pearls from defeated enemies. Reclaiming the final reef wins the expedition.
4. Otherwise, unlock the next reef for this expedition and choose one free evolution from a random selection. Recruit a species or mutate one already on the roster. Keep the next reef’s forecast hidden during this choice.
5. Visit the shop if the map shows a stop, then defend the next reef.

Victory, defeat or abandonment ends the expedition. The next expedition starts at the first reef with a fresh roster and budget. Unspent pearls, roster and mutations last for the expedition. Turrets, their upgrades, temporary support and combat blessings last at most one reef. Permanent progress is described under [Lineage](#lineage-and-essence).

## Expedition length and first victory

**Agreed targets.** A successful expedition should take **20–35 minutes** from the first reef through the last. Aim for the average new player to earn their first victory on their **third to fifth expedition**, including the winning expedition in that count. Both targets need playtesting.

Players learning the mechanics or experimenting with strategies may take considerably more than five expeditions to win. The target applies to the average across players.

**First defeats.** On the proposed five-reef route, a first defeat on reef 2, reef 3, reef 4 or the final reef is a valid outcome. Track where players lose and what they learned. There is no target distribution across those reefs.

**Difficulty direction to test.** Winning on the first attempt should be exceptional. The final reef should challenge players to use what they learned on previous expeditions and reward the [Catalysts](#catalysts) they bought with Essence. Try balancing for a first victory with one or two Catalysts while leaving an exceptional defense capable of winning without them. No purchase requirement has been decided.

With 24 entries, discovering and integrating every entry can earn at most **72 Essence before the first victory**. This equals the total Catalyst cost. The remaining 72 require Flourished milestones. Test different first purchases so players can keep progressing whichever Catalyst they choose.

## Agreed reef planning

Each reef keeps its ecological theme across expeditions. The [enemy and wave design](enemies-and-waves.md) describes how the population varies and how the final wave brings the reef’s threats together.

After arrival, show portraits and counts at each visible gate before every wave. Let the player start each wave. Within a reef, selling and replanting should cost a few pearls even in preparation. The amount is open. Begin each new reef with an empty board. Budget for every planting and upgrade. See [reef geography](geography.md) for the reasoning and first playtest.

## What the player keeps between reefs

- **Roster.** An expedition can have four species, including the starting Arc Coral. Each recruitment uses one of the three remaining slots, whether free or purchased. Planting each new turret costs pearls. Selling or losing every turret of a species leaves that species on the roster.
- **Full roster.** Free evolutions offer eligible mutations until those run out, then the existing 20-pearl cache. Shops and refreshes offer mutations and temporary support. Older saves retain all recruited species and purchases. Unclaimed recruit offers on full rosters are replaced without a refresh fee. Practice keeps all nine species.
- **Turrets and upgrades.** Leave them behind when the reef is reclaimed. On the next reef, buy level 1 turrets and upgrade each one individually.
- **Mutations.** A mutation applies to every current and future turret of the affected species for the rest of the expedition.
- **Pearls.** Plant, upgrade and restore individual turrets. Unspent pearls carry forward. Spending less on one reef can fund a stronger opening on the next.
- **Shells.** Pay for shop purchases and services. Carry any unused shells to the next shop. Both expedition balances reset when the expedition ends.

## Agreed shop design

Mark shops on the expedition map between selected reefs. Keep the shop closed throughout a reef, including breaks between waves. On the five-reef route, place stops after reefs 1, 3 and 4.

Show three initial offers for free. Players can refresh the selection, buy additional evolutions including recruitments and mutations, purchase temporary support or repair seed health. The free evolution is independent of the shop. The original design charged pearls for both shopping and planting. The current three-reef economy tests a separate shop budget.

## Current browser build

The playable route has three reefs. The table shows starting values before Catalysts and where the current build differs from the design.

| Feature | Playable behavior |
| --- | --- |
| Route | Sunken Temple has two waves, Kelp Chasm has three and Ember Atoll has three. |
| Waves | Temple starts with 10 and 17 swimmers. Kelp has 17, 17 and 27. Ember has 21, 31 and 37. Kelp and Ember each draw one of two authored schools per wave from the expedition seed. The evolution panel hides the next forecast. Ember shows portraits and counts for both rims during planning. |
| Sale | Preparation refunds the full resale basis. During combat the refund is 70% rounded to the nearest pearl. |
| Opening | Arc Coral, 60 pearls and 10 shared seed health. |
| Income | Standard swimmers drop 1 pearl. Large swimmers drop 2. Surviving an intermediate wave pays 30. Reclaiming Temple or Ember pays 100. Reclaiming Kelp pays 135 before the final shop. |
| Blessing | On Temple and Kelp choose after each intermediate wave. On Ember choose after leaving the shop, before planting, then after wave two. Both intermediate waves pay the normal bounty. Damage or speed increases by 20%. Long Fronds adds 3 range on Ember and 1.3 elsewhere. These bonuses last for the rest of the reef. Repeated damage bonuses multiply. Instant choices grant 30 pearls or 20 pearls plus up to 4 health. |
| Upgrades | Arc Coral costs 30 to plant, 30 to reach level 2 and 42 to reach level 3. Tide Anemone and Spore Pod pay 80% and 120% of the planting price for levels 2 and 3. The six newer recruits pay 80% of each of those rounded prices, rounded to a whole pearl. A pending reef keeps its saved prices and combat timing. |
| Repeat upgrades | If two turrets of that species are already at or above the target level on this reef, reaching it costs 18 extra pearls. Count planted turrets and restored reserves. Selling or losing one removes it from the count. The price never increases further. Planting always costs the base price. |
| Recovery | Recover up to 2 shared health between reefs, capped at 10. |
| Evolution | Choose after Temple and Kelp. The roster and owned mutations influence the offers. Nine species, fifteen mutations and four temporary supports are playable. |
| Shop timing | Choosing an evolution reveals a separate shop on the map before Kelp and Ember. The map selects the shop first. Select a reef to skip the shop or reopen it with the same stock. Entering the reef closes that stop. |
| Shop budget | Start with zero shells. Reclaim Temple for 3 and Kelp for 2. The most a player can bring to the final shop is 5. The shop cannot use or convert planting pearls. |
| Shop inventory | Recruits and mutations cost 2 shells each. Support costs 1 and lasts for the upcoming reef. Borrowed Tide grants a single use during that reef. The initial three cards include a mutation, a recruit and a support when all are eligible. Full rosters keep the four-species limit. |
| Shop services | Refresh costs 1 shell. Sold slots stay sold. A refresh must change the stock and leave something affordable. One repair per visit restores up to 2 health for 1 shell. |

### Saving and taking chances

Buying a recruit before Kelp puts its eligible mutations in the pool for the next evolution and shop. The roster slot stays filled even if the desired card never appears. Buying support with the remaining shell helps immediately. Saving that shell instead leaves 3 at the last stop, enough for a refresh and a 2-shell card. Skipping the first shop leaves 5, but passing up a particular recruit risks losing it.

Reopening a shop or reloading the page preserves offers, purchases, health repairs and the free refresh receipt. Shops reserve a support slot on the first visit, on a full final shelf and when a refresh leaves exactly one shell, subject to availability. The last map stop flags unspent shells only when the player has a legal purchase or service left.

**Older expeditions.** A missing shell balance preserves the pearl economy for the remainder of that expedition. A zero balance belongs to the new economy. Pearl shops retain one-wave boosts, 24 and 36 pearl Coral upgrades and the previous Kelp bounty (125 on combat version 2, 100 on version 1). Legacy visits keep their quoted prices through refreshes and reloads, including the planting reserve. Older recordings replay with their original shop currency.

When a free evolution or shop reserves a mutation slot, it draws an eligible species with equal probability, then draws one of that species’ eligible mutations. This keeps a species with one mutation in contention alongside species with several. Other open slots draw from individual cards. A shop refresh still favors unseen offers. Older combat rules retain the previous draw and the cards already on screen survive reloads.

Only restored turrets enter reserve. Restore a destroyed turret during the next preparation on the same reef. Pay half the cost to buy a replacement now, rounded up. Include any repeat upgrade fees that would apply at each level. It returns to reserve with the restoration price as its new resale basis. Older pearl expeditions have no repeat upgrade fees.

Poor placement can cost the entire defense. After rewards, an expedition ends in defeat if the player has no turrets left to field and cannot afford to plant or restore one. There is no emergency pearl grant.

See the [expedition controller](../src/expedition.ts), [offers](../src/offers.ts) and [controller tests](../tests/expedition.test.ts) for implementation details.

## Lineage and Essence

Each turret species and mutation has a permanent Lineage Entry. Enemies are excluded. Reaching a milestone advances the Lineage and awards Essence once for that entry.

| Milestone | First qualifying event | Essence |
| --- | --- | ---: |
| Discovered | See the species or mutation, including in a free selection, in the shop or after a refresh. Passing it up still counts. | 1 |
| Integrated | Recruit the species or acquire the mutation through a free evolution or purchase. The effect need never trigger. | 2 |
| Flourished | Win an expedition with the species on the roster or the mutation acquired. | 3 |

Arc Coral earns Discovered and Integrated when the first expedition starts. Opening the main menu alone earns nothing. Shop stock counts only once the player opens the shop. Temporary support and pearl offers have no Lineage entries.

For example, seeing Stowaway in the shop and passing it up earns 1 Essence. Seeing it again earns nothing. Buying it later earns 2 more. Winning with it earns the final 3, even if it never triggered.

All three milestones complete an entry. Completing every entry completes the Lineage. With nine species and fifteen mutations, the collection has 24 entries and 72 milestones. Each entry awards 6 Essence, for a finite total of **144 Essence**. Lineage progress and unspent Essence persist across expeditions, including defeats. Spending Essence leaves recorded milestones intact.

Older saves carry forward the current expedition, recorded discoveries, owned species and mutations, and the most recent saved result. The game can only credit milestones supported by those records. Previously passed offers that were never stored cannot be recovered.

### First expedition example

A player starts with a fresh Lineage, leaves both shops unopened and reaches Ember Atoll. By then they have reclaimed two reefs and chosen two free evolutions.

| Event | Essence gained | Total |
| --- | ---: | ---: |
| Start with Arc Coral, both Discovered and Integrated | 1 + 2 | 3 |
| Reclaim Temple, see three new offers and take one | 3 + 2 | 8 |
| Reclaim Kelp, see one to three new offers and take one | 1–3 + 2 | 11–13 |

Kelp can repeat up to two offers the player passed over at Temple. Seeing a repeat earns no additional Essence for Discovered, but choosing it still earns 2 Essence for Integrated. If all three offers are new, the player reaches Ember with 13 Essence.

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

Unlocking all five costs 72 Essence. Completing the expanded Lineage leaves 72 Essence after those purchases. Acquiring every current Catalyst completes the game. Players can continue exploring builds voluntarily. Selectable Catalysts remain a possible later experiment.

## Achievements

**Planned.** Achievements celebrate feats independently of Lineage. Seeing every enemy type or reclaiming a reef with a single turret could earn an achievement. Achievements grant no pearls, Essence, Lineage progress or gameplay advantages.
