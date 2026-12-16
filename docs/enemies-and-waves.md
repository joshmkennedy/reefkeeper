# Enemies and waves

**Design decisions · December 13, 2026.** Use this page for the intended game and [enemy attributes](enemy-attributes.md) for the current browser build. See the [glossary](../CONTEXT.md#enemies) for shared terms.

## What players can learn

**Predictable movement.** A species and variant always have the same base swim speed. A player who learns how fast a large crab moves on Temple can rely on it on Crown. Tune each reef through the shape of its routes, the number and mix of swimmers, and which lanes they take. See [base swim speed](enemy-attributes.md#base-swim-speed).

Each reef has a permanent ecological theme. A returning player should recognize the threats they prepared for and still have a reason to reconsider where to plant. The particular families present and their numbers can change between expeditions.

Swimmers interact through their natural behavior. A manta shelters other swimmers. A jelly can leave a gap in the defense just as a school of darts arrives. Players can exploit those relationships through placement and targeting. Show the cause and effect in the water so they can learn what happened.

Some effects last only while swimmers are together. Others persist for the rest of a swimmer’s journey, such as a crab losing its shell. Reserve a complete transformation into a different threat for a future exceptional case.

## Enemy growth

The reef determines the growth stage of each family present. Standard and large variants at the same stage share their abilities. Each family has a fixed identity across expeditions. It can gain **at most one specialized ability**, which persists at later stages. The dart stays simple throughout.

The five reefs now use all five [growth stages](enemy-attributes.md#growth-stages). The specialized abilities below are design decisions for future tests. The last column suggests where to try each one. A swimmer can already appear in its mature form without that ability.

| Family | Innate behavior | Specialized ability | First appearance to test |
| --- | --- | --- | --- |
| Dart | Fast swimmers that threaten in numbers and exploit gaps in a defense. | None | — |
| Jelly | Travels in close schools. | **Discharge** briefly disables turrets near the spot where the jelly dies. A distant turret can attack safely if it stays outside the pulse. | 3 · Ember Crown |
| Puffer | Inflates after a hit it survives, then dashes. | **Overinflation** makes it swell visibly larger and slow further before a faster, longer dash. The swelling gives the player time to see the danger coming. | 4 · Shardback |
| Crab | A slow, durable swimmer protected by its shell. | **Shell Molt** sheds the shell at low health. The exposed crab loses protection and moves faster for the rest of its journey. | 4 · Thornback |
| Eel | Briefly stuns a turret it crosses. | **Chain Shock** jumps from that turret to nearby turrets. Each successive stun is shorter. Spacing can break the chain. | 5 · Stormcoil |
| Manta | **Protective Canopy** transfers some damage from swimmers beneath its wings to the manta. | **Schooling Instinct** gathers nearby swimmers under its wings. They adjust their speed to join it and stay together, then resume independent movement when it dies. | 5 · Night Choir |

**Practice experiment.** [Large Ember Crown discharge](research/2026-12-16-preflight.md#step-7--large-ember-crown) tests a narrower variant of the proposal. It requires an explicit practice link. Ordinary battles retain the current rules.

**Manta protection replaces the speed boost at every stage.** A swimmer can enter or leave the canopy. Only swimmers under the wings share damage, and protection ends when the manta dies. Speed matching belongs to Schooling Instinct alone. Area attacks can put the manta at risk by hitting several sheltered swimmers together.

**Crossings.** Each swimmer damages each exposed turret once, even if a pull takes it back across the same spot. In new battles the swimmer loses 35% of its speed for 0.8 seconds, even if the turret breaks. Another crossing during that interval still damages the second plant but gives no extra delay. Tide's stronger slow takes precedence. Only Tide activates its damage mutations. A reef already in progress keeps its saved movement rules. Species-specific delays and local detours remain open for testing.

Swimmers pursue the seed and may interact opportunistically with nearby turrets. Save more disruptive interactions for mature forms. Contamination, briefly clogging a turret and opportunistic predation remain ideas for later families. Leave parasitism out.

## Wave composition

Generate waves within each reef’s theme. Vary the mix and counts of swimmers, their grouping and timing. Successive waves build on the same theme. The **final wave serves as the boss encounter** through the difficulty of the combined schools. A separate boss or exceptional size tier is outside the current scope.

All swimmers arrive through visible gates. Choose an evolution before seeing the next reef’s forecast. Once there, show portraits and counts before each wave and let the player decide when to start. Leave the timing of interactions and potential solutions for the player to discover. See [reef geography](geography.md) and [expedition rules](expedition-rules.md).

**Example for testing.** A reef could introduce mature jellies with room to observe Discharge. A later wave could send darts through the opening a pulse creates. The final wave might pressure both rims at once. On replay, different counts or supporting families could change which rim merits a distant turret. This example does not assign a permanent theme to any reef.

## Open for playtesting

- **Reef populations.** Choose each reef’s signature families, possible supporting families and population ranges. A difficulty budget for combinations is one option. Check pearl income alongside difficulty because large swimmers drop twice as many pearls as standard ones.
- **Manta.** Test the 25% transfer and nearest-protector rule. Decide which swimmers join a school and how many can fit.
- **Other families.** Try refreshing the Discharge timer on repeated pulses. Compare a 1.5-second inflation and 2.4-second dash with the [current puffer](enemy-attributes.md#damage-and-speed). Try molting at 30% health and limiting Chain Shock to three additional jumps. These are starting points for separate tests.
- **Opening matchup.** An enemy particularly effective against Arc Coral is a [proposal for returning players](research/returning-to-temple.md#ideas-to-keep-open). The current expedition still gives every player Arc Coral as their only starting species.

## Current browser build

Fresh expeditions have **five reefs with ten waves each**. The table counts every swimmer, including large ones. Clear waves 1–9 to choose a blessing after each. Every reef opens with an empty board and no blessing. Survive wave 10 to reclaim the reef.

| Reef and stage | Waves 1–5 | Waves 6–10 | How the schools arrive |
| --- | --- | --- | --- |
| 1 · Sunken Temple | 10, 17, 18, 20, 23 | 27, 30, 34, 37, 41 | A single gate introduces darts, then mixed schools. Crabs appear in wave 3, eels in wave 4 and mantas in wave 5. |
| 2 · Kelp Chasm | 16, 19, 22, 25, 28 | 32, 35, 39, 43, 48 | A small group skips the basin. A late departure can reach the eastern hook alongside the main school. |
| 3 · Ember Atoll | 19, 23, 28, 32, 37 | 41, 45, 49, 53, 57 | The fork separates the two rims almost immediately. Which side carries the heavier group can change between waves. |
| 4 · Mirror Shoals | 22, 26, 30, 34, 39 | 43, 47, 51, 55, 59 | The west and east gates release groups at different times. Later waves can open on both sides together. Survivors share the narrows. |
| 5 · Crown Trench | 22, 27, 31, 36, 42 | 46, 50, 54, 58, 62 | Three gates feed separate trenches. Staggered releases give way to overlapping pushes. The routes meet at the seed. |

Temple’s ten schools are fixed. On each later reef the [expedition seed](../src/encounters.ts) selects one of two [authored schools](../src/schools.ts) for each of waves 1–5. Waves 6–10 follow a fixed sequence with different arrival timings and lane assignments on each reef. Each pair has the same total headcount and number of large swimmers, so a perfect clear earns the same kill income. The families, routes, grouping and release times can differ. Reloading keeps the draw. Earlier three-reef saves keep their shorter schedule.

The forecast lists portraits and counts for each route in order of first entry. During combat, swimmers can overtake each other. A difference in speed, a shortcut or a slow can change which group reaches a bend first. The [reef guide](geography.md#current-browser-build) describes the forks and shared stretches.

In [combat](../src/game.ts), mantas protect nearby swimmers, crabs rely on health, and crossing an exposed turret costs speed. [Enemy forms](../src/enemies/progression.ts) change name and appearance with the reef. Protective Canopy is playable. Schooling Instinct and the other new advanced abilities remain planned.

The [layout and wave comparisons](research/reef-playtests.md) record earlier simulations on the short route.
