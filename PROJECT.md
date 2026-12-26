# Bubble Breakaway

**Finnvek | Single-player browser puzzle game | Project reference for 26 December 2026**

**Lagoon** is Bubble Breakaway’s rescue adventure. Tap matching bubbles to clear a path to the surface for the animals below. A rising group can start a chain reaction, so a carefully chosen pair can rescue more animals than the largest group on the board.

[Play Lagoon offline](output/Bubble-Breakaway-Lagoon.html) | [Rescue](distribution/lagoon/01-rescue.jpg) | [Chain reaction](distribution/lagoon/02-chain.jpg) | [World map](distribution/lagoon/03-map.jpg) | [My reef](distribution/lagoon/04-reef.jpg)

This guide covers Lagoon only. The single HTML file is the self-contained Lagoon edition. All six distribution ZIPs open directly on Lagoon.

| Adventure at a glance | Current content |
| --- | --- |
| Journey | 100 predefined boards in 10 underwater regions |
| First playthrough | 447 animals, 426 moves if every puzzle is solved optimally |
| Mastery | 300 stars, 100 crowns and 100 golden pearls available |
| Collection | 20 chest prizes, 10 regional discoveries, 3 pearl friends and 3 secret friends |
| Extra play | 10 replayable Glow dives, daily challenges, 7 shell types and Endless |
| Languages | English by default on every platform, Finnish by explicit selection |
| Input | Touch, mouse and keyboard |
| Presentation | Portrait, landscape, embedded browser frames and reduced motion |

## Contents

1. [Running the project](#running-the-project)
2. [Player journey and controls](#player-journey-and-controls)
3. [Lagoon rules and hints](#lagoon-rules-and-hints)
4. [Worlds and rewards](#worlds-and-rewards)
5. [Daily and endless play](#daily-and-endless-play)
6. [Code and presentation](#code-and-presentation)
7. [Save data and compatibility](#save-data-and-compatibility)
8. [Distribution and platform behavior](#distribution-and-platform-behavior)
9. [Testing and release checks](#testing-and-release-checks)
10. [Artwork and ownership](#artwork-and-ownership)
11. [Level reference and solutions](#level-reference-and-solutions)

## Running the project

Run commands from the directory containing [package.json](package.json). This is a private npm package named `bubble-breakaway`. It uses ES modules, strict TypeScript, Vite and browser APIs. The game has no application server, database, framework or separate game engine to install. The portal builds add host integrations at build time.

| Goal | Procedure |
| --- | --- |
| Play Lagoon offline | Open [Bubble-Breakaway-Lagoon.html](output/Bubble-Breakaway-Lagoon.html) directly. |
| Install a clean development environment | Use `npm ci` with [package-lock.json](package-lock.json). This replaces the installed dependency tree. |
| Run Lagoon from source | Run `npm run dev` and open the local address Vite prints. |
| Preview a production build | Run `npm run build`, then `npm run preview`. The preview serves `dist/`. |
| Test a packaged release | Extract the ZIP and serve its root over HTTP. Keep `index.html`, `assets/` and the public files together. Test inside a subdirectory as well as at the server root. |

The local reference toolchain is **Node.js 26.15.1 and npm 11.21.3**. The manifest declares no minimum Node version. Several scripts import TypeScript directly with Node's `--experimental-strip-types` option. Browser checks use Playwright with the installed Chrome channel by default.

| Pinned development dependency | Version | Purpose |
| --- | --- | --- |
| `typescript` | 7.1.2 | Type checking without emitting JavaScript |
| `vite` | 8.4.5 | Development server, production bundling, worker and asset imports |
| `vitest` | 5.1.2 | Rules, session and progression tests |
| `playwright` | 1.66.1 | Browser automation and visual evidence |
| `fflate` | 0.8.4 | ZIP creation and inspection |
| `@fontsource-variable/fredoka` | 5.3.1 | Locally bundled Latin variable font |

[tsconfig.json](tsconfig.json) checks `src/` and `tests/` with ES2022, DOM and DOM iterable libraries, ESNext modules, bundler resolution, explicit TypeScript import extensions and Vite client types. The JavaScript scripts and the No Engines bridge have separate execution checks.

### Which version is which?

| Identifier | Meaning |
| --- | --- |
| `1.0.0` in `package.json` | Local npm package version |
| `2.0.0` in [the Lagoon No Engines manifest](distribution/lagoon/noengines/project.json) | Version supplied to that distributor |
| `lagoon2` | Current journey board and replay edition |
| `version: 1` on the shared save | Outer storage format |

These identifiers advance independently. The [Finnish README](README.md) summarizes the game. For the current Lagoon listing, artwork and release notes, use [distribution/lagoon/submission.md](distribution/lagoon/submission.md).

## Player journey and controls

### Starting a session

[index.html](index.html) supplies the viewport, English document language, theme color and a single `#game` element. [src/entry.ts](src/entry.ts) loads [the Lagoon application](src/rescue/main.ts) by default. The standalone build enters the application directly.

A new player starts at level 1 without a separate title menu. A returning player resumes the saved mode and board.

### Controls

| Action | Input and result |
| --- | --- |
| Pop | Click or tap a legal group or a power. A tap on an ordinary singleton gives feedback without spending a move. |
| Preview | Hover with a fine pointer, focus a bubble using the keyboard or hold a touch for 300 ms. Releasing a completed hold suppresses the tap. |
| Undo | Use the curved arrow or **U**. The previous board, remaining moves and largest joint rescue return. Repeat while history remains. |
| Hint | Use the light bulb or **H**. The game highlights a group or suggests undoing a move. The hint does not play the move. |
| Pause | Use the pause button, **P** or **Escape** during play. In a dialog, Escape activates a close or resume control when one exists. |
| Restart or change levels | Open **Pause → Restart level** or **World map**. Selecting a different accessible level preserves the previous unfinished run. |
| Learn the rules | **Pause → How to play** adds illustrated pages as the player encounters chains, pearls, dives, chests, bombs, ice and arrows. |
| View progress | **My reef** shows rescued species, stars, pearls, treasures and discoveries. **Daily & rewards** opens the daily gift, challenge, achievements and Endless. The header shortcut appears after the first recorded journey win. |

The header shows the current objective, level, move budget when applicable, sound and pause. The footer provides undo, context-sensitive guidance and hints. The game guides the first two levels automatically. Level 3 demonstrates a chain. Level 4 introduces the move budget.

**Out of moves** offers **Try again** and **Undo last move**. A win on the last allowed move succeeds. Ordinary journey results offer the next level and advance automatically after a short delay. The delay ranges from 1.5 to 3.6 seconds depending on the reward and message. The last level offers the reef, level selection and, when all records exist, Endless.

## Lagoon rules and hints

### Board representation

[lagoon.ts](src/rescue/lagoon.ts) defines 100 journey puzzles. A level contains a board, animal columns (`fish`), move budget (`limit`), optimal tap count (`best`), joint rescue target (`bonus`, default 2) and a `giants` flag. Internal indexes start at zero. Displayed level numbers, rows and columns start at one.

A board is an array of strings ordered left to right. Each string starts at the surface and runs downwards. Column lengths can differ. The cell at column `x` and row `y` has ID `y * width + x`. An animal waits directly below each designated column. It escapes when that string becomes empty. **Only designated columns must be emptied.** Other bubbles may remain after a win.

| Symbol | Behavior | First current journey level |
| --- | --- | --- |
| `R`, `B`, `Y`, `V`, `G` | Pink, turquoise, yellow, purple and green | 1, 2, 3, 6 and 21 respectively |
| `!` | Bomb. A single tap hits the occupied cells in the surrounding 3 × 3 square, including the bomb. | 8 |
| Lowercase color | Ice. The color still participates in matching. The first hit removes the ice. A later hit removes the bubble. | 31 |
| `@` | Arrows. A single tap hits the occupied cells in its row and column. The code also calls this a giant. | 41 |
| `*` | Rainbow. Can connect groups of different colors. Tap the colored member to choose a group. | Earlier boards only |
| `#` | Shell obstacle. A neighboring hit or a blast opens it. It cannot start a move. | Earlier boards only |

The current campaign has 19 boards with bombs and 14 with arrows. All current levels have `giants: false`. Preplaced arrows still work. Some older editions enable an additional rule where a first-wave group of at least seven leaves an arrow at the group's first cell.

### One complete move

1. [rules.ts](src/rescue/rules.ts) finds horizontally and vertically connected groups. Diagonals do not count. An ordinary move needs at least two matching cells. Bombs and arrows can start alone.
2. Expand the target set through powers and adjacent shells. A blast can trigger another power. Each cell takes at most one hit per wave.
3. Remove popped cells, change any thawed cells and compact each column toward the surface, preserving order. Columns stay in place. The game adds no replacement bubbles.
4. Find every group of at least three containing a bubble that rose in this wave. Pop those groups together in the next wave. A stationary triple waits, as does a rising pair.
5. Repeat until stable. Count all waves from the original tap as **one move**. The difference between occupied animal columns before the tap and empty ones afterward gives the joint rescue count.
6. Record the tap, update progress and save before playing the animation. Check for a win first, then an exhausted move budget. Otherwise enable the next move.

For example, level 3 starts with `Y Y RY RY` and animals under the first and fourth columns. Tap either pink bubble at the top of the last two columns. The two yellows below rise into a group of four. That group pops, freeing both animals in one move.

### Hints and solvability

The solver in [rules.ts](src/rescue/rules.ts) searches legal moves and caches results by the current columns and outstanding joint rescue target. It returns the minimum remaining moves, the maximum across possible paths and a first move on a shortest path. An unreachable objective has infinite minimum cost. A finite maximum for ordinary rescue means no legal branch strands an animal when the move budget is ignored.

A hint first tries to satisfy the outstanding pearl condition and finish within the remaining budget. If that path is too long, it switches to an ordinary rescue. If even that needs too many moves, the UI points to Undo. Budget-free levels use 20 as the search allowance. On boards with more than 18 cells, the UI tries an inline [hint worker](src/rescue/hint.worker.ts). Small boards and worker failures use the same search on the main thread. Changing the board clears the old suggestion and terminates an outstanding search.

The level tests also require a three-star solution that earns the pearl, enough budget to recover from any legal first two taps on boards with a move limit, and distinct starting boards. The [appendix](#level-reference-and-solutions) gives one verified solution for each level.

## Worlds and rewards

Journey has ten regions of ten levels. The map shows locks, the current selection, stars, crowns, pearls, unopened chests and progress toward the next treasure. Level 1 is always available. A completed level, its successor and previously unlocked or unfinished levels remain accessible. A player can browse other regions without unlocking their puzzles.

| Levels | Region | Animals | Midpoint chest | Final chest | Discovery at the final level |
| --- | --- | ---: | --- | --- | --- |
| 1–10 | Sunny Reef | 31 | Starlight bubbles | Turtle nest | Whale family |
| 11–20 | Blue Lagoon | 46 | Whale shark | Glowing shell | Turtle hatchlings |
| 21–30 | Kelp Forest | 48 | Sunset coral | Seahorse garden | Golden seahorse |
| 31–40 | Shipwreck Cove | 47 | Moonlight bubbles | Pirate ship | Glow ray |
| 41–50 | Crystal Caves | 46 | King crab | Secret cave | Amethyst octopus |
| 51–60 | Glowing Depths | 45 | Ice coral | Giant pearl oyster | Pearl oyster |
| 61–70 | Pearl Gardens | 47 | Sunburst bubbles | Dolphin family | White dolphin |
| 71–80 | Polar Bay | 44 | Amethyst ray | Undersea volcano | Fire starfish |
| 81–90 | Ember Reef | 46 | Star coral | Jellyfish forest | Star jellyfish |
| 91–100 | Starfall Sea | 47 | Golden octopus | Sea dragon kingdom | Legendary sea dragon |

See [worlds.ts](src/rescue/worlds.ts) for region names and scenery, [rewards.ts](src/rescue/rewards.ts) for chest and dive data, and [treasures.ts](src/rescue/treasures.ts) for discoveries and pearl rewards.

### What the counters mean

| Reward | Earning rule | What persists |
| --- | --- | --- |
| Stars | Finish in exactly `best` moves for three stars, `best + 1` for two, or more for one. | Highest rating per level, up to 300 stars. The fewest moves are stored separately. |
| Crown | Earn three stars. | The map derives the crown from the rating. Up to 100 crowns. |
| Golden pearl | Free at least the level's target of two, three or four animals in one tap, including all its waves, then win. Separate taps cannot be added together. | One flag per level, up to 100 pearls. A replay can earn a missing pearl without reducing a previous rating. |
| Pearl friends | Reach 1, 4 and 8 pearls. | Axolotl, Narwhal and Sea bunny appear in the reef. Pearls are never spent. |
| Treasures | First clear of every fifth level. | 20 prizes derived from completed levels. A pending chest survives a reload until the player opens it. |
| Reef lights | Play a one-tap Glow dive at levels 5, 15, 25 and so on through 95. Each wave adds a light. | Best result of 1–5 per region, up to 50 lights. Replay from the corresponding treasure. |
| Bubble styles | Open the rewards for levels 5, 35 and 65. | Starlight, Moonlight and Sunburst can replace the original appearance. Select **Use original** to revert. |
| Discoveries | Complete each region's tenth level. | Ten gallery entries determined by level records. |

A midpoint win leads to a **Glow dive**, then a chest and the result. A dive uses a separate six-column board with three identical column pairs. The player chooses one group. Dives do not spend journey moves or replace the active board. Repeating a dive keeps the better light count. An already scored dive can be skipped when restoring its pending chest.

**My reef** counts the animal positions in each completed journey level once. Completing all 100 current boards supplies **447 animals** across goldfish, pufferfish, turtles, octopuses, jellyfish, dolphins, crabs, rays, seahorses and whales. The reef groups them by species. The first ten completed levels add coral, the next ten add branches and the following ten add buds.

**Achievements** use separate cumulative statistics. A win adds the level's full animal count, including repeat wins, Daily and Endless. Freeing one animal partway through an unfinished level does not increment that total. The 500-rescue achievement therefore requires play beyond one clear of each journey level. Pop counts and the longest chain include Glow dives. Undo restores the puzzle state but does not subtract these lifetime statistics.

| Achievement | ID | Condition | Secret friend |
| --- | --- | --- | --- |
| First Rescue | `first-rescue` | At least one credited rescue | — |
| Bubble Master | `bubble-master` | 1,000 popped cells | — |
| Chain Reaction | `chain-reaction` | Five waves in one move | Prism turtle |
| Perfect Ten | `perfect-ten` | Three stars on ten journey levels | Sun dolphin |
| Ocean Guardian | `ocean-guardian` | 500 credited rescues | Midnight whale |
| Legend of the Deep | `lagoon-complete` | A rating on each of the 100 levels | — |

## Daily and endless play

[Voyage](src/rescue/voyage.ts) keeps journey, daily and endless progress separate. **Back to adventure** returns to the selected journey puzzle. The challenge modes display a star result but do not grant campaign pearls, records or chests.

| Feature | Selection and reset | Rules |
| --- | --- | --- |
| Daily challenge | The seed uses the UTC day number, `floor(Date.now() / 86400000)`. The game checks the day when loading or entering the challenge. | Four colors, four or five rows, three animals, best solution plus two moves. The lowest winning move count is kept for the day. |
| Daily treasure | One claim per UTC day. The last claimed day prevents repeat claims and rolling the clock backward to claim again. | Seven shell counters for Rose, Coral, Sunshine, Seafoam, Aqua, Bluebell and Violet. The shell index is `(day * 3 + floor(day / 11)) % 7`. Duplicates accumulate. |
| Endless | Available when all 100 journey records are nonzero. The completed dive count selects the next board. | Five colors, five rows and possible ice in the third row. The first ten dives allow two moves above optimal. From dive 11 the margin is one. |

An unfinished daily puzzle retains the day on which it began, even after midnight UTC. Finishing or explicitly restarting clears that tap history so the next refresh can select the new day. There is no background countdown that replaces an active board. Endless saves its own tap history and increments its win count on completion.

Both generators create three pairs of identical columns and place one animal under a randomly selected column in each pair. A deterministic 32-bit generator uses different seeds for the two modes. The solver measures the optimum. The first five candidates can be rejected if the optimum falls outside 3–8 moves for Daily or 4–8 for Endless. The sixth candidate is accepted even outside that range. The area theme cycles with the day or win count modulo ten.

## Code and presentation

### Source map

| File | Responsibility |
| --- | --- |
| [src/rescue/main.ts](src/rescue/main.ts) | Creates the board, binds input, replays saved taps, coordinates animations and dialogs, awards progress and reports milestones. Start with `start`, `tap`, `wave`, `finish`, `go` and `syncPlayback`. |
| [rules.ts](src/rescue/rules.ts) and [hint.worker.ts](src/rescue/hint.worker.ts) | Group discovery, move resolution, stars, rescue conditions and optimal search |
| [lagoon.ts](src/rescue/lagoon.ts) and [levels.ts](src/rescue/levels.ts) | Current and historical board definitions |
| [save.ts](src/rescue/save.ts) and [voyage.ts](src/rescue/voyage.ts) | Storage selection, replay editions, progress validation, achievements and generated challenges |
| [rewards.ts](src/rescue/rewards.ts) and [treasures.ts](src/rescue/treasures.ts) | Glow dive layouts, chest prizes, styles, coral, regional discoveries and pearl friends |
| [art.ts](src/rescue/art.ts), [animals.ts](src/rescue/animals.ts), [reefArt.ts](src/rescue/reefArt.ts) and [worlds.ts](src/rescue/worlds.ts) | SVG definitions, animals, powers, chest artwork, regional scenery, lighting and tints |
| [stage.ts](src/rescue/stage.ts), [stage.worker.ts](src/rescue/stage.worker.ts) and [render.ts](src/rescue/render.ts) | Optional mobile rendering, canvas ownership, WebGL drawing, animation scheduling and recovery |
| [swimmers.ts](src/rescue/swimmers.ts) and [liveArt.ts](src/rescue/liveArt.ts) | Sprite bounds, layered swimmer parts and independently animated artwork |
| [style.css](src/rescue/style.css), [rewards.css](src/rescue/rewards.css) and [voyage.css](src/rescue/voyage.css) | Board, layout, effects, rewards, map, settings and collection screens |
| [language.ts](src/rescue/language.ts) and [sound.ts](src/rescue/sound.ts) | Translation, accessibility labels, synthesized music and effects |
| [src/platform.ts](src/platform.ts) | Host initialization, persistence, lifecycle, mute, interstitials and optional backup |
| [src/ui.ts](src/ui.ts) and [src/reef.ts](src/reef.ts) | Shared speaker and starfish icons and creature artwork |

The browser holds the active board, legal groups, previous boards, largest rescue in one turn, hint state and animation state in memory. A turn marks the board busy. A changing `ticket` prevents asynchronous work from a previous turn or level from continuing into a new one. The solver computes each wave before the UI presents it. A wave contains removed cell IDs (`pop`), surviving cells whose state changed (`changed`) and the next board (`after`).

### Layout, accessibility and performance

- The layout fits the available game container and respects safe-area insets. The column count and deepest column including the animal determine the grid size. Cell size is limited by the pool dimensions, 22% of viewport height, 29.2% of viewport width and 290 CSS pixels.
- Each bubble is an HTML button with a label containing color or power, frozen state when applicable, row and column. The goal, budget, hint and combo have status or live-region semantics. The map uses disabled buttons and marks the active level. Dialogs use a heading and restrict interaction with the board.
- On a coarse pointer with reported device memory at or below 4 GB, or no reported value, the game tries the optional mobile stage. Other configurations use HTML, CSS and SVG artwork. This choice is made at startup.
- The mobile stage loads [orbs](src/rescue/orbs.webp), [extras](src/rescue/extras.webp), [droplets](src/rescue/droplets.webp) and [swimmers](src/rescue/swimmers.webp) as reusable image blobs. It prefers a worker with OffscreenCanvas, can draw on the main thread and tries WebGL 2 before WebGL. Canvas scale is capped at three times CSS resolution.
- The HTML buttons remain the input targets during canvas rendering. The board and Glow dive share a canvas. A separate layer handles bursts. Commands are batched so objects in one wave start together. A lost context returns the board to its HTML artwork while restoration is attempted.
- The mobile path prepares chest and prize artwork during idle time and can prepare a result during the win animation. The board stays inert behind the result. Reduced motion skips the animated canvas handoff and many decorative transitions.
- Host suspension makes the game and dialog inert. Hiding the document pauses play. The game freezes applicable animations and pending delays, suspends audio and updates the host's play status. An ordinary chain remains active gameplay. A map, reef or chest covers the board, while a Glow dive is playable.

### Language and sound

English is the default even on a Finnish device. **Pause → Settings → Language → Suomi** stores the explicit choice. The selected language updates the document language, labels, live guidance and settings immediately. The localization layer combines direct bilingual strings with a dictionary and patterns for dynamic text. It walks individual text nodes, titles and ARIA labels to preserve existing controls and artwork.

The master sound switch controls both audio channels. Music defaults to 75% and effects to 80% with independent 0–100 sliders. Moving a slider above zero enables master sound. A host mute takes precedence. The reduced-motion setting and the system preference both apply. Either can reduce motion.

Audio is generated locally through the Web Audio API. The first eligible pointer or keyboard gesture initializes or resumes audio. Input before loading finishes must leave the listeners available for a later gesture. Separate gain nodes control music and effects. Region changes select the musical variation. Effects respond to popping, chain depth, rewards and menus. The game remains playable if audio initialization fails.

## Save data and compatibility

### Storage locations

| Environment | Where Lagoon reads and writes |
| --- | --- |
| Development, web, itch.io, Coolmath Games, GamePix and the offline HTML | Browser `localStorage` under `finnvek.bubbleBreakaway.rescue.lagoon1` |
| CrazyGames | The `lagoon` member of `finnvek.bubbleBreakaway.v1` through the SDK Data module |
| No Engines | The same outer key and `lagoon` member through [bridge.js](distribution/noengines/bridge.js), with a player-specific local copy and device slot `game-v1` when connected |

Keep these exact identifiers. The local key still ends in `lagoon1` even when the board edition is `lagoon2`. Preserve unrelated account fields when writing Lagoon. Browser storage depends on the origin and browser profile. A local file, a development URL and a hosted game can have different saves. Moving the HTML or ZIP does not transfer player progress.

### Saved fields

| Field | Meaning and recovery behavior |
| --- | --- |
| `level` | Selected zero-based journey level, retained while playing a side mode |
| `runs[i]` | Ordered tapped cell IDs on each evolving board. Replaying reconstructs the board, history and largest joint rescue. |
| `records[i]` | Lowest winning tap count. Zero represents no recorded win. |
| `ratings[i]`, `pearls[i]` | Best star rating and permanent pearl flag. Restored only for accepted records. |
| `editions[i]` | Board and chain rules used by the unfinished run |
| `rewards` | Ten best light counts, active bubble style and pending chest level. Style 0 means the original appearance. Chest 0 means no pending reveal. |
| `voyage.mode`, `voyage.unlocked` | Active mode and retained level access, including older out-of-order progress |
| `voyage.language`, `voyage.reduced` | Explicit language and reduced-motion preference |
| `sound`, `music`, `voyage.music`, `voyage.effects` | Master sound, compatible boolean music flag and channel volumes. The boolean follows the music volume. A saved false flag restores music at zero. |
| `voyage.popped`, `voyage.rescued`, `voyage.chain` | Cumulative popped cells, credited rescues and maximum waves in a tap |
| `voyage.lastGift`, `voyage.shells` | Last UTC claim day and counts for seven shell colors |
| `voyage.daily` | Day number, tap history and best move count for that puzzle |
| `voyage.endless` | Completed dive count and tap history for the current dive |

The saved state contains taps instead of a serialized animation. Each tap is validated against the legal groups on the board produced by the preceding taps. Replay stops at the first invalid tap or an already rescued board. Journey histories are capped at the edition's move budget or 20 for unlimited levels. Side-mode histories are capped at 20. A completed journey can retain its final taps until the player advances, allowing a reload to reconstruct the result or a pending reward.

### Earlier editions

| Edition | Layout source | Cascade rule |
| --- | --- | --- |
| `original` | `originalLevels` in [levels.ts](src/rescue/levels.ts) | A new connection must form. |
| `puzzle` | `previousLevels` in [levels.ts](src/rescue/levels.ts) | Same earlier rule, with revised layouts and budgets. |
| `rising` | `firstLagoonLevels` in [lagoon.ts](src/rescue/lagoon.ts) | A group of at least three containing a rising member pops. |
| `lagoon2` | `lagoonLevels` in [lagoon.ts](src/rescue/lagoon.ts) | Current rising-group rule and layouts. |

The first Lagoon layouts differ at levels 24, 26, 27, 39, 43, 44, 45, 57, 65, 69 and 94. Without an explicit edition, an older unfinished run uses `puzzle` if `originalRuns[i]` is explicitly false, otherwise `original`. Starting an empty or restarted journey run selects the current edition. Never reinterpret old cell IDs on a revised board.

Existing valid ratings survive changes in the optimal move count. Missing ratings use the optimal move count for the saved edition, even if the replay is empty. The same edition fallback applies to untagged records and unfinished runs. In original and puzzle runs, the pearl requires a joint rescue of two friends or the only friend on a single-animal board. Restore also derives earned treasures from records, bounds light counts to 1–5 on unlocked dives, and raises rescue and chain totals to at least the progress evidenced by completed boards and saved lights. Completed 10- and 30-level editions can continue at levels 11 and 31 respectively.

### Failure handling

A missing save starts a new session. An unreadable or structurally invalid Lagoon save disables persistence for that session to protect the original data. Recoverable fields are checked individually. A failed read of the shared outer save disconnects its backing store. Failed writes can leave the latest moves in memory only. Loading a cloud save avoids an immediate write during initialization.

When investigating lost progress, first identify the exact build, browser origin, active player, mode, edition and whether a previous read failed. Preserve the existing save before experimenting. Use isolated browser profiles and synthetic progress for migration checks.
## Distribution and platform behavior

### Build products

| Target | Output at the project root | Packaging difference |
| --- | --- | --- |
| Web | [bubble-breakaway-web.zip](bubble-breakaway-web.zip) | Standard static Vite output |
| itch.io | [bubble-breakaway-itch.zip](bubble-breakaway-itch.zip) | Standard build with Finnvek author metadata |
| Coolmath Games | [bubble-breakaway-coolmath.zip](bubble-breakaway-coolmath.zip) | Standard build with a no-referrer policy |
| GamePix | [bubble-breakaway-gamepix.zip](bubble-breakaway-gamepix.zip) | Manual SDK v3 lifecycle and interstitial support |
| CrazyGames | [bubble-breakaway-crazygames.zip](bubble-breakaway-crazygames.zip) | SDK v3, Data and gameplay lifecycle |
| No Engines | [bubble-breakaway-noengines-lagoon.zip](bubble-breakaway-noengines-lagoon.zip) | Player bridge, project manifest, cover and banner |

Run packaging only when replacing existing outputs is intended. These commands build local files. They do not publish a release.

| Command | What it writes or checks |
| --- | --- |
| `npm run build` | Runs the TypeScript check, then builds `dist/` with relative asset paths. |
| `npm run build:portal` | Builds only the CrazyGames mode in `dist-crazygames/`. |
| `npm run package` | Builds web, CrazyGames and GamePix, including `dist-gamepix/`. [package.mjs](scripts/package.mjs) creates the first five ZIPs, restricts file paths, checks SDK separation and compares decompressed bytes with the input files. |
| `npm run package:noengines` | Runs the type check and [noengines.mjs](scripts/noengines.mjs). Builds in memory, adds the host script references and bridge, lists game files in the manifest, then adds the cover, banner and manifest. |
| `node --experimental-strip-types scripts/rescue.mjs` | [Checks the journey levels](scripts/rescue.mjs), bundles the Lagoon entry directly, inlines CSS, JavaScript, images and font, includes the font license and writes `output/Bubble-Breakaway-Lagoon.html`. |

The standard ZIPs require `index.html` at the archive root. Distribute the complete build together. Generated files in `dist*/`, `output/` and the root ZIPs are separate snapshots. Editing source does not update any of them automatically.

### Host behavior

**Web, itch.io and Coolmath Games.** These builds contain no game ad integration or portal SDK. The game loads bundled assets from relative paths. The browser provides local storage. There is no game-owned login, payment system, analytics client or network service for puzzle generation.

**GamePix.** [vite.config.ts](vite.config.ts) injects the GamePix v3 loader, manual lifecycle configuration and a loading indicator. The platform layer reports 10% and 100% progress, waits for the loaded acknowledgment and sends game start once on first active play. It honors pause, resume and sound commands. Manual toolkit messages must come from the parent frame at `https://my.gamepix.com`.

Lagoon requests an interstitial when advancing from a regional discovery to the next region. This can happen after levels 10 through 90 in steps of ten. Ordinary taps, loss retries and ordinary level transitions do not request one. Play freezes during the attempt. A failed or canceled ad still allows progress. A separate host pause remains in effect until released.

**CrazyGames.** The build loads the v3 SDK and allows up to nine seconds for connection. It accepts the local and CrazyGames environments, reads the host mute setting, listens for changes and pairs loading and gameplay events. Repeated identical gameplay states are suppressed. This build has no game-triggered ads. The project's submission instructions select **Progress Save → Yes, using the Data Module from the CrazyGames SDK**. If the SDK or its store is unavailable, the session can continue without durable progress. Check restore in the platform preview before release.

**No Engines.** The player supplies `.no-engines-v1.js`. The package supplies [bridge.js](distribution/noengines/bridge.js). The SDK bootstrap and initial device read each have a five-second bound. The bridge reacts to pause, resume, exit and document visibility. Lagoon requests exit coordinates `[0,1]`. A local launch without the player SDK cannot establish signed-in behavior.

- Connected players use a local key formed from the outer save key plus `:noengines:<player ID>`. The suffix `:pending` tracks the device snapshot a queued change was based on. The outer key plus `:imported` reserves a legacy import for one player.
- The bridge compares pending state with the device, serializes writes and rechecks the device before overwriting a known snapshot. When a different save is detected it stops normal synchronization. A failed read or missing recovery marker can prevent a checkpoint.
- Device checkpoints and account backup are separate. **Pause → Cloud backup → Back up** requests a signed-in sync. The bridge checks for concurrent changes before and after synchronization. A request acknowledgment alone does not establish that a backup completed.
- Signed-in reporting deduplicates achievements, keeps increasing scores and spaces leaderboard batches by at least five seconds. An ordinary reporting error imposes a ten-second retry delay. Cancellation stops further retries for that session.
- The six Lagoon achievement IDs are listed under [Worlds and rewards](#worlds-and-rewards). The Lagoon leaderboards are `lagoon-stars` for total best stars, `lagoon-rescues` for cumulative rescued animals and `lagoon-endless` for completed Endless dives. Preserve the identifiers in the [project manifest](distribution/lagoon/noengines/project.json).

## Testing and release checks

### Automated checks

Run only the checks relevant to the change. The two browser suites consume existing artifacts, so build those artifacts from the intended source first.

| Check | Coverage and prerequisites |
| --- | --- |
| `npm run typecheck` | TypeScript source and test files |
| `npx vitest run tests/rescue.test.ts` | [Lagoon tests](tests/rescue.test.ts) for groups, chains, powers, saved tap replay, historical layouts, progression, daily rollover, generated modes, medals, Glow dives and campaign balance |
| `npm test` | All project Vitest suites, including shared save and lifecycle coverage |
| `node --test distribution/noengines/check-bridge.mjs` | [Bridge tests](distribution/noengines/check-bridge.mjs) using simulated storage, players, interrupted writes, concurrent reads, restores and signed-in reporting |
| `node --experimental-strip-types scripts/lagoon-browser.mjs` | [Standalone browser tests](scripts/lagoon-browser.mjs). Build the HTML first. Exercises failed reads, earlier saves, audio, daily objectives, touch, hints, language, reduced motion, rotation, chests and results. |
| `npm run qa` | [Distribution browser suite](scripts/browser.mjs). Build all six ZIPs first. Checks Lagoon startup and reload in each package, the English default under a Finnish locale, offline behavior, early audio input and mobile rendering, including rotation and storage failure checks. Some portal checks require network access. |

Both browser scripts use the installed Chrome channel unless `BROWSER` selects another Chromium channel. For an Edge run, set `$env:BROWSER = 'msedge'` in PowerShell and restore the previous value afterward. The package suite serves extracted builds under a local HTTP subpath. It substitutes an empty No Engines player script for the local Lagoon test. GamePix tests include simulated lifecycle calls. Neither simulation establishes a real account's cloud status.

### Level design checks

Every new or revised puzzle should retain the following properties checked by [the rescue suite](tests/rescue.test.ts).

- The ordinary minimum and pearl-constrained minimum both equal `best`. No branch leaves a permanently stranded animal when the move budget is ignored.
- Levels 1–3 have no move limit. Every later level allows more than the optimum. After any two legal opening moves a winning path must still fit the budget.
- Every current layout is distinct. Earlier replay editions must keep compatible animal counts and pearl goals. The level 26 and 27 tests protect specific earlier solutions.
- For levels 11–100, the suite evaluates exact win probabilities under uniform group selection and selection weighted by group size squared. Adjacent uniform rates differ by less than 0.10. The first level of each following five-level block offers relief, while corresponding positions become harder. The suite also bounds sharp drops in the size-weighted strategy.
- Levels 5, 6, 9, 10, 12, 15, 18, 21, 24 and 27 cannot be won simply by always choosing a largest group, even when ties are resolved favorably.

### Practical release checklist

1. Start with a clean browser profile in a Finnish locale. Verify English, explicitly select Finnish and confirm that a reload preserves the choice.
2. Check a short tap, a 300 ms preview, keyboard focus, undo, hint, restart and a win on the last allowed move. Confirm that an invalid tap spends nothing.
3. Reload mid-level, during a pending chest and after a reward. Check that records, pearls, unlocks and lights survive without duplicate grants.
4. Test a saved older edition and a real upgrade from the previous package. Check that changing levels and entering a side mode preserve unfinished taps. Verify the daily boundary with both empty and unfinished daily histories.
5. Check portrait, short landscape, embedded resizing, reduced motion, unavailable workers and loss of the accelerated drawing surface. The standalone script includes 384 × 677, 785 × 254 and 677 × 384 CSS pixel views.
6. In the appropriate host preview, verify pause, resume, host mute and save recovery. For GamePix, include ad cancellation. For No Engines, verify player isolation, account backup, conflict handling, achievements and score updates. For CrazyGames, check the Data module with the intended release settings.

### Evidence and limits

For this documentation snapshot, the current solver found a minimum-length pearl route on every journey board. Replaying the routes through the move resolver freed all 447 animals in 426 taps. All ten local No Engines bridge tests passed. Each of the six existing ZIPs was inspected in memory for its root page, referenced local entry assets, public artwork, font license and Lagoon content. The No Engines bridge matched the source bytes and its packaged metadata matched the Lagoon manifest apart from the generated file list.

The bridge suite exercises recovery markers, import ownership and checkpoint-aware backup comparisons. A competing external restore between a device read and write remains a host-level timing question.

These checks do not certify a fresh build, browser or physical-device performance, current publication status, platform acceptance, cross-device restoration or a live account backup. Local build files and submission materials do not establish which version is live.

## Artwork and ownership

Finnvek is credited as the creator. [ART.md](ART.md) records the original image-generation prompts for [the landscape reef](public/reef.webp), [portrait water](public/deep.webp) and [transparent title](public/title.webp). The game also uses local SVG artwork and WebP sprite sheets. The `references/` directory holds design references outside the packaged game. Fredoka is credited to The Fredoka Project Authors and distributed under the [SIL Open Font License 1.1](public/Fredoka-LICENSE.txt). The No Engines manifest states all rights reserved for the game. No open-source code license is declared.

The [Lagoon submission sheet](distribution/lagoon/submission.md) contains current promotional copy, credits, AI-use disclosure and the asset list. It identifies AI assistance with code, text, testing, reef artwork and title graphics. The browser synthesizes music and sound effects.

| Use | Current files and dimensions |
| --- | --- |
| Store covers | [Landscape](distribution/lagoon/landscape.png) 1920 × 1080, [portrait](distribution/lagoon/portrait.png) 800 × 1200, [square](distribution/lagoon/square.png) 800 × 800 |
| Silent gameplay clips | [Landscape](distribution/lagoon/landscape.mp4) 1920 × 1080 and [portrait](distribution/lagoon/portrait.mp4) 1080 × 1620, listed as 17.4 seconds each |
| GamePix | [Cover](distribution/lagoon/gamepix-cover.jpg) 1360 × 850 and [icon](distribution/lagoon/gamepix-icon.png) 256 × 256 |
| itch.io | [Cover](distribution/lagoon/itch-cover.png) 630 × 500 and [embed](distribution/lagoon/itch-embed.png) 960 × 540 |
| No Engines | [Cover](distribution/lagoon/noengines/cover.webp) 1280 × 720 and [banner](distribution/lagoon/noengines/banner.webp) 1920 × 720 |
| Screenshots | [Rescue](distribution/lagoon/01-rescue.jpg), [chain](distribution/lagoon/02-chain.jpg), [map](distribution/lagoon/03-map.jpg) and [reef](distribution/lagoon/04-reef.jpg), all 1920 × 1080 |

## Level reference and solutions

The following table covers the current `lagoon2` journey. **Size** is the initial number of columns times the deepest bubble column, excluding animals. **Animals** lists the columns that must be cleared. **Best** is the three-star target. **Free** means unlimited moves. **Pearl** is the minimum number of animals to free with one tap.

<details>
<summary>Show all 100 puzzles and their three-star golden pearl solutions</summary>

Read columns A–H from left to right and rows from 1 downward, starting at the water surface. Each coordinate selects one bubble on the board **after the preceding cascade has finished**. A repeated coordinate refers to whichever bubble has moved into that position. Each route is one solution. Other moves can be equally good.

| Level | Region | Size | Animals | Best | Limit | Pearl | Special cells | Tap sequence |
| ---: | --- | --- | --- | ---: | ---: | ---: | --- | --- |
| 1 | Sunny Reef | 3 × 1 | A C | 1 | Free | 2 | — | A1 |
| 2 | Sunny Reef | 4 × 2 | A D | 2 | Free | 2 | — | A2 → A1 |
| 3 | Sunny Reef | 4 × 2 | A D | 1 | Free | 2 | — | C1 |
| 4 | Sunny Reef | 4 × 2 | A D | 2 | 4 | 2 | — | A1 → C1 |
| 5 | Sunny Reef | 6 × 4 | A C E F | 2 | 5 | 3 | — | E4 → A1 |
| 6 | Sunny Reef | 6 × 5 | A C E F | 3 | 5 | 3 | — | A1 → A1 → A1 |
| 7 | Sunny Reef | 6 × 6 | A B C E | 2 | 5 | 3 | — | A3 → C1 |
| 8 | Sunny Reef | 6 × 4 | B D F | 3 | 5 | 2 | Bomb | A1 → C1 → E1 |
| 9 | Sunny Reef | 6 × 5 | C E F | 3 | 5 | 2 | Bomb | B4 → D1 → E1 |
| 10 | Sunny Reef | 7 × 5 | A B D F G | 4 | 7 | 3 | Bomb | A3 → F3 → A1 → F1 |
| 11 | Blue Lagoon | 7 × 5 | A C E F G | 4 | 7 | 3 | — | A3 → A1 → F1 → F1 |
| 12 | Blue Lagoon | 7 × 6 | A B D F | 4 | 7 | 2 | — | A3 → A1 → F1 → F1 |
| 13 | Blue Lagoon | 7 × 5 | A C D F G | 3 | 6 | 3 | Bomb | F1 → F1 → B1 |
| 14 | Blue Lagoon | 7 × 5 | B C E G | 4 | 7 | 3 | — | A5 → A2 → F1 → F2 |
| 15 | Blue Lagoon | 7 × 5 | A C D F G | 3 | 7 | 3 | Bomb | A2 → F4 → F1 |
| 16 | Blue Lagoon | 7 × 6 | A B C E F | 4 | 7 | 3 | Bomb | A3 → F5 → A3 → F1 |
| 17 | Blue Lagoon | 7 × 6 | B C E G | 4 | 8 | 3 | — | A1 → A4 → C2 → F1 |
| 18 | Blue Lagoon | 7 × 5 | A C F G | 5 | 7 | 2 | Bomb | A1 → A3 → F2 → F1 → A1 |
| 19 | Blue Lagoon | 7 × 6 | A B C E G | 4 | 8 | 3 | — | A2 → F1 → F2 → F2 |
| 20 | Blue Lagoon | 7 × 6 | A C D F G | 4 | 7 | 4 | Bomb | A2 → A2 → F5 → E2 |
| 21 | Kelp Forest | 7 × 6 | A B C F G | 3 | 6 | 3 | — | A1 → F2 → F1 |
| 22 | Kelp Forest | 8 × 7 | A B D F G | 4 | 7 | 3 | — | A1 → G1 → G2 → G1 |
| 23 | Kelp Forest | 8 × 6 | A C D F H | 4 | 6 | 3 | — | A1 → D3 → D4 → D1 |
| 24 | Kelp Forest | 7 × 6 | A B D F | 4 | 7 | 3 | Bomb | A1 → A4 → A1 → F2 |
| 25 | Kelp Forest | 7 × 6 | A B C F G | 5 | 8 | 3 | — | A2 → A3 → C3 → C1 → E1 |
| 26 | Kelp Forest | 7 × 5 | A C E F G | 4 | 7 | 3 | — | A1 → F4 → F4 → D1 |
| 27 | Kelp Forest | 7 × 5 | A C F G | 4 | 8 | 2 | Bomb | F1 → A2 → A1 → F2 |
| 28 | Kelp Forest | 7 × 6 | A C E F G | 4 | 7 | 3 | — | A1 → A3 → F3 → F1 |
| 29 | Kelp Forest | 7 × 5 | A B D F G | 5 | 8 | 4 | — | A1 → A2 → F3 → F3 → C2 |
| 30 | Kelp Forest | 7 × 6 | A B D E G | 5 | 8 | 3 | — | F2 → F3 → F3 → A4 → A1 |
| 31 | Shipwreck Cove | 8 × 5 | A C D F H | 4 | 7 | 3 | Ice | A2 → D2 → D1 → G1 |
| 32 | Shipwreck Cove | 7 × 6 | A C D F G | 5 | 8 | 3 | Ice | A2 → A2 → D2 → D3 → F3 |
| 33 | Shipwreck Cove | 7 × 5 | A B D F | 4 | 7 | 3 | Ice | A3 → D1 → F1 → F2 |
| 34 | Shipwreck Cove | 7 × 6 | D E F G | 5 | 8 | 2 | Ice | D1 → D1 → F1 → F2 → F2 |
| 35 | Shipwreck Cove | 7 × 5 | A B C E G | 4 | 8 | 4 | Bomb, Ice | A4 → C1 → C3 → A1 |
| 36 | Shipwreck Cove | 7 × 6 | A B D E G | 5 | 8 | 3 | Ice | D2 → A2 → F1 → F1 → F1 |
| 37 | Shipwreck Cove | 7 × 5 | A B D E G | 4 | 8 | 3 | Ice | A3 → A2 → F2 → F2 |
| 38 | Shipwreck Cove | 7 × 5 | A B D F G | 5 | 9 | 3 | Ice | A1 → A3 → C2 → C1 → E1 |
| 39 | Shipwreck Cove | 7 × 6 | A B D E G | 5 | 8 | 3 | Ice | A4 → A2 → F2 → F2 → D1 |
| 40 | Shipwreck Cove | 7 × 5 | A C E G | 6 | 9 | 3 | Ice | A2 → D1 → D1 → F1 → F2 → F2 |
| 41 | Crystal Caves | 7 × 5 | B D E F G | 4 | 7 | 3 | Arrows | A1 → D1 → F2 → C1 |
| 42 | Crystal Caves | 7 × 5 | A B D F | 5 | 7 | 3 | Ice | A4 → A4 → C2 → C3 → E1 |
| 43 | Crystal Caves | 7 × 5 | A C E G | 4 | 7 | 3 | Bomb, Ice | B3 → F2 → D1 → F2 |
| 44 | Crystal Caves | 7 × 5 | A C E G | 4 | 8 | 3 | Ice | A2 → A2 → F2 → F1 |
| 45 | Crystal Caves | 8 × 5 | A C E G H | 4 | 6 | 3 | Ice, Arrows | A1 → E5 → A1 → F1 |
| 46 | Crystal Caves | 7 × 5 | B D E F G | 4 | 7 | 3 | — | A1 → F3 → F4 → D3 |
| 47 | Crystal Caves | 7 × 6 | D E F G | 4 | 7 | 3 | Bomb | F1 → A1 → F4 → F1 |
| 48 | Crystal Caves | 8 × 5 | A B C E G H | 5 | 8 | 3 | Ice | A1 → B1 → D3 → F2 → D1 |
| 49 | Crystal Caves | 8 × 6 | A C E H | 5 | 7 | 3 | Ice, Arrows | G1 → G1 → G1 → G1 → E1 |
| 50 | Crystal Caves | 7 × 5 | A B D E G | 4 | 8 | 4 | Ice | A2 → F2 → F2 → C1 |
| 51 | Glowing Depths | 7 × 5 | A B D E G | 4 | 8 | 3 | Bomb, Ice | F2 → F2 → D1 → D2 |
| 52 | Glowing Depths | 7 × 6 | A B D E G | 5 | 9 | 3 | Ice | A4 → A2 → A2 → F2 → F2 |
| 53 | Glowing Depths | 7 × 6 | B C F G | 4 | 6 | 2 | Ice, Arrows | A1 → D1 → D4 → F2 |
| 54 | Glowing Depths | 7 × 5 | A C E G | 6 | 8 | 3 | Ice | A1 → A1 → C1 → F2 → F2 → C1 |
| 55 | Glowing Depths | 8 × 5 | B D F G | 4 | 6 | 3 | Bomb, Ice | A1 → A1 → G5 → F1 |
| 56 | Glowing Depths | 7 × 5 | A B D E G | 7 | 9 | 3 | Ice | A1 → C1 → D2 → F1 → F1 → F1 → F1 |
| 57 | Glowing Depths | 7 × 5 | A C E F G | 4 | 7 | 3 | Bomb, Ice, Arrows | D3 → E2 → F2 → F2 |
| 58 | Glowing Depths | 7 × 6 | A B C F G | 4 | 7 | 3 | Ice | A3 → C1 → C1 → C1 |
| 59 | Glowing Depths | 7 × 5 | A B D F | 5 | 8 | 3 | Ice | A2 → A2 → C2 → E1 → C1 |
| 60 | Glowing Depths | 8 × 5 | B C E G | 4 | 7 | 3 | Ice | A3 → D1 → D2 → G1 |
| 61 | Pearl Gardens | 8 × 5 | A B D F G | 4 | 7 | 3 | Ice, Arrows | A1 → C1 → A2 → E1 |
| 62 | Pearl Gardens | 7 × 5 | A B D E G | 5 | 9 | 3 | Ice | F1 → A1 → F1 → F3 → F1 |
| 63 | Pearl Gardens | 8 × 5 | B D F H | 4 | 7 | 3 | Ice | F1 → F1 → A1 → A1 |
| 64 | Pearl Gardens | 7 × 5 | A B C E G | 4 | 7 | 3 | Ice | A1 → A1 → C1 → C1 |
| 65 | Pearl Gardens | 7 × 5 | A D E F G | 4 | 7 | 3 | Bomb, Ice, Arrows | A2 → F2 → F2 → A2 |
| 66 | Pearl Gardens | 8 × 5 | A B D F G | 4 | 7 | 3 | Ice | A2 → D2 → F1 → F1 |
| 67 | Pearl Gardens | 7 × 5 | A B D F | 6 | 8 | 2 | Ice | A1 → A2 → A2 → C2 → D1 → E1 |
| 68 | Pearl Gardens | 7 × 6 | A B C F G | 4 | 7 | 3 | Ice | A5 → A1 → C1 → E1 |
| 69 | Pearl Gardens | 8 × 5 | A C D F H | 4 | 7 | 3 | Bomb, Ice, Arrows | D1 → A1 → G3 → G2 |
| 70 | Pearl Gardens | 7 × 6 | A C F G | 6 | 8 | 2 | Ice | A1 → A3 → A3 → C1 → E1 → E1 |
| 71 | Polar Bay | 7 × 5 | A C E F G | 5 | 8 | 4 | Ice | A3 → A4 → C2 → A1 → C1 |
| 72 | Polar Bay | 7 × 6 | A B D E | 5 | 8 | 3 | — | A2 → C1 → C2 → A2 → E1 |
| 73 | Polar Bay | 8 × 5 | A C E H | 4 | 7 | 3 | Ice, Arrows | A2 → C1 → C1 → C1 |
| 74 | Polar Bay | 8 × 5 | A C E H | 5 | 8 | 4 | Ice | A3 → D3 → D3 → F1 → F1 |
| 75 | Polar Bay | 7 × 6 | A B C F G | 5 | 7 | 4 | Ice | A1 → A1 → A2 → C1 → C1 |
| 76 | Polar Bay | 7 × 5 | A B C E F | 6 | 8 | 4 | Ice | A1 → A1 → A1 → F2 → F2 → F2 |
| 77 | Polar Bay | 7 × 5 | B C E G | 5 | 7 | 4 | Ice, Arrows | C1 → A1 → F3 → F3 → B1 |
| 78 | Polar Bay | 7 × 5 | A C E G | 5 | 8 | 4 | Ice | A2 → A2 → C1 → C5 → C1 |
| 79 | Polar Bay | 7 × 6 | A B C E F | 4 | 7 | 4 | Ice | D4 → F1 → F1 → D1 |
| 80 | Polar Bay | 7 × 6 | B C E G | 5 | 7 | 4 | Ice | C1 → C4 → F1 → F1 → F1 |
| 81 | Ember Reef | 7 × 5 | A B D E G | 4 | 7 | 4 | Ice, Arrows | A2 → A2 → E1 → D1 |
| 82 | Ember Reef | 7 × 5 | A B D E G | 5 | 7 | 4 | Ice | A1 → A4 → C3 → A2 → C1 |
| 83 | Ember Reef | 8 × 5 | B D F H | 4 | 7 | 4 | Ice | D1 → D1 → D2 → A1 |
| 84 | Ember Reef | 7 × 5 | A C E G | 5 | 8 | 2 | Ice | A1 → A1 → E1 → E1 → C1 |
| 85 | Ember Reef | 7 × 6 | A B C E G | 5 | 9 | 3 | Ice | A2 → A2 → F1 → F3 → F1 |
| 86 | Ember Reef | 7 × 5 | A C F G | 4 | 6 | 3 | Ice, Arrows | A1 → D1 → F1 → A1 |
| 87 | Ember Reef | 7 × 5 | A B D F G | 5 | 8 | 3 | Ice | A2 → D1 → D1 → A1 → F1 |
| 88 | Ember Reef | 7 × 6 | A B D F | 5 | 8 | 4 | Ice | A1 → A1 → F2 → F2 → A1 |
| 89 | Ember Reef | 7 × 5 | A B C E F | 4 | 8 | 3 | Ice | A2 → C1 → F1 → F1 |
| 90 | Ember Reef | 7 × 5 | A B C F G | 6 | 8 | 3 | Ice | A1 → A1 → F1 → F2 → F2 → F2 |
| 91 | Starfall Sea | 7 × 5 | A B D F | 5 | 8 | 3 | Ice | A2 → A5 → F1 → F1 → C1 |
| 92 | Starfall Sea | 7 × 5 | A B C F G | 4 | 7 | 4 | Ice, Arrows | F1 → F4 → F1 → A1 |
| 93 | Starfall Sea | 7 × 5 | A B C E F | 5 | 7 | 4 | Ice | A4 → D1 → D1 → A1 → F2 |
| 94 | Starfall Sea | 7 × 5 | A C F G | 5 | 7 | 2 | Ice | A1 → A1 → F1 → F1 → F1 |
| 95 | Starfall Sea | 7 × 5 | A B C E G | 4 | 7 | 4 | Ice | F2 → F2 → F1 → D1 |
| 96 | Starfall Sea | 7 × 5 | A B C E F | 5 | 8 | 4 | Ice, Arrows | A1 → A1 → C1 → F2 → E1 |
| 97 | Starfall Sea | 7 × 5 | A B D E G | 4 | 7 | 4 | Ice | D2 → F1 → D1 → A1 |
| 98 | Starfall Sea | 7 × 6 | A B C E | 4 | 7 | 4 | Ice | A1 → A3 → A2 → C1 |
| 99 | Starfall Sea | 7 × 6 | A C F G | 4 | 7 | 3 | Ice | A1 → A1 → A1 → C1 |
| 100 | Starfall Sea | 8 × 6 | A B C E G H | 4 | 8 | 2 | Bomb, Ice | A3 → A3 → F1 → F1 |

</details>
