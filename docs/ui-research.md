# Reefkeeper interface research

## Confirmed scope

The [project brief](guide.md#original-brief-and-early-proposals) calls for underwater tower defense in a web browser, with a strong 3D identity. The existing game supports mouse, touch and keyboard input. The interface needs to explain placement, keep the route visible in combat and let players inspect a defense or pick a blessing. Controller support remains an open question.

## Findings and proposed applications

| Published design evidence | Proposal for Reefkeeper |
| --- | --- |
| [Riot’s Spirit Blossom designers](https://www.riotgames.com/en/news/complementary-visual-design-in-spirit-blossom) drew frame patterns from costume art and adapted the same motif across two games. They gave foreground objects depth through highlights, texture and shadow. | Draw one recognizable motif from the seed, coral branches or temple arches. Use its full silhouette on the title and blessing reveal, then simplify it for tiny HUD icons. Give the primary action the strongest light and depth. |
| [Bungie’s Destiny 2 UI team](https://www.bungie.net/7/en/News/Article/twid-04-11-2024) found that a shared list pushed essential combat information out of view. They separated indicators by importance and location. | Keep seed health, growth and wave status in stable positions. Give temporary placement warnings their own space. Let players inspect attack details on demand. |
| [Sucker Punch’s creative team](https://blog.playstation.com/?p=329947) turned wind, already central to the world’s art direction, into a navigation cue. | Use the same current direction, gate marks and seed silhouette on the route and minimap. Verify that players can still follow the path with motion reduced. |
| [God of War Ragnarök](https://www.playstation.com/en-us/games/god-of-war-ragnarok/accessibility/) offers dark HUD backing and separate icon and text sizing. [Xbox’s contrast guidance](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/102) recommends checking the least favorable background and targeting 4.5:1 for normal gameplay text. | Protect small costs and counters with deep water tones. Check the brightest sand and shifting caustics. Pair color with a visible mark or text for selection, danger and unaffordable cards. |
| Xbox recommends [predictable directional navigation](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/112) and [explicit, visible focus inside dialogs](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/113) for keyboard and controller users. | Give focus and lasting selection different marks. Follow the visual order after reflow. Closing a panel should return focus to the control that opened it. |
| [Apple’s game controls guidance](https://developer.apple.com/design/human-interface-guidelines/game-controls) recommends thumb reach and visible press feedback outside the finger. [W3C’s enhanced target criterion](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) specifies 44 × 44 CSS pixels with exceptions. | Aim for this hit area on frequent touch actions, even where the icon is smaller. Check that tapping Info cannot accidentally lift a card and that tap placement works without dragging. |

## Review questions

- Can a new player identify the defended seed, afford a card and start a wave without opening the guide?
- Does changing from build to combat leave the center of the reef clear and preserve access to pause, counters and the map?
- Do the title, atlas, blessing choice, pause and result screens share a recognizable identity while making the next action obvious?
- In narrow portrait and short landscape views, can players reach the last action, see focus and return without losing their selection?

These are proposed review checks. Only a playtest can establish how players respond to the design.

## Landscape play

[MDN on orientation locking](https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock) describes limited support and a typical fullscreen requirement. [Fullscreen](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen) requires user activation. Request both on mobile when the player enters the reef. A level change loads a new document, so allow manual rotation and provide a way to continue if the device stays upright.

## Additional desktop game comparisons

I compared gameplay and map screenshots with Reefkeeper's desktop inspector, map and wave controls. These are observations and design choices for this game.

- [Kingdom Rush 5](https://store.steampowered.com/app/2849080/Kingdom_Rush_5_Alliance_TD/) keeps permanent actions near the edges. In this [selected tower example](https://images.steamusercontent.com/ugc/16637412137736948197/755E07D924BF36DBF99548890314293909D61CB6/), a strong rim defines the attack radius while the route stays visible through the center. Concentrate Reefkeeper's light at the boundary. On Upgrade hover or keyboard focus, show the extra reach as a dashed outline and extend the covered route markers.
- [Against the Storm](https://store.steampowered.com/app/1336490/Against_the_Storm/) groups requirements, effects and decisions around a selected encounter, with stronger color on the elements that call for action. Keep Reefkeeper's stats on a recessed surface and reserve the brightest metal for the main action. Keep unavailable prices readable even when the organism portrait dims.
- The [Thronefall](https://store.steampowered.com/app/2239150/Thronefall/) island overview uses the shape and palette of each landscape to distinguish levels. Keep the actual reef terrain and the gate-to-seed route visible together on each chart.
- The [Age of Empires IV winter update](https://www.ageofempires.com/news/age-of-empires-iv-winter2021-update/) discusses minimap readability and symbol sizes. Give the seed and entry gates distinct silhouettes and keep the same meanings in the atlas, pause map and minimap.
