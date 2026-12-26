# UI Revamp with Design Skills: A Learning Guide

> The `impeccable` skill is not kept in this repository: it is third-party
> code with hooks that run on every edit. Install it on your own computer.

This guide explains the design skills installed on 2026-12-23 and how to use
them to make the Crunchicks storefront look better and move better while it
stays a reconstruction of the Popeyes reference layout.

It is written to teach. Each section explains how a tool works and why, then
how to apply it here. You can read it in order the first time and use the
[playbook](#7-the-revamp-playbook) as a checklist after that.

Evidence labels used below follow the project rule in
[`CLAUDE.md`](../CLAUDE.md): **observed** means checked in this repository or
in the skill files, **inferred** means a reasoned guess, **unknown** means not
checked.

---

## 1. Skills in five minutes

A skill is a folder of instructions an AI coding agent loads when a task
matches it. It is not a plugin that runs code by itself. It is closer to a
detailed brief written by a specialist, sometimes with helper scripts.

```text
some-skill/
├── SKILL.md        <- the main instructions, with a short "description" at the top
├── references/     <- deeper documents the agent reads only when it needs them
├── scripts/        <- helper programs (linters, screenshot tools, CLIs)
└── agents/         <- configuration for specific agents (Codex, Copilot, ...)
```

Three ideas explain most of the behavior you will see:

1. **The description decides when a skill fires.** The agent reads the
   one-line `description` of every installed skill. If your request matches,
   the agent loads `SKILL.md`. You can also call a skill directly by name,
   for example `/impeccable critique ...`.
2. **References load on demand.** `SKILL.md` is short on purpose. It points to
   files such as `references/tokens.md` and the agent opens only the ones the
   task needs. That keeps the agent's context small.
3. **Where a skill lives decides which agents see it.** Each agent looks in its
   own folders:

   | Agent | Global folder | Project folder |
   |---|---|---|
   | Claude Code | `~/.claude/skills/` (or plugins) | `.claude/skills/` |
   | Codex, OpenCode and other "universal" agents | `~/.agents/skills/` | `.agents/skills/` |
   | GitHub Copilot | | `.github/skills/` |
   | OpenCode commands | | `.opencode/` |

   The `npx skills` installer works around this with **symlinks**: it stores
   the skill once in `~/.agents/skills/` and links it into
   `~/.claude/skills/` so Claude Code sees it too.

A skill can also install **hooks**: commands the agent runs automatically,
for example after every file edit. Impeccable did this (see
[section 9](#9-the-impeccable-design-hook)).

---

## 2. What is installed, and where

Two strategies are in use, and it is worth knowing why:

- **Global** (`~/.agents/skills/`, managed by `npx skills`): general skills you
  want in every project. Hallmark, Unslop and find-skills live here.
- **Project** (inside the repo): skills tied to this project. Impeccable lives
  here because it keeps project files (`PRODUCT.md`, `DESIGN.md`,
  `.impeccable/`) and installs hooks for this repo.

| Skill | Scope | Files | Agents that see it |
|---|---|---|---|
| **Impeccable** 4.13.20 | project | `.claude/skills/impeccable/` (Claude Code), `.agents/skills/impeccable/` (Codex), `.github/skills/impeccable/` (Copilot), `.opencode/skills/impeccable/` + `.opencode/commands/impeccable.md` (OpenCode) | Claude Code, Codex, Copilot, OpenCode |
| **Unslop** | global | `~/.agents/skills/unslop/`, symlinked as `~/.claude/skills/unslop` | Claude Code plus the 49 "universal" agents that read `~/.agents/skills/` (Codex, Copilot, OpenCode and others) |
| **Hallmark** 2.0.0 | global | `~/.agents/skills/hallmark/`, symlinked as `~/.claude/skills/hallmark` | same as Unslop |
| **find-skills** | global | `~/.agents/skills/find-skills/`, symlinked as `~/.claude/skills/find-skills` | same as Unslop |
| **playwright-cli** (already in the repo) | project | `.agents/skills/playwright-cli/` | Codex and universal agents |

Checked on 2026-12-23 (observed): a Claude Code session listed Unslop, Hallmark
and find-skills; `.claude/skills/impeccable/` exists, and a new Claude Code
session is needed before `/impeccable` appears, because skills load when a
session starts. Copilot and OpenCode were set up by their installers but not
tested in a live session.

---

## 3. How the install was fixed (and how a teammate repeats it)

The first install on 2026-12-23 left three problems. They are fixed now. Each
one teaches something about how skills are installed, so they are written up
here.

### 3.1 Impeccable was missing for Claude Code

**What happened.** When `npx impeccable install` asked for the target, the
answer was **[1] Detected only**. Claude Code was detected (at `~/.claude`),
but that option installed only for Codex, Copilot and OpenCode, the harnesses
it found *inside the project*. The location answer `~` was not understood, so
the installer fell back to `project`.

**The fix.** The installer has non-interactive flags (`npx impeccable install
--help`). This added Claude Code without touching the other installs:

```powershell
npx impeccable install --providers=claude --project -y
```

It wrote:

```text
.claude/skills/impeccable/          <- the skill
.claude/agents/impeccable-*.md      <- 5 sub-agents its commands delegate to
.claude/settings.local.json         <- the design hook (personal, gitignored)
```

**Lesson.** Interactive installers are convenient but easy to misanswer. When
a tool offers `--help`, read it: the flags state exactly what you asked for,
and you can paste the command into a doc for teammates.

### 3.2 Unslop was missing for Claude Code, and installed twice

**What happened.** Unslop was copied by hand with `cp -r`, into
`~/.agents/skills/` and into the project's `.agents/skills/`. Claude Code reads
neither folder, so it could not see Unslop. Codex would have seen two copies
with the same name.

There was also a stray copy. `cp -r unslop/skills/unslop ~/.agents/skills/`
was run twice. The first time `~/.agents/skills/` did not exist, so `cp`
**created that folder as a copy of the unslop folder**, putting `SKILL.md`,
`agents/`, `references/` and `scripts/` directly inside `~/.agents/skills/`.
The second run put a proper `unslop/` next to them.

**The fix.** Install Unslop the same way as Hallmark, through the `skills`
package manager, which also creates the Claude Code symlink and records the
install so `npx skills update` works later:

```powershell
npx skills add heydamir/unslop -g -s unslop -y
```

`-g` is global, `-s unslop` picks the skill from the repository, `-y` accepts
the agent list you chose last time (universal agents plus Claude Code). Then
the leftovers were deleted after checking they were byte-for-byte copies:

- the four stray entries at the top of `~/.agents/skills/`
- the project copy `.agents/skills/unslop/`
- the cloned repository `unslop/` at the repository root

**Lessons.**

- `cp -r src dest/` behaves differently depending on whether `dest/` exists.
  Run `mkdir -p dest` first, or let an installer do it.
- Prefer a package manager (`npx skills add`) over copying folders. It knows
  every agent's folder, links instead of copying, and can update.
- Clone repositories outside the project, so they never end up in a commit.

### 3.3 Hooks

The design hook (see [section 9](#9-the-impeccable-design-hook)) is now wired
for three agents. `impeccable hooks status` reports:

| Agent | Hook file | Shared with the team? |
|---|---|---|
| Claude Code | `.claude/settings.local.json` | No, personal and gitignored |
| Codex | `.codex/hooks.json` | Only if committed |
| Copilot | `.github/hooks/impeccable.json` | Only if committed; active in the Copilot cloud agent once on the default branch |

OpenCode has no hook from Impeccable; it uses the skill without one.

The Claude Code hook is a shell command. It was run once by hand through Git
Bash on Windows and exited cleanly (observed).

`.gitignore` now also ignores `.claude/settings.local.json` and
`.impeccable/hook.cache.json`. Impeccable itself added
`.impeccable/config.local.json` to `.git/info/exclude`, a per-clone ignore list
that is never committed.

### 3.4 What to commit

| Path | What it is | Commit? |
|---|---|---|
| `.claude/skills/impeccable/`, `.claude/agents/impeccable-*.md` | Impeccable for Claude Code | Yes, if teammates use Claude Code |
| `.agents/skills/impeccable/` | Impeccable for Codex | Yes, if teammates use Codex |
| `.github/skills/impeccable/`, `.github/agents/impeccable-*.agent.md` | Impeccable for Copilot | Yes, if teammates use Copilot |
| `.opencode/skills/impeccable/`, `.opencode/commands/` | Impeccable for OpenCode | Yes, if teammates use OpenCode |
| `.codex/hooks.json`, `.github/hooks/impeccable.json` | Design hooks | Team decision, see below |
| `.gitignore` | The two new ignore lines | Yes |
| `docs/ui-revamp-skills-guide.md` | This guide | Yes |

Impeccable's documentation states that its hook runs the engine
**unsandboxed**, with the agent's environment and network access, and that the
launcher checks downloaded binaries against
`.agents/skills/impeccable/scripts/engine-checksums.txt` before the first run.
Commit the hook files only if the team agrees to that.

Global skills (Unslop, Hallmark, find-skills) are not in the repository. Each
person installs them once.

Per the project convention, you make the commits yourself.

### 3.5 Setup for a teammate

```powershell
# Global skills, once per machine
npx skills add nutlope/hallmark -g
npx skills add heydamir/unslop -g -s unslop
npx skills add vercel-labs/skills -g -s find-skills

# After pulling the repo: Impeccable is already in it if committed.
# To install it for your agents, or to add the personal Claude Code hook:
npx impeccable install --providers=claude --project -y
```

Then start a new agent session so the skills load.

To check and update later:

```powershell
npx skills ls -g          # global skills and their agents
npx skills update -g      # update global skills
.agents/skills/impeccable/scripts/impeccable hooks status
```

### 3.6 Optional tools some commands need

- **Node** for Hallmark's `sloplint.mjs` and Unslop's scripts (already present
  for the frontend).
- **Playwright with Chromium** for Unslop's `snapshot.mjs` and story videos,
  and for screenshots. **ffmpeg** only for Unslop's story video.
- **GitHub sign-in** (`gh auth login` or `GITHUB_TOKEN`) lets `npx skills` run
  its security audit. Without it, every install on 2026-12-23 printed
  `SKILLS_AUDIT_SKIPPED` because of a GitHub rate limit. Read a skill's
  `SKILL.md` before trusting it: skills run with the agent's full permissions.

---

## 4. The brief: a better-looking replica

All three design skills are built to fight generic AI design. Several of their
default rules would push the site away from the Popeyes reference. The most
important skill to learn here is not a command. It is **giving the skills a
clear brief so they polish the replica instead of replacing it.**

### 4.1 What "replica" means in this project

The source of truth for the reference look is [`docs/reference/`](./reference/):

- [`design-system.md`](./reference/design-system.md): observed colors, type
  sizes, the local semantic tokens
- [`components.md`](./reference/components.md),
  [`interactions.md`](./reference/interactions.md),
  [`animations.md`](./reference/animations.md),
  [`responsive-behavior.md`](./reference/responsive-behavior.md),
  [`routes.md`](./reference/routes.md)

Keep: the page structure, section order, navigation, flows, component
anatomy, and interaction patterns recorded there.

Keep using Crunchicks' own tokens in
[`frontend/app/globals.css`](../frontend/app/globals.css) (`--brand`,
`--teal`, `--cream`, and so on), not Popeyes assets. `CLAUDE.md` says Popeyes
observations may inform interaction patterns only, and must not be treated as
the Crunchicks product source. So the revamp copies how the reference *works
and is laid out*, never its logo, photography, copy, or the proprietary
Chicken Sans typeface. The frontend currently uses `"Trebuchet MS", "Segoe
UI", system-ui` (observed), so that is already the case.

Improve: spacing consistency, type scale and hierarchy, color use, states
(hover, focus, pressed, disabled, loading, empty, error), accessibility,
responsive behavior, and motion.

### 4.2 Where the skills' defaults collide with the brief

| Skill default (quoted or summarised from the skill files) | Reference look | What to tell the skill |
|---|---|---|
| Unslop: weights 400 and 500, "no 700 to 900 headings" | Headings observed at weight 700 | Keep 700 headings: it is part of the brand voice |
| Unslop and Hallmark: no uppercase tracked labels | Check each component against `docs/reference/` before changing | Keep any casing the reference records |
| Unslop: at most one entrance animation on load; remove floating elements | Rewards hero has a staged entrance with coins settling (observed in `animations.md`) | Keep reference motion, refine its timing and add reduced-motion fallbacks |
| Hallmark `redesign` at full depth: changes shape, hero, sections, chrome | Layout must match the reference | Use `audit`, or `redesign` at **polish** depth only |
| Hallmark `restyle` depth: changes colors, type, radius | Brand palette must stay | Do not use restyle |
| Impeccable: "Redesign replaces" | Must not replace | Ask for refinement. Impeccable states "Refinement preserves" and "The brief wins" |

Unslop and Hallmark both say a real brand is kept (Unslop: "If the product
already has a real brand ... keep it"; Hallmark: "The brand ... stays at every
depth"). So the conflict resolves in your favour **as long as the brand is
written down where they look for it.** That is what phase 1 of the playbook
does.

### 4.3 A brief you can paste

Start sessions with something like this, or put it in `DESIGN.md` (phase 1):

> This is a reconstruction of the Popeyes ordering experience for the
> Crunchicks brand. Layout, section order, flows and component anatomy follow
> `docs/reference/` and must not change. The brand tokens in
> `frontend/app/globals.css` are the brand: keep the orange, teal and cream
> palette and the 700-weight headings. Refine only: spacing, hierarchy,
> states, accessibility, responsiveness and motion. Do not add sections,
> claims, testimonials or numbers. Do not use Popeyes logos, photos, copy or
> fonts.

---

## 5. How each skill thinks

### 5.1 Impeccable: the design director (use it most)

**Mental model.** Impeccable keeps two files at the project root and reads
them before every command:

- `PRODUCT.md`: product truth. Who uses it, what job, what constraints.
  Created by `init`. It deliberately holds no colors or fonts.
- `DESIGN.md`: the visual system. `document` writes it from your existing
  code; `new-work` writes a new one. Neither exists yet (observed).

It also classifies every surface into a **mode**, and the mode sets how
ambitious it is:

| Mode | Meaning | Crunchicks surfaces (inferred) |
|---|---|---|
| Persuade | the visitor decides and acts | home, offers, rewards landing |
| Operate | the visitor completes a task | menu, product customizer, bag, checkout, store locator, account, `/cms` |
| Read | the visitor understands something | FAQ, nutrition, privacy, terms |
| Experience | the visitor is inside the work | none |

On Operate surfaces Impeccable shows ambition "as precision and restraint" and
keeps familiar patterns. That suits a food-ordering flow.

**Commands you will use** (full list in
`.agents/skills/impeccable/SKILL.md`):

| Command | What it does | When in this revamp |
|---|---|---|
| `init` | Interviews you and writes `PRODUCT.md` | Phase 1 |
| `document` | Writes `DESIGN.md` from the current code | Phase 1 |
| `critique <target>` | Scored UX review, two independent assessments plus a detector, saved as a snapshot | Before touching each surface |
| `polish <target>` | Final quality pass; reads the last critique as its backlog | After critique |
| `layout`, `typeset`, `colorize` | Spacing and rhythm; type; strategic color | Targeted fixes |
| `animate <target>` | Adds purposeful motion with a written "motion thesis" first | Phase 4 |
| `audit <target>` | Accessibility, performance, responsive checks | Phase 5 |
| `harden <target>` | Errors, edge cases, i18n | Phase 5, especially forms and checkout |
| `adapt <target>` | Device and screen-size behavior | Mobile pass |
| `live` | Pick elements in the running browser and iterate | When the dev server is running |
| `quieter`, `bolder`, `delight` | Tone a surface down or up, add personality | Use carefully; can drift from the replica |

Running `/impeccable` with no argument shows a menu with two or three
recommended next steps based on the project's state. It never runs a command
without confirmation.

**Watch out for:** `new-work`, `shape`, `overdrive` and `craft` create new
visual worlds. Avoid them on existing reference pages.

### 5.2 Unslop: the redline pass (use per screen, in polish mode)

**Mental model.** Unslop works like a designer marking up a printout, one
layer at a time, always in this order:

1. Spacing (4px grid, equal things equal)
2. Color (one neutral ramp, one accent)
3. Icons (one set, one size, no emoji)
4. Copy (plain, specific, no hype)
5. Type
6. Layout
7. Details (nested radii, states)
8. Visuals
9. Motion

The order is the lesson: spacing first because everything reads differently
once the rhythm is right; copy before type because the headline length decides
its size; visuals and motion last because they should sit on a screen that
already works.

Before editing it **audits** the screen against `references/signs.md` and
decides how heavy the problem is:

- **Heavy slop**: full nine passes with a new direction.
- **Light slop**: polish mode. Keeps the palette, type, layout and brand and
  fixes only what the audit found.
- **No slop**: says so and suggests two or three small changes.

For this project you want **polish mode**. Say so in the prompt. Unslop
stops after the audit and direction to wait for your approval; read that
direction carefully, since it is where a wrong turn starts.

**Good for:** a second opinion on one screen, spacing consistency, cleaning
up copy and icons. **Bonus:** it can render a "story video" of a screen
improving step by step, useful for showing the client.

### 5.3 Hallmark: strict rules for new pages and audits

**Mental model.** Hallmark has a "Floor" of 16 rules it never waives. Several
are worth adopting as plain good practice whatever tool you use:

- Every color and font goes through a token at `:root`.
- Never `transition: all`; never animate `width`, `height`, `top` or `left`.
- Every interactive element has a `:focus-visible` style.
- Every animation has a `prefers-reduced-motion: reduce` fallback.
- `overflow-x: clip` on `html` and `body`, never `hidden` or `100vw`.
- Never invent a metric, testimonial or logo.

Its description says it must **not** be used on an existing design unless you
name it, as in `/hallmark audit <path>` or `/hallmark redesign <path>`.

For this revamp:

- `/hallmark audit <path>` produces a report and changes no files. It runs
  `sloplint` and takes before-screenshots. Safe and useful.
- `/hallmark redesign <path>` defaults to **full** depth, which changes the
  composition. Only use it when the same request says "polish" or "keep our
  look", which selects polish depth.
- For a genuinely new page with no reference (for example a Crunchicks-only
  campaign page), a normal Hallmark build is the right tool.

### 5.4 find-skills: the package manager helper

Ask "is there a skill for X?" and it searches with `npx skills find`. Useful
later, for example for a motion-library skill. Review any skill before using
it: they run with your agent's full permissions, and the installer skipped its
security audit during your install because of a GitHub rate limit (observed in
the install output).

### 5.5 Which tool, when

```text
Is the page new, with no Popeyes reference?
├── yes -> Hallmark build (or Impeccable new-work)
└── no  -> it is a replica surface
          ├── want a report only?     -> Impeccable critique / audit, or /hallmark audit
          ├── want it to look better? -> Impeccable polish (backbone)
          │                              then Unslop in polish mode as a second pass if needed
          └── want better motion?     -> Impeccable animate
```

Use one skill per change. Running two skills over the same file in the same
step makes it hard to see who decided what.

---

## 6. How to call the skills

| Agent | How to call |
|---|---|
| Claude Code | `/impeccable critique frontend/app/menu`, `/unslop`, `/hallmark audit <path>` |
| Codex | `$impeccable critique ...`, `$unslop`, `$hallmark audit <path>` |
| OpenCode | `/impeccable critique ...` (from `.opencode/commands/impeccable.md`); other skills by name in the prompt |
| Copilot | name the skill in the prompt, for example "use impeccable to critique the menu page" |

Codex, OpenCode and Copilot were set up by their installers but not tried in a live
session here (unknown), so check the exact form the first time you use them.

You can also describe the task in words ("critique the menu page") and the
agent will usually pick the skill from its description. Naming it is more
reliable while you learn.

---

## 7. The revamp playbook

Work one surface at a time and finish it before moving on. A suggested order,
most visited first (inferred): home (`frontend/app/page.tsx`), menu
(`frontend/app/menu/`), product customizer, bag (`frontend/app/bag/`), store
locator, offers, rewards, account and sign-up, orders, then `/cms`.

### Phase 0: Baseline

1. Start the frontend (`npm run dev` in `frontend/`).
2. Take screenshots of each surface at 1440 x 900 and 390 x 844, the
   viewports used in `docs/reference/`. Store them outside git
   (`screenshots/` is gitignored).
3. Start from a clean git tree so each surface's revamp is one readable diff.

*Why:* without a "before", you cannot judge whether a change helped.

### Phase 1: Write the brief down

```text
/impeccable init
```

Answer its questions about users and jobs (hungry customer ordering pickup on
a phone, staff on `/cms`). Then:

```text
/impeccable document
```

It writes `DESIGN.md` from the current tokens and components. **Edit it** to
add the replica rules from [section 4.3](#43-a-brief-you-can-paste): layout
locked to `docs/reference/`, 700 headings kept, Popeyes assets excluded.

Hallmark also reads a root `DESIGN.md` and treats it as "a locked system" that
"overrides everything below" (observed in its `SKILL.md`). Whether Hallmark
fully understands the file Impeccable writes is unknown; check its pre-flight
output the first time you run it.

*Why:* every later command reads these files. This is how the brief survives
across sessions and across tools.

### Phase 2: Critique before changing

```text
/impeccable critique frontend/app/menu
```

Read the report. It scores the surface and lists prioritised issues (P0, P1,
...). Decide which issues are real for a replica and which contradict the
reference. For the ones you reject, Impeccable reads
`.impeccable/critique/ignore.md` and drops matching findings in later runs.

*Why:* a separate review step teaches you to see problems yourself and keeps
the fix pass focused.

### Phase 3: Polish

```text
/impeccable polish frontend/app/menu
```

Polish reads the latest critique as its backlog. For a second opinion on one
screen:

```text
/unslop polish mode on the menu page. Keep the brand, layout and
700-weight headings as described in DESIGN.md.
```

Compare with the baseline screenshots after each surface.

### Phase 4: Motion

```text
/impeccable animate frontend/app/menu
```

Impeccable writes a **motion thesis** first (focal moment, continuity,
feedback, budget). Review it before it writes code. See
[section 8](#8-animation-crash-course) for what good looks like.

### Phase 5: Harden and audit

```text
/impeccable audit frontend/app/bag
/impeccable harden frontend/app/bag
```

Audit covers accessibility, performance and responsiveness. Harden covers
error states, long text, empty states. Both matter for the integrated API
flows, where `CLAUDE.md` requires that API failures never look like success.

### Phase 6: Verify

Before you call a surface done:

- [ ] Side-by-side with the baseline and with the reference notes in `docs/reference/`
- [ ] Desktop 1440 x 900 and mobile 390 x 844
- [ ] Keyboard only: every control reachable with a visible focus ring
- [ ] Reduced motion turned on in the OS: nothing essential missing
- [ ] Both data modes still work (`mock` default and `NEXT_PUBLIC_DATA_SOURCE=api`)
- [ ] `npm run lint` and `npm run build` in `frontend/` pass
- [ ] Any reference behavior you changed on purpose is noted in the matching `docs/reference/` or feature doc

---

## 8. Animation crash course

These principles come from Impeccable's `animate` reference, Hallmark's Floor
and Unslop's motion pass. They agree with each other, which is a good sign
they are worth learning.

### 8.1 Motion needs a job

Animate only to:

- acknowledge an action (item added to the bag),
- make a state change readable (option selected, price updated),
- keep continuity through a change (drawer opens from the bag button),
- direct attention once at a meaningful moment (rewards hero).

A fade-in on every section as you scroll has no job. Impeccable calls that
"animation debt".

### 8.2 Timing

| Duration | Use |
|---|---|
| 100–150 ms | immediate feedback: press, toggle, hover color |
| 150–300 ms | routine state change: option selected, tab switch |
| 300–500 ms | overlays, drawers, modals, view changes |
| 500–800 ms | one authored entrance, like the rewards hero |

Exits are faster than entrances. Feedback that takes too long feels like lag.

### 8.3 Easing

Use one or two curves everywhere. For confident arrivals, a deceleration
curve such as `cubic-bezier(0.16, 1, 0.3, 1)` (from Impeccable). Avoid bounce
and elastic curves by reflex.

### 8.4 What to animate

- **Animate `transform` and `opacity`.** The browser can move these on the GPU
  without recalculating layout, so they stay smooth on weak phones.
- **Never animate `width`, `height`, `top`, `left` or margins.** They force
  layout on every frame and stutter.
- **Name the properties.** In Tailwind, `transition-colors` or
  `transition-[transform,opacity]`, never `transition-all`.

### 8.5 Hover

The hovered element stays still and a child moves:

```css
.card:hover .card-surface { transform: translateY(-2px); }
```

If the element itself moves, it can slide out from under the pointer at its
edge and flicker.

### 8.6 Reduced motion

Every animation needs a fallback:

```css
@media (prefers-reduced-motion: reduce) {
  .rewards-hero * { animation: none; transition: none; }
}
```

Content must also be visible if JavaScript or the animation never runs, so
start from the visible state and animate *from* hidden, not the other way
round.

### 8.7 Candidate moments in Crunchicks (inferred, for discussion)

| Moment | Job | Sketch |
|---|---|---|
| Add to bag | acknowledge | button press scale ~0.97, bag count tweens to the new number |
| Customizer option chosen | state change | selected tile border and fill transition 150–200 ms; price tweens |
| Bag or modal opens | continuity | slide and fade from its trigger 300 ms, exit faster |
| Menu category switch | continuity | short cross-fade of the product grid |
| Rewards hero | focal moment | keep the observed staged entrance, tune easing, add reduced-motion fallback |
| Loading menu or orders | feedback | skeleton with no shimmer loop, or a short delay before showing a spinner |

The existing keyframes in `frontend/app/globals.css` (`marquee-peek`,
`rewards-rise`, `rewards-coin-settle` and others, observed) are the place to
start. Check them against the rules above before adding new ones.

No motion library is installed (observed in `frontend/package.json`). CSS
transitions and keyframes cover everything above. `frontend/AGENTS.md` asks
for a justification before adding a UI library, so try CSS first.

---

## 9. The Impeccable design hook

During install you said yes to the design hook. It is wired for Claude Code,
Codex and Copilot; [section 3.3](#33-hooks) lists the files. On Claude Code it
also runs once when a session starts, to prepare.

**What it does:** after each edit to a UI file (`.tsx`, `.css`, and others)
it runs a detector and feeds findings back to the agent: broken images,
overflow, contrast failures, gradient text, glow shadows, design-system drift.
When the agent finishes a turn it runs a deeper pass on the touched files.
It reports; it never blocks a write.

**How to treat a finding**, following Impeccable's own triage:

1. **A real problem:** fix it.
2. **A false positive or a deliberate choice** (for example a reference color
   the detector dislikes): add the narrowest ignore with a reason, through the
   command, never by hand:
   ```text
   .agents/skills/impeccable/scripts/impeccable hooks ignore-value <rule> <value> --shared --reason 'Reference design: docs/reference/design-system.md'
   ```
3. **Unsure:** leave it and note why.

`/impeccable hooks status`, `on` and `off` manage it.

---

## 10. Reading AI design output critically

Skills make the agent better, not infallible. Things to check every time:

- **Did the layout change?** Compare section order and structure with the
  baseline. A replica that drifts is a regression even if it looks nicer.
- **Did copy change?** Unslop and Hallmark may rewrite copy that fails their
  rules. Menu names, prices, legal text and anything from the client must stay
  as given.
- **Did it invent anything?** Ratings, "loved by" counts, testimonials. All
  three skills forbid this; check anyway.
- **Did it touch logic?** A visual change should not move data fetching, rename
  props, or change API calls. Look at the diff for files outside the
  component's styling.
- **Does it still meet the evidence rule?** If you change a documented
  reference behavior on purpose, say so in the docs.

---

## 11. Exercises

Short tasks that teach the tools on low-risk surfaces before the important
ones.

1. **Read a skill.** Open `~/.agents/skills/unslop/references/signs.md` and find
   three signs present anywhere in `frontend/`. Then run Unslop on that screen
   and see whether it finds the same ones.
2. **Critique without fixing.** Run `/impeccable critique` on the FAQ page.
   Write down which findings you agree with before reading the suggested
   fixes.
3. **One rule, by hand.** Search the frontend for `transition-all` and replace
   each with named properties. Check the result with reduced motion on and
   off.
4. **Compare two auditors.** Run `/hallmark audit` and `/impeccable audit` on
   the same page. Where do they disagree, and which one is right for a
   replica?
5. **Write a motion thesis yourself** for the add-to-bag moment (focal moment,
   continuity, feedback, budget) before asking `/impeccable animate` for one.
   Compare.

---

## 12. Glossary

- **Slop**: the generic look of AI-generated UI: purple gradients, glows,
  emoji labels, hype copy, uneven spacing.
- **Token**: a named design value such as `--brand: #f47b20`, used instead of
  writing the raw value everywhere.
- **Chrome**: the frame around content: nav, buttons, borders, backgrounds.
- **Signature**: one small detail only this product would have, used
  consistently.
- **Mode** (Impeccable): Persuade, Operate, Read or Experience; sets how bold
  the design should be.
- **Depth** (Hallmark redesign): full, restyle or polish; how much of an
  existing page may change.
- **Floor** (Hallmark): rules that are never waived.
- **Hook**: a command an agent runs automatically on an event such as a file
  edit.
- **Reduced motion**: an OS setting people use when motion makes them unwell
  or distracts them; CSS reads it with `prefers-reduced-motion`.
- **Focus ring**: the visible outline showing which element the keyboard is
  on.
