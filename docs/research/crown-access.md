# How often can a player assemble the Crown opening?

**A player pursuing the team can often recruit it. Saving on Mirror's final wave made the largest difference to affordability in this sample.** Keep today's balance while checking whether saving is too safe on less comfortable Mirror starts.

This internal study uses gameplay at `8ee98ba`. The [original Crown opening](crown-cluster.md) costs 285 pearls for Coral, Tide Anemone and Spore Pod. [Snapreed can replace Pod](anemone-balance.md) for a 279-pearl opening. Access means owning the required species and, in the combat comparison, having enough pearls before planting. We never require players to use these sites.

## How often do the cards line up?

The same 20,000 expedition seeds per row, no Catalysts. We assume every earlier reef was cleared. Each target column is a separate decision policy. The flexible player takes either partner and prioritizes Anemone, then Pod, then Snapreed when choosing between missing species. No future cards are visible.

| Recruitment decisions | Pod team by Crown | Snapreed team by Crown | Either team by Mirror | Either team by Crown |
| --- | ---: | ---: | ---: | ---: |
| Free evolutions only | 37.37% | 38.97% | 38.98% | 55.62% |
| Also buy wanted recruits on the initial shelf | 58.12% | 58.50% | 57.97% | 74.48% |
| Also refresh up to once at each shop | 75.13% | 75.18% | 74.73% | 87.42% |
| Initial shelf plus taking other free recruits on misses | 30.54% | 31.18% | 47.90% | 47.90% |

The first three policies prefer a mutation on a miss, keeping slots open. The last takes the first available recruit on a miss. A full roster closes recruitment. No shells go to repairs, supports or mutations. A refresh requires enough shells left for a recruit. These are deliberate attempts to assemble teams. Players taking useful alternatives may do better in combat.

With flexible targeting and refreshes, 14,945 had the team by Mirror, 1,361 more completed it at the last evolution and 1,177 at the last shop. That makes **17,483 of 20,000** for an average spend of 2.72 shells across all attempts. Separately, with every Catalyst unlocked, the same strategy succeeded on 18,442 draws (92.21%). The exact Pod team rose from 15,025 to 16,721.

The [runner](../../tools/agent/balance/availability.ts) settles an empty final wave for each skipped reef. The game handles its own bounty, evolution, shop, purchases and refreshes. Every clear bounty alone covers the most expensive plant and two Corals, so more pearls cannot affect current offer eligibility. The runner checks that assumption. These simulated wallets carry no evidence about actual savings. The samples use the game's 32-bit generator starting at 9481, with the same sequence repeated for every policy.

## Can players afford it without losing Mirror?

Start Mirror with 196 pearls and ten health, no Catalysts. Buy compactly in roster order through wave nine. Prefer attack speed, then damage, then range. After the final blessing, copy the same board and either continue the usual purchases or bank every remaining pearl. Play wave ten in both copies. Count the actual Mirror bounty once.

| Mirror starts | Cleared buying / saving | Pearls buying | Pearls saving | Team and money buying / saving |
| --- | ---: | ---: | ---: | ---: |
| Pod trio with no mutations | 32 / 32 | 256 | 360 | 0 / 32 |
| Snapreed trio with no mutations | 32 / 32 | 242 | 354 | 0 / 32 |
| Flexible recruitment with refreshes | 32 / 32 | 240–258 | 354–376 | 0 / 28 |

Each row covers every Mirror schedule once. The fixed teams isolate the spending decision. The flexible row selects the first seed for each distinct Mirror schedule from the draft sample, before inspecting recruits. It carries earned recruits, mutations and unspent shells into Mirror, then uses the real final evolution and shop after combat. Only starting health and pearls are standardized. Of these 32 teams, 25 were complete entering Mirror, three finished recruiting afterward and four still lacked a recruit. Every final roster agreed with the corresponding combat-free prediction in both branches.

**28 of 32 measures readiness from these Mirror starts.** The study skips combat on the first three reefs. It cannot estimate survival from Temple, how often people arrive with 196 pearls, whether they recognize the savings opportunity, or whether they place and win with the formation. The three rows overlap in schedules. Don't multiply the draft and combat rates.

The next useful test is to branch from recorded ten-wave Mirror arrivals with their actual health, pearls and boards. Compare how often saving sacrifices health, loses the reef or makes a stronger opening possible. The local Crown recording available during this study ended at wave five under an older build.

## Repeat offline with Node 24

```sh
node tools/agent/balance/availability.ts
node tools/agent/balance/availability.ts --catalysts=all
node tools/agent/balance/availability.ts --mirror --json
```

The first command runs 12 recruitment comparisons on 20,000 seeds each. Use `--count=1000` for a quick screen. The Mirror command always uses all 32 schedules per row and forks only the final decision. Omit `--json` for a summary. These experiments are separate from the routine regression check.

## Refresh correction in version 5

The previous figures describe the original refresh sequence. Adjacent refresh numbers produced related random states. On Kelp with Coral and Anemone, seeds 0 through 9,999 showed Snapreed after Pod in 0 of 1,467 first refreshes and after Maw in 696 of 1,381. Mixing the refresh seed separately moved those counts to 233 and 203. Each opening recruit now led to all six eligible replacements in that sample. Initial shelves, free evolutions, prices and eligibility are unchanged.

Repeating the 20,000-seed comparison without Catalysts, the targeted refresh policy assembled the Pod team on 14,792 draws (73.96%), the Snapreed team on 14,778 (73.89%) and either on 17,177 (85.89%). Those are recruitment opportunities assuming survival. The flexible policy with no refresh still completed 14,896 teams (74.48%). The Mirror combat comparison above remains historical.
