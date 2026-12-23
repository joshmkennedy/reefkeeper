# Reefkeeper · The geography of a good defense

**Design workbook · December 13, 2026**

What would make you pan past a perfectly good entrance and think, *I want to fight here*?

Start with **1, 5, 9, 13, 17 and 21** for a first pass. Each opens one area. Then return to the harder cases. Choose a letter, combine ideas or write your own answer. Use the follow-up to name an exception that would change your mind. The recommendations are proposals. Your answers will shape the design.

| Area | Questions | First decision |
| --- | --- | --- |
| [Geography](#geography) | 1–4 | When should clustering win? |
| [Terrain](#terrain) | 5–8 | Should the environment change how turrets or swimmers behave? |
| [Routes](#routes) | 9–12 | What makes a fork worth defending? |
| [Encounters](#encounters) | 13–16 | Can threats start behind the front line? |
| [Exploration](#exploration) | 17–20 | What would you risk a safe victory to discover or protect? |
| [Replayability](#replayability) | 21–24 | How much should change when you return? |

## Before you start

**Where the game stands.** The [expedition](../expedition-rules.md) spans eight waves across Temple, Kelp and Ember. Turrets and pearls travel with you. Shared seed health makes a leak here matter on the next reef. Mirror and Crown are [additional layouts](../../src/layout.ts) outside the playable route. Examples using them are thought experiments. The [rooted defenses](../art/turrets/rooted/README.md) are concept art.

**Kelp Chasm.** In two simulations of its last wave, a fourth turret stayed with the entrance group or moved to a later bend. It was the same level-one Arc Coral at the same cost. The entrance cluster finished with **5/10** shared health after recovery. The split defense finished with **9/10**, nearly 14 seconds sooner.

**Ember Atoll.** In a separate winning expedition, the farthest any swimmer traveled was **25.2 units**. The path divides at about **30**. Across three waves, nobody reached either branch. Is that a victory worth celebrating, a missed opportunity, or both?

These are individual simulations. They show what a strategy can do. Only players can tell us which choices they enjoy. [See the test setup](#test-setup).

## Geography

**What makes one stretch of the reef worth defending?** Picture the same reef through the eyes of a player with two Corals and a player with a Pod and an Anemone.

[Bad North](https://www.badnorth.com/press-kit) gives the player control over positioning while units handle the fighting. Use that distinction here to decide how much of a wave you want to win before it starts.

### 1. Should an exceptional entrance cluster still be able to win?

You spent two reefs assembling a combination that wipes out Ember’s first school at the gate. You can see the entire caldera beyond it. What should the game let you get away with?

- **A. Yes, even for an entire expedition.** Finding a combination that overwhelms the reef is one of the rewards of learning it.
- **B. Sometimes.** Let the cluster dominate favorable waves. Give other waves a reason to reconsider where it goes.
- **C. Only on the opening reef.** Later reefs should always require coverage in more than one place.

**My recommendation — B.** Let a remarkable build win spectacularly. I’d worry when a player can repeat the same placement with several ordinary builds and never look at the route.

**Push further.** If that cluster wins all of Ember but misses a beautiful optional reward, would you feel the level did its job?

**Your answer** · **Agreed direction.** An exceptional entrance cluster can win, but it should not be the easy default. Teach adaptation through clear waves and discoverable reef synergy rather than an artificial ban on clustering.

### 2. What should pull you away from the gate first?

You arrive at Kelp with two surviving Corals and enough pearls for one new turret. Which feature would make you stop looking at the entrance? Pick one primary reason and, if useful, a second.

- **A. A clever angle.** One bank lets a turret reach the same school twice.
- **B. A local advantage.** A sheltered pool keeps enemies in range longer.
- **C. Territory to reclaim.** Restoring a distant bed brings a dormant patch of reef to life and opens new space.
- **D. A distant threat.** A visible egg ribbon will hatch behind the first defense.
- **E. An opportunity.** A nursery survives if you intercept a school before it reaches the cove.

**My recommendation — A, then E.** Spotting the angle gives the player credit for reading the map. A nursery gives them a reason to accept weaker coverage elsewhere. I’d save compulsory hatches for waves where I want to break a routine.

**Push further.** If the player already has enough damage to win, which of these would still make them move?

**Your answer** · **Inferred from the design discussion.** A useful angle, range overlap or another discoverable reef synergy should draw attention away from the gate. Do not add an in-reef objective to make players move.

### 3. How much should your build change your favorite location?

A Spore Pod does its best work against a dense pack. The [Stowaway mutation](../../src/mutations.ts) lets a survivor carry a bud until a direct Coral hit bursts it. An immediate hit works today. There is no requirement to carry it a certain distance.

- **A. Keep the best bends broadly useful.** Change the species and targeting at a familiar spot.
- **B. Let different builds prefer different bends.** A Pod can exploit a merge, while two Corals can cover successive turns.
- **C. Let combinations change the value of distance itself.** A bud could grow stronger during travel, at the risk of losing its carrier.

**My recommendation — B first.** Let a player discover that a Coral farther along can burst the bud among fresh arrivals. If the immediate burst always wins, try a short maturation period and see whether it creates a choice.

**Push further.** Would slowing the carrier count as clever preparation if it matures the bud without moving it very far?

**Your answer** · **Agreed direction.** Different builds should favor different positions, and the same reef synergy can reward them differently. For example, a Tide Anemone and Spore Pod might exploit bunching where an Arc Coral build values coverage. These illustrate the direction, not new implemented effects.

### 4. How much of a winning defense should survive a change of reef?

A player raised a pair of Corals and learned exactly how far apart to place them. Both survive Temple and can redeploy free. What should they carry in their head when they reach Kelp?

- **A. A formation.** The pair still works together. The puzzle is finding a place for it.
- **B. A relationship.** Keep the first Coral building charge and the second catching survivors, but change the spacing and location.
- **C. A collection of tools.** Make the player willing to split, sell or replace the pair completely.

**My recommendation — B.** A player should recognize the pair they raised and discover a new use for it. Forcing a sale every reef would make carrying survivors feel hollow.

**Push further.** Would you feel clever or cheated if the best move on a new reef were to sell your favorite level-three Coral?

**Your answer** · **Agreed direction.** Familiar bend-based reef synergies can recur, and familiar turret relationships may work again in new positions. Preserve variety: some synergies should distinguish a particular reef, without guaranteeing every combination a favorable opportunity on every reef.

## Terrain

**What should the seabed actually do?** Free placement stays the starting point. A player should be able to explain an advantage by pointing at something in the water.

[Rogue Tower](https://store.steampowered.com/app/1843760/Rogue_Tower/) rewards elevation with damage. [Defense Grid 2’s lead designer](https://blog.playstation.com/2014/10/09/defense-grid-2-on-ps4-how-to-build-a-tower-defense-game/) describes spending resources to move parts of a map. Those give us two different roles for terrain, a feature to recognize or a feature to change.

### 5. What should a player notice about the ground before planting?

Two banks cover the same stretch of Ember. One sits beside a warm vent. The other lies inside a quiet pocket of water.

- **A. Only the shape matters.** Rocks affect placement. The route determines how long enemies stay in range.
- **B. The bank changes the turret.** Heat accelerates firing. Shelter protects an exposed turret.
- **C. The water changes the school.** A jet pushes swimmers along, while a quiet pocket lets the rear catch up.

**My recommendation — C.** One visible change in swimming speed can help a Pod catch a group and make a Coral lose its third strike. That gives the two builds a reason to disagree about the same site.

**Push further.** Can you describe what the vent does to a friend without opening a tooltip?

**Your answer** · **Agreed direction.** Shape and placement come first. Remain open to discoverable terrain effects that favor particular species or builds, communicated through observable behavior rather than a buff tile. **Open:** the exact effects; none is specified as implemented here.

### 6. When does a good location become a disguised placement pad?

A glowing patch of nutrient-rich sand sits near Kelp’s first turn. Players start dropping their first turret in its center every run.

- **A. Accept it.** A few obvious premium spots help new players get started.
- **B. Give the patch a drawback.** Extra reach comes with exposure to passing swimmers.
- **C. Spread the effect along a stretch of water.** Any bank that can reach the affected school benefits, leaving room for many placements.

**My recommendation — C.** Reward identifying a useful stretch. Keep the exact position, angle and overlap in the player’s hands.

**Push further.** If every turret in a winning screenshot sits on glowing ground, did we preserve the freedom you wanted?

**Your answer** · **Agreed direction.** Offer several good spots rather than one universal placement pad. Builds can have unequal opportunities: a reef might offer two area-damage synergies and one damage-over-time synergy. Balanced builds adapt more readily, while specialists can shine. These counts are illustrative, not a layout requirement.

### 7. How dangerous should it be to plant directly in the path?

[Crossings](../../src/game.ts) already hurt exposed turrets, and eels can stun them. Surviving turrets heal between waves. A player is considering a high-value shot from the center of a channel.

- **A. Treat the lane as an emergency position.** A short burst of coverage may justify losing the turret.
- **B. Make it a calculated risk.** Preview the expected crossings on that spot and let the player judge whether the turret can last.
- **C. Make it a specialty.** A future Thorn Mat could thrive under passing schools, while other species stay vulnerable.

**My recommendation — B.** Show which packs could cross the footprint. A player who kills half the school upstream should get credit for making that exposed position safer.

**Push further.** If the forecast assumes every enemy survives, how would you want the game to communicate that uncertainty?

**Your answer** · **Agreed direction.** In-route planting is a calculated risk: reaching a second path may justify damage to the turret. **Untested prototype idea:** swimmers could briefly slow or detour locally while damaging it, offering an alternative to Tide Anemone. This behavior is not decided or claimed as implemented.

### 8. Who gets to reshape the reef, and what does it cost?

Imagine one strand of living kelp that can bend a current around a Coral or shelter an exposed Pod. You can use it once before the wave.

- **A. The reef changes on its own.** Read the forecast and adapt with the turrets you own.
- **B. Everyone gets one free choice.** Pick one of the two effects or leave the current alone.
- **C. Spend pearls.** Weigh the change against an upgrade, a repair or a new turret.
- **D. Earn the ability.** Only particular species or mutations can manipulate the water.

**My recommendation — B for the experiment.** First learn whether both uses tempt players. A price would make it hard to tell whether a player passed because the option was dull or because they were broke.

**Push further.** Should you be allowed to undo the change until the wave starts, even after seeing the new route?

**Your answer** · **Agreed direction.** No player reshaping of reefs or steering currents for now. Read the reef and adapt placement and species to it.

## Routes

**Where should the fight happen?** A fork can split a school, change when it arrives or invite the player to take a risk.

[Emberward](https://store.steampowered.com/app/2459550/Emberward/) makes a limited supply of blocks compete between shaping a path and positioning towers. [Rogue Tower](https://store.steampowered.com/app/1843760/Rogue_Tower/) lets the player influence whether enemies converge or arrive apart. A single current could offer a smaller version of either choice.

### 9. What should Ember’s fork ask you to do?

The reference defense killed every swimmer before the split. Keep the same four turrets and the same enemies. What would make you consider either rim?

- **A. Shorten the inlet.** Let the school split before a typical cluster can finish it. A strong opening still softens both branches.
- **B. Give each rim a different job.** Hold a fast school on the north side or thin out a dense pack in the south.
- **C. Offer a wager.** Open a side vent to redirect part of the school. Earn a reward for stopping it before the merge.
- **D. Leave the fork as insurance.** It becomes important when the opening defense fails.

**My recommendation — A first.** Move the fork closer to the gate in one test. If players simply move the entire cluster to the merge, we’ve learned that reaching the branches alone doesn’t create an interesting decision.

**Push further.** Would you rather make a good player defend both rims or let them deliberately abandon one and catch survivors at the exit?

**Your answer** · **Agreed direction.** Test moving Ember’s fork a little earlier with the same roster and waves. Teach players to adapt to the rims; an exceptional entrance cluster can still work, but not easily. Geometry and wave design set difficulty together; tune swimmer types, counts or speed separately as needed. Within-reef relocation through sale and replanting should incur a small pearl loss even during preparation; the amount remains open. Free deployment of survivors on a new reef stays unchanged. These are design decisions, not implementation changes.

### 10. If two schools are going to meet, who should control the timing?

Imagine Mirror Shoals returning to the expedition. Two schools approach the same narrow channel. A Pod wants them together. A Coral that keeps losing its target might prefer a gap.

- **A. The map decides.** Learn the difference in route lengths and plant accordingly.
- **B. The player chooses a current.** Before the wave, delay one approach to bring the schools together or keep them apart.
- **C. The build decides.** Use Anemone placement or Borrowed Tide to change arrival times through combat.

**My recommendation — C.** A well-placed slow that creates a perfect blast would be memorable. If people can’t predict which group reaches the merge first, test a simple arrival preview before adding a control.

**Push further.** If two paths look symmetrical, how much timing information would you need to trust the plan?

**Your answer** · **Agreed direction.** Gates and waves set spawn timing. Players influence arrival timing through placement and species during combat, such as an Anemone delaying one school for a Pod at the merge. Do not add player-controlled currents.

### 11. How long should a swimmer be allowed to travel unchallenged?

Kelp’s route is almost 175 units long. The last eel slips through the entrance group. Only one turret at the distant end can still fire.

- **A. Keep the full journey.** The trip gives you time to raise a defense or watch the outcome.
- **B. Offer a way to hurry.** Speed through quiet travel until the next attack or decision, with an immediate return to normal speed.
- **C. Compress the layout.** Bring later bends back past earlier positions so a failed interception can get another chance.

**My recommendation — C for new layouts.** A return pass rewards a player for noticing the shape of the reef. I’d consider B for existing routes if the player is waiting with nothing useful left to do.

**Push further.** If you have just enough pearls to rescue the seed, should any automatic speed-up be allowed to shorten your thinking time?

**Your answer** · **Agreed direction.** Speed-up is manual and player-controlled, never automatic. With the same seed and actions at the same in-game times, outcomes should be identical across speeds. A 3× option is only a possibility if added, not a decision here.

### 12. What keeps a cluster beside the seed from solving every route?

Imagine a future Crown Trench expedition. Three approaches meet only at the seed. You have enough damage for one formidable group or three weaker ones.

- **A. Let the final stand work.** It gives up early kills and leaves almost no time for a rescue.
- **B. Reward early interception.** Save a distant nursery or stop an escort before it meets its school.
- **C. Make late arrivals more dangerous.** A swimmer gains an escort if it passes a marked landmark alive.

**My recommendation — A plus B.** A desperate defense at the seed is an exciting recovery. Give confident players something worth risking that safety for.

**Push further.** Would a full-health win with every optional cove abandoned feel like a complete victory to you?

**Your answer** · **Agreed direction.** A seed-side cluster remains viable but gives up upstream time in range and opportunities to reach across paths. Use wave composition, enemy buffs and counts to make other positions matter. **Untested idea:** a shielding manta; no decision to replace the existing speed buff.

## Encounters

**How do enemies make geography matter?** Keep the pearl budget fixed while thinking about what a school can do differently.

[Into the Breach](https://store.steampowered.com/app/590380/Into_the_Breach/) reveals attacks before the player responds. Reefkeeper runs in real time. A player looking at the other end of the map still needs a fair chance to see the danger.

### 13. Should enemies ever appear behind your defenses?

Four of the jellies scheduled for Kelp’s final wave could hatch on a distant frond. They would replace four gate arrivals. The total enemy count and available kill income would stay the same.

- **A. Never.** Enemies always enter through visible gates. Introduce a second gate if the reef needs one.
- **B. Yes, with advance warning.** Show the eggs, their count, the hatch location and the remaining route during preparation.
- **C. Only by invitation.** The player can disturb an egg ribbon for a reward and accept the extra front.
- **D. Yes, during combat.** Let an enemy deposit eggs with enough time to intervene before they hatch.

**My recommendation — B, sparingly.** One forecast hatch can make a distant bend relevant. Repeating it on every wave could make a permanently parked guard the obvious answer.

**Push further.** Could an all-Coral roster answer the hatch without spending pearls, or would you accept a wave that effectively requires a Pod?

**Your answer** · **Agreed direction.** Enemies enter through visible gates, with no spawns behind defenses or surprise hatches. **Candidate to test:** fast swimmers, with slow or damage-over-time builds offering different counters. A speed boost broken by a hit is speculative, not an agreed mechanic.

### 14. How much should the forecast tell you before you spend?

The player is about to upgrade a Coral. Two packs will meet near a vent late in the wave. The enemy count alone won’t tell them that.

- **A. Show the ingredients.** List species, quantities and entry points. Leave timing to experience.
- **B. Call out one decisive event.** Mark the meeting place and indicate roughly when the packs will arrive.
- **C. Show a rehearsal.** Animate all planned arrivals on the route with no turrets firing.

**My recommendation — B.** Give players one useful prediction they can challenge. Label it as the expected meeting point before slows and kills change the outcome.

**Push further.** If two important events happen at once, which one deserves the player’s attention first?

**Your answer** · **Agreed direction.** During planning, show swimmer portraits and counts per gate. Provide the ingredients without prescribing a key moment or meeting-point solution.

### 15. Should a player ever want a dangerous enemy to stay alive?

A manta boosts nearby swimmers. [Boosted swimmers](../../src/game.ts) take 40% extra area damage, including puffers that normally resist it. The player could eliminate the manta early or let it escort a school into a blast.

- **A. Keep escorts as priority threats.** The area bonus is a way to recover if the escort survives.
- **B. Make the gamble intentional.** Time a few formations so letting the escort reach a known bend can pay off.
- **C. Give the player finer control.** Add a way to hold fire or avoid targeting an escort until it crosses a chosen point.

**My recommendation — B.** A Coral player might want the manta gone. A Pod player might want it alive for three more seconds. Try that disagreement with the existing targeting controls first.

**Push further.** Would you be excited or frustrated if a stray Coral jump killed the manta just before your planned blast?

**Your answer** · **Agreed direction.** Josh is good with the manta risk example: let a build benefit from keeping a dangerous escort alive when it can exploit the escort’s effect. Test with the existing targeting controls. No new hold-fire or other targeting feature is decided.

### 16. What kind of rescue should be possible when your plan fails?

A school breaks through on the far side of Kelp. You have 20 pearls. An Anemone costs exactly 20 if it’s on your roster. A combat sale returns only 70% of the investment.

- **A. Live with the decision.** Rely on existing coverage, purchases and sales while time keeps moving.
- **B. Give the player thinking time.** Slow the wave while they aim a defense. Keep prices and risks intact.
- **C. Offer a limited intervention.** Let a prepared support rescue the bend at the expense of another position.

**My recommendation — C first.** Borrowed Tide already lets an Anemone send a prepared pulse elsewhere and skip its home pulse. Test whether players understand that trade before introducing another rescue ability.

**Push further.** If a player spotted the threat in time but lost because they couldn’t move the camera fast enough, which part of that loss feels fair?

**Your answer** · **Agreed direction.** Let players plan before every wave and manually start when ready. Handle breakthroughs in real time with existing tools, without automatic slowdown or a universal rescue.

## Exploration

**What makes a distant cove worth looking at?** Imagine that the player can already protect the seed. The far side of the reef needs to offer something they care about.

[Dome Keeper](https://store.steampowered.com/app/1637320/Dome_Keeper/) makes the trip for resources compete with getting back to defend. [Terra Nil](https://store.steampowered.com/app/1593030/Terra_Nil/) invites players to revisit an ecosystem after restoring it. Which feeling belongs in Reefkeeper?

### 17. If you could guarantee the seed survives, what would you still leave the gate to do?

There’s a quiet cove behind Ember’s southern rim. During preparation, you notice a school of tiny fish sheltering there.

- **A. Protect something.** Intercept a pack before it reaches the nursery. If it survives, the young fish return as a visible school.
- **B. Earn something.** Defend a pearl bed that pays out at the end of the wave.
- **C. Learn something.** Inspect the cove to discover a clue about the next wave or the next reef.
- **D. Change something.** Restore a dormant current that opens a new angle of attack.
- **E. Leave it peaceful.** Let the player explore for the pleasure of looking around without giving them another responsibility.

**My recommendation — A with the freedom of E.** Try one optional rescue whose result you can see from the bank. If a player comes back to look for that school after the wave, we’ve learned something a pearl payout would have obscured.

**Push further.** Would losing a nursery make you want to replay the reef, or would it spoil an otherwise satisfying victory?

**Your answer** · **Agreed direction.** Skip optional defensive objectives within a reef for now. Discovering builds, reef synergies and Lineage progress should motivate exploration. **Design idea, untested:** a separate optional mini-reef stop on the expedition map, rather than an objective inside the current battle.

### 18. What should remain visible through deep water?

You zoom out over Kelp. You like the feeling of looking through a deep water column, but one group of enemies has just escaped the entrance turrets.

- **A. Preserve complete tactical detail.** Enemy identities, health and every relevant landmark remain readable.
- **B. Preserve the shape of the problem.** Show direction, moving silhouettes, your turrets’ natural light and a single sign of danger. Zoom in for details.
- **C. Let the minimap carry the warning.** Keep the wide view atmospheric and use the minimap to find the threatened bend.

**My recommendation — B.** Keep the small, quiet arrows and let the moving group draw the eye. Reserve the strongest cue for a threat the player can still do something about. [Riot’s visual clarity guidance](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) describes giving the most consequential action visual priority.

**Push further.** What information would you be annoyed to have to zoom in for on the tenth wave you play today?

**Your answer** · **Agreed direction.** Full zoom-out can trade away clear enemy identity and precise proximity. Turret glow and firing visible through haze should cue where fighting is happening; pan or zoom in for details.

### 19. When should exploring a reef reveal an advantage?

A player who studies the whole reef before starting spots a second opening in a ruined arch. Someone who stays at the gate never moves the camera far enough to find it.

- **A. Reveal everything important on arrival.** Exploration helps players understand the terrain and appreciate the scenery.
- **B. Signal a possibility from afar.** A subtle landmark invites inspection. Moving closer reveals an optional choice.
- **C. Hide genuine secrets.** Reward curiosity with an advantage another player might never discover.
- **D. Reveal places through play.** The first wave awakens the arch. Players discover it together before the next preparation.

**My recommendation — B for opportunities, A for threats.** A distant shimmer can invite a visit. Anything capable of costing seed health should be clear before the player commits to the wave.

**Push further.** Once you know the secret, does checking every corner become a chore you feel obliged to repeat?

**Your answer** · **Agreed direction.** No hidden secondary objective within a reef. Explore to read its geography and discover reef synergies; list pre-wave threats at visible gates.

### 20. How much should an optional detour be worth?

You could deploy a surviving Coral beside the seed for free or send it to protect a pearl bed. Later you’ll want 30 pearls for a mutation. You can’t afford to do everything.

- **A. Pay in pearls.** A small bounty helps finance the next purchase, but missing it leaves the normal budget intact.
- **B. Reward flexibility.** Earn a choice between two current directions or a chance to revise the next plan.
- **C. Reward restoration.** The protected bed flourishes where you defended it. No change to combat power.
- **D. Let the player set the stakes.** Choose a safe restoration or accept a harder version for a greater reward.

**My recommendation — Start with C, then compare A.** If beauty alone persuades some players to divert a Coral, keep that result. If nobody makes the detour, try a modest bounty and watch whether players who are already ahead collect every reward.

**Push further.** At what point would skipping the detour feel like throwing away a run? Would a player on two seed health still feel free to skip it?

**Your answer** · **Agreed direction.** No in-reef bounty or pearl bounty. **Design idea, untested:** a separate optional expedition-map cove offers one choice from three random eligible cove-only evolutions, with no reroll. Its pool can include general mutations; species-specific mutations are eligible only for species on the current roster. The stop is optional for expedition victory but needed to discover that pool. **Open:** what to offer when fewer than three eligible choices remain.

## Replayability

**What should you learn permanently, and what should you have to read again?** Imagine returning to Kelp for a fifth expedition with a different roster.

[Isle of Arrows](https://store.steampowered.com/app/1946970/Isle_of_Arrows/) varies tile order while guaranteeing a mix of tile types over a span of draws. [Mark Rosewater’s discussion of variance](https://magic.wizards.com/en/news/making-magic/variance-part-2-2020-03-02) explores how players can influence uncertain outcomes. Consider where you want surprise and where you want control.

### 21. When you return to a familiar reef, what should be different?

You remember exactly where you saved four health on Kelp. You arrive with a different mutation and immediately look for that bank.

- **A. Keep the map and encounters fixed.** Your roster and purchases change the solution.
- **B. Keep the map, vary the problem.** A different frond hatches or a different school reaches the bend first.
- **C. Keep recognizable landmarks, vary the channels.** The ridge stays. Water may pass above or below it.
- **D. Generate a new reef each time.** Learn general principles and discover new terrain every run.

**My recommendation — B.** Let players feel smart for remembering the bank, then give them a visible reason to consider another one. Try C only if knowing the map still solves the new problems.

**Push further.** What landmark would you miss so much that, without it, Kelp would stop feeling like Kelp?

**December 23, 2026 · Superseded after further play.** Josh chose [three authored layouts per reef](../geography.md#replay--2124) so familiar waves can call for different turret placements. Keep each reef near its original difficulty.

**Original answer.** Keep reef layouts and landmarks fixed, with some wave randomness. Different builds should change viable placements and the reef synergies worth using.

### 22. How early should the next reef influence an evolution choice?

You have reclaimed Temple. You can recruit Spore Pod, recruit Tide Anemone or take a Coral mutation. The [evolution panel](../../src/expeditionPanels.ts) already previews the next reef and its opening school. Suppose Kelp can also roll a distant hatch.

- **A. Reveal the hatch now.** Make the choice a direct response to the next challenge.
- **B. Reveal the kind of challenge.** Show that Kelp has a hatch, but save the exact bend and timing for arrival.
- **C. Reveal it only on arrival.** Let the player commit to a favorite build and improvise when they get there.
- **D. Let the player influence the next reef.** Pick one of two current forecasts independently of the evolution.

**My recommendation — B.** Enough information to weigh the choice, enough uncertainty to leave a placement puzzle. If every hatch makes Pod the automatic pick, the encounter needs another credible answer.

**Push further.** Would you ever want to decline your favorite mutation because of a map you haven’t reached yet?

**Your answer** · **Agreed direction.** Do not preview the next reef when choosing an evolution. This is separate from the planning forecast after arrival. The existing preview described in the prompt is current behavior, not the chosen direction.

### 23. What should happen when a random reef is a terrible match for your roster?

You chose Coral mutations twice. A dense school is forecast on each side of Ember. You’ve had chances to recruit, and deliberately stayed specialized.

- **A. Honor the risk.** Some runs should become very difficult because of an earlier commitment.
- **B. Guarantee a tactical answer.** Keep at least one plausible route to victory using placement, upgrades and targeting available to a basic roster.
- **C. Offer an escape at a cost.** Spend pearls or give up an optional reward to change the forecast.
- **D. Adapt the draw to the roster.** Reduce the likelihood of a problem the current build struggles to solve.

**My recommendation — B, with room for A.** Let the specialist face a hard test. Check that a different arrangement can plausibly survive before making the encounter part of a random draw. A credible answer can still cost health.

**Push further.** If a player loses, should they be able to identify a better placement on this reef, or is “I should have recruited earlier” a satisfying lesson?

**Your answer** · **Agreed direction.** Deliberate specialization can produce a genuinely bad matchup. Clever placement can help, but there is no guaranteed tactical answer. Keep the game deliberately somewhat unforgiving.

### 24. What should mastery look like once every Catalyst is active?

A returning player has a larger starting budget, more health and more evolution choices through [Lineage](../../src/lineage.ts). They can comfortably clear Temple. What would make them eager to revisit it?

- **A. Enjoy the advantage.** Let the opening become a fast, satisfying display of power.
- **B. Take a voluntary risk.** Choose a stronger current or a second objective for a different version of the familiar reef.
- **C. Pursue a personal best.** Try a flawless defense, rescue every nursery or win with a single species.
- **D. Face an evolving reef.** Later expeditions introduce new geographical problems automatically.

**My recommendation — A plus B.** Give progress a chance to feel powerful. Offer a harder geographical puzzle to players who want it. Keep the ordinary route available so a player can try an unfamiliar build without also learning a new map.

**Push further.** If you played the same reef twice in one evening, what story would you want to tell about the second run?

**Your answer** · **Agreed direction.** Acquiring all current Catalysts means the game is complete. Replay to explore builds and reef synergies; future releases may add more. Do not impose an endgame grind.

## What to try first

Once you’ve answered the six opening questions, choose one experiment that could prove your favorite idea wrong. These are alternatives. Running all three together would make the results hard to interpret.

| If the priority is… | Change one thing | What would make you reconsider? |
| --- | --- | --- |
| Making the fork matter | Shorten Ember’s shared inlet. Keep the same roster and schools. | Everyone moves the same cluster to the merge and spends longer waiting. |
| Reading a threat | Move four of Kelp’s existing jellies to one clearly announced hatch. | Players miss the warning or feel forced to spend on the same guard every time. |
| Choosing to explore | Put a protectable nursery on one rim of Ember. Let the surviving school return there. | Players never notice the result, or feel they lost despite saving the seed. |

**My first test would be Ember’s inlet.** A shorter approach tests the route itself and requires no new species, currency or permanent progression. If you prefer voluntary exploration in questions 1 and 17, I’d start with the nursery instead.

Give players the same preparation state with and without the change. Alternate which version they see first. Ask where they expect trouble before they plant. Afterwards, ask which decision they would change on a replay. Listen for different plans that make sense. A wider scatter of turrets alone tells us very little.

**My first experiment** · **Agreed test plan, not yet run.** Move Ember’s fork modestly earlier, keeping the roster and waves fixed. Change only the geometry for this comparison.

**What I hope players will notice** · Whether players consider both rims or a second line of defense, and can explain the reef synergy behind their placement.

**What would change my mind** · Reconsider if players only move the entire cluster to the merge or still ignore the split.

## Test setup

Rechecked December 13 against the working expedition code. The [encounters](../../src/encounters.ts), [route geometry](../../src/layout.ts), [combat rules](../../src/game.ts) and [expedition controller](../../src/expedition.ts) determine these results. The older [five-wave geography study](level-design.md) supplied ideas. Its balance figures describe a different game configuration.

- **Ember.** Follow the opening victory case in the [expedition tests](../../tests/expedition.test.ts) with random seed 80, no Catalysts, Pod then Anemone recruitment and Stowaway purchased on Kelp. Advance combat in 1/60-second steps with no player orders during combat. The farthest live swimmer in each Ember wave reached 4.3, 8.2 and 25.2 units. The shared inlet measures about 30 units. The expedition ended with 7/10 health.
- **Kelp.** Follow the same Temple opener, recruit Pod and skip Stowaway. Redeploy the two Corals at (−23, −20) and (−23, −22). Plant the Pod at (−21, −22) and an extra Coral at (−23, −18). Upgrade the Pod after the first wave and the first Coral after the second. Before wave three, sell the extra Coral for its full preparation refund and replant it either at its original location or at (−7, −5). The two preparations cost the same. Both start at 10 health. The entrance group ends combat at 3 health in 70.5 seconds. The split group ends at 7 in 56.6 seconds. Recovery adds 2 to each.
- **Limits.** Both examples use one fixed set of purchases and default targeting. The placement checks include the [rock outlines](../../src/garden.ts). No new terrain, egg hatches, optional nurseries or alternate currents were active. The examples from other games describe mechanics that informed these questions. Their fit for Reefkeeper remains open.
