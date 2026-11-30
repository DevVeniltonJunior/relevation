# Nossa Aventura — O Grande Segredo

A private, crossword-based baby gender reveal. Friends and family solve four illustrated crossword
levels (40 answers) about the dad, the mom, the pregnancy and the baby. When the last word is found,
a short suspense countdown leads to the reveal.

The whole experience is in Brazilian Portuguese, themed as _Um pequeno universo_: a teddy bear
astronaut, watercolor clouds, a sleepy crescent moon, golden stars and soft ambient animation. The
site stays gender-neutral until the final screen.

<p align="center">
  <img src="docs/screenshots/01-welcome-mobile.png" width="220" alt="Welcome screen" />
  <img src="docs/screenshots/03-board-level-1-mobile.png" width="220" alt="Crossword board" />
  <img src="docs/screenshots/07-level-complete-mobile.png" width="220" alt="Level completed" />
</p>

## Contents

- [Technology](#technology)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [Game content](#game-content)
- [Crossword layouts](#crossword-layouts)
- [Hints and special hints](#hints-and-special-hints)
- [Configuring the baby's gender](#configuring-the-babys-gender)
- [Deploying to GitHub Pages](#deploying-to-github-pages)
- [Testing](#testing)
- [Progress persistence](#progress-persistence)
- [Privacy limitations of static hosting](#privacy-limitations-of-static-hosting)
- [Music](#music)
- [Accessibility and motion](#accessibility-and-motion)
- [Colors and dark mode](#colors-and-dark-mode)
- [Asset credits and licenses](#asset-credits-and-licenses)

## Technology

| Concern     | Choice                                                                                         |
| ----------- | ---------------------------------------------------------------------------------------------- |
| UI          | React 19, TypeScript (strict), Tailwind CSS 4                                                  |
| Build       | Vite 7                                                                                         |
| Animation   | Motion 12 for transitions and celebrations, CSS keyframes for ambient loops and the mascot rig |
| Persistence | `localStorage`, versioned and validated                                                        |
| Tests       | Vitest 3, React Testing Library                                                                |
| Quality     | ESLint 9 (typescript-eslint strict, jsx-a11y, react-hooks), Prettier                           |
| CI/CD       | GitHub Actions, GitHub Pages                                                                   |

Everything runs in the browser. There is no backend, database or authentication.

## Getting started

Requires Node.js 20.19 or newer (`.nvmrc` pins 24, which CI uses).

```bash
npm ci
npm run dev
```

Open the URL Vite prints (by default <http://localhost:5173>). To preview a specific gender
locally, create a `.env.local` (git-ignored) from `.env.example`:

```bash
cp .env.example .env.local   # VITE_BABY_GENDER=unknown | boy | girl
```

## Scripts

| Command                                   | What it does                                        |
| ----------------------------------------- | --------------------------------------------------- |
| `npm run dev`                             | Development server with hot reload                  |
| `npm run build`                           | Type check, then production build into `dist/`      |
| `npm run preview`                         | Serve the production build locally                  |
| `npm run lint`                            | ESLint                                              |
| `npm run typecheck`                       | TypeScript, no emit                                 |
| `npm run format` / `npm run format:check` | Prettier write / check                              |
| `npm run test:unit`                       | Unit tests (domain, storage, environment)           |
| `npm run test:integration`                | Component and flow tests with React Testing Library |
| `npm test`                                | Unit and integration tests together                 |
| `npm run test:coverage`                   | Both suites with coverage thresholds (90%)          |
| `npm run layouts:generate`                | Regenerates the crossword layouts (see below)       |

## Project structure

```text
.github/workflows/   ci.yml (checks) and deploy.yml (GitHub Pages)
scripts/             Crossword layout generator
src/
  app/               App shell, hash routes, route guards, game context
  components/
    animations/      Confetti and star bursts
    illustrations/   Hand-made SVG mascot, scenery, level icons, UI icons
    layout/          Animated sky background, screen wrapper and header
    ui/              Button, dialog, progress bar
  config/            Game content, generated layouts, environment parsing
  domain/
    crossword/       Normalization, board building, validation, navigation
    game/            Content types, game definition, progression and hints
  features/          welcome, levels, crossword, hints, progress, reveal
  hooks/             Media query, visual viewport and visibility hooks
  lib/storage/       Versioned localStorage persistence
  styles/            Tailwind theme, keyframes and mascot rig
  tests/             Test setup and helpers
```

The domain layer is plain TypeScript with no React, so the rules (validation, unlocking, hints,
progress) are tested directly and the UI only renders their results.

## Game content

All questions, answers, hints, curiosities and special hints live in
[`src/config/game-content.ts`](src/config/game-content.ts), typed by
[`src/domain/game/content.ts`](src/domain/game/content.ts). Components never hardcode questions.

```ts
{
  id: 'papai-10',                   // stable id, used by layouts and saved progress
  question: 'Qual é o modelo e o ano do carro dos sonhos do papai?',
  answer: 'CIVIC TYPE R 1998',      // shown formatted after it is solved
  hint: 'Um esportivo japonês da Honda, ...',
  curiosity: '...',                 // optional, shown after solving
  autoRevealSegments: ['1998'],     // optional, see "special hints"
}
```

Answers are normalized before they reach the board: accents, spaces, hyphens and punctuation are
removed, letters are uppercased and digits are kept (`FÓRMULA 1` → `FORMULA1`). Lengths always come
from the normalized answer.

**Editing content.** Questions, hints and curiosities can be edited freely. If you change an answer,
regenerate the layouts (`npm run layouts:generate`) and run `npm test`. Keep `id`s stable: saved
progress refers to them.

## Crossword layouts

Each level is a real crossword: ten words in a single connected grid, with shared intersection
cells. Layouts are fixed data in
[`src/config/crossword-layouts.ts`](src/config/crossword-layouts.ts) (one row, column and direction
per answer). Nothing is generated at runtime, so boards are identical for every player and on every
deployment.

They were produced by [`scripts/generate-layouts.ts`](scripts/generate-layouts.ts), a seeded
randomized search that prefers compact boards about 12 columns wide, so they fit a phone without
sideways scrolling. The generator only writes layouts that pass the validator, and the test suite
validates them again. Current sizes:

| Level                  | Columns × rows |
| ---------------------- | -------------- |
| 1 — Conhecendo o papai | 12 × 15        |
| 2 — Conhecendo a mamãe | 9 × 20         |
| 3 — Nossa gravidez     | 10 × 18        |
| 4 — Nosso bebê         | 7 × 17         |

The validator ([`src/domain/crossword/validate.ts`](src/domain/crossword/validate.ts)) checks
that:

- every answer is placed exactly once, and nothing unknown is placed;
- intersecting letters match and no two words overlap in the same direction;
- every horizontal or vertical run of two or more letters is exactly one placed word, so no
  accidental words appear;
- all words form a single connected crossword;
- numbering follows reading order and matches each word's starting cell.

Tests also assert 4 levels × 10 answers = 40 answers, and that every board spells each normalized
answer in full.

Layouts may be edited by hand; `npm test` reports any problem.

## Hints and special hints

Hints are unlimited and carry no penalty:

1. The first **Dica** press shows the complementary hint.
2. **Revelar uma letra** reveals the next character that is still wrong or empty, then closes the
   dialog so the letter can be seen on the board. Open **Dica** again for another one.
3. This continues until the word is complete. A word completed entirely through hints counts.

Revealed cells are marked with a small golden dot, protected from editing, saved, and shared with
any intersecting word.

**Typing over protected letters.** Hint letters and letters of solved words are protected, but the
cursor never skips them. Players type the whole answer as they know it, and each character fills
exactly one position:

- Selecting a question puts the cursor on its first position, even if that letter is protected.
- On a protected cell the typed character is consumed, the letter stays as it is (even if a
  different character was typed), and the cursor moves one position forward.
- <kbd>Backspace</kbd> and the arrow keys move through protected cells without changing them.
- The game moves on to the next question only after the last position of a solved word is typed,
  so with `1998` already revealed, typing `CIVICTYPER1998` never spills digits into another word.
- Letters that are not protected stay editable.

**Special hints.** `autoRevealSegments` lists parts of the answer, as written, that appear together
with the first hint. They are matched after normalization, so `'TÉCNICA DE'` targets
`TECNICADE…`. Configured today:

| Answer                | Revealed with the first hint |
| --------------------- | ---------------------------- |
| CIVIC TYPE R 1998     | `1998`                       |
| FRICASSÊ DE FRANGO    | `DE FRANGO`                  |
| TÉCNICA DE ENFERMAGEM | `TÉCNICA DE`                 |

A segment that is not part of its answer makes the game fail to start and fails the tests, so a
typo cannot ship silently.

## Configuring the baby's gender

The reveal is driven only by `VITE_BABY_GENDER`:

| Value               | Behavior                                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `unknown` (default) | The game is fully playable. The final screen says _"O grande segredo ainda está guardado!"_ instead of starting the countdown. |
| `boy`               | Countdown, then _"É um menino!"_, the name **Eduardo** and the blue celebration.                                               |
| `girl`              | Countdown, then _"É uma menina!"_, the name **Isabela** and the pink celebration.                                              |

Anything else, including a missing value, a typo or a different case like `menino`, is treated as
`unknown`. Surrounding whitespace and capital letters (`" Boy "`) are tolerated. A gender is never
chosen at random.

The baby's name is derived from the gender ([`src/config/environment.ts`](src/config/environment.ts));
there is no separate variable for it. With `unknown` (or an invalid value) no name is shown. After
the countdown and golden burst, the sky takes the gender colors and the reveal unfolds in order:
the announcement, the name (fading and growing in, with a golden swash and golden specks), the
celebrating bear with confetti and stars, then _"Nosso pequeno universo ganhou uma nova estrela!"_.

Players who finished the game while the gender was `unknown` keep their progress. After a redeploy
with `boy` or `girl`, the **Descobrir o grande segredo** button on the level list leads straight to
the reveal, without replaying anything.

### GitHub setup (first time)

1. Open the GitHub repository.
2. Go to **Settings**.
3. Open **Secrets and variables**.
4. Select **Actions**.
5. Open the **Variables** tab.
6. Create a repository variable named `VITE_BABY_GENDER`.
7. Set its value to `unknown`.
8. Go to **Settings → Pages** and set **Source** to **GitHub Actions**.
9. Run the deploy workflow: **Actions → Deploy to GitHub Pages → Run workflow** (or push to `main`).

### When the gender is known

1. Change the `VITE_BABY_GENDER` variable to `boy` or `girl`.
2. Open the **Actions** tab.
3. Select **Deploy to GitHub Pages**.
4. Click **Run workflow** on `main`.
5. Wait for the run to finish. The new version is then live.

No code change or commit is needed.

## Deploying to GitHub Pages

[`deploy.yml`](.github/workflows/deploy.yml) runs on pushes to `main` and on manual dispatch:

1. **Verify** calls the full CI workflow (formatting, lint, types, unit and integration
   tests with coverage thresholds, build). Deployment never runs if any check fails.
2. **Build** uses `actions/configure-pages` to find the site's base path (`/<repository>/` for a
   project site, `/` for a user site or custom domain) and builds with that `BASE_PATH` and the
   `VITE_BABY_GENDER` repository variable (default `unknown`).
3. **Deploy** publishes the artifact with `actions/deploy-pages`. The workflow has the
   `contents: read`, `pages: write` and `id-token: write` permissions and a single `pages`
   concurrency group, so deployments never overlap.

Screens use hash routes (`#/niveis`, `#/nivel/2`, `#/segredo`…), so refreshing any screen on GitHub
Pages never returns a 404. All assets (fonts, favicon, scripts) are emitted relative to the base
path.

[`ci.yml`](.github/workflows/ci.yml) runs the same checks on every pull request and push to `main`.

## Testing

| Suite       | Location            | Covers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit        | `src/**/*.test.ts`  | normalization (accents, digits), layout validation and intersections, word/level completion, unlocking, overall progress, cell navigation, hint progression and special segments, environment parsing, persistence round-trips and corrupted data, board cell sizing and active-word scrolling, hidden-input interpretation, on-screen keyboard detection                                                                                                                                                                                                                              |
| Integration | `src/**/*.test.tsx` | cell selection and direction toggling, typing answers, shared intersection updates, correct and incorrect feedback, typing through protected, hint-revealed and numeric letters, Backspace and arrows over protected cells, virtual keyboard input without duplicates, hint dialog and letter reveals, special hints, level completion and navigation, reviewing completed levels, restoring progress, restart confirmation, route guards, finale variants, visual viewport and keyboard state, baby name reveal and leak checks, music autoplay, gesture retries, continuity and mute |

There is no end-to-end suite. This is a small, temporary project, so browser automation was removed
to keep dependencies and CI time down. Real-device behavior is checked by hand instead; see
[Manual validation](#manual-validation).

Coverage thresholds of 90% (lines, branches, functions, statements) apply to the crossword engine,
game progression, hints, persistence, route guards and environment parsing.

### Manual validation

Tests cannot reproduce real keyboards, browser chrome or forced dark modes, so check these on real
phones before sharing a new version, prioritizing Samsung Internet on Android:

- each level with the keyboard closed (whole board visible when it fits) and open (board stays the
  main element, the active word stays visible, the question and **Dica** stay reachable);
- typing long horizontal and vertical answers, intersections, repeated letters, `1998` after the
  first hint, Backspace, and Samsung Keyboard / Gboard / iOS keyboards (no duplicated letters);
- rotation, small and large phones, and system dark mode (colors unchanged, see below);
- level completion, the countdown and the reveal (with the configured name);
- music: it starts on the first tap (or right away if the browser allows), keeps playing across
  screens and levels, stays off after muting and reloading, and comes back after switching apps.

The screenshots in `docs/screenshots/` were captured before the end-to-end suite was removed and
are now updated by hand.

## Progress persistence

Progress is saved on every change under the `localStorage` key `nossa-aventura:progress`, using a
versioned schema (`version: 1`). It stores typed characters, hint-revealed cells, which hints were
opened, the selected question per level, the current level, whether the reveal was watched, and,
for transparency, the solved words, completed levels and unlocked levels.

When loading, everything is validated against the current game:

- invalid JSON, a missing schema or an unknown version starts a fresh game;
- unknown cells, invalid characters and unknown question ids are dropped individually;
- solved words, completed levels and unlocked levels are **recomputed from the letters**, never
  trusted from the save, so a tampered or outdated save cannot unlock anything;
- if storage is blocked (private mode, quota), the game keeps working in memory.

Each browser or device has its own progress. **Recomeçar a aventura** (on the welcome and journey
screens) clears it after a confirmation dialog. The baby's gender is never written to storage.

## Privacy limitations of static hosting

GitHub Pages only serves static files. Vite variables such as `VITE_BABY_GENDER` are **embedded in
the JavaScript bundle at build time**, so a technically curious person can find the configured
gender by reading the site's source. This setup **does not keep the gender secret**. It only makes
configuring and redeploying simple.

Within that limit, the app avoids revealing it by accident:

- no console logs, page title, meta tags, Open Graph or social preview mention it or the baby's
  name;
- nothing before the reveal (DOM, styles, colors, illustrations) depends on it, and the reveal
  screen mounts only after the countdown;
- neither it nor the name is ever written to `localStorage`;
- both names ship in the bundle, like both announcements, so the bundle text alone does not tell
  which one is used (the embedded `VITE_BABY_GENDER` value does);
- the page sends `noindex, nofollow` to search engines.

If real secrecy matters, keep the variable as `unknown` until the moment you want to reveal, then
run the deploy workflow.

## Music

An original music-box lullaby (a 16-bar waltz in F major) plays in a loop. It is synthesized live
with the Web Audio API ([`src/features/music/`](src/features/music/)), so there are no audio files
or licenses.

- **Start.** It tries to play as soon as the site opens. Most phones block sound until the player
  interacts, so it then starts on the first tap, click or key press anywhere, and the
  **Começar / Continuar nossa aventura** button always starts it. Every gesture retries until the
  audio is actually running, so a refused attempt is never final. The site never tries to bypass
  autoplay rules.
- **Continuity.** A single player lives above the router, so changing screens or levels never
  restarts or duplicates it. The song loops seamlessly; muting fades out and suspends the same
  player, and unmuting continues where it stopped.
- **The button shows what is heard:** a note (_Desligar música_) while playing; a softly pulsing
  note (_Tocar música_) while the browser still holds the music back, where a tap starts it; a
  crossed-out note (_Ligar música_) when muted.
- **Mute is remembered** in this browser (`localStorage` key `nossa-aventura:musica`). A muted player
  never hears music again until they turn it back on, not even after reloading.
- Playback pauses while the tab is hidden and resumes when it returns (on iPhones, after the next
  tap if iOS interrupted the audio). On iPhones, the silent switch also mutes Web Audio.

## Accessibility and motion

- Semantic headings and landmarks, labelled buttons, and a modal dialog with focus trap,
  <kbd>Esc</kbd> to close and focus return.
- The board is driven by one labelled text input. Its name always holds the active clue, so screen
  readers announce the question, and feedback is announced through live regions. Keyboard: letters
  and digits, <kbd>Backspace</kbd>, arrow keys, <kbd>Space</kbd> to switch direction at an
  intersection, <kbd>Enter</kbd> for the next question.
- Feedback never relies on color alone: solved words show the answer with a check icon, wrong words
  get a written message and a gentle shake, and hint letters get a dot marker.
- Mobile: a hidden input configured for virtual keyboards (uppercase, no autocorrect, 16 px to avoid
  iOS zoom), a keyboard button, layout sized to the visual viewport so the keyboard does not cover
  the question, safe-area padding, and touch targets of at least 40–44 px. Letters and digits are
  read only from the input's text, never from key events, so no keyboard types a character twice.
- Gameplay layout: one compact header row (level, progress, music) leaves most of the screen to the
  board. When an on-screen keyboard is open (detected from the
  [Visual Viewport API](https://developer.mozilla.org/docs/Web/API/Visual_Viewport_API)) or the
  screen is short, the mascot hides and the question card tightens. Android Chromium browsers also
  get `interactive-widget=resizes-content`; without the Visual Viewport API the layout falls back to
  `100dvh` (or `100vh`). The board shows in full when it fits with cells of at least 28 px;
  otherwise cells stay at a comfortable 34 px and the board scrolls by itself, only when the active
  word (or, for very long answers, the active cell) is out of view.
- `prefers-reduced-motion` stops ambient loops, removes confetti and star bursts, and turns
  transitions into simple fades. The countdown and reveal stay fully understandable.
- Ambient loops pause while the tab is hidden. Animations use only `transform` and `opacity`, and
  no SVG filters or `backdrop-filter` are used, so phones only composite moving layers.

## Colors and dark mode

The palette is fixed: there is no separate dark theme, and the colors are already a dark night
sky. The page declares that it **supports** dark mode, with
`<meta name="color-scheme" content="light dark">` and `color-scheme: light dark` on `html`, and
has no `prefers-color-scheme` rules, so it looks the same either way. Browsers that would
auto-darken a page skip pages that declare dark support:

- **Chrome** (Android's _Dark theme for websites_, and forced dark): skipped. In desktop Chromium with
  forced dark, screens rendered identically to light mode, as with the earlier `only light`.
- **Samsung Internet** in its adaptive mode (_Labs → Use website dark theme_ in some versions, the
  _Adaptive Force Dark_ flag in others): Samsung only spares pages that declare a dark scheme. The
  earlier `only light` declared none, which is why it could not help there.
- **Samsung Internet with its default dark mode** ignores every page declaration: there is no
  documented way for a site to opt out. If cells and cards still look darkened, that is the cause.
  Players can turn off _Settings → Webpage view and scrolling → Dark mode → Force dark mode for web
  content_ (wording varies by version) or open the link in Chrome.

Do not set `color-scheme` to `light` on any element below `html`: Chromium then auto-darkens that
element again.

### Checking on a Samsung phone

With the system theme set to **Dark**:

1. Open the site in **Samsung Internet** and note its version (_Settings → About Samsung Internet_).
2. Open level 1. The cells should be cream (`#FFF4E4`) with dark purple letters, and the question
   card cream; the night-sky background is dark either way.
3. If they look grey or brown, enable _Labs → Use website dark theme_ if offered, reload and check
   again; then note which setting made the difference.
4. Repeat in **Chrome** on the same phone, with _Settings → Theme → Dark_ and _Dark theme for
   websites_ turned on.

## Asset credits and licenses

- **Music.** Original composition for this project, synthesized in the browser.
- **Illustrations.** The teddy bear astronaut, clouds, moon, planet, rocket, stars, ribbon, level
  icons (telescope, books, ultrasound, rattle), lightbulb and interface icons are original SVG made
  for this project, in [`src/components/illustrations/`](src/components/illustrations/). No
  third-party images or runtime image URLs are used.
- **Pacifico** by Vernon Adams, Jacques Le Bailly, Botjo Nikoltchev and Ani Petrova:
  [SIL Open Font License 1.1](https://openfontlicense.org), self-hosted through
  [`@fontsource/pacifico`](https://fontsource.org/fonts/pacifico).
- **Nunito** by Vernon Adams, Cyreal and Jacques Le Bailly:
  [SIL Open Font License 1.1](https://openfontlicense.org), self-hosted through
  [`@fontsource-variable/nunito`](https://fontsource.org/fonts/nunito).
