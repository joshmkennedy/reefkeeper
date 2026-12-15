# Reefkeeper · State of play

> Historical three-reef build. See the [desktop roadmap](roadmap.md) for current priorities and the [expedition rules](expedition-rules.md) for the five-reef game.

**December 13, 2026 · Internal brief**

Playable baseline `093f610` · Design and art `fbd26ea`

**Start building.** We have a playable expedition and evidence that the shape of a reef can change a decision. The next question is whether a player can spot an opportunity, make a prediction about two organisms working together and enjoy testing it. A short replay of the same fight will teach us more about that than another roster discussion.

## What changed in the browser

- **One expedition connects three reefs.** Sunken Temple, Kelp Chasm and Ember Atoll span eight waves. Seed health, pearls and surviving turrets carry forward. The shop, two free evolutions, mid-wave resume and defeat are working. Lineage tracks 12 entries and awards Essence toward five permanent Catalysts. See the [play guide](../README.md#how-an-expedition-works).
- **A build can already change during a run.** Arc Coral, Tide Anemone and Spore Pod have nine mutations between them. Four temporary supports are available. Coral rewards consecutive hits on the same swimmer. Six [enemy families](enemy-attributes.md) have standard and large variants.
- **The maps now ask different questions.** Temple rewards covering successive courtyards. Kelp offers a return bend and a second hook. Ember splits almost immediately, with little room to recover after the merge. Kelp and Ember each draw from two authored alternatives per wave. Ember forecasts each rim separately.

In [eight controlled Ember simulations](research/reef-playtests.md), moving one Coral to the crab route won all eight, with 6–8 seed health left. The same defense on the opposite rim lost all eight. Another layout with a different recruitment order also won all eight. Placement matters in these cases. A risk remains that players learn one rule, “follow the crabs,” and stop experimenting.

## What remains on paper

| Area | Where it stands |
| --- | --- |
| [Six rooted recruits](turret-attributes.md) | [Animated studies](art/turrets/rooted/studio/README.md), growth art and proposed combat numbers exist. The [three pair tests](research/turret-paper-playtest.md) were calculated by hand. None of these six can be drafted or planted yet. |
| [Enemy behavior](enemies-and-waves.md) | Mantas still accelerate swimmers. Protective Canopy, the specialized abilities, general delay at crossings and wave generation by reef theme are pending. |
| [Expedition economy](expedition-rules.md) | Recruitment is limited to two free picks. The shop still opens during Temple. Preparation refunds the full resale basis. Paid recruitment, shops between reefs only and a small cost to reposition remain to be implemented. |
| [Pacing](expedition-rules.md#expedition-length-and-first-victory) | A 20–35 minute victory and an average first win on attempt 3–5 are targets. We need timed human runs. Mirror Shoals and Crown Trench are simulation layouts outside the playable route. |

## Recommended order

1. **Build one replayable fight with Sunwell Sponge and Reef Maw.** Use the real combat simulation in a desktop practice encounter separate from saved progress. Start with one Coral, 60 spare pearls, a wounded Jelly and a wounded Crab. Show the mark being spent and the jaws recovering. Let the player change a placement and retry immediately. Reverse the order, then raise the Jelly from 18 to 20 health. Include the equally affordable all-Coral defense. On paper it can win too, so the interesting question is why someone would choose the pair.
2. **Take the same choice onto Ember.** Hold the seed and budget fixed. Try the pair, then offer only one partner and allow a different purchase. Watch whether a different stretch of reef becomes valuable. Keep the build recipes in [internal notes](research/builds.md). If players cannot tell why the crab escaped, fix the combat cues first. If one layout always wins, vary the school before increasing health.
3. **Make promising builds reachable.** Two new recruits can first coexist on the last reef, and taking both costs both free evolutions. Test a paid recruit between reefs before expanding the pool. Record what players saw, picked and could afford to plant. Check that taking a mutation instead can still lead somewhere interesting.
4. **Then change one enemy interaction at a time.** Start with the manta canopy. Compare direct targeting with area damage on the same school, including the loss of the existing speed bonus. Time complete expeditions and record first victories before tuning the remaining reefs or Catalyst prices.

**Decision after the first playtest.** Ask what got through, what the player would move and whether they want another try. An unprompted second attempt with a deliberate change is the strongest reason to build the next pair. A win alone tells us little about that.
