# What makes a mutation worth building around?

Research notes, December 13, 2026. The sources describe the other games. The right column suggests experiments for [Reefkeeper’s run](run-progression.md). None of these experiments has been implemented or tested here.

## How Many Dudes?

| Documented interaction | Design question for Reefkeeper |
| --- | --- |
| [Clerical Error](https://howmanydudes.com/en/dudex/r_clerical_error) turns half the Cleric’s raw pulse healing into delayed damage. [Divining Rod](https://howmanydudes.com/en/dudex/r_divining_rod) shortens the next pulse cooldown for each ally healed, up to 50%. | Could an Anemone earn a burst by catching many swimmers? Count distinct swimmers so overlapping slows cannot generate endless charges. |
| [Nebulizer](https://howmanydudes.com/en/dudex/r_nebulizer) adds damage when toxin is applied at its cap. [Plague Mask](https://howmanydudes.com/en/dudex/r_plague_mask) redistributes half the stacks on death. | Should a second Fan reward overlapping doses, or should a downstream finisher spread the first dose? Those paths favor different distances between plants. |
| [Soccer Dudes](https://howmanydudes.com/en/dudex/soccer) build damage by passing a ball until one can finish a target. [Causal Chain](https://howmanydudes.com/en/dudex/r_causal_chain) splits a share of one detonation across the remaining anomalies on that unit. | Could a swimmer carry a spark from one Coral to the next? Show where it expires. A player should be able to predict which bend can cash it in. |
| [Basketball Dude](https://howmanydudes.com/en/dudex/basketball) can gain a chance to turn an enemy throw into an immediate dunk. | Could an exposed defense do something useful when hit by an eel? Keep the damage and stun meaningful so placing in the path still carries risk. |
| [Line of Credit](https://howmanydudes.com/en/dudex/r_line_of_credit) rewards holding cash. [Tax Evasion](https://howmanydudes.com/en/dudex/r_tax_evasion) rewards cumulative spending on shop refreshes, with a cap. | Offer opposing incentives for saving or spending pearls. Count paid refreshes only. [Full preparation refunds](../game-design.md#spending-and-rewards) otherwise make buying and selling an easy way to farm benefits. |

## Two other routes to surprising combinations

| Documented interaction | Design question for Reefkeeper |
| --- | --- |
| [Emberward](https://store.steampowered.com/app/2459550/Emberward/) lets runes alter the blocks used to shape routes and support towers. A rune can even double a block’s size. | Could a reward affect a stretch of seabed? A marked bend could retain an effect when the player sells a plant and puts a different species there. |
| In [Mega Crit’s Regent preview for Slay the Spire 2](https://megacrit.com/news/2025-12-11-neowsletter-issue-17/), Forge creates and improves a card that also qualifies for colorless synergies. | Could one effect qualify through two routes? For example, either a guardian crab or an Anemone could hold a swimmer still for a Pod bonus. A small roster could discover the interaction more than one way. |

Start with a mutation that changes the best place for the second Coral. The [third-hit charge](../turret-decisions.md) already has a visual identity. Test whether a player can see the handoff and voluntarily reposition the next plant without a tutorial. Preserve consecutive primary hits as the base charge condition.
