# 03 — UI Specification & Design System

> Normative for **every visual token and component state**. Colours are not
> invented: the brand palette below was sampled pixel-by-pixel from the eighteen
> existing figures in `docs/figures/`, and every text/background pair is
> accompanied by a computed WCAG contrast ratio.

> **Reference notation.** A bare `§N` is a section of
> [`proposal/Live_the_Seerah_Product_Design_Proposal.md`](../proposal/Live_the_Seerah_Product_Design_Proposal.md).
> A section of another file in `docs/` is always written with its file name
> (`02_AppFlow` §5, `04_TRD` §7, `05_Schema` A.7, `06_Plan` 3.12).


---

## 1. Palette Derivation

Sampled from `figure_1`, `figure_3`, `figure_6`, `figure_15`, `figure_18`
(pngjs, 3-bit quantisation, near-white/near-black excluded). All five figures
returned the same three brand hues, which is why this palette is the brand:

| Measured | Role | Token |
|---|---|---|
| `#0c1c34` | headings, dark fills | `navy` |
| `#0c6c6c` | primary action, teal borders | `teal` |
| `#b48c2c` | secondary accent, gold borders | `gold` |
| `#14344c` | secondary dark | `slate` |
| `#5c6c74` | muted grey | `grey` |
| `#dcece4` | teal-tint surface | `teal-tint` |

Values are bucket centres (±4 per channel); the tokens below are the snapped,
final values. **Use the tokens, never a raw hex, in code.**

The figures are light-theme, so **only §2's hexes are samples**. §3's dark hexes
are derived from them by inverting luminance and then adjusted until every pair
clears AA — they are not found in any figure and must not be "corrected" back
toward one.

**Tailwind is the authoring syntax, not a second palette.** `04_TRD` §3.1 admits
`tailwindcss 4.3.3` and the §7 specs below are written as
`bg --teal-500 · text --ink-inverse`, which is normative in either notation. The
theme is exposed to Tailwind by a v4 `@theme` block in `styles/tailwind.css` that
points back at the custom properties declared in `tokens.css` and `dark.css`, so a
custom property remains the only definition of a colour; there is no
`tailwind.config.js` and no second list of hexes. What is forbidden is the
arbitrary value: `text-[#B48C2C]` compiles, renders, and is invisible to
`pipeline:contrast`, which can only audit colours it can enumerate by name — and
`#B48C2C` is the 3.12-ratio gold this document spends §9 proving unusable as text.
`04_TRD` §7's invariant I11 fails the build on any hex outside the `styles/` token
files (`tokens.css` for §2, `dark.css` for §3).
The scope of that guard is deliberate and narrow: §5's type scale and §6's spacing
scale are written as numbers, not custom properties, so I11 does not cover them
and no build gate does. Off-scale spacing is a visual defect caught in review;
an off-palette colour is a trust defect, which is why only the colour rule is
executable.

---

## 2. Colour Tokens — Light

```css
/* canvas & surfaces */
--canvas:            #F2F5F4;   /* page background */
--surface:           #FFFFFF;   /* cards, sheets */
--surface-sunken:    #E9EEEC;   /* wells, input tracks */
--surface-tint:      #DCECE4;   /* highlighted/selected card */

/* text */
--ink:               #0C1C34;   /* primary text, headings */
--ink-muted:         #5C6C74;   /* secondary text, captions */
--ink-faint:         #8A97A0;   /* disabled labels only, never body */
--ink-inverse:       #FFFFFF;

/* brand */
--teal-500:          #0C6C6C;   /* primary action fill + text */
--teal-600:          #095757;   /* pressed */
--teal-700:          #063F3F;   /* hover on dark teal */
--teal-100:          #DCECE4;
--teal-050:          #EDF5F2;

--gold-500:          #B48C2C;   /* ACCENT ONLY: border, icon, fill */
--gold-700:          #8A671A;   /* the only gold allowed to carry text */
--gold-050:          #F7EFDC;

--navy-500:          #0C1C34;
--navy-700:          #071223;
--slate-500:         #14344C;

/* semantic */
--correct-amber:     #8A671A;   /* the `corrected` banner (gold-700) */
--danger-500:        #A32B1E;
--danger-050:        #FBEAE7;
--success-500:       #1F6B4A;   /* used for a logged practice tick only */

/* lines */
--border:            #D5DCDA;
--border-strong:     #AAB5B2;
--focus-ring:        #0C6C6C;
```

## 3. Colour Tokens — Dark

```css
--canvas:         #0C1420;
--surface:        #16283A;
--surface-sunken: #101E2C;
--surface-tint:   #1D3A44;

--ink:            #E8EDEB;
--ink-muted:      #98A5B0;
--ink-faint:      #6B7885;
--ink-inverse:    #0C1C34;

--teal-300:       #7FB3AE;   /* links and primary text on dark */
--teal-500:       #2AA0A0;   /* action fill in dark — see the fill rule below */
--teal-100:       #1D3A44;
--gold-300:       #D9B968;   /* accent in dark */
--gold-500:       #B48C2C;
--gold-700:       #D9B968;   /* the only gold carrying text; same hex as --gold-300
                                in dark — one colour, two roles, by design */

--border:         #2A3B4D;
--border-strong:  #41556A;
--focus-ring:     #7FB3AE;

/* semantic — every light semantic token needs a dark value or the component
   silently renders a light chip on a dark screen */
--correct-amber:  #D9B968;   /* = --gold-700; --gold-500 fails AA on --surface */
--gold-050:       #2A2416;   /* the corrected banner's fill */
--danger-500:     #E8705F;   /* text-safe red on dark */
--danger-050:     #3A1A17;
--success-500:    #5FBF95;   /* the logged-practice tick only */
--toast:          #1D3A44;   /* = --surface-tint; see the toast spec in §7 */
```

**There is no `--navy-500` in dark, and one must not be added.** Light's navy
(`#0C1C34`) is the same hue as dark's canvas and surface; any dark value close
enough to read as "navy" lands on `#16283A` at ratio 1.00 against the surface — an
L5 badge drawn with it is invisible and a toast filled with it disappears into the
page. `--navy-500` is therefore a **light-theme token only**. Where light uses it,
dark uses:

| Light | Dark | Measured on `--surface` |
|---|---|---|
| `--navy-500` as L5 badge text/outline | `--ink-muted` | 5.97 |
| `--navy-500` as toast fill + white text | `--toast` fill + `--ink` text | 10.19 |
| `--navy-500` as body/heading text | `--ink` | 12.69 |

**Dark fill rule (the one non-obvious inversion):** in light, a `--teal-500` *fill*
carries `--ink-inverse` white text at 6.22. The obvious dark analogue — lifting the
same teal to `#14888A` and inverting the text to `--ink-inverse` `#0C1C34` —
measures **3.99**, which fails AA for the body-sized text on a primary button, the
active tab and the L1/L2 badges. Dark `--teal-500` is therefore `#2AA0A0`: 5.39 with
`--ink-inverse` text, 4.74 against `--surface` and 5.84 against `--canvas` where it
is used as a rule or border. `--teal-300` stays reserved for teal *text* on dark
backgrounds; it is not a fill.

**Dark-token rule:** `--gold-500` keeps its hex across themes but never carries
text in either. Where a light token is `#8A671A` on a light fill, the dark pair is
`#D9B968` on a dark fill — the hue survives, the luminance inverts, and
`04_TRD` §7's `pipeline:contrast` job recomputes both rather than trusting this
paragraph.

**Theme rule:** follow the OS (`prefers-color-scheme`) with an explicit override
in Settings. No third "auto with sunset" mode. Both themes are first-class — a
dark-mode-only pass is a defect, and the Arabic text must be checked in both.

---

## 4. Evidence-Level Colour Mapping

This is the product's most important visual convention (proposal §7). It mirrors
`figure_6`, where levels 1–2 are teal-outlined, 3–4 gold-outlined, 5–6 navy —
"navy" being light-theme only, mapped to `--ink-muted` in dark per §3.

| Level | Meaning | Badge fill | Badge text | Card left rule |
|---|---|---|---|---|
| L1 | Qur'an | `--teal-500` | `--ink-inverse` | `--teal-500` 3px |
| L2 | Sahih hadith | `--teal-500` | `--ink-inverse` | `--teal-500` 3px |
| L3 | Other graded hadith | `--gold-050` | `--gold-700` | `--gold-500` 3px |
| L4 | Seerah report | `--gold-050` | `--gold-700` | `--gold-500` 3px |
| L5 | Scholarly interpretation | transparent, 1px `--navy-500` | `--navy-500` | `--navy-500` 3px |
| L6 | Product suggestion | `--surface-sunken` | `--ink-muted` | `--ink-muted` 2px **dashed** |

Token names are identical in both themes; only `--navy-500` has no dark value, and
§3 maps it. Every pair below is computed against the theme's own `--surface`.

| Level | Badge text | Card rule (3px, non-text ≥3.0) |
|---|---|---|
| L1/L2 | `--ink-inverse` on `--teal-500` → 5.39 dark, 6.22 light | 4.74 dark / 6.22 light |
| L3/L4 | `--gold-700` on `--gold-050` → 8.14 dark, 4.54 light | `--gold-500` 4.81 dark / 3.12 light |
| L5 | `--ink-muted` 5.97 dark, `--navy-500` 17.05 light | same, 5.97 / 17.05 |
| L6 | `--ink-muted` 6.71 dark on `--surface-sunken`, 4.65 light | 5.97 dark / 5.45 light |

**L6's rule is `--ink-muted`, not `--border-strong`.** The dashed border is the
only thing separating "the app talking" from revelation at a glance, so it has to
be visible: `--border-strong` measures **2.11 light / 1.95 dark** against the card
surface and fails WCAG 1.4.11's 3:1 for meaningful non-text content. `--ink-muted`
passes in both themes and keeps L6 neutral-grey, which is the point.

**L6's dashed rule is load-bearing:** the dashed border is how a user tells
"this is the app talking" from "this is revelation", without reading a word. Never
make L6 solid. Never colour L6 teal or gold.

Colour is never the *only* carrier — every badge also prints its level word
(`03_UI_Spec` §9 accessibility rule).

---

## 5. Typography

### Latin

| Token | Size / line | Weight | Use |
|---|---|---|---|
| `display` | 28 / 34 | 700 | screen titles (Home greeting only) |
| `h1` | 22 / 28 | 700 | item title |
| `h2` | 18 / 24 | 700 | section: KNOW / UNDERSTAND / LIVE |
| `body-lg` | 17 / 27 | 400 | item narrative — the reading size |
| `body` | 16 / 25 | 400 | UI prose |
| `small` | 14 / 20 | 400 | captions, metadata |
| `micro` | 12 / 16 | 600, uppercase, tracking 0.06em | block labels `NOW`, badges |

Family: system stack — `ui-sans-serif, -apple-system, "Segoe UI", Roboto, sans-serif`.
No web font for Latin in V1; a custom Latin face is a download we do not need.

### Arabic — mandatory, not optional

```css
--font-arabic: "LMSans14", "Noto Naskh Arabic", "Geeza Pro",
               "Noto Sans Arabic", ui-serif, serif;
--arabic-body:    22px / 2.05;   /* Arabic needs more leading than Latin */
--arabic-small:   18px / 1.9;
```

Ship a subset `Noto Naskh Arabic` WOFF2 (SIL OFL 1.1 — safe to bundle) rather
than trusting system fallback; a device without an Arabic font renders tofu, and
tofu in a citation is a religious error, not a cosmetic one (proposal Risk 10).

**The ﷺ glyph rule.** `ﷺ` is U+FDFA. It renders as a replacement box in
`figure_14` and `figure_18` today, which proves the current export pipeline has no
coverage for it. Required behaviour:

```
1. A build-time test asserts the bundled font's cmap contains U+FDFA.
2. If it does not, the font stack falls through; if no stack member has it, the
   string is substituted with the word "ﷺ"→"(sallallahu alaihi wasallam)".
3. A golden-text test compares every stored Arabic string against the rendered
   DOM text, byte for byte, for all narrations (§39). A mismatch fails CI.
```

**Never** let an Arabic string truncate, ellipsise, or scroll horizontally.

---

## 6. Spacing, Radius, Elevation, Borders

```
space scale (4pt):  2 · 4 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 56 · 80
page gutter:        16 (mobile) · 24 (≥768) · 32 (≥1200)
card padding:       16 · block internal 12 · section gap 20
radius:             card 12 · button 10 · chip 999 · sheet-top 16 · input 8
elevation:          level 0 none (default — prefer borders over shadows)
                    level 1 0 1px 2px rgba(12,28,52,.10)   sticky header
                    level 2 0 6px 20px rgba(12,28,52,.16)  sheet, modal
                    dark: the same offsets at rgba(0,0,0,.5); a navy shadow on a
                    navy canvas reads as nothing, so level 1/2 also gain
                    1px --border-strong
borders:            1px --border default · 2px --teal-500 selected
                    3px left rule for evidence level
                    2px dashed --ink-muted for L6 (see §4)
touch target:       44×44 minimum, everywhere, including chips
```

Layout: single column, max content width **680px** on web. Breakpoints
`<640` mobile · `640–1023` tablet · `≥1024` desktop (desktop is the same single
column, centred — **not** a sidebar app; do not invent one).

---

## 7. Core Components

The `bg … · text … · h48 · r10` lines below are the normative spec. Tailwind
classes are an implementation of them, not a re-derivation: if a utility and a
line here disagree, this file wins and the component is wrong.

### Button
```
primary   bg --teal-500      · text --ink-inverse · h48 · r10
  hover --teal-600 · pressed scale .985 + --teal-700 · focus 2px ring offset 2
  disabled bg --surface-sunken · text --ink-faint · no shadow · still 44px tall
  loading text replaced by 16px spinner, width locked to prevent layout shift
secondary transparent · 1px --teal-500 · text --teal-500 (light) / --teal-300 (dark)
ghost     text only · --ink-muted · hover --surface-sunken
danger    bg --danger-500 · text --ink-inverse · used only for Erase everything
          (7.19 light / 5.62 dark — "text white" fails at 3.04 in dark)
practice  the "I practiced this" button: primary until tapped, then
          bg --teal-100 · text --teal-500 light / --teal-300 dark · check icon
          · label "Logged"        (5.08 light / 5.15 dark)
          second tap reveals [Undo] inline. No confetti. No animation > 120ms.
```

### Card
```
default  bg --surface · 1px --border · r12 · p16
raised   adds elevation-1 · used only for the committed PRACTICE card
selected 2px --teal-500 border · bg --surface-tint
evidence variant: 3px left rule per `03_UI_Spec` §4 · badge top-right · reviewer line
                  in --ink-muted micro at the bottom
```

### Chip (situation / trait / band)
```
h32 (44px hit area via padding) · r999 · bg --surface-sunken · text --ink
active: bg --teal-500 · text --ink-inverse
count suffix in --ink-muted, e.g. "Anger 5"
```

### Badge (evidence level, practice_level, date_confidence)
```
h20 · r6 · micro 12/600 uppercase · colours per `03_UI_Spec` §4
practice_level badges are NEUTRAL (--surface-sunken / --ink-muted) on purpose:
  "fard" and "mubah" must not look like good and bad.
```

### Block (Home)
```
label: micro uppercase --ink-muted · content card below · gap 20
NOW card: prayer countdown in display-numeric, tabular-nums, 22px
```

### Sheet (evidence card, city picker)
```
bottom sheet mobile (grab handle 32×4, r999) · centred modal ≥1024
scrim rgba(12,28,52,.48) · dismiss on swipe-down, Esc, and scrim tap
route-backed: back button must close it, not leave the app
```

### Toast
```
bottom, above nav · 4s · max 1 at a time
  light: bg --navy-500 · text --ink-inverse            (17.05)
  dark:  bg --toast     · text --ink · 1px --border-strong border (10.19)
The dark fill lifts only 1.24 from the surface: the border and the drop shadow
carry the edge, and 1.4.11 asks about state-carrying components, not transient
containers. The text is what must pass, and it does.
never used for praise ("Great job!") — only for state changes and undo.
```

### Banner (full-width, sits above content, never overlays it)
```
Only three exist in V1, and each is named by its state in `02_AppFlow`:
  stale     "This copy is from <date>. Newer material is available."
            bg --surface-sunken · text --ink-muted · border-bottom 1px --border
            dismissible for the session; reappears on relaunch.
  corrected "Corrected on <date> — see the sources screen"
            bg --gold-050 · text --correct-amber · border-left 3px --correct-amber
            (not --gold-500: on the --gold-050 fill it measures 2.73 in light and
            fails 3:1; --correct-amber is 4.54 light / 8.14 dark)
            NOT dismissible; it is about the item the user is acting on.
  update    the failed-update / rebuild case from ERROR_FATAL-adjacent states
            bg --danger-050 · text --danger-500
h40 · p12 16 · body-14 · icon 16px leading · full width · no shadow
Banner text is a statement of fact, never an instruction ("update now!") and
never an apology. A banner must never cover the NOW block on Home.
```

### Empty state
```
icon 40px --ink-faint · one sentence · one or two suggested chips · no illustration
Copy rules: honest, no exclamation marks, no apology, no guilt.
  ✓ "We haven't finished gathering verified material on this yet."
  ✗ "Oops! Nothing here yet — keep exploring!"
```

### Skeleton
```
3 blocks · --surface-sunken with a 1.2s opacity pulse
must resolve < 300ms or the real content should render instead
```

### Error state
```
title --ink h2 · body --ink-muted · one primary action + one secondary
never a stack trace, never an error code as the only information
```

---

## 8. Right-to-Left

`dir="rtl"` is a V1 requirement (PRD non-goal 18 excludes *other languages*, not
RTL rendering).

- Logical properties only: `margin-inline-start`, `padding-inline`, `border-inline-start`
  — the evidence-level left rule becomes the **right** rule in RTL.
- Icons with direction (back chevron, arrows) mirror. The ﷺ mark, numerals and
  Latin source names (`Sahih al-Bukhari 6114`) do **not** mirror.
- Prayer countdown digits stay LTR (`<span dir="ltr">`), as do reference numbers.
- Test both `dir` values on every route in `02_AppFlow` §1's table.

---

## 9. Accessibility

Measured contrast (computed with the WCAG relative-luminance formula, not
estimated):

| Pair | Ratio | Verdict |
|---|---|---|
| `--ink` on `--canvas` | 15.55 | AA/AAA pass |
| `--ink` on `--surface` | 17.05 | AA/AAA pass |
| `--ink-muted` on `--canvas` | 4.97 | AA pass |
| `--ink-muted` on `--surface` | 5.45 | AA pass |
| `--teal-500` text on white | 6.22 | AA pass |
| white on `--teal-500` fill | 6.22 | AA pass |
| `--gold-500` text on white | **3.12** | **AA FAIL — do not use as text** |
| `--gold-700` text on white | 5.20 | AA pass |
| `--gold-700` text on `--canvas` | 4.74 | AA pass |
| `--ink` on `--surface-tint` | 13.94 | AA/AAA pass |
| `--focus-ring` on `--canvas` | 5.67 | ≥3:1 pass |

Dark theme, each computed against the same dark tokens §3 defines:

| Pair | Ratio | Verdict |
|---|---|---|
| `--ink` on `--canvas` | 15.61 | AA/AAA pass |
| `--ink` on `--surface` | 12.69 | AA/AAA pass |
| `--ink-muted` on `--canvas` | 7.34 | AA/AAA pass |
| `--ink-muted` on `--surface` | 5.97 | AA pass |
| `--teal-300` text on `--canvas` | 7.88 | AA/AAA pass |
| `--teal-300` text on `--surface` | 6.41 | AA pass |
| `--ink-inverse` on `--teal-500` fill | 5.39 | AA pass |
| `--gold-700` on `--gold-050` | 8.14 | AA/AAA pass |
| `--danger-500` on `--surface` | 4.94 | AA pass |
| `--danger-500` on `--danger-050` | 5.16 | AA pass |
| `--success-500` on `--surface` | 6.70 | AA pass |
| `--toast` fill + `--ink` | 10.19 | AA/AAA pass |
| `--focus-ring` on `--surface` | 6.41 | ≥3:1 pass |

**Three dark values were corrected during review, and the wrong ones must not be
restored:** `--teal-500` was `#14888A` (3.99 with `--ink-inverse` text — AA fail);
`--navy-500` existed and equalled `--surface` exactly (1.00 — the L5 badge and the
toast were invisible); and there was no dark `--gold-700`, so L3/L4 badge text
rendered light `#8A671A` on the dark `--gold-050` fill (2.96 — AA fail).

Non-text rules and borders are held to 3:1, not 4.5:1. `--border` deliberately
sits at 1.19–1.31: it is a hairline divider, not a carrier of meaning, and
lightening it to clear 3:1 would make every card loud. Anything that *does* carry
meaning — the L6 dashed rule, the corrected banner's left rule, a selected border,
a focus ring — is specified at a token that clears 3:1.

`--ink-faint` is the one text token below AA (2.99 light / 3.32 dark on
`--surface`). It is exempt because WCAG does not require contrast for disabled
controls, and that is its only permitted use: `03_UI_Spec` §2's comment says
"disabled labels only, never body", and `pipeline:contrast` fails the build if
`--ink-faint` appears on anything that is not `[disabled]` or `aria-disabled`.

The `--gold-500` failure is the reason `--gold-700` exists. **`#B48C2C` is
permitted only as a border, icon or fill behind large text; it may never be body
or badge text.**

Other requirements:
```
- Focus visible on every interactive element: 2px --focus-ring, 2px offset.
  Never outline:none without a replacement.
- Keyboard: full tab order matching visual order; Esc closes sheets; arrow keys
  in the city list; Enter activates cards.
- Touch target ≥44px, including chips and the Undo affordance.
- Screen reader: every evidence card exposes level, source, number, grader,
  reviewer as one labelled group; the ﷺ mark reads as
  "may the peace and blessings of Allah be upon him" via aria-label, never as
  silence or a tofu character.
- Meaning never carried by colour alone: L3 vs L6 differs in border style and
  text label as well as hue.
- Respect prefers-reduced-motion: drop all transitions to 0ms.
- Support text scaling to 200% without horizontal scroll or clipped cards.
- prefers-contrast: more → replace elevation with 1px borders, drop --ink-faint.
```

---

## 10. Motion

```
duration:  120ms default · 180ms sheets · 0ms when reduced-motion
easing:    cubic-bezier(0.2, 0.8, 0.2, 1)
permitted: sheet slide+fade, card press scale .985, block fade on band change
forbidden: confetti, streak flames, celebratory bounces, auto-advancing carousels,
           any animation that implies reward
```

The product's tone is calm and factual. Motion that flatters the user conflicts
with §28's rule about not measuring their spirituality.

---

## 11. Copy Conventions

```
Sentence case for all UI. ﷺ after every "the Prophet" reference.
Address the action, never the person:
  ✓ "Logged 4 days this week"      ✗ "You're consistent!"
  ✓ "Speak gently to three people today"  ✗ "Become a better person"
No exclamation marks in system copy. No emoji. No "Oops". No guilt framing
("you missed…", "don't neglect…").
Arabic terms transliterated on first use with a meaning: "dhikr (remembrance)".
```

---

## 12. Do / Don't

```
DO   use tokens from `03_UI_Spec` §2–§3; snap any new colour into them
DO   render the evidence badge on every Level 1–5 claim, always
DO   keep L6 visually distinct — dashed border, sunken fill, product name
DO   check every screen in dark mode and dir="rtl" before marking done
DO   prefer borders to shadows; this design is flat by intent

DON'T introduce a new hue without updating this file
DON'T use --gold-500 for text (measured 3.12 — fails AA)
DON'T write a Tailwind arbitrary value for a colour — `text-[#0C6C6C]` is the same
  act as hard-coding the hex and I11 fails on both; use the token utility
DON'T add a score, ring, streak, badge or level anywhere
DON'T let Arabic truncate, ellipsise, or scroll sideways
DON'T add an illustration to an empty state
DON'T build a component not listed in `03_UI_Spec` §7 without noting it here first
```
