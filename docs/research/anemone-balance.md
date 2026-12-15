# Does Tide Anemone make the Crown cluster too forgiving?

**Keep the 52% slow and the current refresh rule.** A small reduction cost the cheaper Crown defense 12 wins while the strongest cluster stayed flawless. Halving the slow still left that cluster unbeaten and eliminated a successful Kelp strategy that uses no Coral. We held Coral damage constant, so its independent contribution remains an open question. This study changed no gameplay.

## What changed across the same 32 schedules?

Each cell shows **clears / flawless clears** out of 32 attempts. A flawless clear means zero leaks across ten waves. The number in parentheses is the starting purse.

| Opening | Current 52% | 46% | 26% | 52% without refresh |
| --- | ---: | ---: | ---: | ---: |
| Crown · Coral, Anemone and Pod near the seed (294) | 32 / 32 | 32 / 32 | 32 / 8 | 32 / 32 |
| Crown · same five sites, all level two (243) | 32 / 0 | 20 / 0 | 2 / 0 | 32 / 0 |
| Crown · same trio spread across approaches (294) | 18 / 0 | 18 / 0 | 18 / 0 | 18 / 0 |
| Crown · Snapreed replaces Pod near the seed (294) | 32 / 32 | 32 / 32 | 16 / 0 | 32 / 32 |
| Kelp · Venom Veil and Anemone (135) | 32 / 32 | 32 / 32 | 0 / 0 | 32 / 32 |

**Crown's cheaper defense depends on the opening school.** At 46%, all 12 losses started with school 51. Four eastern crabs slipped through, up from two at 52%. That left two health instead of six. All eight schedules that followed with school 52 ended on wave two. Four of the eight that followed with school 53 ended on wave five. Every schedule opening with school 50 survived. A four-schedule pilot missed the two wins the cheaper opening could still earn at 26%.

**A smaller slow gave the spread formation no advantage.** At both reduced strengths its health matched the current game wave for wave on every schedule. By contrast, the 294-pearl cluster's mean ending health fell from 10 to 5.5 at half strength, even though it still won every time. This could matter to a player arriving with an injured seed. All attempts here started at ten health.

**The biggest cost fell on other teams.** At 26%, every Kelp specialist run first leaked a crab in wave two. Eight runs apiece ended on waves four, seven, eight and ten. The Crown Snapreed opening lost half its schedules, all on wave five. The original trio still had enough damage to finish every schedule at those same Crown sites.

**Letting each slow expire before another can apply changed zero wins in 160 matched attempts.** Only the 243-pearl Crown defense changed its health curve, on 16 schedules. Mean ending health fell from 7.5 to 5.5. The current rule already prevents multiple Anemones from adding their slow percentages together. Repeated hits can extend the time a swimmer stays slowed.

## How we tested

Internal study at `b40c671`. The [Crown study](crown-cluster.md) lists the exact sites, levels and purchasing rules. The 294-pearl trio spends 285 to start with one level-three Coral and four level-two plants. The 243-pearl plan starts with all five at level two. The spread plan changes both starting positions and later site selection. Those differences stay fixed across slow settings within each row. The buyer reinvests between waves as funds allow and prefers haste, then power, then reach. All runs use zero Catalysts, mutations and supports. No mid-wave purchases.

- First screen eight openings with four schedules each at 52%, 46%, 40%, 36%, 32%, 26% and 52% without refresh. The schedules use seeds 106, 963 and their high-bit complements. On these four draws the original trio cleared Ember and Mirror flawlessly under all seven rules. The two-species Veil opening lost Ember under every rule. These three cases only had the short screen.
- Then cover all 32 distinct schedules for the five rows and four rules above. Each reef has two choices for each of the first five schools and five fixed late waves. Count the four pilot draws once. The study covers 784 distinct combinations of opening, rule and schedule, including 140 matched results reused from the prior Crown study after checking the four overlap draws in each cohort.
- Changing strength affects only the movement penalty. Anemone still deals its normal damage and applies the slow status. The refresh experiment leaves the first hit at 52% and ignores attempts to extend an active slow, even from a single plant. Attack cadence and damage stay unchanged.

These isolated reefs measure specific defenses. They cannot tell us how often real expeditions can afford the opening or how rewarding it feels to discover. Before changing either turret, check how frequently players reach Crown with the right roster, at least 285 pearls and enough health to survive a less precise placement.

## Four-schedule screen

Clears out of four on the same two pairs of opposite draws. Use the full table above for decisions. Intermediate strengths here only show where to look more closely.

| Case | 52% | 46% | 40% | 36% | 32% | 26% | 52% without refresh |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `control` | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| `budget-243` | 4 | 3 | 2 | 2 | 0 | 0 | 4 |
| `spread` | 2 | 2 | 2 | 2 | 2 | 2 | 2 |
| `reed-for-spore` | 4 | 4 | 4 | 4 | 4 | 2 | 4 |
| `kelp-veil` | 4 | 4 | 4 | 4 | 4 | 0 | 4 |
| `ember-original` | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| `mirror-original` | 4 | 4 | 4 | 4 | 4 | 4 | 4 |
| `ember-veil` | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## Repeat the comparison

Use Node 24 from the repo root. The [offline runner](../../tools/agent/balance/anemone.ts) loads one rule per process. It leaves the source files, saved balance reference and browser preview alone.

```sh
for rule in current 46 40 36 32 26 expiry; do
  node tools/agent/balance/anemone.ts --slow="$rule"
done

for rule in current 46 26 expiry; do
  node tools/agent/balance/anemone.ts --slow="$rule" --all
done
```

Use `--case=budget-243 --all --slow=46 --json` for the first leaks, purchases and health by wave on the cheaper opening. Other case IDs are `control`, `spread`, `reed-for-spore`, `kelp-veil`, `ember-original`, `mirror-original` and `ember-veil`. Without a case, `--all` runs all schedules for the five main comparisons.
