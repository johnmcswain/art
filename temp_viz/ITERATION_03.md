# Iteration 03 — Phase Front, Tactile Plumes, Δ Map, Loop & Thermo-Acoustics

Open `temp_viz.enhanced.html`. Reproducible build: `node review/build-enhanced.cjs`.

## Additions

1. **Crystalline `32 °F` (`0 °C`) Freeze Front & Phase-Transition Dielectric (`terrainFS`):**
   - Renders the `32 °F` isotherm as a screen-space-adaptive luminous frost boundary with selective bloom emission and a subtle sub-freezing rime edge.
   - Modulates surface microfacet roughness across phases: tighter, glassier ice specular highlights below `32 °F` and softer matte scatter above `84 °F`.
   - Adjustable via **Freeze front** (`0%–150%`) in the **Look** panel and persisted in the URL hash.

2. **Slope-Coupled Thermal Wind & Tactile Cursor Plume Ribbons (`partVS`, `plumeVS`, `plumeFS`):**
   - Background convection traces sample the local thermal gradient `∇T` and bend upslope as they climb.
   - Gliding the pointer across land spawns 3D instanced streamline ribbons directly off the terrain: warm plumes spiral upslope with strong buoyancy, while sub-freezing plumes skim low and drain katabatically into cold basins. Respects reduced-motion and **Pause ambience**.

3. **3D Seasonal Swing Sculpture (`Δ Map`) & Refractive Split Bevel (`Compare`):**
   - Standard **A ↔ B** comparison gains a subtle optical glass bevel along the vertical split line in `compFS`.
   - Selecting **Δ Map** in the comparison bar sculpts `B − A` directly in 3D relief across all regions, updates the scale legend to signed temperature differences (`0° Δ`), and reports live `B − A` hover readings across the map. Persisted via `cd=1` in share links.

4. **Continuous Seasonal Breathing (`↻`) & Opt-In Thermo-Acoustics (`♪`):**
   - **↻** next to Play loops timeline playback smoothly across the record.
   - **♪** (muted by default, zero external audio assets) synthesizes a Web Audio harmonic bed filtered by seasonal solar altitude, crystalline glints when the pointer crosses the `32 °F` freeze front, and temperature-pitched glass chimes when pinning stations.

## Verification

- `node review/build-enhanced.cjs` — rebuilds `temp_viz.enhanced.html` from the verified baseline while asserting SHA-256 baseline integrity and exact preservation of `mapdata`.
- `node review/verify-enhanced.cjs` — regression checks for shaders, MRT bloom, palettes, Look controls, reduced motion, pins, table, mobile layout, touch cancellation, and RGBA8 fallback.
- `node review/verify-experience.cjs` — regression checks for My places search, A/B split comparison arithmetic, divider pointer/keyboard/touch controls, and URL restoration.
- `node review/verify-phenomena.cjs` — verifies `32 °F` freeze front look state, 3D cursor plume ribbon emission, `Δ Map` relief and legend, loop & sound toggles, and `cd=1` URL round-trip.
