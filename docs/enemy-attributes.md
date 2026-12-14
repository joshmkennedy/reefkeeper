# Reefkeeper · Enemy attributes

[Turret attributes](turret-attributes.md) · [Growth stage vocabulary](../CONTEXT.md#growth-stages) · [Expedition rules](expedition-rules.md) · [Planned enemy abilities and waves](enemies-and-waves.md)

**Current game reference · December 13, 2026.** A swimmer’s family determines its behavior. Its reef determines its name and appearance. Its variant and encounter determine its health. The tactical examples at the end are ideas for the six proposed turret species.

## What reaches the seed

Read each pair as **standard / large**. Speeds are reef units per second before effects. Multiply base health by the wave’s multiplier below and round to the nearest whole point, with halves rounded up.

| Family | Base HP | Speed | Seed damage | Turret damage per crossing | Behavior |
| --- | ---: | ---: | ---: | ---: | --- |
| Dart | 18 / 24 | 5.6 / 4.5 | 1 | 10 | Fastest unassisted swimmer. Can outrun a delayed hit. |
| Crab | 88 / 112 | 2.8 / 2.2 | 2 | 20 | Highest health and crossing damage. No separate armor value. |
| Jelly | 29 / 38 | 3.9 / 3.1 | 1 | 12 | Often arrives in close groups. Its threat comes from spacing and numbers. |
| Puffer | 32 / 42 | 2.6 / 2.1 | 1 | 14 | Resists area damage at ordinary speed. Inflates and surges after its first surviving hit. |
| Eel | 23 / 31 | 5 / 4 | 1 | 10 | A crossing also disables the turret for 1.6 s. |
| Manta | 65 / 87 | 3.4 / 2.7 | 2 | 16 | Accelerates other families by 30% within a radius of 4.5. |

Enemies have no repeating ranged attack or attack interval. A swimmer damages the seed once on arrival and leaves play. A crossing within **0.9 units** of a turret hits it once per swimmer, even during a long slow. One swimmer can hit several different turrets. Five Crab crossings destroy a full-health stage 1 turret. Surviving expedition turrets heal to full between waves. Every defeated swimmer pays 1 pearl regardless of size.

## Growth stages

These are the 30 defined forms. Each column shows the form a family uses **if it appears** on that reef. For example, the game has a Reef Crab model even though the opening expedition schools contain no crabs. Mirror Shoals and Crown Trench are simulation layouts outside the current playable expedition.

| Family | 1 · Sunken Temple | 2 · Kelp Chasm | 3 · Ember Atoll | 4 · Mirror Shoals | 5 · Crown Trench |
| --- | --- | --- | --- | --- | --- |
| Dart | Reef Dart | Needlefin | Rakejaw | Cindermaw | Veilfang |
| Crab | Reef Crab | Sunclaw | Bell Thief | Thornback | Caldera King |
| Jelly | Moon Jelly | Sun Nettle | Ember Crown | Glass Widow | The Watcher |
| Puffer | Reef Puffer | Tiger Burr | Blastcap | Shardback | Blight Maw |
| Eel | Reef Eel | Ribbon Eel | Emberjaw | Bone Eel | Stormcoil |
| Manta | Reef Manta | Moonveil | Basilisk Ray | Omenwing | Night Choir |

A standard Sunclaw and a large Sunclaw share stage 2. Both deal 2 seed damage. At Kelp’s second wave, the standard one has **273 HP** and moves at **2.8**. The large one has **347 HP** and moves at **2.2**. Changing the reef form alone grants no new ability.

## Wave health and variation

These values cover new expeditions on the current charts. The game selects one authored school per wave. Kelp and Ember each have two possible schools per wave, chosen from the expedition seed. The alternatives share the same health multiplier and total headcount. Pack composition, order, spacing or route can change. Reloading preserves the selection. Older saves can retain a previous schedule.

| Reef | Wave 1 | Wave 2 | Wave 3 |
| --- | --- | --- | --- |
| Sunken Temple | 10 swimmers · 1.25× base HP | 17 swimmers · 1.9× base HP | — |
| Kelp Chasm | 17 swimmers · 1.9× base HP | 17 swimmers · 3.1× base HP | 27 swimmers · 4.7× base HP |
| Ember Atoll | 21 swimmers · 3.9× base HP | 31 swimmers · 5.4× base HP | 37 swimmers · 6.5× base HP |

**Temple opener.** Eight standard Darts have 23 HP each. Two large Darts have 30 HP each. A stage 1 Coral’s uninterrupted 8 + 8 + 12 sequence can drop a fresh standard Dart on hit three. The large one survives with 2 HP unless another attack has softened it.

**Ember opener.** One school sends five Crabs north while two Mantas and eight Eels take the south rim, followed by six Jellies north. The other sends six Eels north, six Crabs south, five Puffers north and four Darts south. A defense that spends heavily against a single rim can put its strongest attacks on the wrong side.

## Damage and speed

| Effect | Current behavior |
| --- | --- |
| Tide slow | Movement ×0.48. Darts and Eels take 20% longer slows. A stage 1 pulse slows them for 1.2 s instead of 1 s. Slow intensity does not stack. |
| Puffer inflation | The first damaging hit that leaves the Puffer alive starts 0.55 s at ×0.45 speed, then 1.2 s at ×1.8. A standard Puffer goes from 2.6 to 1.17 to 4.68 units/s, then back to 2.6. |
| Manta current | Non-Mantas within 4.5 units move at ×1.3. Multiple Mantas grant the bonus once. A Manta cannot boost itself or another Manta. |
| Simultaneous movement effects | Multiply the active speed factors. A standard Dart in a Manta current moves at 7.28 units/s. If slowed too, it moves at about 3.49 units/s. It still counts as boosted for damage. |
| Eel disruption | Each new Eel crossing deals its impact and sets the turret’s disable timer to 1.6 s from contact. A second Eel can refresh the timer. Already launched Pod shots still land. |

Check the target’s state at each impact. Current area attacks are Tide pulses, Pod blasts and Pod bud bursts. Arc Coral’s primary and chain jumps use Coral’s matchup rules.

| Target at impact | Arc Coral | Tide Anemone | Spore Pod |
| --- | ---: | ---: | ---: |
| Dart or Eel | 1× | 1× damage, 1.2× slow duration | 1× |
| Crab | 1.2× | 1× | 1× |
| Jelly or Manta | 1× | 1× | 1.2× |
| Puffer outside a speed boost, including ordinary inflation | 1.2× | 0.6× | 0.6× |
| Any swimmer in a Manta current or Puffer sprint | Keep family multiplier | 1.4× damage, keep slow rule | 1.4× |

The last row replaces other area multipliers. For example, a stage 1 Pod hits an ordinary Puffer for **13.8**. The same blast during its sprint hits for **32.2**. A boosted Jelly also takes 32.2. Its usual Pod vulnerability does not multiply the boost again.

## Matchups to try with the proposed recruits

These are hypotheses for [the six turret designs](turret-attributes.md). They assume the proposed rules and have no measured results.

| Threat | Placement to try | What could go wrong |
| --- | --- | --- |
| Dart | Sweep with Venom Veil early, then turn the leader back with Mirage Orchid. | A fresh dose needs 3 s after application. A late sweep leaves several ticks unused. |
| Crab | Mark with Sunwell just beyond Coral’s reach. Catch it in Reef Maw. | A stage 1 marked bite deals 61.2. Even a standard Sunclaw at 273 HP needs earlier damage. |
| Jelly | Fire Snapreed upstream along a tight school. | The crest stops after five contacts. A second bend may need its own defense. |
| Puffer | Trigger inflation with Coral. Aim to meet the sprint with Snapreed farther along. | A shot arriving during inflation gets the resistance unless a Manta is boosting the Puffer. |
| Eel | Keep Reef Maw more than 0.9 units off the lane but within its 2-unit reach. | A nearby second lane can still expose the jaws to disruption. |
| Manta | Feed Cradle Clam on the escort’s deaths and hold a surviving Manta under downstream Coral fire. | Holding the Manta can also keep its speed field over incoming escorts. |

### Sources

The [combat rules](../src/game.ts) define movement, contact and damage. [Enemy progression](../src/enemies/progression.ts) names the forms. [Encounter definitions](../src/encounters.ts) and the [expedition controller](../src/expedition.ts) determine wave selection. The [project overview](../README.md) distinguishes the playable reefs from simulation layouts. Worked examples here are arithmetic from those values.
