# Mutation design for all eleven species

Internal design and implementation · December 15, 2026 · Game baseline `ab50e8c`, combat version 10

**Version 11 introduced Overdrive and Splinter.** They give the two newer openers a second direction with no required recruit. Version 12 adds the remaining cards. See [the tuning study](climb.md) for validation status. The goal is to let two people finish with the same roster and tell very different stories about how they survived.

[Build experiments and draft results](mutation-playtests.md) · [Live abilities](../../src/mutations.ts) · [Expedition rules](../expedition-rules.md) · [Roadmap](../roadmap.md)

## Combat version 18

The [current reference](mutation-table.html) includes Overcharge, Burning Spore and Fever Tide. Deep Saturation now extends poison. Twenty cards include colony bonuses. See [design and tests](colony-bonuses.md) for the live rules and the placement comparison.

## Historical scope through version 12

The catalog has **48 mutations, 17 from version 10 and 31 new**. The tables distinguish the original cards, first prototypes and subsequent proposals. All are now in the test build. Every species owns four or five. One owner determines where a card appears in Lineage, which species gets credit in the draft, and which plant to inspect for the effect. A partner must also be on the roster for a paired card to appear. It takes just one draft pick. Each pair counts once.

| Owner | Independent | Paired | Live | New | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Arc Coral | 4 | 1 | 5 | 0 | 5 |
| Drum Kelp | 4 | 1 | 1 | 4 | 5 |
| Glass Urchin | 4 | 1 | 1 | 4 | 5 |
| Tide Anemone | 3 | 1 | 1 | 3 | 4 |
| Spore Pod | 3 | 2 | 3 | 2 | 5 |
| Sunwell Sponge | 3 | 1 | 1 | 3 | 4 |
| Cradle Clam | 3 | 1 | 1 | 3 | 4 |
| Reef Maw | 3 | 1 | 1 | 3 | 4 |
| Mirage Orchid | 3 | 1 | 1 | 3 | 4 |
| Snapreed | 3 | 1 | 1 | 3 | 4 |
| Venom Veil | 3 | 1 | 1 | 3 | 4 |
| **Total** | **36** | **12** | **17** | **31** | **48** |

**How to read the tables.** Live rows summarize current behavior. Every other row is a proposal with first-pass numbers. Mutations apply to the species for the expedition. The four-species cap, one-opener rule, planting prices, four free evolutions and three shops stay intact. Independent cards work without a particular second species. They can still reward interaction with others.

Keep the build names, layouts and winning examples in these internal notes. Players should see an accurate trigger, payoff, limit and affected species. Show the interaction in the water and leave the strategy for them to discover.

## Openers

### Arc Coral · Keep a charge or reach another school

The reference for depth. All five owned cards are live. Coral also enables the Pod’s Stowaway. Preserve the existing behavior while testing the other openers.

| Card | Status | Rule | Choice |
| --- | --- | --- | --- |
| Patient Hunter | Live | Every third consecutive hit on one target deals double primary damage. | Stay on a durable swimmer. |
| Forked Discharge | Live | Charged chains can reach a fifth swimmer for 10% of charged damage. | Seek dense schools. |
| Long Arc | Live | Add 1 unit to jump reach. | Bridge a gap between lanes. |
| Storm Relay | Live | The first Coral’s charged strike gives the second +50% base damage on its next direct hit within 6s. Requires an affordable pair at draft time. | Plant in a deliberate order. |
| Conductive Tide | Live · Tide | A charged primary hit deals 25% more to a slowed swimmer. | Arrange overlap at the third hit. |

### Drum Kelp · A long solo or a rhythm passed through a school

| Card | Status | Rule | Visible cue and choice |
| --- | --- | --- | --- |
| Echo Beat | Live | Rhythm survives gaps up to 1.6s instead of 0.8s. | Keep a beat across gaps. |
| **Overdrive** | First prototype | At full speed, hit the same swimmer six times in a row. Hit six and later hits on that swimmer gain 15% base damage. Switching resets the streak but preserves ordinary rhythm. | Six paddles warm in sequence. Try Strong at a long bend. |
| Counterpoint | Proposed | Every sixth uninterrupted primary hit sends a half-strength tap to a different swimmer in range, nearest the first. No spare target wastes the tap. | Two paddles strike together. Favor a busy crossing. |
| Downbeat | Proposed | After a real rhythm break, the next hit starts at beat three. The first attack of a wave starts normally. Echo Beat delays the break. | Three paddles unfold together. Separate sentries can recover between groups. |
| Shell Rhythm | Proposed · Clam | The first Drum hit on a Clam-pinned swimmer while below top speed takes that Drum to top speed for its next interval. One acceleration per pin across all Drums. | A ripple runs from the pin to the paddles. Catch a school as it arrives. |

Overdrive counts hits **already fired at top speed**. Counterpoint needs a separate six-hit cycle because ordinary rhythm saturates at six. Losing rhythm resets both. This prevents every shot at full speed from generating a second attack.

### Glass Urchin · A clear sightline or a distant crossfire

| Card | Status | Rule | Visible cue and choice |
| --- | --- | --- | --- |
| Prism Strike | Live | Every third distant hit deals 2.5× instead of 2×. | Keep the useful part of the route at least 7 units away. |
| **Splinter** | First prototype | A critical sends one shard into the nearest other living swimmer within 2.5 units of the impact for 40% of an ordinary needle. | A short fork of blue glass. Line up a distant cluster. |
| Patient Aim | Proposed | After 2.5s of combat with no living swimmer in range, the next hit gains 25% of an ordinary needle. Store one. | A single tip brightens. A quiet rear bank can be valuable. |
| Fracture | Proposed | A swimmer that survives a critical hit carries a fissure for 2s. The next direct hit, including this Urchin’s, adds 25% of the original ordinary needle. One fissure per swimmer, no stacking. | A thin crack lights on the shell. Arrange a second firing angle. |
| Refraction | Proposed · Sponge | A noncritical distant hit that spends a mark gains one additional charge, capped at two. At one stored charge the normal hit already reaches two, so there is no extra gain. | An amber flash fills the extra tip only on a real gain. Place the marker at the far edge. |

Keep Solitude’s 4.8-unit boundary and the 7-unit critical threshold separate. Compute ordinary needle damage with the actual spacing at release. Flat additions and shards never inherit the critical multiplier. Resolve an old fissure before placing a new one. Refraction never consumes an extra mark or skips the next critical.

## Recruits

### Tide Anemone · Where should the school bunch up?

| Card | Status | Rule | Visible cue and choice |
| --- | --- | --- | --- |
| Deep Hold | Live | Slow large swimmers for an extra 0.5s. | Stall a leader so the school catches it. |
| Tide Pool | Proposed | When a pulse first slows an unslowed swimmer, leave a pool there for 3s. The next different, unslowed swimmer entering radius 1.5 receives 0.75s of normal slow. One pool per Tide, no replacement while active. | A fading ripple marks a crossing. Use staggered arrivals. |
| Breaking Wave | Proposed | The first pulse that catches a dashing puffer deals three times its usual pulse damage to it. Once per puffer across all Tides. | White foam at the dash. Place after the opening damage. |
| Riptide | Proposed · Maw | A nonlethal bite on a Tide-slowed swimmer shortens that bite’s interval by 25%. A killing bite or Shared Feast uses the better half interval alone. | A curl of water closes the jaw early. Time the overlap. |

A pulse can seed only one pool, using the foremost newly slowed target. Pool contact cannot make another pool, deal damage or extend an active slow. Use the displaced pulse location for Borrowed Tide. Cut Breaking Wave if a player rarely sees a real dash interception.

### Spore Pod · Decide where the blast should land

| Card | Status | Rule | Visible cue and choice |
| --- | --- | --- | --- |
| Giant Bloom | Live | A shot aimed at a large swimmer gains 1 blast radius. Its full-strength center stays the same size. | Aim at a large anchor in the pack. |
| Pressure Bloom | Live · Tide | A blast deals 25% more to Tide-slowed swimmers. | Hold prey near the center. |
| Stowaway | Live · Coral | One surviving swimmer carries a bud. A direct Coral strike bursts it for half the Pod’s damage in a small area. | Put Coral downstream. |
| Drifting Seed | Proposed | During the 0.35s flight the aim follows its original swimmer along the route for at most 1.5 units of travel. Freeze the aim on death. | A curved trail follows a runner. It can pull the blast away from the pack. |
| Seed Bank | Proposed | A blast hitting zero or one swimmer leaves a seed for 3s. The next different swimmer entering radius 1.5 takes 40% base damage. Keep only the latest seed per Pod. | A glowing husk catches a late arrival. |

The two proposals favor sparse or moving targets. Neither increases the center damage of an ordinary packed blast. Compare a forward Pod beside Tide with a rear Pod at equal cost before buffing either.

### Sunwell Sponge · Who spends the light?

| Card | Status | Rule | Visible cue and choice |
| --- | --- | --- | --- |
| Twin Suns | Live | Each mark empowers two direct hits within its original 2.4s. | Favor several fast contacts. |
| Sunrise | Proposed | If a fresh, unspent mark ages 1.2s, add 12 flat damage on its first direct hit. | The center turns white. Leave space between marking and firing. |
| Afterglow | Proposed | If a swimmer dies carrying a completely unused mark, pass one use to the nearest unmarked swimmer within 3 units, for the remaining lifetime only. | One mote jumps across the gap. Pair with indirect damage. |
| Amber Pearl | Proposed · Clam | When a cutting consumes a mark and pins a survivor, take up to 1s off that Clam’s remaining regrowth, once per volley. | A gold bead returns to the shell. Place the pulse near the landing zone. |

Track Sunrise age across uninterrupted equal-strength refreshes from the same Sponge. Switching source or spending the mark starts a new opportunity on the next application. A passed mark gets no Sunrise, Twin Suns or further pass. Never replace a stronger mark.

### Cradle Clam · Cover one lane or watch two?

| Card | Status | Rule | Visible cue and choice |
| --- | --- | --- | --- |
| Pearl Feast | Live | A nearby kill within 6 units empowers the next volley for double damage. | Feed near early kills and aim downstream. |
| Split Shell | Proposed | Keep the first target. Prefer a second eligible swimmer on another route. Two successful pins on distinct routes shorten regrowth by 1s. | Two diverging trails. Cover the split from one bank. |
| Spare Pearl | Proposed | With only one eligible swimmer, keep the second cutting for up to 2s. Send it at the next distinct eligible swimmer before the next volley. | One pearl remains in the hinge. Catch staggered arrivals. |
| Pearl Guide | Proposed · Snapreed | A crest passing through a Clam-pinned swimmer continues 3 units farther, once per crest. Keep the five-target limit. | A bright seam lengthens the crest. Aim along the line behind the pin. |

A stored cutting belongs to its original volley, including Pearl Feast, and never restarts regrowth or creates another cutting. Cap the combined Amber Pearl and Split Shell reduction at 1s per volley. Keep the ordinary attack cooldown even when feeding completes regrowth.

### Reef Maw · Frontline feeding or insurance near the seed

| Card | Status | Rule | Visible cue and choice |
| --- | --- | --- | --- |
| Giant Bite | Live | Bites deal 50% more to large swimmers. | Prefer Strong beside a slow bend. |
| Ambush | Proposed | After 3s without biting during a wave, gain 1.6 reach for the next bite only. | The jaw opens further. Preview both reaches on inspection. |
| Shared Feast | Proposed | If an ally kills the held swimmer, give the Maw its normal killing-bite recovery. Earliest next bite is halfway through the original interval. | A feeding spark travels back from the ally’s kill. Reward a crossfire. |
| Brittle Shell | Proposed · Sponge | A bite spending a mark sends one fragment to the closest trailing swimmer on that route within 2.5 units for 40% ordinary bite damage. | A gold chip flies upstream. Catch a marked leader. |

Brittle Shell spends marks normally. The fragment cannot bite, hold, claim a killing-bite reset or preserve a mark. Start Ambush empty after planting. Shared Feast never refunds time twice.

### Mirage Orchid · Pull one runner back or gather two

| Card | Status | Rule | Visible cue and choice |
| --- | --- | --- | --- |
| Solo Bloom | Live | A single-target strike deals 2.5× damage. | Catch a straggler outside the group. |
| Long Stem | Proposed | Pull a lone target 1.5 units farther in the normal pull time. Stop at the entrance. | A longer tendril reaches upstream. Put damage behind the meeting point. |
| Cross Pollination | Proposed | If both targets survive to meet, the next direct hit on each within 1.5s deals 12 extra damage. | Matching petals appear at the meeting point. Cover it with direct fire. |
| Reef Perfume | Proposed · Veil | At the meeting, if exactly one survivor is poisoned, copy half its tick damage and the remaining tick schedule to its clean partner. | A green strand joins the pair. Coat one side of the bend. |

Pairs must belong to one route. Keep the once-per-swimmer pull limit. A missed meeting grants nothing. A copied dose cannot copy itself, gain stacks or extend itself. A later normal application can replace it.

### Snapreed · Shoot along the route or across the returning school

| Card | Status | Rule | Visible cue and choice |
| --- | --- | --- | --- |
| Rising Crest | Live | Each successive contact adds 25% base damage, up to double on the fifth. | Let the leading swimmer line up the others. |
| Undertow | Proposed | A crest with fewer than five contacts travels back along its own line at half strength. Hit only new swimmers, up to five total across both trips. | A pale returning ridge. Aim across bends where arrivals are staggered. |
| Needlepoint | Proposed | The first outbound contact at least 7 units down the firing line gains 60% base damage, once per crest. | One bright point on the far crest. Trade an early angle for distance. |
| Wide Wake | Proposed · Orchid | Aiming at a swimmer in an Orchid pull widens that crest by 0.6 units per side. Lock the width at launch. | A petal-shaped front. Angle across an active gathering point. |

Apply Needlepoint additively to Rising Crest. Count distinct contacts through both directions. Return from the actual end of the line, including a Pearl Guide extension. Only outbound contacts can extend the line. Count Wide Wake’s benefit only for swimmers outside the ordinary width.

### Venom Veil · Long exposure or repeated passes

| Card | Status | Rule | Visible cue and choice |
| --- | --- | --- | --- |
| Mirror Fan | Live | Sweep an opposite fan too. One dose per swimmer in a sweep. | Cover both sides of a narrow island. |
| Long Drift | Proposed | A normal dose lasts 4s instead of 3s. Each of the two extra ticks deals 40% normal tick damage. | Two faint knots trail the dose. Apply upstream and let it finish. |
| Deep Saturation | Proposed | Redosing with the same Veil adds 15% base tick damage, up to two stacks. Expiry or a different source resets the stacks. | Two bright bands form on the swimmer. Look for a returning bend. |
| Afterbeat | Proposed · Drum | The first full-speed Drum hit on a poisoned swimmer adds one normal half-second tick to the end of its dose, once per swimmer. | A green pulse follows the beat. Position Drum toward the end of the dose. |

Preserve the tick clock through refreshes. A refreshed dose replaces pending extra time. Afterbeat cannot be earned again on that swimmer. Credit it only when its extra tick lands. No detonation, simultaneous damage dump or recursive spread.

## Shared combat rules for prototypes

- **Readable benefits.** Show the mutation on the relevant model, shot or swimmer. Use brief local light and motion. Count delivered effects in the turret report. Track opportunities separately in playtests. A target already dead, an extra reach that hit nothing or a timer already ready earns no trigger.
- **Damage.** “Ordinary” or “base” here includes level, blessings, support and current spacing before criticals, marks and other mutation bonuses. Use the ordinary enemy defenses, shield rules and manta protection once. Cap damage credit at actual health removed. Direct means the existing [combat classification](../../src/game.ts), including starter primaries, Maw, Orchid, Clam and Reed.
- **Secondary damage.** New shards, taps, fragments and seed traps are indirect. Never start a new attack, consume a mark, create a bud, grant a charge or recursively trigger another secondary strike. Ordinary kills still pay pearls and feed nearby Clams. A returning Reed belongs to the original crest.
- **Control.** Respect the [existing eligibility rules](../../src/rooted.ts), including one second of immunity after hard control, no cross-route pulls and the strongest applicable slow. No refresh-on-hit pins. At full speed even an unblessed Drum can hit every 0.145s.
- **Timing.** Use simulation seconds. Preserve state through pause, speed changes, saves and upgrades. Begin each wave and each new planting without stored benefits. Selling discards stored effects, never reassigns them to a replacement. Resolve launched attacks once using their original identity. Use deterministic ties.
- **Compatibility.** Preserve current mutation IDs, saved offers, earned milestones and replay behavior. Introduce playable changes under the next combat version with the matching offer pool. Keep prototypes out of production Lineage. Under today’s accounting the full pool produces 59 entries, 177 milestones and 354 lifetime Essence, leaving 282 after all five Catalysts. Review progression before shipping that scale.

## What to test first

1. **Overdrive and Splinter.** Compare each against its opener’s existing mutation. Separate bonus strength from the effect of choosing a better site. Keep Coral as the reference.
2. **Shared Feast and Sunrise.** Test one shared recruit with each opener. A killing assist and a delayed mark should change whether players overlap their attacks. Compare with Giant Bite and Twin Suns.
3. **Split Shell and Undertow.** Check whether a fork, a merge or a returning bend changes the best orientation. Inspect missed contacts in slow motion. Try Pearl Guide only after the base interaction works.
4. **Review the remaining pool in small groups.** First challenge Breaking Wave and Wide Wake on real schools. Their timing windows may be too narrow. Retire ideas that rarely fire or always improve the same placement. Recheck draft dilution at every release.

See the [build and test workbook](mutation-playtests.md) for specific matchups and the draft simulation.
