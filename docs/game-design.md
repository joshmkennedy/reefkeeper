# Reefkeeper game design

The [brief](../README.md) calls for beautiful underwater tower defense in a browser. Players can plant defenses freely across a large 3D arena, including on the route itself. The enemy mix, prices, rewards, and difficulty below are choices for the first playable. See the [simulation](../src/game.ts) and [map](../src/layout.ts) for the rules.

## Where to plant

Trace the winding route from the gate to the seed. A defense inside a bend can hit the same swimmer on both sides of the curve. A defense near the seed can catch a leak. Plant directly on the lane to cover a long straight. Swimmers pass over the plants and keep following the route.

Leave at least 1.35 world units between the centers of two organisms. The gate, seed, rock outcrops and water beyond the arena edge are unavailable. Planting elsewhere is legal even when the defense cannot reach the route. Check the range before spending.

Start with **60 pearls** and **10 seed health**. Try an Arc Coral near the first uphill turn toward the center and a Tide Anemone on the next bend. Add a Spore Pod beside the anemone after the first clear so its blast catches swimmers while they are slowed.

## Organisms and targeting

| Organism | Pearls | Damage | Range | Time between attacks | Role |
| --- | ---: | ---: | ---: | ---: | --- |
| Arc Coral | 30 | 8 | 6.8 | 0.56 s | Lightning can jump twice, losing 30% damage with each jump. |
| Tide Anemone | 20 | 4 | 5.2 | 1.45 s | Pulses hit the entire area and reduce speed by 52%. Overlapping pulses refresh the slow. |
| Spore Pod | 35 | 23 | 8.1 | 1.4 s | A spore lands after 0.35 seconds, hitting all enemies within 3.8 units of the target’s original position. |

Each coral and pod has its own priority. **First** aims at the swimmer furthest along the route. **Strong** aims at the swimmer with the most health remaining, favoring the leader on ties. **Last** aims at the rear of the group. Only swimmers in reach compete for the initial hit. The anemone already pulses across the entire group.

Try assigning one coral to Strong when crabs arrive. Leave a second coral on First to intercept darts passing the crabs. Targeting changes are free, including during combat.

## Spending and rewards

Each kill earns one pearl immediately. Each of the first four clears pays 20 pearls. Upgrades cost 80% and then 120% of the planting price. The second and third levels deal 1.85 and 3.2 times base damage. Each upgrade adds 0.65 range. Selling between waves returns the full investment, so players can try another location. Selling during combat returns 70%, rounded to the nearest pearl.

Each of the first four clears offers three blessings. Choose one to continue. The offers follow a fixed schedule so players can replay the same encounter and change one decision. Damage, attack speed and range bonuses affect current and future plants for the rest of the run. A pearl payment or healing with a smaller payment can fund an immediate rescue.

## Five waves

| Wave | Darts | Jellies | Crabs | Decision to test |
| --- | ---: | ---: | ---: | --- |
| 1 | 10 | 0 | 0 | Can a fast swimmer stay in range long enough for a second hit? |
| 2 | 5 | 12 | 0 | Can a tightly packed group be hit all at once? |
| 3 | 6 | 7 | 4 | Can the reef focus on a slow, high-health crab while darts race past? |
| 4 | 15 | 9 | 3 | Does the reef need more coverage near the seed? |
| 5 | 15 | 10 | 8 | Can the build handle two crab groups with faster enemies between and behind them? |

Crabs cost two health on arrival. Other swimmers cost one. Survive the last wave with any seed health left to win. A fresh run resets the reef, bonuses, health and spending.

## Simulation evidence and open decisions

The [automated tests](../tests/game.test.ts) use the actual route. Coordinates below are world-space pairs in X, Z order.

- Two corals at (−4, −1) and (8, 0) win with alternating upgrades and the first blessing at each clear. Moving them to (−20, −8) and (−19, −7) with the same purchases loses. Keeping the original locations and skipping upgrades also loses.
- A coral at (−4, −1) and an anemone at (8, 0) win at full health with the first blessing each time. Plant a pod at (4, 5) after wave one, then upgrade the coral, pod and coral in that order after the next three waves.
- A controlled three-dart encounter confirms that switching priorities changes the destination of a shot.

These checks establish strategic differences in the simulation. Human difficulty and enjoyment still need playtesting. Watch whether a new player can identify the entry and seed, judge coverage, spot a slow or a chain hit, and explain a leak. Check that swimmers remain visible above plants on the lane at close and distant camera settings.

If one location dominates, test a different wave mix. If runs feel too predictable, try shuffling blessing offers while keeping a recovery option. Consider an active ability only if players spend long stretches waiting with no meaningful decision.
