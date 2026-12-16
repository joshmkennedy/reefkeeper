# What a mutation buys

Internal balance decision · Combat 20 · December 16, 2026

**A species’ first mutation saves 6 pearls on each future upgrade of that species.** The discount follows the roster across reefs. A paired card can cover two species. Taking a second card for one of them still grants its abilities, but the price stays put. A card can earn its place by changing what the player can afford before the next wave.

For example, Giant Bloom takes a fully upgraded Spore Pod from 105 pearls to 93, including planting. Pressure Bloom does the same and takes a Tide Anemone from 60 to 48 if neither has a mutation yet. Fully upgrading both now leaves 24 extra pearls, enough for a Coral upgrade or another Anemone. If the Anemone already qualifies, the choice comes down to the two cards’ abilities.

The [rules](../expedition-rules.md#planting-and-upgrades) preserve the repeat fee, colony discounts and sale basis. No changes to base stats, geography, schools, income, healing, shops’ shell prices or draw odds. Players with an existing save keep their prices. The shop and draft list only newly discounted species. The inspector shows the combined discount.

## Why this approach

- [Emberward’s 1.0 notes](https://steamdb.info/patchnotes/25477416/) describe a rune that cuts upgrade costs for a matching color. We tested matching by species because each reef makes the player buy a new defense.
- [Rogue Tower](https://store.steampowered.com/app/1843760/rogue_tower?l=english) combines cash upgrades with random cards and asks players to decide whether to reserve a strong site for a future unlock. Keep site selection valuable. A discount still requires using the relevant species and choosing where to invest.
- [Supergiant’s Hades notes](https://www.supergiantgames.com/blog/hades-the-nighty-night-update-patch-notes/) separate rewards for keeping money between regions from the ability to reroll offers. Reefkeeper already lets players carry pearls. Paying interest would also reward saving with no commitment to a build.

## What changed in actual drafts

Screen only for offers. Earn a recruit at Temple, pay for the other at Kelp and reach a real Kelp evolution offering both cards. Split that save into two Ember defenses. Both inherit the same health, pearls, roster, enemies and available blessings. The player script buys before waves 1 and 5, reserves 13% of the budget and rotates compact and spread placements with mixed and even upgrading. Purchases can change as prices change. No Catalysts.

Of 72 pilot starts, 66 reached the draft. Of 90 fresh starts, 86 reached it. Count each surviving draft twice when comparing the same card across versions, once when comparing the two cards. These are deliberately constrained Ember defenses, not estimates of player win rates or the chance of seeing a card.

| Ember clears | Pilot, 66 drafts | Fresh, 86 drafts |
| --- | ---: | ---: |
| Remove the card after the draft, control | 18 | 19 |
| Paired card, old → new | 19 → 25 | 19 → 32 |
| Single card, old → new | 18 → 23 | 22 → 31 |
| Only the paired card wins, old → new | 1 → 5 | 2 → 4 |
| Only the single card wins, old → new | 0 → 3 | 5 → 3 |

**Same card, different price.** Clears rose from 78 to 111 in 304 comparisons. All 33 changes were recoveries. In the fresh sample, repricing the original opening without moving a turret saved a median 18 pearls with the paired card and 6 with the single. The actual buyer changed 78 of 86 paired openings. That includes changes to level as well as position and plant count.

**Same price rules, different card.** The winning card mattered in 8 of 66 pilot drafts and 7 of 86 fresh drafts. That second count was also 7 under the previous rules. Owning a relevant mutation matters more under pressure. Evidence for better discrimination between cards is mixed.

| Fresh draft | Drafts | Paired clears, old → new | Single clears, old → new |
| --- | ---: | ---: | ---: |
| Pressure Bloom / Giant Bloom | 9 | 5 → 5 | 5 → 5 |
| Pearl Guide / Rising Crest | 10 | 0 → 2 | 2 → 5 |
| Brittle Shell / Giant Bite | 10 | 2 → 5 | 1 → 2 |
| Reef Perfume / Mirror Fan | 8 | 0 → 0 | 0 → 0 |
| Shell Rhythm / Overdrive | 10 | 5 → 5 | 5 → 5 |
| Refraction / Prism Strike | 9 | 0 → 4 | 0 → 3 |
| Riptide / Deep Hold | 10 | 5 → 5 | 5 → 5 |
| Afterbeat / Counterpoint | 10 | 2 → 6 | 4 → 6 |
| Wide Wake / Undertow | 10 | 0 → 0 | 0 → 0 |

Replay seed 2533090654 with Glass Urchin, Sunwell Sponge and Reef Maw, compact sites and mixed upgrades. Both picks used to lose. Brittle Shell now survives with 1 seed health and 76 triggers. Giant Bite loses on wave 9 with 52 triggers. This case is in the automated tests.

## How much came from the abilities?

After a legal pick, freeze the per-species upgrade discounts, remove the card and play the same schedule. Do this for each card, including the two identical no-card controls under the old prices. These nine matchups exclude the two cards with their own colony-wide price effect.

| Ember clears across both picks | Abilities muted | Abilities active | Clears gained / lost by enabling abilities |
| --- | ---: | ---: | ---: |
| Old prices | 74/304 | 78/304 | 6 / 2 |
| New prices | 98/304 | 111/304 | 13 / 0 |

The price change did most of the work. At the new prices, 13 defenses needed the ability to win. Two were in the pilot and eleven in the fresh sample. Rising Crest, Brittle Shell, Giant Bite, Refraction and Counterpoint account for those 13. The script can spend its savings on more useful positions or upgrades, so these figures include changes in buying and placement. They do not isolate damage per hit.

## Does the card overcome geography?

In the original alternating layouts, Coral rosters held at 36/100 clears. Drum rose from 34 to 53 of 108, Urchin from 8 to 22 of 96. Each starter had its own set of partners and cards, so these figures cannot rank starters.

To remove draw differences, replay each of the 304 picks with the opposite placement policy at the new prices. All opening spends matched across placements. Both policies choose from the same sites and respect Solitude where feasible. Compact favors the first turret’s neighborhood. Spread gives less weight to path segments other turrets already cover. This can separate an ability from its partner.

| Same Ember choices | Compact | Spread |
| --- | ---: | ---: |
| Clears | 216/304 | 10/304 |
| Wins unique to this placement | 206 | 0 |
| Drafts where only the paired card wins | 11/152 | 5/152 |
| Drafts where only the single card wins | 9/152 | 1/152 |

The placement decision still outweighs the draft. On compact sites, both cards cleared every Pressure Bloom, Shell Rhythm and Riptide comparison. The two Orchid rosters never cleared under either policy. This describes two scripts on Ember with a long wait between purchases. It says little about an experienced player deliberately spreading **groups** of partners.

## Alternatives we tried and rejected

- **8 off only for pairs** and **extra conditional damage for pairs** each produced 25 paired clears in the pilot. Each gave seven cases where only the pair won and zero where only the single won. The damage experiment added 25% against slowed or poisoned prey, 50% against marked prey or 60% against held prey depending on the card. Combining that damage with 6 off only for pairs produced a 12–0 split in the fresh sample. The selected rule gave a 4–3 split.
- **Charge more for upgrading unmutated recruits to level 3.** An extra 12 with a 6 discount for matched final upgrades, and an extra 8 with discounts of 4 then 6 for matched upgrades, each cleared 20 of 36 pilot expeditions. The selected discount alone also cleared 20, up from 18. Keep the simpler price and avoid penalizing a run for missing an offer.
- **Increase damage on top of the selected rule.** Extra damage against marked prey for Brittle Shell and Refraction and poisoned prey for Afterbeat added only one fresh paired clear. Keep those abilities unchanged.

## Whole expeditions

The adaptive script played all five reefs or stopped at defeat. On the same 48 new seeds, 16 per starter, it filled missing area and control roles and then preferred a paired card. A second policy chose randomly among relevant recruits and mutations. Neither received Catalysts.

| Policy | Previous | Combat 20 |
| --- | ---: | ---: |
| Fill missing roles, then prefer pairs | 34/48 | 35/48 |
| Random relevant draft | 26/48 | 27/48 |

The gap held at eight wins. Both scripts gained one clear. The role-based script won all 16 Drum starts in both versions. All 35 runs reaching Mirror under the new rules cleared Crown. This sample leaves little room to distinguish strong late builds. It also mixes recruit selection with mutation selection.

In the [regression matrix](balance-matrix.md), 32 of 100 scenarios changed. Only the compact Stormcoil expedition flipped, from a wave 7 Crown loss to a win with 7 health. Its first difference was spending 134 instead of 140 on Kelp. All 1,071 short controls and 70 encounter definitions matched. Every mutation that triggered somewhere in an individual scenario before the change still triggered somewhere in that scenario.

## Balance plan

1. **Use Combat 20 for new playtests.** Keep the 6-pearl amount and the existing 2-shell mutation price. Preserve the possibility that a good build never sees its ideal partner. In a human playthrough, check the first contested choice and what the player buys with the difference. A large ending balance alone cannot answer that.
2. **Keep partners together on separate bends.** Start with the existing paired placement policy and compare against the same 304 compact and spread picks. A paired card recorded no signature trigger in 48 of 86 fresh defenses, down from 53. Some still help through colony bonuses. For the two winless Orchid matchups, inspect pull timing, follow-up hits and trigger recording first. Fix missed eligible triggers. Leave a pair weak if it requires better positioning. Avoid adding blanket damage to guarantee every pair clears.
3. **Protect opposing choices.** Keep the one-health Brittle Shell clear and the three fresh wins unique to Rising Crest as examples where different decisions matter. Recheck both directions of the pick on new draws after each ability change. If all decisive choices go one way again, reject the change unless there is a specific matchup reason.
4. **Check late-game surplus separately.** Before changing income, compare the same earned Mirror and Crown entries with and without the last purchased upgrade. Track leaks, final health and unspent pearls on both. Start with Drum because it already won all 16 role-based runs before the discount. Keep the current kill, wave and reef payouts while that evidence is missing.

## Reproduce

Run from the repository root with Node 24. The first two groups recreate the two sets of nine matchups. The optional mute control holds upgrade prices fixed on the forked Ember game only. Join by card pair and seed. Keep failed approaches separate from drafts.

```sh
out=$(mktemp -d)
for version in 19 20; do
  for mode in active mute; do
    flag=''
    if [ "$mode" = mute ]; then
      flag=--mute
    fi
    node tools/agent/studies/mutationChoice.ts --group pilot --count 8 --version "$version" $flag > "$out/pilot-$version-$mode.jsonl"
    node tools/agent/studies/mutationChoice.ts --group check1 --count 10 --version "$version" $flag > "$out/check1-$version-$mode.jsonl"
  done
done
```

Each line identifies the seed and the card matchup. A surviving line includes both results in paired then single order. Add `--swap` to each active version 20 command to reverse placement on the same draws. Use the same repository revision for both prices. The full expedition check uses the current game version. Run it on the previous revision `6b102ea` to compare with Combat 19. For the smaller pilot use group `mutationImpactA` and count 12.

```sh
out=$(mktemp -d)
for control in role-draft random-draft; do
  node tools/agent/climb/run.ts --group mutationImpactB --count 16 --jobs 2 --style adaptive --split --control "$control" --out "$out/$control.jsonl"
done
```
