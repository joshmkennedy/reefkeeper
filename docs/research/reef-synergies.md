# When the same bend wants a different build

**Internal playtest notes · December 13, 2026.** Companion to [designing for builds](builds.md) and the [geography decisions](../geography.md). Keep placements and combinations here for designers. These measurements use the original layouts before the redesign. See [reef playtests](reef-playtests.md) for the new layouts, fork and enemy mixes.

## Kelp Chasm already has one strong example

Leave two Arc Corals at the gate. Spend the first free evolution on either Spore Pod or Tide Anemone. Compare two places to plant that new recruit. Does a second fight at the switchback help?

| Recruit | Where planted | Health after waves 1 / 2 / 3 | Wave 2 | Wave 3 |
| --- | --- | --- | ---: | ---: |
| Spore Pod | Gate | 10 / 10 / 4 | 20.42 s | 70.55 s |
| Spore Pod | Switchback | 10 / 10 / 10 | 28.72 s | 41.27 s |
| Tide Anemone | Gate | 10 / 10 / 3 | 25.52 s | 78.75 s |
| Tide Anemone | Switchback | 10 / 6 / 0 | 61.08 s | Defeat at 57.57 s |

The gate Pod looks better through wave two if you care about time. On wave three, the bend saves six health and nearly half a minute. Moving the Anemone the same way costs the run. That reversal held at five nearby sites too. There is room to discover the bend without hitting an exact coordinate.

A likely explanation is that the level II Pod can reach the path twice, roughly 22.5–35 and 75.7–91 units from the gate. It can finish a school on its own. The isolated Anemone slows swimmers that the entrance Corals have already stopped shooting. I tested that explanation by moving one Coral.

### The follow-up changes the lesson

Repeat the four runs with the second Coral at (−7, −7) from the start of Kelp. Leave the first Coral at the gate. Use the same purchases as before.

| Recruit | Recruit at gate, second Coral at bend | Both at bend |
| --- | ---: | ---: |
| Spore Pod | 6 health | 10 health |
| Tide Anemone | 10 health | 10 health |

The Anemone at the bend went from defeat to full health when the second Coral joined it. In wave three that Coral landed 54 of 71 primary strikes on slowed swimmers. Leaving the Anemone at the gate also finished at full health. In that case the distant Coral landed 0 of 40 primary strikes on slowed swimmers. The slow helped at the other end of the route.

**The apparent mistake was leaving the Anemone alone.** Two very different arrangements can work. This also makes the switchback Coral a strong general solution in this sample. Before crediting the layout with broad replayability, see whether players discover both arrangements and whether another school changes their preference. The strike counts describe the interactions. They cannot isolate the effect of the slow from the effect of moving a damage dealer.

### Reproduce the comparison

Use the [expedition controller](../../src/expedition.ts), [encounters](../../src/encounters.ts) and [garden clearance](../../src/garden.ts). Coordinates are (x, z). Record simulation seconds and health before between-reef recovery. Compare placements **within each roster**. Spending differs between species.

1. Seed 80, no Catalysts, no shop, First targeting, no combat orders. Plant Corals at (−4, −1) and (8, 0) on Temple. Upgrade the first between waves. Recruit the indicated species.
2. Redeploy the Corals at (−23, −20) and (−23, −22). Plant the recruit at (−23, −18) for the gate or (−8, −5) for the switchback. Leave it there for all three waves.
3. Upgrade the first Coral to III before wave one, the recruit to II before wave two and the second Coral to II before wave three. In the Anemone runs also take it to III before wave three.
4. Repeat the switchback runs at (−7, −5), (−9, −5), (−8, −6), (−8, −7) and (−9, −3). All six bend sites passed rock and route checks. Each Pod finished at 10. Every isolated Anemone lost.

The [workbook’s Kelp comparison](geography-workbook.md#test-setup) moves a fourth plant before wave three. This experiment changes the third plant’s starting site. The two results answer different questions.

### Always try a third site

Two mutations seemed to favor different banks until a third bank outperformed both. In a sample of 501 legal off-route integer placements with both runs starting wave two at full health, these were three of the results.

| Second Coral on Kelp | Long Arc, end of wave two | Patient Hunter, end of wave two |
| --- | ---: | ---: |
| (−15, −8) | 3 | 1 |
| (−11, 4) | 1 | 5 |
| (−7, −5) | 8 | 8 |

Use the same Temple opening, seeds 2 and 6 respectively to draw the mutations, fixed encounters, no shop, both Corals at II by Kelp wave one, the first at (−23, −20). Spend nothing else. Sample x from −27 through −3 and z from −24 through 12. This deliberately sparse defense tests placement sensitivity. The apparent preference between the first two banks is weak evidence of build variety.

## Opportunities to try with existing combat

The distances and timings below are simulation observations or measurements of the current paths. Each row proposes a player decision. Find out whether it matters in a full run. A reachable target may never be there at the right time.

| Water to watch | What a player might try | What to check |
| --- | --- | --- |
| Temple’s first U | Plant a Coral at (−9, 0) to touch two passes, or (−9, 3) for one continuous stretch. Try charging on one primary. | With a second Coral at (8, 0) and the first upgraded after wave one, the continuous site produced 14 charged primaries across the pair versus 7. Both ended at 10 health. More charges alone did not clear faster. |
| Kelp’s returning lane | At (17, 11) a level I Coral reaches about 5.8 units of path. Level II reaches about 26.6. The Pod already reaches 28.9 at I. | Would someone upgrade to reach the return lane rather than buy a second plant? An Anemone at I misses it entirely. |
| Kelp’s two busy bends | Let the first Coral charge on the lead pack. Spend Storm Relay sparks at the second Coral farther along. | The second planted Coral needs a direct hit within six seconds. In an isolated wave-two trial the entrance, switchback and late bend spent 4, 7 and 0 sparks respectively. The switchback also held at full health without Relay. |
| Kelp’s long inside bank | Overlap an Anemone with the final part of a Coral’s continuous firing stretch. Let Conductive Tide catch the third strike. | Count charged hits on slowed primaries. Strong can change targets as health changes. A second pass cannot restore a broken sequence. |
| Kelp wave one | Hit a puffer early to start inflation. Put a Pod far enough downstream for the delayed blast to catch the dash. | One entrance Coral hit at distance 5.55. The observed dash ran from about 6.21 to 11.83. Area damage goes from 60% to 140% during the dash. Waiting too long loses the opening. |
| Kelp wave two | Let the eels overtake the slow crabs. Compare a Pod near the catch with a Coral that thins the crabs before it. | Without interference, an eel passed crabs near distances 20.1 and 32.2. A slow can move both meetings. Watch the actual impact position. |
| Kelp wave three | Let the manta escort speed up the school for an area hit, or intercept it before the jellies arrive. | Unopposed, one of six standard jellies was boosted when crossing distance 6 and all six at 25, measured at their individual crossings. Faster survivors are dangerous. |
| Kelp’s long gap | Land Stowaway early and burst it where a carrier catches fresh company. Compare a Coral just after the Pod with one much farther away. | A trial carried buds for about 20 and 24 seconds into blasts with just one living target each. Distance adds no power. Chain jumps cannot burst the bud. |
| Ember’s fork | Try Long Arc on one lip while the branches are still close. A player pursuing charges might choose one rim instead. | Five route units down each side, the gap is about 5.89. Ordinary jumps reach 5.2 and Long Arc reaches 6.2. Initial reach is unchanged. Alternating spawns can leave the other lip empty. |
| Ember’s shorter rim | Slow only the south school at (19, 10) to bring the rims together for a Pod, or stagger them to spare a busy Coral. | A base Anemone reaches only the southern rim there. The rims differ by about 4.5 units. Actual arrivals depend on departure gaps, species and targets. |
| Ember’s reunion | Compare Giant Bloom around a large arrival with Pressure Bloom where the Anemone catches more swimmers. | About 4.2 units before reunion, opposite points are 3.76 apart. A normal blast reaches 3.8 and a large-target blast reaches 4.8. Swimmers move during the 0.35 s flight. Strong selects highest remaining health, regardless of size. |
| Ember’s outlet | Keep the Anemone at the reunion and prepare Borrowed Tide upstream for just one pulse. | The first eligible arrival when ready spends the pulse. Check whether losing the local pulse costs more than the remote delay saved. |

## If geometry alone runs out of ideas

These are untested alternatives. Try one at a time only after the [earlier fork comparison](../geography.md). Keep the cause visible in the water. Movement changes should confer combat modifiers only if explicitly designed and communicated.

| Place | What the water does | Two plans worth comparing |
| --- | --- | --- |
| Temple column | Sand drifts slowly in the lee. Swimmers compress as they pass through it. | Chain across the compressed group or isolate a leader before it enters. |
| Kelp curtain | The first swimmer pushes the fronds aside slowly. Followers slip through before they close. | Defeat the opener early to stall the next one or let it open a rush into a blast. |
| Kelp fronds | Long fronds catch the tails of large swimmers briefly. | Charge on the isolated heavy or wait for a group to gather around it. |
| Ember vent | A steady column of bubbles slows one rim. | Add delay for a staggered defense or delay the other rim to restore a meeting. |
| Ember ash | A sprinter leaves a short wake that speeds followers. | Stop the sprinter early or let a pack close the gap. |
| Mirror Shoals | Flecks show a crosscurrent carrying airborne spores during flight. | Fire across the merge or choose a sheltered bank. Drop the idea if the shot looks broken. |
| Crown Trench | A foaming ridge interrupts jumps between adjacent lanes while a local pulse still reaches both. | Commit to one lane or cover both from a narrow gap. Check for a single dominant spot. |

Mirror and Crown are simulation layouts. The Kelp curtain is my first terrain candidate because the first swimmer visibly changes what happens to the second. It can be useful to keep the opener alive, and the closing fronds give the player a clock.

## Other open decisions

- **Wave variation.** Try a few authored alternatives with different visible school compositions and comparable total income. Resolve the plan from expedition seed, reef and local wave before planning. Preserve it through save, speed changes and shopping. Keep identical forecasts from concealing radically different timing.
- **Relocation.** Test a flat two-pearl preparation loss separately. A 30-pearl Coral would sell for 28, a restored one paid at 15 for 13. Even a one-pearl loss can strand an opening player who spent all 60. Preview the actual refund and check the last affordable replant before adopting any fee.
- **Optional cove.** If tried, consider showing the one or two remaining eligible choices and skipping an empty pool. Decide how new entries affect completion first. Three extra six-Essence entries would take the available pool from 72 to 90 while the current Catalysts still cost 72.
