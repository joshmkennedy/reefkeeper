# Reefkeeper game design

> These notes describe the original five-reef campaign and its simulation fixtures. See [How an expedition works](guide.md#how-an-expedition-works) for the current five-reef expedition, the current combat economy and the draft and shop rules.

The [brief](guide.md#original-brief-and-early-proposals) calls for beautiful underwater tower defense in a browser. Players can plant defenses freely across a large 3D arena, including on the route itself. The enemy mix, prices, rewards, and difficulty below are choices for the first playable. See the [simulation](../src/game.ts) and [map](../src/layout.ts) for the rules.

See [reef geography](geography.md) for current layout decisions and the next comparison on Ember.

## Five reefs to playtest

All five reefs are available from **Choose level**. They share the same starting budget, waves, combat rules and blessings so players can compare placements across layouts.

| Reef | Layout | What to try |
| --- | --- | --- |
| Sunken Temple | One channel through the original ruins | Compare a cluster at the entrance with defenses at several bends. |
| Kelp Chasm | A long series of switchbacks | Look for a ledge that covers two passes of the same current. |
| Ember Atoll | One entrance, two branches around the caldera and a common exit | Compare defending before the fork with covering both arms. |
| Mirror Shoals | Two gates feeding a shared channel | Compare early hits at each entrance with waiting at the junction. |
| Crown Trench | Three routes that meet only at the seed | See how much time you have to catch a leak from each direction. |

Swimmers take turns using the available routes, starting with the first route each wave. **Counters** shows how many swimmers will use each gate or fork. Press **M** to see the whole reef and **R** to return to the opening view.

## Where to plant

Trace the winding route from the gate to the seed. A defense inside a bend can hit the same swimmer on both sides of the curve. A defense near the seed can catch a leak. Plant directly on the lane to cover a long straight at the risk of losing the defense.

An orange ring marks a planting spot within 0.9 units of the route. Swimmers pass over each exposed defense and damage it once, even when slowed. Darts and eels deal 10 damage, jellies deal 12, puffers deal 14, mantas deal 16 and crabs deal 20. A defense starts with 100 HP. Each upgrade adds 35 to its current and maximum HP. At zero HP it disappears without a refund. Surviving defenses recover fully when you choose a blessing.

Leave at least 1.35 world units between the centers of two organisms. You can plant on grass, shells and small stones. Aim the center of the defense at the seabed between solid rock ledges. The gates, seed and water beyond the arena edge are also unavailable. A blocked drop shows the reason at the pointer and costs no pearls. Planting elsewhere is legal even when the defense cannot reach the route. Check the range before spending.

Start with **60 pearls** and **10 seed health**. Try an Arc Coral near the first uphill turn toward the center and a Tide Anemone on the next bend. Add a Spore Pod beside the anemone after the first clear so its blast catches swimmers while they are slowed.

## Organisms and targeting

| Organism | Pearls | Damage | Range | Time between attacks | Role |
| --- | ---: | ---: | ---: | ---: | --- |
| Arc Coral | 30 | 8 | 6.8 | 0.56 s | Lightning can jump twice, losing 30% damage with each jump. |
| Tide Anemone | 20 | 4 | 5.2 | 1.45 s | Pulses hit the entire area and reduce speed by 52%. Overlapping pulses refresh the slow. |
| Spore Pod | 35 | 23 | 8.1 | 1.4 s | A spore lands after 0.35 seconds, hitting all enemies within 3.8 units of the target’s original position. |

Each coral and pod has its own priority. **First** aims at the swimmer with the shortest distance left to swim to the seed, even across routes of different lengths. **Strong** aims at the swimmer with the most health remaining, favoring the leader on ties. **Last** aims at the swimmer with the longest distance left. Only swimmers in reach compete for the initial hit. The anemone already pulses across the entire group.

Try assigning one coral to Strong when crabs arrive. Leave a second coral on First to intercept darts passing the crabs. Targeting changes are free, including during combat.

## Enemy counters

The first wave teaches overlapping ranges. A Tide Anemone holds darts in an Arc Coral’s range. The second wave mixes groups of jellies with slow puffers so players can compare blasts with lightning. Both sizes of each species share a weakness.

| Defense | Strong against | Effect |
| --- | --- | --- |
| Tide Anemone | Darts and eels | The 52% slow lasts 20% longer, or 1.2 seconds at level one. |
| Arc Coral | Crabs and puffers | +20% damage. Each jump checks its own target. |
| Spore Pod | Jellies and mantas | +20% damage to each one caught in the blast. |

Puffers take 40% less damage from blasts and pulses while cruising or inflating. During a dash or a manta boost, blue chevrons mark swimmers taking 40% extra area damage instead. This replaces the usual area bonus or resistance. Each blast checks the swimmer’s state when it lands. Lightning and slow duration are unaffected by speed boosts.

## Spending and rewards

Each kill earns one pearl immediately. Each of the first four clears pays 20 pearls. Upgrades cost 80% and then 120% of the planting price. The second and third levels deal 1.85 and 3.2 times base damage. Each upgrade adds 0.65 range. Selling between waves returns the full investment, so players can try another location. Selling during combat returns 70%, rounded to the nearest pearl.

Each of the first four clears offers three blessings. Choose one to continue. The offers follow a fixed schedule so players can replay the same encounter and change one decision. Damage, attack speed and range bonuses affect current and future plants for the rest of the run. A pearl payment or healing with a smaller payment can fund an immediate rescue.

## Five waves

Large swimmers have pale markings and arrive at the rear of selected packs. They have more health and move more slowly. Both sizes deal the same damage. Select the enemy count under the wave number for the exact counts and stats in that wave. The totals below include both sizes.

| Wave | Darts | Jellies | Crabs | Puffers | Eels | Mantas | Decision to test |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | 10 | 0 | 0 | 0 | 0 | 0 | Can a fast swimmer stay in range long enough for a second hit? |
| 2 | 0 | 12 | 0 | 5 | 0 | 0 | Can a slow hold a puffer in range during its dash? |
| 3 | 0 | 7 | 4 | 0 | 6 | 0 | Is a position on the route worth losing shots to eels? |
| 4 | 8 | 9 | 0 | 0 | 7 | 3 | Can the reef isolate mantas before they speed up the group? |
| 5 | 6 | 8 | 4 | 6 | 7 | 2 | Can one build handle all six species? |

- **Puffers** inflate on their first surviving hit. They move at 45% speed for 0.55 seconds, then at 180% speed for 1.2 seconds. A Tide Anemone can slow them during both stages.
- **Eels** stun a defense for 1.6 seconds when they cross it. The defense resumes firing automatically. A second eel refreshes the stun. Planting beside the route avoids the hit.
- **Mantas** speed up other species within 4.5 units by 30%. Overlapping boosts count once. Blue chevrons mark a speed boost or dash.

Crabs and mantas cost two seed health on arrival. Other swimmers cost one. Survive the last wave with any seed health left to win. A fresh run resets the reef, bonuses, health and spending.

## Simulation evidence and open decisions

The [automated tests](../tests/game.test.ts) use the actual route. Coordinates below are world-space pairs in X, Z order.

- Two corals at (−4, −1) and (8, 0) win with alternating upgrades and the first blessing at each clear. Moving them to (−20, −8) and (−19, −7) with the same purchases loses. Keeping the original locations and skipping upgrades also loses.
- A coral at (−4, −1) and an anemone at (8, 0) win at full health with the first blessing each time. Plant a pod at (4, 5) after wave one, then upgrade the coral, pod and coral in that order after the next three waves.
- A controlled three-dart encounter confirms that switching priorities changes the destination of a shot.

These checks establish strategic differences in the simulation. Human difficulty and enjoyment still need playtesting. Watch whether a new player can identify the entry and seed, judge coverage, spot a slow or a chain hit, and explain a leak. Check that swimmers remain visible above plants on the lane at close and distant camera settings.

If one location dominates, test a different wave mix. If runs feel too predictable, try shuffling blessing offers while keeping a recovery option. Consider an active ability only if players spend long stretches waiting with no meaningful decision.
