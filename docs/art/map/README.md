# Map resolution work · December 14, 2026

The original painting, `src/menu/reefs.webp`, is 1774 × 887. The campaign
displays its left 61% across the viewport, so approximately 1082 original
source pixels supply the visible width. The original is preserved; the game
now selects larger upscaled versions for desktop and higher-density screens.

| Asset in `src/menu/` | Dimensions | Bytes | Use |
| --- | --- | --- | --- |
| `reefs.webp` | 1774 × 887 | 570,762 | Small screens at 1× density |
| `reefs-2x.webp` | 3548 × 1774 | 1,425,180 | Desktop below 1920px at 1× density; small screens at higher density |
| `reefs-4x.webp` | 7096 × 3548 | 3,288,078 | Desktop from 1920px; higher-density desktop from 1000px |

`src/menu/atlas.css` uses `image-set()` and viewport media queries. At 3840px
viewport width, the painting spans approximately 6295 CSS pixels. The 7096px
asset supplies that width without enlarging it at device pixel ratio 1.
Map geometry, reef positions, waypoints, overlays and colors are preserved.

## Upscale provenance and reproduction

The user authorized a dedicated upscaler. The final files come from the
original production painting, not the generated draft below. Upscaling
reconstructs texture; it cannot recover unavailable original detail. The
result has smoother surfaces and cleaner masonry and coral edges.

- Native [Upscayl CLI release 20251207-174704](https://github.com/upscayl/upscayl-ncnn/releases/tag/20251207-174704), macOS arm64. The portable binary and weights were downloaded outside the repository; no runtime dependency was added.
- Model: [`high-fidelity-4x`](https://github.com/upscayl/upscayl/tree/a00d55fee90e0f9435d5eaa86e76700df8199af8/resources/models).
- Original painting SHA-256: `e4c43c58ee4df9328448937deba0700b91cf0901f7cd689f07cec5afcaa4cc75`.
- Model weights SHA-256: `8a135402b4f39286121b76abb47601a6b7b7e8d4f3e999a5aaa45ed277824fb4`.

With the native executable available and its model files in a directory named
`models`, run from the repository root:

```sh
upscayl-bin -i src/menu/reefs.webp -o /tmp/reefs-4x.png \
  -m /path/to/models -n high-fidelity-4x -s 4 -z 4 -t 128 -j 1:1:1

magick /tmp/reefs-4x.png -define webp:method=6 -quality 92 src/menu/reefs-4x.webp

magick /tmp/reefs-4x.png -filter Lanczos -resize 3548x1774 \
  -define webp:method=6 -quality 92 src/menu/reefs-2x.webp
```

## Verification

- All 253 tests passed; production build passed to an isolated output directory.
- Browser layout and selected asset checked at 844 × 390, 1280 × 800,
  2560 × 1440 and 3840 × 2160, device pixel ratio 1. Higher-density selection
  is declared in CSS and was not verified on a physical Retina display.
- Inspected the source detail and the final encoded WebP at 4K map sizing.
  [Detail comparison](reefs-4k-detail-comparison.webp): original on the left,
  upscaled on the right. Both paintings are rendered at the same 6295 × 1814
  size, then cropped to the same 720 × 620 region.
- Neuron preview snapshots were downsampled to 1280px wide, so those snapshots
  alone do not establish full-resolution detail. The comparison above uses
  the actual image assets at the measured 4K display size.
- These are local changes, not a deployment or human visual acceptance.

## Earlier generated draft

`reefs-detail-candidate.png` is a draft made with the built-in imagegen tool.
The tool returned 1774 × 887 despite the request for 3840 × 1920. It is not a
higher-resolution replacement and is not connected to the game. The responsive
production assets above are faithful upscales of the original instead.

## Generation prompt

Use case: precise-object-edit. Asset type: high-resolution background painting
for the Reefkeeper browser game's campaign map. Edit target: the supplied reef
map painting. Produce a genuinely higher-resolution, extremely crisp detailed
master at 3840 x 1920 pixels (2:1), or the highest native resolution supported.
Restore fine natural texture and clean silhouettes in coral branches, temple
stone masonry, kelp blades, fish and caustics for a large desktop monitor.
Preserve exactly the existing image composition, geometry, object placement,
camera, palette and light. The game overlays interactive waypoints so reef
positions MUST NOT move: ruined circular white-stone sunken temple and golden
doorway at x13.6%,y59.2%; green kelp chasm at x30.2%,y29.4%; orange volcanic
atoll at x49.2%,y62%; icy blue crystals at x74%,y26%; purple vortex at
x86%,y60%. Keep all water channels and margins. All five areas and their exact
relative scale stay unchanged. This is faithful high-resolution restoration
of existing artwork, not a redesign. No text, no labels, no borders, no UI,
no extra structures. Avoid broad blur, oversharpening halos and crunchy noise.
