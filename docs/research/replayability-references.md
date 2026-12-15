# What makes a familiar reef worth playing again?

Internal design research · December 14, 2026 · Combat version 3

**Try changing what arrives at a familiar bend first.** In [48 paired Ember starts](five-reef-balance.md), the central defense cleared 43 times and the spread defense cleared 16. The spread defense never won alone. A useful new school would give a player who knows the center a reason to look upstream.

## What other games do

| Question | First-party evidence |
| --- | --- |
| Can a bend support several plans? | [Rogue Tower](https://store.steampowered.com/app/1843760/Rogue_Tower/) lets players influence how routes grow. Path length affects whether enemies arrive separately or converge for area damage. |
| Does a harder reef need more waves? | [Kingdom Rush 6](https://www.ironhidegames.com/News/Details/504) offers a single elite wave and a three-wave Blitz with faster enemies and more income on the same stages. [Bloons TD 6 update 25](https://steamcommunity.com/games/960090/announcements/detail/5736998873819063403) fixed the composition of standard freeplay rounds 101–120 to make late challenges more consistent. |
| What makes a fork meaningful? | [Monster Train](https://store.steampowered.com/app/1102190/Monster_Train/) attaches different benefits to locations, including recruitment and card duplication. [Riftbound’s developer roadmap](https://steamcommunity.com/games/1588340/announcements/detail/3655271993671627278) describes branching routes to shops specializing in different upgrades. |
| How can players learn defenses? | [Kingdom Rush Battles](https://support.ironhidegames.com/support/solutions/articles/4000223666-armor-types-breakdown-kingdom-rush-battles-guide) lets players inspect an enemy and uses distinct shield colors for physical armor and magic resistance. |
| Whose results count? | [Riot’s 2019 balance framework](https://www.leagueoflegends.com/en-us/news/dev/dev-champion-balance-framework/) evaluated four audiences separately. It put more weight on selection and ban behavior where elite and professional games offered less reliable win-rate data. |

These sources document mechanics and design intent. Whether players enjoy the tradeoffs in Reefkeeper remains an open question.

## Experiments worth trying

1. **Change the moment of contact.** Keep Ember’s landmarks, enemy totals, bounties and opening budget fixed. Try the same escorts arriving together under a manta at the center, then arriving far enough apart for one school to be intercepted before it gets shelter. Telegraph the difference in the forecast. Compare the center, both rims and one early guard plus a central finish. Look for a reversal in which plan protects more seed health. A bigger crowd could actually make Coral chains and Spore blasts at the center more efficient.
2. **Separate duration from income.** Take the same wave-five board into an optional sixth wave. Compare a dense rush with a longer stream of the same swimmers. Then vary the extra pearls separately. Ask what the player bought, where they planted it and why. Try waves seven through ten if the added investment creates a fresh decision. The [current median scripted victory](five-reef-balance.md) already takes 21 minutes of combat at normal speed before menus.
3. **Clarify the map before changing its stakes.** [Inspecting shop stock is free](../expedition-rules.md#agreed-shop-design). Highlight the focused destination in gold, show the other branch faintly, and keep the shop’s onward path visible. Show shells earned and the next spending opportunity. Ask the player to reach Kelp without shopping, then to inspect the offers and save every shell. These test two different intentions.
4. **Give recruits a visible opportunity.** The [six named family bonuses](../../src/game.ts) all favor the original three species. The [scouting panel](../../src/hud.ts) explains the Puffer’s dash vulnerability, but [the guide](../../src/waveGuide.ts) always headlines Coral against Puffers when it’s in the roster. Try a school where one early hit starts the dash and a guard farther along can exploit the 40% area bonus. Compare Reed or Veil as that second guard against planting another Coral. Can a player spot the opportunity in the water? Can a roster that missed both recruits still respond?
5. **Keep room for surprise.** Report first-time players, returning players and scripted strategies separately. For each species count offers, recruits, actual plantings and wins. Reserve unseen draws for the final comparison. Save surprising wins for inspection before making any balance change. A player discovering a new answer is one of the outcomes we want.
