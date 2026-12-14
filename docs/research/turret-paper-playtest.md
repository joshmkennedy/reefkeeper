# Six recruits on paper

**December 13, 2026 · First balance pass** · [Turret attributes](../turret-attributes.md) · [Enemy attributes](../enemy-attributes.md) · [Build ideas](builds.md)

**Most promising discovery.** A Coral can spend the Sponge’s mark on a small escort and still save the Maw’s bite for a crab. In the first exercise, moving that one Coral saved two seed health. The exciting decision is which enemy to let reach the jaws.

These are hand-resolved encounters using the [proposed attacks](../turret-attributes.md#attack-rules), [current enemy values](../../src/game.ts) and selected [school timings](../../src/encounters.ts). The layouts, cooldowns and remaining health at the start of each exercise are stated assumptions. No game simulation or player session took place. The results tell us which events the rules permit. Whether players can predict and enjoy them remains open.

All turrets start at stage 1 unless specified. Use nominal seconds, continuous motion and no mutations, support or random effects. Movement to the seed resolves before a simultaneous hit. Reset positions and health between trials. The three exercises isolate different questions, so compare results within each exercise.

## 1. Sunwell Sponge and Reef Maw · Who spends the mark?

**Give the player one existing Coral and 60 pearls.** A wounded Jelly has 18 HP left and a wounded Crab has 60. These are hand-picked survivors, well below the health of fresh Ember swimmers. They arrive at the bite line one second apart. The seed is 2.8 units farther on. The Jelly has about 0.72 s after crossing and the Crab has 1 s.

Start the clock at the first crossing. For the Sponge trials a pulse catches both swimmers at −0.6 s. Both marks last until 1.8 s unless consumed. Center the pulse 4.6 units upstream so the circle ends 0.2 units past the bite line. Any untouched swimmer leaves it before the next pulse at 1.2 s.

The Maw is ready at 0. If it bites then, it cannot bite again until 2.2 s. Even the slower second swimmer reaches the seed by 2 s if untouched. Start with the existing Coral out of reach. For the replay, move its range boundary 1.4 units before the bite line and keep the seed inside its reach.

For a fair comparison, align each purchased attacker’s first opportunity with the bite line. Use First targeting. The upgraded Maw’s larger reach requires moving it back. Both swimmers are within chain distance during the relevant jumps. Each fresh Coral starts uncharged.

| Purchase | Pearls left | Jelly leads | Crab leads | Jelly leads, Coral moved | Crab leads, Coral moved |
| --- | ---: | ---: | ---: | ---: | ---: |
| Sponge + Maw | 10 | Lose 2 HP | Lose 1 HP | **Clear** | **Clear** |
| One stage 2 Maw | 6 | Lose 2 HP | Lose 1 HP | Lose 2 HP | **Clear** |
| Two more Corals | 0 | Lose 2 HP | Lose 2 HP | **Clear** | **Clear** |

**Replay the Jelly-first win.** Each swimmer has its own mark. Coral jumps cannot spend one.

| Time | What happens | HP remaining |
| ---: | --- | --- |
| −0.60 s | The pulse marks both swimmers. | Jelly 18 · Crab 60 |
| −0.36 s | The moved Coral deals 8 + 8 + 3.2 to the Jelly. Its ordinary 25% jump deals 2 × 1.2 to the Crab. | Jelly defeated · Crab 57.6 |
| 0 s | No escort reaches the mouth. The jaws stay open. | Crab 57.6 |
| 0.50 s | The Crab enters Coral range. Its own mark makes the primary worth 19.2 × 1.2. | Crab 34.56 |
| 1.00 s | An ordinary 38 bite finishes the Crab. | Both defeated · 3.44 excess damage |

**Why the alternatives differ**

- Without the moved Coral, the marked bite does 61.2. The upgraded bite does 70.3 for just four more pearls. Either kills the first swimmer and misses the second. A marked bite alone has a narrow advantage as a purchase.
- With the moved Coral and the upgraded Maw, an unmarked 8 leaves the Jelly alive. It takes the bite. The Crab takes 2.4 from the jump and 33.6 from three primaries before escaping with 24 HP.
- With two purchased Corals alone, the Jelly dies on the third hit at 0.56 s. The other Coral waits for the Crab. Three jumps and four subsequent primaries deal 45.6 to the Crab, leaving 14.4. Against Crab first, four primaries deal 38.4, leaving 21.6. The Jelly dies in either order. Moving the existing Coral gives the defense enough hits to clear both orders.
- With the pair and Crab first, the moved Coral deals 23.04 to the Crab. The 38 bite finishes it. The jump leaves the Jelly at 16 HP and its mark intact for a 19.2 primary.

**Check the boundary.** Raise the leading escort from 18 to 20 HP. The moved Coral’s marked hit leaves 0.8 HP, the jaws spend their bite on the escort, and the Crab leaks with 10.56 HP. Space the original arrivals 2.3 s apart instead and even a lone stage 1 Maw can bite twice, though an unmarked bite still needs help against 60 HP.

**Decision.** Keep both prices and damage values for now. Make it easy to see whose mark disappeared and when the jaws reopen. The proposed mark earns its place by changing who survives to the next turret. An isolated heavy favors upgrading the jaws.

## 2. Venom Veil and Mirage Orchid · How late is too late?

Take a standard Dart from Kelp’s first alternate school. Its 18 base HP becomes **34** at 1.9× and it moves at 5.6 units/s. This is a practice pairing with both recruits available early. In the current draft schedule a player could first own two recruits on Ember.

Start time at poison contact. Give the fan one sweep and let the Dart leave its arc. Place the Orchid so it pulls at 0.75 s, after the Dart has advanced 4.2 units. A full pull adds 0.6 + 2.8 ÷ 5.6 = **1.1 s** to the trip. The pull deals 12, so six ticks of 4 are needed to finish the Dart.

| Trial | Remaining path at contact | Time to seed if alive | Damage before exit or defeat | Result |
| --- | ---: | ---: | ---: | --- |
| Veil alone, 30 pearls | 12.6 | 2.25 s | 4 ticks = 16 | 18 HP escapes |
| Orchid alone, 25 pearls | 12.6 | 3.35 s | 12 | 22 HP escapes |
| Both, 55 pearls | 12.6 | 3.35 s | 12 + 6 ticks = 36 | Defeated at 3 s |
| Both moved 2.8 units downstream | 9.8 | 2.85 s | 12 + 5 ticks = 32 | 2 HP escapes |
| Stage 2 Veil alone, 54 pearls | 12.6 | 2.25 s | 4 × 7.4 = 29.6 | 4.4 HP escapes |

**A useful placement clue.** With the full pull the Dart needs more than **10.64 units** left at poison contact for all six ticks. Without the pull it needs more than 16.8. Measure from contact, after the 0.2 s sweep windup. A second dose at 1.8 s extends expiry to 4.8 s. Keeping the original tick clock gives nine ticks by 4.5 s if the swimmer remains alive and on the reef.

**Check the actual campaign window.** A standard Ember opener Dart has **70 HP** at 3.9×. Even six ticks from a stage 2 Veil plus a stage 2 pull total only 66.6. One ordinary Coral primary closes that gap. The starting Coral still matters after recruiting both plants.

**Decision.** Keep the tick interval and once-per-swimmer pull. Compare the two positions with the same victim. Watch whether the last lime flash and a near escape give the player enough information to move the fan upstream.

## 3. Cradle Clam and Snapreed · Does the pin buy another hit?

Use the first three standard Crabs from Ember’s north pack in encounter 9, with no Manta nearby. They move at 2.8 units/s, spaced 0.88 s or **2.464 units** apart. Each has 343 HP. Count contacts over two waves of pressure. All three survive so no kills obscure the result.

Use a straight lane. Place Snapreed on its centerline facing incoming swimmers, accepting crossing damage. At time zero the leader is 3 units upstream of the reed. The others are 5.464 and 7.928 units away. The reed is ready. In the fed trial, two earlier defeats have charged a Clam whose cutting lands on the leader at time zero. For example, place the shell 4 units upstream of the pin and launch at −0.4 s when the leader is 2.88 units past it. Those earlier defeats are supplied for the exercise. The actual opening Crab pack arrives before any such kills on its rim.

| Setup | First wave | Second wave | Total damage across the pack |
| --- | ---: | ---: | ---: |
| Reed on First, empty Clam | 3 hits | 1 hit | 64 |
| Reed on Last, empty Clam | 3 hits | 2 hits | 80 |
| Reed on First, fed Clam | 3 hits | 3 hits | 96 + 10 from cutting = **106** |

**Why the shot changes.** The first crest launches at 0.15 s. All three targets lie within its 9.2-unit path. At the next aim, 1.3 s in, an unpinned leader has moved 3.64 units and passed the reed by 0.64. First aims downstream after that lone Crab. Last aims upstream through the other two. With a 1.4 s root, all three remain upstream at aim time. Even at the 1.45 s launch the nearest is still 0.476 units away. The crest meets all three. The root also postpones the leader’s 20 crossing damage beyond this shot.

**Check the opportunity cost.** Changing target priority recovers 16 damage for free. Feeding the 25-pearl Clam adds another 26 over that better baseline here. A second Coral may be more attractive if kills are scarce. With no food at all, the 60-pearl pair performs exactly like the 35-pearl reed. An isolated Cradle Clam can never earn its first cutting without help.

**Decision.** Keep the empty start as the baseline. Compare it with one opening cutting on a heavy-first wave. Count useful pins before the first local defeat and whether players still move the nursery toward later kills. A free opening shot could erase the best reason to think about where defeats happen.

## First live session to run

Start with the Jelly and Crab exercise. Give the player the turret descriptions, 60 spare pearls and the existing Coral. Keep the result table hidden.

1. Let them place a defense and predict which swimmer will reach the jaws. Run both orders with identical starting resources.
2. Replay the same order after one free move or targeting change. Record which swimmer consumed each mark, which took the bite, pearls remaining and seed damage.
3. Repeat with the 20 HP escort. Ask what changed and what they would try next. A different successful solution is useful evidence.

The open question is whether a player can explain the leak and deliberately change the next outcome. If they can see the sequence but always buy the upgraded Maw, revisit the Sponge’s value. If they cannot tell who took the mark, improve the visual cue before tuning damage.
