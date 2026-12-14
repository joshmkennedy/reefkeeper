# Turret decisions · December 13, 2026

The [playable expedition](../README.md#how-an-expedition-works) includes the Arc Coral rework. The eight future organisms remain in concept design. This record takes precedence over conflicting suggestions in the December 12 [turret research](research/turret-pitches.md).

## Arc Coral

Keep chaining in the base attack. The earlier proposal to remove chaining from the base form is superseded.

Ordinary attacks should concentrate their damage on the first enemy, with substantially weaker jumps:

| Enemy hit in the chain | Damage relative to the first hit |
| --- | ---: |
| First | 100% |
| Second | 25% |
| Third | 15% |
| Fourth | 10% |

These percentages describe shares of the initial hit, rather than successive multipliers. Josh described damage continuing to scale down; the exact falloff after the fourth enemy and maximum chain length remain open.

Every third consecutive hit on the same enemy should deliver a stronger charge. Give the charged attack a visibly different appearance so the event is apparent during play.

Josh suggested that the charged attack might use the original two jumps at 70% and 49% damage. This remains an option for playtesting. The [first implementation](../src/game.ts) multiplies base damage by 1.5 on the third strike and uses the same jump percentages as the ordinary attack. Patient Hunter raises charged primary damage to double the normal hit. Forked Discharge adds a fifth swimmer to the charged chain. The [combat tests](../tests/expeditionCombat.test.ts) cover these defaults.

Still open: the charge damage multiplier, charged-chain length and falloff, charge/reset behavior when targets change or leave range, and the exact charge-up and discharge visuals. Target locking was an earlier proposal and has not been separately approved here.

Transcription interpretation: “So it's a parrot” is understood as “so it's apparent,” referring to the charged attack looking different. It is not a decision to give Coral a parrot form.

## New turret concept-art scope

Josh responded positively to all eight proposed new organisms and requested a new thread to design their complete 3D appearance with concept art, including what their upgrades look like:

| Organism | Role to communicate visually |
| --- | --- |
| Venom Fan | Poison passing swimmers; damage over travel time. |
| Pistol Shrimp | Aim a narrow piercing pressure wave along a channel. |
| Lantern Sponge | Mark an enemy to amplify a later allied attack. |
| Nursery Clam | Turn nearby kills into guardian crabs deployed downstream. |
| Cleaner Wrasse | Disrupt escorts and remove enemy buffs. |
| Urchin Bed | Damage enemies that pass directly over it. |
| Pearl Oyster | Trade immediate defense for conditional pearl income. |
| Lurefish | Attract or briefly divert enemies into a chosen area. |

This approves visual exploration of the full roster. Exact costs, stats, upgrade mechanics, production order and implementation remain open. The earlier suggestion to start with only Fan and Shrimp does not limit the requested concept-art coverage.

The Tide Anemone and Spore Pod reworks and named evolution branches remain proposals. Include the existing trio as visual context; the specific Coral decisions above are the confirmed rework direction.

## Designing for discovery

The [rooted studies](art/turrets/rooted/studio/README.md) explore six possible recruits. See the [internal build notes](research/builds.md) for the gameplay questions each raises. Keep recipes and recommended partners out of player-facing copy. Describe what a turret does and make the results visible in combat.

## Next work

Use the [turret concept-art brief](turret-concept-art-brief.md) to start the separate design thread. Produce reviewable concept images and model guidance before implementing models or gameplay.
