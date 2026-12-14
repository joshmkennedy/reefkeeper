# Give the keeper time to save a wave

**First experiment.** Make an escape readable early enough for a player to plant one defense farther down the path. Use the existing cards, targeting controls and minimap. The payoff is watching the new coral pick off the exact swimmer that got through. Leave the player free to watch a good plan work.

## Where play goes quiet

[Current combat](../../src/game.ts#L263-L375) allows planting, upgrading, selling and changing target priority during a wave. The [wave header](../../src/hud.ts#L455-L482) switches from enemy totals to a remaining count. The [minimap](../../src/navigation.ts#L402-L410) draws enemies as identical red dots. [Pause and Explore](../../src/main.ts#L243-L275) stop the clock and block build orders. A player has tools to recover but little help spotting the moment to use them.

I replayed the [five legal reference plans](../../tests/reefBattles.test.ts) on `ee14380` in Node, stepping [the simulation](../../src/game.ts#L444-L528) at 1/60 s. All five won at 10/10 health without a command during combat. The first three maps let the gate cluster keep every **surviving swimmer sampled after each step** within the first 15.2% of its own route. At the other extreme, on wave five the first shot took 31.4 simulated seconds on Mirror Shoals and 32.5 on Crown Trench. Even 2× leaves roughly 16 seconds of watching the approach. These measurements describe five scripts. Human players may choose very different arrangements.

### A 30-second rescue that already works

I repeated the Kelp Chasm plan using [the garden's rock footprints](../../src/garden.ts) for placement. I deliberately changed both Arc Coral and Spore Pod to **Strong** for wave five to produce stragglers. [Strong selects the most remaining HP](../../src/game.ts#L650-L659). The default **First** setup clears in 28.6 seconds with full health and no help. Keep the targeting change confined to this recovery test.

- **0–9 s.** Start with 38 pearls. A crab carrying 141 HP gets past the front group.
- **15 s.** The crab has traveled 18% of the route. The player has 45 pearls. Spend 30 on one level-one Arc Coral at the next switchback, set to First.
- **18.5–28.6 s.** The coral fires for the first time and the reef clears the wave. In separate runs, placing it at 12, 15, 18 or 21 seconds saved all ten health. Waiting until 22 seconds cost two. There is time to think.

| Same wave, one choice at 15 s | Seed health left | Wave ends |
| --- | ---: | ---: |
| Hold the pearls | 1/10 | 75.7 s |
| Add to the gate group at (−25, −20) | 4/10 | 81.3 s |
| Cover the switchback at (−18, 10) | 10/10 | 28.6 s |
| Guard the seed at (20, 21) | 10/10 | 69.4 s |

The later placement wins just as cleanly but costs another 40.8 seconds of watching. I would test earlier opportunities to intervene before raising the speed cap. The harder design question is how often a sound opening should face a second threat.

## Three different approaches to test

| Choice | Evidence from developers | Reefkeeper proposal and risk |
| --- | --- | --- |
| **A. Read the breakaway** | [Justin Ma on Into the Breach](https://www.gamedeveloper.com/game-platforms/road-to-the-igf-subset-games-i-into-the-breach-i-) connects visible enemy intent and competing goals to understandable consequences. [Bad North's designers](https://www.badnorth.com/press-kit) give players responsibility for positioning while units execute. | **No new button.** When a surviving group passes the last covered bend, outline its front swimmer on the minimap and show “No defenses ahead” with a gate number on multi-entry reefs in place of the count for a few seconds. Highlight affordable cards once. Keep the camera where it is. Suppress repeated alerts for that pack. Check future route coverage, returning bends and shots in flight to avoid false alarms. Avoid promising certain damage. |
| **B. Stop time while aiming** | [FTL](https://store.steampowered.com/app/212680/FTL_Faster_Than_Light/) accepts orders during combat pause. [Legion TD 2's v26.8 notes](https://store.steampowered.com/oldnews/?appgroupname=Legion+TD+2&appids=469600&enddate=1788246000&feed=steam_community_announcements) describe speeding up an unusually long first wave while keeping a resource clock independent. | If players see the danger but cannot act, freeze the wave while aiming a selected card. Restore the previous 1× or 2× on drop or cancel. Keep the combat sale rate and grant no resources for wall time. If approach time alone drags, separately test holding the existing speed control to hurry until first contact. Verify identical outcomes at each speed. |
| **C. Lend one plant to another lane** | [Kingdom Rush](https://store.steampowered.com/app/246420/Kingdom_Rush___Tower_Defense/) complements towers with player-directed reinforcements. | If players can read the threat but lack pearls, try one transplant per wave. Move a living plant to a legal bank, retaining HP, stun and cooldown. The original lane immediately loses coverage. Preview both changes. Drop this idea if players always shuttle the strongest tower or hoard the move as insurance. |

## Desktop playtest proposal

Give six players the same Kelp rescue twice, alternating which half sees A first. Keep the budget and wave fixed. Ask them to point to the threat, predict the consequence and respond as they like. Log the first sighting, first useful order, placement, health and seconds without firing. Ask who saved the wave and why. Seeing the solution once will help on replay, so compare first attempts separately.

Then let each player build freely on a fresh reef with two gates. Look for one deliberate tradeoff, such as covering a second approach while trusting a slow-and-blast group to hold the first. Keep A if players identify and resolve the risk earlier and can explain their choice. If ordinary runs never create that risk, change the encounter first. If warnings only make people chase dots, remove them. More clicks alone tell us nothing about enjoyment.
