# What would I try on the next expedition?

Internal playtest notes from Josh’s Reefkeeper recording · December 14, 2026 · Build `8fe70ad`

**Keep the satisfaction of recognizing a good bend. Give the player a reason to change what they do there.** A good replay might start with “Last time I needed the Pod at the merge. This time I can hit the lead Puffer early and catch its dash on the far side.” Let the player discover that interaction in the water. Keep combinations out of player-facing copy.

These are observations and proposals. See the [reference games](replayability-references.md), [previous 384 expeditions](five-reef-balance.md) and [returning player questions](returning-to-temple.md). The recording spans builds. The current expedition has five waves on each of five reefs.

## What we could test immediately

I used the existing arena and eleven saved scripted expeditions, deliberately selected for different outcomes. They cover four seeds, seven wins and four losses. Repeated boards and a bias toward successful strategies limit generalization. These checks used temporary in-memory variations. They do not change a player's save.

### Does First, Strong or Last matter?

Yes. Keep First as the default and make priority a compact control on the inspector. Explain “nearest the seed,” “most health left” and “farthest from the seed” on hover or focus. Tide and Sponge already omit the control.

I restored all 237 pre-wave positions and verified the default results against the original waves. For each of 1,094 eligible turret instances I switched just that turret to Strong, then Last, from the same starting state. I measured health before between-reef healing.

- At least one switch changed remaining seed health in **59 of 237 waves**. In **13 of the 33 waves that originally lost health**, a switch saved health. In nine waves a switch turned a clear into a loss. No switch rescued a failed wave.
- On Ember wave five, seed 2022134543, a level-three Spore Pod at (−6.7, 0.3) on First let a Dart and two Crabs through with the rest of the team. Changing just that Pod to Strong or Last kept all 10 health instead of finishing with 5. Changing just the level-two Snapreed also worked.
- Most switches did nothing for health. The test ignores faster clears and future income. It also gives us hindsight. Can a player predict a good switch from the forecast?

### Would bigger waves make me use the whole reef?

Six recorded center defenses reached Ember wave five. I tried each against both final schedules with their original resources. For the split alternative, only the second and third plants moved, to (17, −11) and (29, 12). The two schedules have the same swimmers and health scale. Their order and routes differ.

| Arrivals | Center clears | Split clears |
| --- | ---: | ---: |
| Current 37 | 12/12 | 10/12 |
| 74, repeat the school after its last spawn plus one second | 11/12 | 9/12 |
| 74, repeat the school just 0.21 seconds behind the first | 2/12 | 0/12 |

Packing the wave was brutal. Extending it mostly repeated the existing advantage. **These were fixed boards.** The experiment left out the most promising part of Josh’s idea, earning enough during extra waves to build another group. Only one alternate layout was tested. One team even reversed its preference on the normal schedules. The split kept 10 health against the center’s 9 on school 38, then kept only 1 against the center’s 5 on school 39.

**Next experiment.** Try an optional sixth wave on Ember. Give the player one additional purchase between waves. With identical spending, compare adding to the center, posting one guard upstream and covering both rims. Compare a long procession with timed escorts. Repeat at the original budget to isolate the effect of income. If different formations reward different responses, test waves seven through ten on a late reef. A median scripted win already takes about 21 minutes of combat at 1×. Protect the time until the next interesting decision.

### Why does a health bar seem to refill?

[The slow style](../../src/style.css) changes fill color. [Each bar](../../src/actors.ts) follows its own swimmer without checking nearby bars. Sampling positions every tenth of a simulated second found 36 of 237 waves with two swimmers of the same kind and size within 0.15 world units, one below 30% health and one above 70%. In one Kelp wave four at 12.8 seconds two ordinary Crabs had 8% and 100% left.

That makes overlap plausible. A stricter check for a low-health later arrival disappearing directly over a healthy earlier one did not find an exact match. Reproduce with a camera and capture before changing movement. Try separating overlapping bars in screen space first. Physical collision would change how holding, gathering, piercing and area damage work.

## What to explore next

1. **Give forecasts consequences.** The [family table](../../src/game.ts) assigns every named matchup to one of the original three. Winning with a recruit shows it can participate. Test whether replacing it at the same spend makes the defense worse. Expose the relevant enemy behavior per gate through clickable counts and inspectable swimmers. Try readable timing and positional weaknesses before adding physical armor and magic resistance. If two damage types help, test bad drafts with neither preferred counter available.
2. **Keep geography recognizable.** Try two authored arrival patterns and a visible lane change on one reef before generating whole maps. Alternatives include a larger pool of handcrafted reefs and varying their order with difficulty tied to expedition depth. If generating layouts, require an early intercept, useful turns, a recovery point, legal plant sites and an art review at both zoom limits. [Isle of Arrows](https://store.steampowered.com/app/1946970/Isle_of_Arrows/) varies draws while guaranteeing categories of tiles within a window. Apply that principle to opportunities.
3. **Make saving a decision.** The map currently draws one gold route through the shop even when the player can sail past. Show the direct path and shop detour, keep the onward connection, and brighten only the focused path. Let both destinations be obvious without hunting for a second button. Visiting is free. The consequential choice is whether to spend now or keep shells for uncertain offers. Show shells earned at reef clear, the balance on the map and a quiet in-reef count if needed. Shell visibility during combat was a low priority.
4. **Use simulation to catch repetitive answers.** Compare matched draws across builds, placements and forecast reactions. Include simple defaults, experienced players’ favorite spots, plausible alternatives and awkward drafts. Keep unseen draws and record surprising wins. Watch which placements change when the forecast changes, and whether a player can name something they want to try after losing. Never require every creative solution to match a prescribed winner list.

## Desktop polish from the recording

- Review Start Wave alignment alongside the reef name. Reduce the speed indicator. Make enemy counts open wave details directly. Confirm which separate icon can go.
- Simplify the dark upgrade-price inset and remove the extra border around the pearl balance. Check the stray bottom edge under selected-turret stats.
- Try current stats on portrait hover or focus and the current-to-next comparison on Upgrade hover or focus. Keep the upgrade level change visible and preserve keyboard access.
- Preserve the page between reefs, including through the map and shop.
