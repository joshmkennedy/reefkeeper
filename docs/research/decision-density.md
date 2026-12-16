# Where does a decision matter?

[Balance method](../balance.md#evidence-for-a-change) · [Human observation](../human-playtesting.md) · [Pace command](../agent-playtesting.md#test-the-pacing-of-an-authored-reef)

Measurement plan for combat 21, December 16, 2026. **The open question is where players stop having a reason to pay attention.** A quiet wave can be the payoff for a good decision several waves earlier. This page specifies a study. It contains no new playtest results.

## Count decisions, then check consequences

Treat a decision as one opportunity to choose between plausible legal alternatives from the same state. Compare one coordinated purchase plan with waiting, one placement plan with another at equal spend, or one offered card with another. A sale and replant to cover a leak can be one rescue. Do not count every input, card hover, repeated shot or simulated branch as a separate decision.

1. Pick the time horizon before comparing. Use the next wave for a local effect and reef or expedition end for a longer bet. Preserve the starting wallet, roster, seed, enemies and earlier decisions. State which later purchases can adapt.
2. Mark a decision **consequential for survival** when at least one tested alternative changes whether the player survives the horizon. Separately count **health-sensitive** decisions when alternatives change seed health before healing. Record changes to spending, placement, triggers and future affordability separately. They can matter even when survival agrees.
3. Count an opportunity once per tested question and checkpoint. For an overall wave count, combine overlapping comparisons at that checkpoint. Keep untested opportunities unknown. If every tested choice loses, report that result and which alternatives were tried.
4. Report decisions per minute as distinct consequential checkpoints divided by total observed minutes over the same histories. Use simulated combat minutes at 1× for scripted waves and active elapsed minutes for people, including planning and menus and excluding known breaks. Publish raw counts, minutes and coverage beside the ratio. A zero count is valid. A missing time denominator is unknown.

Example only. If waiting loses, buying compactly wins and spreading wins, that preparation contributes one survival decision. If both purchases win with different health, record placement sensitivity too. Three tested branches still represent one moment for the player.

## What we can measure today

| Question | Evidence and denominator | Limit |
| --- | --- | --- |
| When does pressure begin? | In [journal events](../../src/recordPlay.ts), measure simulation seconds from wave start to first `fire`, first leak and first intervention separately. Report missing events and waves with no fire. | First fire measures approach time. Planning can happen before it. |
| Can the player bank pearls? | [Pace](../../tools/agent/pace.ts) reports `cleanWait`, `quiet` and `spendHelped` over `canWait`. Track consecutive waves without investment within one history. | Only boards with a defense can wait. A quiet row survives without damage under the tested alternatives to the current blessing, if offered. |
| Does placement matter? | Compare `layoutChangedSurvival` and `layoutChangedHealth` over `differentSites`. Record identical purchase sequences separately. | The runner chooses the best immediate health outcome with hindsight. Two tie preferences can share a history. |
| Did an intervention save the seed? | Replay from immediately before a rescue, compare doing nothing with the actual action sequence, then isolate one move if feasible. Count comparable interventions and reversals. | Removing a sale and every later action tests the entire sequence. [Earlier example](ember-strategy.md) |
| Did a mutation affect a decision? | Trace eligibility, competing offers, selection, newly discounted upgrades, activations and first changed action. Compare fixed purchases and responsive buying separately. | [Earned choices](mutation-economy.md) and forced loadouts answer different questions. |
| Where did attention drift? | Record the longest interval between strategic actions, speed, planning and what the player said afterward. Include the ends of a wave even if there were no actions. | The replay viewer compresses planning time. The journal has no attention or intent field. |

The runner does not emit an overall decision-density score. For its immediate survival comparison, collect the distinct outcomes of the available wait, compact and spread branches for each reached row. Count the row if they disagree on survival. Use the selected branch's `seconds` once. Report the number of histories reaching each wave, the number with distinct choices and losses before that wave. Analyze the two tie preferences separately when interpreting repetition.

## First comparison

Run from the repository root. Capture the revision and options alongside the output.

```sh
out=$(mktemp -d)
npm run --silent arena -- pace --seeds=106,2147483754 --json > "$out/pace.json"
```

This screens all five authored reefs independently. The default teams use Coral, later reefs get specified wallets, and Temple has one school schedule. Check other openers with explicit rosters on individual reefs. Use plausible low and high arrival budgets. Expand a suspect reef with `--seeds=schools` before generalizing. Keep Catalysts off by default. Follow up with actual earned arrivals. Never sum independent reef medians to estimate a full expedition.

Keep the [five-wave estimate](five-reef-balance.md) of 21 minutes separate from the [ten-wave study](ten-wave-balance.md) of 44.9 minutes. Both measured median winning combat at 1× on older builds. Compare the [20–35 minute design goal](../expedition-rules.md#expedition-length-and-first-victory) with actual elapsed winning play. Track 1×, 2× and mixed speed separately.

For each suspect stretch record the reef, waves, sample reaching them, seconds, decisions tested, outcomes, contrasting board and the question to ask a person. Classify the interval as rewarding, unwanted or unresolved only after observation. Prioritize repeated unwanted waits. Preserve stretches where players enjoy the payoff or knowingly take a risk.
