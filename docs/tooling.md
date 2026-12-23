# Reefkeeper tools by question

[Handbook](handbook.md) · [Architecture](architecture.md) · [Performance checks](performance.md)

Run commands from the project root with Node 24 and npm. [package.json](../package.json) lists the entry points. Some files below are libraries used by those commands. Use the linked runbooks for supported flags. Research snapshots may deliberately select an older combat version.

## Get a working browser build

| Need | Command | Result or side effect |
| --- | --- | --- |
| Fresh checkout | `npm ci` | Installs locked dependencies and replaces the existing dependency directory. |
| Live edits | `npm run dev` | Vite serves source and reloads during edits. |
| Focused rules | `node --test tests/openerCombat.test.ts tests/waveTransition.test.ts` | Offline Node tests. See [test selection](architecture.md#change-recipes). |
| Full checks | `npm test` then `npm run build` | Node tests, then TypeScript checking and Vite production output in `dist/`. These do not exercise a real browser. |
| Play a fixed build | `npm run preview -- --host 127.0.0.1 --port 4180 --strictPort` | Serves the existing production build. Refresh the same origin after rebuilding. Browser progress belongs to the origin and profile. |

If the player is testing while development continues, keep their output directory untouched. For an independent snapshot run the following in one shell and use the URL Vite prints. A different port also means a separate save.

```sh
out=$(mktemp -d)
npm run build -- --outDir "$out/dist" &&
  npm run preview -- --host 127.0.0.1 --port 4181 --strictPort --outDir "$out/dist"
```

Keep track of the command, port and output directory. Stop your server with Ctrl+C when done unless the user wants it left running. Check the owner of an occupied port. Never stop unrelated work. Compare the served revision with [build identity](architecture.md#four-identities-to-record-when-reproducing-a-bug) before debugging stale behavior.

## What did a person do?

- **Watch a decision.** On a local Vite server open `/?history` or Settings → Open local play history. Press F in play to flag a moment. The turret report shows individual and species contributions. Check recorded coverage before inferring an action never happened.
- **Check placement failures.** Use [placement outcomes](playtesting.md#placement-outcomes) for counts and [software errors](errors.md) for private aggregate diagnostics.
- **Find the sample.** `npm run playtests` summarizes campaign history. Use `npm run playtests -- --balance --reef=ember` for spending and `npm run playtests -- --pairs --reef=ember` for interactions. Filter by build, run and mode using the [journal guide](playtesting.md). Keep raw personal play records local.
- **Recreate conditions.** Try `/?practice=kelp&seed=106&roster=drum,clam&check`. Practice bypasses campaign progress. `?check` alone only labels events. For older rules use a supported `combat` value from [practice.ts](../src/practice.ts). An isolated starting wallet omits earlier decisions.
- **Ownership.** In [tools/](../tools/), `playtests.mjs` is the report CLI, `reefReport.ts` aggregates reef evidence, `playtestStore.mjs` handles local batches under `~/.local/share/reefkeeper/playtests`, and `revision.ts` identifies source builds. [vite.config.mjs](../vite.config.mjs) serves the loopback collector in development and preview. Worktrees and browser profiles on the same machine account share the journal even when their saves are separate. For the Cloudflare site, [private D1 reports](remote-playtests.md) use a separate Worker and `npm run playtests:d1`.

## Which experiment answers the question?

Start with the cheapest relevant row. These examples run locally without model calls. The default comparison uses no Catalysts. Use separate matched runs for unlocked profiles.

| Question | Command | What to read |
| --- | --- | --- |
| How do the three layouts compare? | `node tools/agent/balance/charts.ts` or append a reef ID | [Matched starts](research/reef-layouts.md) with legal placements on each chart. The fixed-coordinate matrix and cluster study stay on combat 22. |
| Which cases already exist? | `npm run balance -- --list` or `npm run --silent balance -- --matrix` | Case IDs or the reviewed matrix. Neither reruns fights. |
| Does the ability work across shapes? | `npm run balance -- --lanes --team=clam+reed` | One pair on seven shapes, three levels, three schools. Remove the team filter for all singles and pairs. |
| Which wave changed? | `npm run balance -- --case=ember-bite` | First difference in the defense, triggers, leaks and outcome. |
| Does it depend on where or how I spend? | `npm run balance -- --case=ember-original --sweep=placements` or `npm run balance -- --case=crown-original-106 --sweep=upgrades` | Compare the same schedules across formations or purchase policies. |
| Can a player wait? | `npm run arena -- pace --reef=temple --seeds=106` | [Wave branches](agent-playtesting.md#test-the-pacing-of-an-authored-reef) with the same starting state. |
| What moves can an agent see? | `npm run arena -- board --reef=crown --pearls=220 --roster=coral,reed,sponge` | Structured state and legal sites. Use [scripted moves](agent-playtesting.md#inspect-or-script-moves-locally) for a reproducible command sequence. |
| Would a different card matter? | `npm run choices` | [Fixed purchases, responsive buyers and expedition comparisons](research/choice-study.md). Check which comparison you selected. |
| Can the player even get the card? | `npm run --silent climb -- --draft --count 1024` | Draft access without combat. Compare with `--refresh` on the same group. |
| Did the reviewed behavior change? | `npm run balance -- --check` and separately `npm run balance -- --cluster --check` | A difference produces a nonzero exit. Investigate both gains and losses. These are separate from unit tests. |

**Updating references writes tracked files.** Follow [reviewing a change](balance.md#reviewing-a-change). Only after explaining the full diff, `npm run balance -- --accept` replaces the main baseline and generated [matrix](research/balance-matrix.md). The separate `--cluster --accept` replaces the Crown reference. Never accept simply to turn a check green.

### Full expeditions and repeated comparisons

```sh
out=$(mktemp -d)
npm run --silent climb -- --group example --count 8 --jobs 1 --split --out "$out/base.jsonl"
node tools/agent/climb/report.ts "$out/base.jsonl"
```

This is a small offline sample. Count is per opener. `--split` varies buying policies. Start with one worker on a shared machine. Large runs can occupy several cores for a long time. The file includes a manifest and can resume matching work. Give changed settings or code a fresh file. Hold group, count, plan and buyer assignments fixed for a paired comparison. Run `node tools/agent/climb/report.ts "$out/candidate.jsonl" "$out/base.jsonl"` once both files exist. Use separate fresh groups for confirmation. See [population validation](research/climb.md#verify-fresh-draws) before making claims about targets.

### When to use a model

Use a model to look for unexpected decisions, prompt bias or a missed pivot. `npm run arena -- help` lists commands. **`arena -- codex` uses the OpenAI Codex SDK, sends game observations to a model and consumes account usage.** Choose a supported model and effort from the available account. See [agent playtesting](agent-playtesting.md) for the exact setup, repeat limits and saved files. A fresh random run and a matched replay answer different questions.

For existing arena results under `~/.local/share/reefkeeper/agents`, supply the path to `results.json` as FILE in `npm run arena -- report FILE`, `replay FILE` or `sweep FILE`. These commands compare records, replay moves or vary schedules without new model calls. Climb JSONL uses its own report above. Qualitative feedback can suggest a hypothesis. A model rating cannot establish human enjoyment.

## Source map for the harnesses

| Directory | Files and responsibilities |
| --- | --- |
| [tools/agent](../tools/agent/) | `arena.ts` dispatches commands. `play.ts` runs Trial and legal actions. `board.ts` builds observations. `pace.ts` implements scripted buyers and wave branches. `experiments.ts` handles scenarios and replay. `codex.ts` runs model decisions. `rating.ts` structures optional feedback. `emberStudy.ts` supports the archived five-wave `bench`. |
| [balance](../tools/agent/balance/) | `run.ts` selects checks, `cases.ts` defines questions, `simulate.ts` executes, `lane.ts` isolates geography and `sweep.ts` varies placements or upgrades. `compare.ts` compares with `baseline.json`. `matrix.ts` formats it. `cluster.ts` and `cluster-reference.json` cover [Crown](research/crown-cluster.md). |
| [Targeted balance studies](../tools/agent/balance/) | `choiceStudy.ts` drives `choices.ts`. `anemone.ts` tests [slow strength](research/anemone-balance.md). `availability.ts` tests [Crown access and Mirror budgets](research/crown-access.md). See [commands](balance.md#what-to-run). |
| [climb](../tools/agent/climb/) | `run.ts` schedules and resumes jobs. `plans.ts` defines intentions, `draft.ts` samples offers, `access.ts` measures plan completion. `play.ts` runs policies and `coverage.ts` handles route placement. `match.ts` constructs controlled scenarios. `crown.ts` replays earned entries. `report.ts`, `targets.ts` and `validation.ts` summarize results, evaluate goals and check evidence. |

### Specialized and historical experiments

[tools/agent/studies](../tools/agent/studies/) contains both utilities and scripts. Check `import.meta.main`, required arguments, version, fixture files and deadlines first. Several expect outputs of earlier searches or short campaigns. Labels like “live” in those studies refer to their original comparison. Use the current harness for new claims.

| Investigation | Files |
| --- | --- |
| Earned competing mutation picks, control duration and isolated reach | [mutationChoice.ts](research/mutation-economy.md), [bloomStudy.ts](research/choice-study.md), [solitude.ts](research/opener-balance.md) — links lead to methods and commands |
| Ember terrain variants, fixed plant lists and follow-ups to losses | `studyReef.ts`, `strategyStudy.ts`, `strategyChecks.ts`, `emberBalance.ts` |
| Model strategy prompts and observed combat summaries | `strategyPlayers.ts` (can call Codex), `strategySignals.ts` |
| Search placements, freeze reference layouts, compare finalists and perturb coordinates | `buildSearch.ts`, `reference.ts`, `crossStudy.ts`, `toleranceStudy.ts` |
| Compare species stats, reach, attack rate, targeting orders and role substitutions | `speciesStudy.ts`, `focusStudy.ts`, `aimStudy.ts`, `slotStudy.ts` |
| Isolate interaction timing, convoy effects, one-recruit teams and original trio contributions | `interactionStudy.ts`, `convoyStudy.ts`, `companionStudy.ts`, `originalStudy.ts` |
| Compare fixed teams, earned trios, single-species replacements and disabled contributions | `rosterStudy.ts`, `rosterReplay.ts`, `rosterControls.ts` |
| Earlier campaigns, drafts, spending in Kelp and arrival budgets | `campaignStudy.ts`, `expeditionStudy.ts`, `draftStudy.ts`, `kelpStudy.ts`, `arrivalStudy.ts` |
| Blessing timing, identical opening purchases, mid-wave spending and one-decision replays | `blessingStudy.ts`, `openingReplay.ts`, `tacticsStudy.ts`, `tacticalReplay.ts` |
| Early defense probes, per-reef openings and hypothetical triggers | [Research scripts](research/) `probe.mjs`, `opening.mjs`, `mutation-opportunities.mjs`. Check their header comments and hard-coded fixtures. |

## Visual tools

These are development pages. Use a dedicated review origin, particularly for save-backed scenes.

- [UI scene picker](ui-review.md) — `tools/ui-review.html` and `ui-review.ts`. Follow the guide for `127.0.0.1:4197` in a disposable profile. **Scene buttons replace the review expedition on that origin.** Keep player data intact. For a requested council, send only the [blind brief](ui-judge-brief.md), current screenshots and score-free context.
- [Combat lineup](../tools/turret-review.html) — `turret-review.ts` renders stages, fixed poses and volleys without a save. Try `/tools/turret-review.html?level=ember&stage=2&kinds=reed,clam,maw&pose=0.16`. Confirm changes in the game at normal distances.
- [Opening species studio](../tools/openers.html) — `openers.ts`, `opener-effects.ts` and `original-recruits.ts` support [art and motion comparisons](art/turrets/openers/models.md). Studio variants can differ from shipped effects.
- [Rooted studio](art/turrets/rooted/studio/README.md) — procedural anatomy, growth stages, poses, viewer and GLB export. In that directory `export.mjs` regenerates assets and `bundle.mjs` rebuilds the offline viewer. These write artifacts. Check the live models in src separately.
