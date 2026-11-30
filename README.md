# The Land Changed First

**Land. Labour. Power. Resistance.**
An interactive interpretation of Amanda Peters's *The Berry Pickers* (pp. 1–227), read through **postcolonial literary theory**.

One continuous 3D landscape transforms as you scroll:

**LAND → BOUNDARIES → PROPERTY → LABOUR → INEQUALITY → RESISTANCE**

This is a symbolic progression of ideas from the novel, not a literal historical timeline.

---

## Literary thesis

> Through a postcolonial lens, *The Berry Pickers* reveals how control over land and labour shapes Indigenous families' lives, while their struggles for recognition challenge the unequal power left by colonialism.

The core idea: when powerful outsiders gain control of land and its resources, they also gain influence over the lives of the people who depend on that land.

## What each scene means

| # | Stage | What you see | What it means |
|---|---|---|---|
| 01 | **Land** | From darkness, the camera descends over blueberry hills, pine forest, a lake and mountains in golden light. | Land as a place of life and belonging. It is a lived-in place with a path across it, not an "empty" landscape. |
| 02 | **Ownership** | Gold survey lines draw themselves across the ground. A grid spreads, boundary markers rise, fences form, and property diagrams and land documents hover, then sink into the soil. The camera turns rigid and overhead. | **Land dispossession / colonial control.** The landscape becomes a possession that can be divided, claimed and controlled. This is a visual metaphor, not a process the novel describes. |
| 03 | **Labour** | String lanes divide the berry field. Workers bend to pick, a road, a truck and stacked crates appear, and the light dries out. Quotation, p. 51. | **Economic exploitation.** The land still provides, but survival now depends on who controls the work. |
| 04 | **Loss** | Dusk at the camp. A small basket sits alone; one child-sized seat by the fire is empty. Crates keep stacking, then rise in front of the basket and hide it. Quotation, p. 17. | **Exploitation and othering.** To the family, a child is missing; to the landowner, work is missing. The scene is about how unequal power shapes the *response* to the family's suffering, not about what caused Ruthie's disappearance. |
| 05 | **Resistance** | Newspapers, maps and documents drift by; the survey lines break into lines of text; a crowd gathers on open ground. Move the cursor across it to reveal LAND, RIGHTS, AGREEMENTS, RECOGNITION. Quotation, p. 117. | **Indigenous resistance.** They are not asking for a favour; they are demanding that their rights be recognized. |
| 06 | **Perception** | The world dims and the bartender's words fill the screen, pushing the crowd back. Then the words fade, the crowd returns and warm light rises from it. Quotation, p. 103. | **Othering.** Recognition is not the same as privilege. The dominant group's view of justice dismisses the claim without engaging with it. |
| 07 | **Consequences** | A slow pullback until the whole world is a museum model on a plinth, with every layer visible together; a band of light passes across it. | The land changed first, and people were left to live with the consequences. |

## Quotations used (as supplied for the assignment)

| Page | Quotation | Where |
|---|---|---|
| p. 17 | "This ain't my problem, Lewis. This just ain't my problem. Do you know what my problem is? I need those berries picked." (Mr. Ellis) | 04 Loss |
| p. 51 | "Back when I was your age, it was harder to get work for people like us, so these trips were important. Kept food on the plate." (Joe's father) | 03 Labour |
| p. 103 | "I think we've been more than kind. Helping them when they don't help themselves. What more do they want?" (the bartender) | 06 Perception |
| p. 117 | Joe describes Indigenous protesters demanding that the white man "live up to his side of the bargain." | 05 Resistance |

All narration, quotations, page numbers and theory notes live in `src/data/narrative.ts`, so they can be checked in one place.

> The changing landscape is a symbolic interpretation of themes in the novel, not a literal historical reconstruction.

---

## Running it locally

Requirements: [Node.js](https://nodejs.org) 18 or newer.

```bash
cd the-land-changed-first
npm install        # first time only
npm run dev        # development server → http://localhost:5173
```

For the classroom, use the faster production build:

```bash
npm run build
npm run preview    # → http://localhost:4173
```

The `dist/` folder is a static site and can be hosted anywhere (GitHub Pages, Netlify and so on). Fonts are bundled locally and every texture is generated in code, so it also works offline.

### Useful URL options

| URL | Effect |
|---|---|
| `?quality=low` | Lighter geometry, no shadows (for slow laptops or projectors) |
| `?reduced` | Reduced-motion mode (also automatic if the OS asks for reduced motion) |

## Controls and navigation

- **Scroll** (mouse wheel, trackpad, arrow keys, Page Up/Down, Space): drives the camera, the landscape and the narration. Scroll backward to reverse the transformation.
- **Right-edge stage markers (01–07)**: click to glide to a stage.
- **Theory** markers: open short notes on postcolonial concepts (land dispossession, colonial control, economic exploitation, othering, Indigenous resistance). Press Esc to close.
- **Sound off / on** (top right): optional generated ambience (wind, forest, a darker tone later). It is muted by default and plays only after you click. There is no music and there are no audio files.
- **Phase 05**: move the cursor across the gathering to bring words into focus. On touch screens they fade in and out by themselves.

### Suggested 3-minute demo

Scroll steadily, pausing on each quotation. About 25 seconds per stage takes you to the final scene at around 2:50. Use the remaining time for your verbal explanation.

---

## Technology

- **React 19 + TypeScript + Vite**
- **Three.js**, **React Three Fiber** and **Drei** (performance monitor)
- **GSAP + ScrollTrigger**: one scrubbed master timeline (0–100) drives the camera, landscape layers, colour grading and all text
- **Lenis**: smooth scrolling, synced to ScrollTrigger (turned off for reduced motion)
- **Lucide** icons, **Cormorant Garamond** and **Inter** (bundled with @fontsource)

### How it is built

- **One world, one driver.** `src/animation/sceneState.ts` holds plain numbers (`survey`, `grid`, `crates`, `protest`, `mood` and so on). The GSAP timeline tweens them as you scroll, and every 3D component reads them each frame. Nothing re-renders React during scrolling.
- **The land itself changes.** The survey grid, parcel tints, drying earth and the final light sweep are painted onto the single terrain by its shader (on the GPU), so the same hills are visibly transformed.
- **Colour grading.** Seven "moods" in `src/data/palette.ts` (sky, fog, sun, ambient, foliage tint) blend continuously, with no full-screen filters.
- **Camera.** Catmull-Rom spline through keyframes in `src/animation/cameraPath.ts`, with gentle easing, ground clamping and damping.
- **Performance.** Instanced meshes for trees, grass, bushes, berries, crates, markers, fences and people; shared materials; GPU wind; device-pixel-ratio clamping; automatic resolution drop if frame rate falls; lighter settings on phones.

```
src/
  App.tsx                     scroll, Lenis, ScrollTrigger, layout
  animation/  sceneState.ts · scrollTimeline.ts · cameraPath.ts · sceneTransitions.ts
  components/ Experience · Terrain · Sky · Water · Vegetation · BerryField · SurveyLines
              FarmEnvironment · ProtestEnvironment · Atmosphere · Plinth
              NarrativeOverlay · QuoteReveal · ProgressNavigation · TheoryModal
              CursorWords · SoundToggle
  audio/      ambience.ts      (Web Audio, generated)
  data/       narrative.ts · palette.ts
  world/      heightfield.ts · noise.ts · textures.ts · figures.ts · materials.ts
  styles/     globals.css
```

## Accessibility

- All narration is semantic HTML (headings, blockquotes, figcaptions); every stage has a hidden scene description for screen readers.
- Keyboard: every control is a real button with visible focus. Theory notes use a native dialog (focus is trapped and Esc closes it).
- Reduced motion: no smooth-scroll inertia, no text drift or blur, and less wind and grain.
- Without WebGL, a short message asks the visitor to open the piece in a browser with 3D graphics turned on.
- Sound is optional, and the piece is fully understandable without it.

## Cultural care

The people are simple, anonymous silhouettes with no costume, regalia or symbolic objects. The camp is plain wooden cabins. No treaty names, slogans, organisations or protest details are invented. The final scenes put the focus on Indigenous agency and the demand for recognition.
