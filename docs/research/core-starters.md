# One opener, three recruits

Internal design exploration · December 15, 2026 · Game baseline `9a5e29d`

**Roster rule requested by Josh** — An expedition can have exactly one opener species once chosen. Arc Coral is one of three candidates for that slot. The other two can never join that team. The four-species cap leaves three slots for ordinary recruits. Multiple plants of the chosen species are fine.

**Implementation update** — The game now offers all three openers before opening the map for a new expedition. See [current rules](../expedition-rules.md), [balance results](opener-balance.md) and [model direction](../art/turrets/materials.md). The proposals below describe the earlier exploration.

**Original recommendation to prototype** — Keep Arc Coral as it plays today. Add **Drum Kelp** and **Glass Urchin** to the opening choice. Each makes you read the same bend differently. Everything below is a proposal or an offline experiment. The game still starts with Coral.

## The first decision

Show all three on the Reef Map before defending Temple. Let the player choose and see the first school and terrain. Highlight Coral for a first expedition. Give each candidate a short moving demonstration against the same swimmers. The Kelp demo should audibly accelerate. The Urchin demo should show a glorious critical hit wasted on a nearly dead Dart.

Keep the 60 pearls. Choosing a species unlocks planting it for 30 pearls. The player still buys every plant and upgrade. Keep that species through all five reefs, including after selling or losing every copy. Roster space is the commitment. An Urchin player who needs school damage will have to find it among the eight recruits.

- **My preferred experiment for repeat play** — After a victory, rest the winning species until the player wins with another. Keep both alternatives available after a loss, including the one they just tried. A restart or reload cannot reroll the choices. Leave all three available in practice, one per test. Watch for players feeling punished for a win.
- **Lower-pressure alternative** — Always offer all three. Record how often players voluntarily change after winning. Start here to learn whether the species themselves make people curious.
- **If chance matters** — Deal two of the three without replacement, then let the player choose one. A particular favorite still appears two times in three. A single random assignment loses the best new decision in Temple.

With eight ordinary recruits there are 56 possible unordered full teams per opener, or 168 across all three before considering mutations. This counts combinations only. Actual offers, affordability and viability determine how many players experience.

## The trio

| Opener | What I look for on the map | What goes wrong | What the player sees |
| --- | --- | --- | --- |
| Arc Coral | Two stretches close enough that one strike can jump between schools | A lone lead swimmer wastes the jumps. Switching targets loses charge. Stormcoils resist Arc until another species hits. | A branching orange strike and three tips charging |
| Drum Kelp | A bend or merge where something is always in reach | A gap between packs breaks the rhythm. It can only hurt one swimmer at a time. | Six folded turquoise paddles unfurl and snap faster in succession |
| Glass Urchin | A bank set back far enough to keep a long path segment in the outer band | Big shots disappear into small targets. Close swimmers get ordinary hits. A bad angle costs an entire reload. | A violet glass crown rotates two lit spines into place, then fires a white third spine |

### Arc Coral · Who is swimming next to whom?

Keep 6.8 reach, 8 damage per 0.56 seconds and the stronger third consecutive hit on the same target. The lightning jumps to nearby swimmers. A school straddling two lanes can conduct it across the gap. It does not fill a circle like Spore Pod.

Try Coral with Mirage Orchid, Spore Pod and Reef Maw. Pull swimmers together for the jumps and blast, then bite the survivor. A poor placement pulls the pack away from a blast already in flight. Coral still has a reason to be here after the player finds other damage dealers.

### Drum Kelp · How long can I keep the beat?

Try 5.3 reach and 5 damage. Start at 0.245 seconds between hits. After hits three and six, shorten the interval to 0.195 and 0.145 seconds. Allow target changes. A gap over 0.8 seconds or a new wave starts the rhythm over. One fast swimmer can carry the beat into the following school. Two distant streams can leave a plant restarting every few seconds.

- **First purchase** — Upgrade one plant at a busy bend for sustained damage, or cover both entrances with two plants that have independent rhythms.
- **Try with** Cradle Clam, Tide Anemone and Snapreed. Pin one survivor to bridge the gap between packs. Put the Reed where the held swimmers line up. Spending every pearl beside the Clam can leave the second entrance wide open.
- **Mutation ideas** — *Downbeat* doubles the first hit after a real pause. *Encore* lets one kill per streak preserve the rhythm through a longer gap. *Cross Rhythm* rewards hitting three different swimmers in succession. These favor different placements and targeting choices.
- **Watch** time at top speed, resets per wave, damage lost to overkill and whether a single slow turns every bend into permanent maximum speed. An individual tap can consume a valuable Sponge mark.

### Glass Urchin · Can I make distance pay?

Try 9.6 reach and one 27-damage spine every 1.58 seconds. A hit from at least 7 units away lights one spine. Every third such hit deals double damage and empties the crown. Close hits neither spend nor earn the charge. Reset between waves. This is a predictable critical strike the player can arrange. Extra range extends the good band without moving its inner boundary.

- **First purchase** — Two offset crowns can stagger their fire. One upgraded crown can delete a large target but waste the next reload on a single Dart. Try Strong upstream and First near the seed.
- **Try with** Sunwell Sponge, Venom Veil and Mirage Orchid. Send a marked large swimmer into the far band. Let the Veil handle small fry. A pull can move a target back inside the ordinary band just before the third hit.
- **Mutation ideas** — *Afterimage* keeps one charge between waves. *Hairline Fracture* makes a surviving critical target take extra damage from the next recruit hit. *Splinter* turns a fraction of wasted critical damage into one short shard. Cap it so the Urchin retains its weakness to schools.
- **If testing luck** — Compare the earned critical with 10% close and 35% far, double damage. Keep rolls separate from draft randomness and stable across saves. Try a shuffled bag of three far hits containing one critical if long dry streaks feel unfair.
- **Watch** how much damage is wasted, how many far hits each placement earns, and how often damage bonuses save a shot. Critical damage can also multiply the value of Sponge's percentage bonus. Test that pair before shipping.

A tall vertical fan, a low radial crown and Coral's forked branches should read distinctly at overview zoom. Add visible anatomy over three levels. Reserve the brightest light for the active tips. Keep these build examples internal so players can discover them.

## What the Temple experiment actually found

I ran 18 configurations across 44 first sites each, **792 ten-wave Temple attempts** including early losses. One fixed draw, 60 pearls, 10 health, no Catalysts or mutations. These are controlled comparisons of placements, not 792 independent players or random expeditions.

| Attack model | Two level-one plants, clears / perfect | One level-two plant, clears / perfect |
| --- | ---: | ---: |
| Live Coral | 44 / 37 | 44 / 36 |
| Coral with range and firing rate both down 1% | 44 / 35 | — |
| Coral with both down 2% | 44 / 36 | — |
| Drum Kelp | 44 / 34 | 44 / 38 |
| Urchin 10.4, random critical | 44 / 43 | 44 / 40 |
| Urchin 10.4, no critical | 41 / 36 | — |
| Urchin 9.2, random critical | 43 / 40 | 42 / 33 |
| Urchin 9.2, no critical | 30 / 19 | — |
| Urchin 9.2, earned critical | 40 / 33 | 40 / 28 |
| **Urchin 9.6, earned critical** | **42 / 40** | **41 / 33** |
| Urchin 9.6, flat one-third bonus at distance | 43 / 39 | 42 / 33 |

Each cell has 44 attempts. Perfect means the seed ended with all 10 health. The two columns describe the opening purchase only. Both continued buying and upgrading. A dash means untested.

**The most useful result is a reversal.** With two plants to start, the same script produced these final health totals. Coordinates are the forced first plant. Later placements and purchases could change with reach, kills and income.

| Temple first site (x, z) | Arc Coral | Drum Kelp | Glass Urchin 9.6, earned |
| --- | ---: | ---: | ---: |
| (−15, 8) | 10 | 10 | Lost |
| (1, −8) | 4 | 5 | 10 |
| (−8, 10) | 10 | 6 | Lost |
| (5, 9) | 10 | 6 | 10 |

**Keep Coral unchanged for the first comparison.** The small reductions changed a few perfect clears and no wins. With continuous base fire at 60 simulation ticks per second, the live cooldown and 1% slower rate both need 34 ticks. A 2% slower rate needs 35. Haste can move those thresholds. Test one variable at a time if Coral still dominates after players can opt out.

**Keep the Urchin's range under scrutiny.** Even without criticals, going from 9.2 to 10.4 raised two-plant clears from 30 to 41. Random criticals at 9.2 raised them from 30 to 43 on one roll sequence. The earned version and flat bonus performed similarly at 9.6. I prefer visible charge for the satisfaction of lining up a shot, a judgment still needing human play.

**Method and limits** — Follow the [Stormcoil opening comparison](stormcoils.md#opening-purchase) at revision `9a5e29d`, seed `2868241835`. Use every site from `banks`, then the compact mixed buyer in `tools/agent/pace.ts`. For the second column upgrade the forced plant on wave one and resume that buyer on wave two. Prefer haste, then power, then reach. Run each attack model alone. The temporary in-memory overrides kept Coral's price, upgrades and targeting. The new attacks replaced its charge and jumps with neutral direct hits via the Maw damage category, without a bite or hold. Random criticals used the outer third of current range and one roll per shot from `keyedRandom('urchin|' + seed + '|' + plantId)`. Earned and flat versions used a fixed 7-unit threshold. The new species have no live models, offer tables or saves. No later reef, player preference or starter-only expedition win rate was measured.

## 48 candidates for the two new slots

Only the two finalists above have attack probes. The others are directions to mine for future mutations, recruits or experiments. Each needs a way to hurt an ordinary swimmer by itself from the first wave.

### Rhythm, appetite and recovery

| # | Species | The interesting choice | The catch |
| ---: | --- | --- | --- |
| 1 | **Drum Kelp** | Accelerate through six taps, carrying the beat between targets. Find uninterrupted traffic. | Empty water resets the beat. |
| 2 | **Bellows Sponge** | Inhale between schools and spend the stored water in a furious opening spray. | A long school reduces it to a trickle. |
| 3 | **Pistol Shrimp** | Alternate a heavy snap and a quick second claw. Aim the second at a fresh target for extra damage. | A lone giant gives the second claw little work. |
| 4 | **Debt Oyster** | If another shot would kill an escaping swimmer, fire it early and owe the time on the next reload. | A string of escapes can leave it shut when a giant arrives. |
| 5 | **Rattle Coral** | Fire until the entire branch turns hot, then shed it and regrow. A small natural gap cools it safely. | Constant traffic forces a long pause at the worst time. |
| 6 | **Moon Polyp** | Alternate a rapid crescent and a heavy full moon every few seconds. Place two at different distances from the gate. | Both plants share the lunar clock, so stacking synchronizes the weak moments. |
| 7 | **Choir Barnacle** | Open a new mouth for every distinct swimmer struck in the last three seconds. | Against one durable visitor it sings alone. |
| 8 | **Widow Limpet** | Fire steadily, saving the final strike of each kill as a heavy opening hit against the next target. | A kill stolen by a neighbor breaks the sequence. |

### Distance, accuracy and critical strikes

| # | Species | The interesting choice | The catch |
| ---: | --- | --- | --- |
| 9 | **Glass Urchin** | Earn a double strike on every third distant hit. Look for an offset bank. | Overkill and long reloads leave openings. |
| 10 | **Parallax Squid** | Two stalk eyes converge at a narrow, visible distance. Inside that band, both eyes hit. | Most placements only line up one eye. |
| 11 | **Harpoon Lily** | A spine deals more damage for every unit the target swims away from the root while tethered. | Approaching targets barely stretch the tether. |
| 12 | **Eclipse Scallop** | Deal a critical hit when the target is silhouetted alone in a narrow wedge from the plant. | A school shields its own members. |
| 13 | **Starfall Crinoid** | Aim a falling star ahead of the pack. Longer flight gives it more weight. | Changes in speed or a pull can spoil the prediction. |
| 14 | **Needle Nautilus** | Grow a longer needle for each consecutive shot in the same direction. Point it up a long approach. | A sharp turn or a fork keeps shortening the needle. |
| 15 | **Compass Worm** | Fire a quick shot northward, then a stronger one when the next target is on the opposite side. | A bank along a single straight leaves half the pattern unused. |
| 16 | **Fortune Abalone** | Draw one polished pearl and several dull ones from a visible shell. Choose Strong before the polished critical. | Letting it shoot on First can spend the prize on a straggler. |

### Shapes that make a different bank valuable

| # | Species | The interesting choice | The catch |
| ---: | --- | --- | --- |
| 17 | **Loom Anemone** | Stretch a luminous thread to a free anchor across the lane. The first swimmer through snaps it, then it reweaves. | An empty crossing wastes the entire placement. A crowded crossing outruns the reweave. |
| 18 | **Echo Conch** | The first impact calls a second strike from the opposite point across the root a moment later. Look for hairpins. | On a single bank the echo often hits sand. |
| 19 | **Returning Ray** | Throw a living crescent that homes on the way out and follows a straight chord home. | A quick kill near the root wastes the long return path. |
| 20 | **Gyre Fan** | Sweep one rotating arm around the root. A swimmer traveling against it meets it more often. | Swimmers moving with the sweep can hide behind it. |
| 21 | **Horseshoe Hydroid** | Hit a shallow arc of water at a chosen radius. Wrap the arc around a bend. | Straight paths touch it briefly. |
| 22 | **Origami Ray** | Fold a second ghost of the target across a player-set axis. Anything under that ghost takes the same strike. | It needs a matching route shape and a readable axis. |
| 23 | **Ripple Mussel** | Send a ring outward and recall it. Catch a fast swimmer coming in, then again going out. | Timing the second contact is awkward on a tangent. |
| 24 | **Chalk Cuttle** | Trace the last target's path in glowing chalk, then strike the next swimmer to cross the trace. | Split traffic can leave a beautiful empty drawing. |

### Damage that lives on the swimmer

| # | Species | The interesting choice | The catch |
| ---: | --- | --- | --- |
| 25 | **Hitchhiker Barnacle** | Latch on and bite its host while firing tiny spines at passing neighbors. Plant upstream to get a longer ride. | A quick host death cuts the ride short. |
| 26 | **Hourglass Jelly** | Land a light sting and a heavy second sting after the victim travels a fixed distance. | Setting it near the seed leaves the debt uncollected. |
| 27 | **Porcelain Crab** | Each tap opens a visible crack. The next hit above a damage threshold shatters it. Its own heavy claw can finish the job. | Several weak allies can leave the crack unused. |
| 28 | **Static Comb** | Charge prey as it swims. Turning a corner shakes sparks out of the charge. | Long straight approaches pay little. |
| 29 | **Lantern Leech** | Drink a little from the healthiest target and spit the stored light at the weakest. | One swimmer must serve both roles, reducing the payoff. |
| 30 | **Compass Limpet** | Stick a bright shell on one side of the swimmer. A shot from its other side breaks it for extra damage. | Co-located plants cannot flank. A loop lets one plant do both jobs. |
| 31 | **Spindle Worm** | Unspool thread behind a swimmer and snap it tight each time another swimmer crosses it. | A lone survivor takes only the initial bite. |
| 32 | **Molt Mite** | Attach a biting larva. Each time its host speeds up, the larva molts into a heavier form. | Slow enemies carry only the juvenile. |

### Mobile roots and strange anatomy

| # | Species | The interesting choice | The catch |
| ---: | --- | --- | --- |
| 33 | **Hermit Lantern** | Choose two burrows. The lantern scuttles to the other one after a volley, firing from whichever bank it reaches. | Travel time grows with the distance between burrows. |
| 34 | **Kite Eel** | A tethered head follows its prey beyond normal reach and strikes repeatedly until the tether goes taut. | The head must swim home before chasing another. |
| 35 | **Mirror Octopus** | Copy the silhouette of the last enemy hit. A Dart gives rapid taps, a crab a crushing blow, a ray a broad sweep. | The school determines the next attack. |
| 36 | **Brood Urchin** | Roll three little urchins upstream. Survivors keep rolling back toward the root for a second pass. | Fast packs can consume the entire brood on contact. |
| 37 | **Splitfin Lily** | Place two mouths on one root's short runners. Alternate fire or overlap both mouths on one bend. | Covering separate entrances halves the attention each receives. |
| 38 | **Sail Kelp** | Its crown bends downstream with each shot and slowly springs back between packs. | A poor root can drift out of its own best angle. |
| 39 | **Burrow Star** | Surface under the densest nearby patch of traffic and strike outward with five arms. | A decoy pack can draw all five away from the lead swimmer. |
| 40 | **Castaway Snail** | Leave a firing shell at its old spot when it crawls a short distance between waves. The old shell lasts one wave. | Returning to the same spot gives little extra coverage. |

### Strange bets on time, risk and memory

| # | Species | The interesting choice | The catch |
| ---: | --- | --- | --- |
| 41 | **Memory Conch** | Play last wave's opening shots again at half strength while firing this wave normally. | A switch of entrances plays the recording to empty water. |
| 42 | **Tide Clock** | Place a hand on a clock to choose when its one furious volley happens each wave. It taps steadily between volleys. | A forecast error spends the volley in a lull. |
| 43 | **Fossil Sponge** | Grow a temporary firing fossil at the site of its first kill each wave. | The first kill determines a position the player cannot move. |
| 44 | **Blackwater Lily** | Open a rare dark flower when it has seen no other friendly plant attack nearby for a few seconds. | Powerful alone, ordinary when surrounded. |
| 45 | **Wager Clam** | Before a wave, call the first enemy family it will finish. A correct call opens a second mouth for the wave. | An ally landing the first kill can upset the bet. |
| 46 | **Wake Scribe** | Its shots learn one swimmer family at a time and get sharper against repeats. | A mixed school keeps changing the lesson. |
| 47 | **Undertow Tusk** | Every near-leak inside its reach winds a spring that launches a heavy shot back upstream. | Planting near the gate forfeits most of the spring attacks. |
| 48 | **Dreaming Coral** | Let the player put it to sleep for one chosen wave. It dreams a temporary twin for the next wave. | Survive a wave down a plant to afford a stronger defense later. |

## Why these two made the cut

**Echo Conch** is my favorite weird one. An echo connecting two unrelated stretches of water would make a familiar map feel new. It is also an unforgiving way to teach wave one. Try it as a future recruit if the live game needs another geography specialist. **Debt Oyster** is my favorite timing trick. It risks making an earned rescue look like a broken cooldown. **Loom Anemone** makes the most interesting screenshot but asks for a second input before the first attack. **Memory Conch** is the most interesting long-term experiment for fixed maps.

Drum and Glass both work with a single drag. They teach the new system by doing something visible on their very first attack. They also leave room for the existing specialists. Snapreed owns piercing, Spore Pod owns delayed area damage, and the control recruits still get to change who sits in the damage zone.

## What to prove before changing the game

1. **Enforce exclusivity as a roster rule.** Separate openers and recruits explicitly in [species](../../src/species.ts) and [offers](../../src/offers.ts). The current exclusion only names Coral. Check free evolutions, shops, refreshes, saved pending offers, practice and agent setups. A second core must fail even if a caller bypasses the menu. At four species stop recruitment. An unavailable opener must never contribute a mutation or take up a draft slot.
2. **Preserve the choice.** Replace the hardcoded opening in [expedition](../../src/expedition.ts) and Coral-first validation in [saves](../../src/save.ts). Existing expeditions keep Coral. Reconcile the laboratory, Lineage, reports and offer weighting. Confirm that a resume restores the same starter, legal offers and critical state. A legacy save must remain playable.
3. **Compare first purchases and later recruitment.** Start without Catalysts. Pair draws across openers. Mix compact, spread, paired and tempting poor placements, then compare early upgrades with buying more plants. Include all five reefs, ordinary offers and a separate Catalyst repeat. Give each opener comparable chances of seeing relevant mutations. Compare matching and mismatched choices on the same roster.
4. **Try to break Crown with each starter alone.** [Stormcoils](stormcoils.md) specifically check Coral. Both new candidates bypass that shield. Look for another dominant single-species solution before adding any new resistance. Test the same spend on mixed teams. Check which recruit actually contributed by damage, control, marks spent or leaks prevented.
5. **Ask a human what changed on the map.** Can they point to a place they used to overlook and explain why they want it now? Would they choose a different recruit with that opener? If everyone still buys the same upgrades at the same bend, the experiment missed its purpose even if win rates match.
