# What makes reclaiming a reef feel rewarding?

**Direction after review.** Keep the current evolution screen. Show recovery through the behavior of the reef’s inhabitants. The Sunken Temple sequence below is a proposal for a first prototype.

## The little one comes out

I want the player to notice that **something living now feels safe enough to do something it was afraid to do before**. And I want them to recognize the spot where they made that possible.

![Three storyboard frames. A spiral shell hides beneath a folded fan. An adult peers out beside a much smaller shell. The fan opens and the little one ventures into the open to feed.](reclamation/storyboard.png)

*Rough storyboard for Sunken Temple. The orange spiral makes the same animal recognizable in all three moments. The shapes illustrate behavior only. In the game, use the same 3D materials, lighting and movement as the surrounding reef.*

1. **While defending.** At the foot of your Arc Coral a wild fan folds tight when a school passes. There's an orange spiral wedged underneath. Nothing to click, rescue or collect.
2. **After the first wave.** The spiral shifts. A head peeks out. A second, much smaller shell nudges into view. When the next school comes, both tuck back under the fan. Now you know who lives there.
3. **When you reclaim Temple.** The same fan opens wide. This time the little one ventures out past the edge of the shelter and feeds. The adult stays put. The danger has passed.
4. **When you leave.** Your Corals travel with you. The shelter and its inhabitants stay behind. That's the part of the reef you gave back.

The important moment is the third one. The player has seen a pattern twice and knows what usually happens. **This time the little one stays out.** Even a player who spends every pearl and ends with one seed health gets that moment.

### How it fits the game

The [original brief](../../README.md#working-concept) ties beauty to the player's choices. The [garden already grows](../../src/garden.ts) with [wave number and turret count](../../src/main.ts). On a win the game cuts to a [predetermined shrine garden](../../src/menu/backdrop.ts) and opens a [choice or recap](../../src/expeditionPanels.ts). Two defenses with very different placements can leave similar closing impressions.

Keep the existing **Sunken Temple reclaimed** heading, evolution cards, next-reef forecast and **Explore reef** action. The extra map, portrait and caption made the mockup busy and could make a resident look like a new recruit. Leave the screen layout and timing alone for this visual comparison. The [expedition design](../geography.md) separately calls for hiding the forecast during evolution.

The panel can cover the moment the little one comes out. Try starting the movement locally as the last school passes the fan, while the player is still watching that stretch of water. The fan begins to loosen and the little shell edges forward. If danger returns, it retreats. Once the reef is reclaimed, the little one stays out feeding. Players who choose **Explore reef** can still find it there. Let everyone else choose an evolution immediately.

- **Where life returns.** For the two-Coral trial, place a shelter beside each position occupied as the first wave begins. A planting preview leaves nothing. Nearby fans can form one continuous bed with the same inhabitants. A tight defense deserves as much life as a spread-out one.
- **When things go badly.** A destroyed or sold turret leaves its wild shelter behind. Remove the turret silhouette so there's no suggestion it was restored for free. A narrow win gets the full release. On defeat the animals stay sheltered. No death scene or ecological guilt penalty.
- **What persists.** The shelter is part of this reef. It grants no pearls, Essence, new species or bonus. Leave Lineage and the shared seed health rules alone. There is no follow-up prompt or reminder on the next reef.
- **What varies later.** Keep the shift from fear to safety, change the behavior. On Kelp, a pair that kept breaking apart under passing schools might finally cross the channel together. On Ember, a colony that closed whenever a shadow passed could keep filtering the water through the next shadow. Avoid putting the same snail family on every reef.

This works even if the entrance cluster wins. It leaves the open decisions in the [geography workbook](geography-workbook.md) with the level designer.

## Two placements for the prototype

I ran the [expedition simulation](../../src/expedition.ts) on Sunken Temple with rock checks, random seed 80, no Catalysts and default targeting. Plant two Arc Corals, start the first wave, upgrade the first Coral, then start the second wave. No shop purchases or combat orders. Advance at 1/60 second. Count direct attacks by firing turret, excluding chain jumps.

The first Coral stayed at (−4, −1). Both defenses ended each wave with 10 health and reclaimed Temple with 83 pearls. The two Corals made 60 and 24 direct attacks respectively in both layouts. The same three choices appeared. The second Coral was at (4, −7) on the upper bend in one trial and (4, 6) on the lower bend in the other. Use the two sites to see whether people remember where the shelter was.

## The smallest useful playtest

**First test the emotional idea.** Use one Temple battle with a choice between the two equally viable placements above. Compare the current growing garden with the proposed shelter behavior. Give both versions the same camera, timing, controls and reward text. Use the existing evolution screen in both versions. Try six players, alternate which version they see first, and record the first unaided response separately. Keep the sound off for at least half.

Let people advance at their normal pace. After they choose, ask **“What do you remember about the reef you just left?”** Then ask **“What, if anything, changed because of where you planted?”** Finally ask **“What did you receive?”** Let them point. Avoid mentioning safety, snails, restoration or the intended emotion beforehand.

- **Promising.** At least four of six describe a change in the residents' behavior and connect it to their own reef. Look for voluntary pauses, revisits, or comments about a particular resident. A player who moves on quickly can still care.
- **Pretty but impersonal.** Players notice color or motion equally in both versions and cannot tell you who lives there. Strengthen the earlier encounter with the animal. If the grounded version still adds nothing, try safe passage instead.
- **A mistaken objective.** Two players independently believe they must keep an animal alive or earn a new benefit. Remove the misleading cue before adding art. Never turn an inferred task into a mandatory one by accident.

**If players miss the moment**, check where the camera was when the last school passed. If the shelter was visible, test a clearer change in the fan’s silhouette. If it was off camera, try revealing the residents earlier, between waves, when players are planning their next placement. Keep the payoff legible without a forced pause or an extra explanation.

Include one costly win with a destroyed turret and the surviving bed off camera. Revisit regular players around their tenth expedition. If the effect has become a delay or an obligation, remove the interruption. These are small qualitative decision rules, not statistical claims.

## How the design was challenged

The same judging agent reviewed five rounds. Two other agents gave separate first impressions of different sketches without seeing the intended story first. Their readings exposed ambiguity. They cannot establish player enjoyment.

### Rules for another round

1. **Write the intended player observation first.** What should a player be able to point to and describe after leaving? Hold geography, player power and payout constant.
2. **Generate rival explanations.** Start with several different feelings or behaviors. Include a cheaper alternative and the current game. Keep the designer's preference out of the first judging prompt.
3. **Judge independently.** Always assess the same five questions below. Score 0 for missing or contradicted, 1 for plausible with a named risk, 2 for concrete in the proposal. Never average away a failing question. Veto forced viewing, dependence on a special build, or a new geography or economy requirement.
4. **Make the strongest objection testable.** Change the idea, show the judge a harder case, and preserve rejected work for comparison. Ask a fresh reader what one image means before revealing the brief.
5. **Stop when the next disagreement needs players.** Resume with actual observations, including the strongest counterexample. Ask the judge to keep, revise or retire the idea. A higher agent score alone is never a reason to commission production art.

The five questions ask whether players can identify a decision they made, see why life has returned, read it on a muted phone, enjoy a costly or repeated win, and test it cheaply in this build. Scores below follow that order.

### Round 1 · Six ways to make the player care

| Candidate | Scores | Judge's strongest objection |
| --- | --- | --- |
| A shoal retraces the dangerous route in safety | 1 / 2 / 1 / 1 / 2 | Miss its brief feeding stop and every defense looks the same. |
| The next seed inherits a branch from a veteran turret | 1 / 1 / 1 / 1 / 1 | A tie or a loss makes the choice of ancestor arbitrary. The branch can look like a buff. |
| Residents emerge from shelter where you planted | 2 / 2 / 1 / 1 / 2 | If the residents disappear behind the panel, the fan looks like a turret effect. |
| Revisit a reef thriving after your turrets leave | 2 / 2 / 1 / 1 / 1 | Players can finish without reopening the map. |
| A family moves to the site of the closest interception | 1 / 2 / 1 / 1 / 1 | A leak or incidental hit can determine the landmark. |
| The reef takes up the rhythm of your species | 1 / 1 / 0 / 1 / 1 | Muted play and a Coral-only opening erase much of the distinction. |

### Rounds 2–5 · Where the judge changed the idea

| Round | What we put in front of the judge | What changed |
| --- | --- | --- |
| 2 | A safe route marked by feeding stops, occupied shelters, and a before-and-after view of departed turrets | Shelters led at 2 / 2 / 1 / 2 / 2. The map of a route looked tactical. Two pictures divided the limited space. The judge challenged us to keep the number of shelters identical. |
| 3 | [First fish sketch](reclamation/early-fish.png) with two separate sites in each layout | The leader fell to 1 / 1 / 1 / 2 / 2. Fish swimming toward the seed resembled another attack. A side view erased depth. A fresh reader couldn't tell if the fish were dangerous. We dropped the fish and redid the test. |
| 4 | A fixed overhead chart and an orange spiral that changes posture | Back to 2 / 2 / 1 / 2 / 2. The new reader matched the correct sites and recognized a timid animal emerging, but initially thought the family was an unlock. |
| 5 | Actual three-choice panel with [portrait alone](reclamation/portrait.png), correct chart and swapped chart | The judge held at 2 / 2 / 1 / 2 / 2. The free choices dominate and the picture competes with the next reef's map. The judge suggested comparing against a caption. Phone comprehension remains open. |

### Archived interface experiments

The [illustrated header](reclamation/matching.png), [caption](reclamation/caption.png) and [deliberately mismatched map](reclamation/swapped.png) were temporary browser mockups. The first layout added 10–18 pixels of scrolling. A [compact version](reclamation/small.png) fit by shrinking the card artwork. The review settled the direction in favor of keeping the existing screen. These alternatives are retired.

The 144 × 48 sketches used the [Temple chart](../../public/charts/temple.webp) and actual planting coordinates. The [upper bend before](reclamation/north-before.png) and [after](reclamation/north-after.png) and the [lower bend before](reclamation/south-before.png) and [after](reclamation/south-after.png) record the spatial comparison. The sketches establish neither player recognition nor emotional response.
