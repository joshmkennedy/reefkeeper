# First desktop playtest

[Design goals](design-principles.md) · [Local journal and reports](playtesting.md) · [Pacing measures](research/decision-density.md)

**Proposed protocol. No participant results yet.** Start with five people new to Reefkeeper, including people with different levels of tower defense experience. Find out whether they can explain a setback and choose to try a different idea. This small group can expose problems worth reproducing. It cannot establish a population win rate.

## Before the session

1. Freeze one desktop production build for the group. Record its served build ID, combat version, browser and viewport. Follow the [isolated preview instructions](tooling.md#get-a-working-browser-build). Use a fresh browser profile per participant. Preserve existing saves and never clear a player's Lineage.
2. Start with no Catalysts, normal expedition randomness and no prescribed opener. Keep the same profile across retries. Record unlocks if the player buys any later. Separate first attempts from returning play.
3. Leave time for planning and a voluntary retry. Reserve about 75 minutes as a scheduling estimate. A player may stop sooner or resume later. Record a time limit or interruption explicitly.
4. Explain what will be recorded and get permission before collecting play data. Use a participant code. A local Vite preview automatically journals play on the host. Profiles isolate saves but share the host journal. For a notes-only session use a static build without the collector. On the Cloudflare site, [campaign sharing](remote-playtests.md) defaults on. Uncheck it on the title screen before play for a notes-only session. Keep raw records private and agree on retention and deletion.

## Read aloud before play

> Please play as you normally would. You can stop whenever you like. We're testing the game. I'll stay quiet and take notes. If something stops working, please tell me.

Do not mention replay, the desired duration, preferred strategies or any combination. Let the player choose speed, read the interface and make mistakes. Help with a technical blocker if necessary and record exactly what help was given.

## Observe before asking

| Moment | Write down |
| --- | --- |
| Opening | What the player examined, first purchase and location, any hesitation about controls or the opener |
| First pressure | Reef, wave, gate or branch, what escaped, the response and anything the player said spontaneously |
| Quiet stretch | Start and end, speed, what they watched or did, spending before and after. Leave motivation blank until confirmed. |
| Draft or shop | The actual alternatives, choice, any skipped stop, next changed purchase or placement, whether the effect was noticed |
| End or exit | Result, time, next action and any spontaneous explanation. Distinguish a defeat, deliberate restart, interruption and voluntary stop. |

At the first natural ending, give the player room to act. Stay silent while they explore the recap. If they finish, start the interview. If they begin another expedition, wait until the changed decision is observable or they stop. Avoid prompting them to replay.

### Score the replay observation

- **Opportunity.** Count a participant once if they reach a win or defeat with time and access to start again before any interview prompt. Record everyone enrolled, including early exits and people without this opportunity.
- **Voluntary retry.** They commit to a new expedition through **Defend reef** on their own. Opening the picker, continuing an existing save or accepting a suggestion does not qualify. Record deliberate mid-run restarts separately.
- **Deliberate change.** Identify a changed opener, placement, purchase, target or draft decision and the player's reason. A different random hand alone is insufficient. If intent or the action is unclear, mark it unknown. A stated plan and a follow-through are separate observations.

Report both retry and retry-with-change counts over all five participants and over those with an opportunity. **Three of five voluntarily trying a deliberate change** would be encouraging in this first round. This is a proposed signal, never a release threshold. Report early exits even when the opportunity rate looks strong.

## Interview afterward

1. What happened near the end? What did you think caused it?
2. When did you first have to rethink your plan?
3. Was there a stretch where you were happy to watch? When did you wish something would happen?
4. What did you save for or decide against buying?
5. Which plant or card surprised you? How could you tell it helped?
6. If they tried again, what did they change and why? Otherwise, what would they want to try if they returned?

Keep the answer in their words. Compare it with the actual route, offers, spending and leaks afterward. A mismatch between what happened and what the player understood can indicate a feedback problem.

## Copy for each participant

```text
Participant code / genre familiarity / recording permission
Build / combat version / device / profile / starting Catalysts
Run ID and seed if available / opener / final deployed species
Attempt number / result / furthest reef and wave / reason for stopping
Elapsed play / planning / combat / breaks / speed changes / missing time
First challenge / first leak / player's account / observed cause
Quiet interval / what they were waiting for / evidence
Offer or purchase / expected benefit / what they noticed
Opportunity to retry / spontaneous retry / changed action / stated reason
Assistance or interruptions / unanswered questions
One event to reproduce / one observation against our interpretation
```

Use the [journal guide](playtesting.md#review-a-recording) to match records by run ID, build and time. Save a private session note separately. The journal has no reliable participant identity or intent field. A missing run is unknown.

## After the group

Summarize recurring moments, contrary cases and the strongest candidate for a matched replay. Link the specific evidence to the [experiment list](research/gameplay-experiments.md). Keep individual records out of the repository.

Report time from first reef entry through victory, including active planning, separately from combat-only time. Split wins, losses, unfinished attempts and long breaks. For first victory, count distinct expeditions through the winning one. Report players still without a win and how far they got. The [20–35 minute and third-to-fifth attempt goals](expedition-rules.md#expedition-length-and-first-victory) need longer follow-up if this group stops early.
