# UI catalog

**What it is:** a list of outside kits, tools and agent skills for UI work: what each is for, where
it lives, and on what terms. Names and links only. The harness holds none of their code.

**How agents use it:** start from the defaults. Reach past them only when the task calls for it (a
signature move, a launch video, a 3D scene), and ask the owner before using anything that isn't a
default. Never install from this list without the `dependencies` card: pinned, dev-only where it can
be, `--ignore-scripts`, stranger check.

**Tiers:**
- **Default:** permissive license, no conditions. Used without asking.
- **Opt-in:** free, but with conditions (credit, company size, a single maintainer). Offered, used
  only on a yes. The conditions go in the project's kit notes as a reminder.
- **Paid:** needs the owner's own account or key. Offered, used only on a yes. Keys never go in a repo.

**Verdicts:** keep (worth using), maybe (useful for some projects), parked (later work). Each entry
says when it was checked. Recheck an entry before relying on it: licenses and maintenance change.

## Web: components and styling

| Name | For | Tier | Verdict |
|---|---|---|---|
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | Styling from theme tokens | Default (MIT) | Keep |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | Components copied into the project, owned and themed there | Default (MIT) | Keep |
| [Radix UI](https://github.com/radix-ui/primitives) | Accessible primitives under shadcn/ui | Default (MIT) | Keep |
| [Base UI](https://github.com/mui/base-ui) | Accessible primitives; Emil Kowalski's and ibelick's pick | Default (MIT) | Keep. Radix or Base UI is an open decision |
| [Lucide](https://github.com/lucide-icons/lucide) | Icons | Default (ISC) | Keep |
| [Rare UI](https://github.com/swamimalode07/rare-ui) | 33 animated shadcn components (counter, OTP, toast, orbs). Web only | Opt-in: visible credit link to rareui.com, no redistribution, single maintainer | Maybe, for a signature move only (checked 2026-12-06) |
| [Construct Design](https://www.tobiadonadon.com/projects/construct/design) | 400+ hand-made heroes, app screens and components, through an MCP | Paid (about €15 a month); its code can't be republished | Maybe (checked 2026-12-06) |

## Checks and review

| Name | For | Tier | Verdict |
|---|---|---|---|
| [shadcn lint](https://github.com/shadcn-ui/lint) (`@shadcn/lint`) | Lint for Tailwind v4 design systems: no restyling components, no made-up values. Errors name the fix. Its own eval: 150+ agent runs, nearly all clean after one round | Default (MIT) | Keep. The drift check (0.2.5, checked 2026-12-06) |
| [axe-core](https://github.com/dequelabs/axe-core) | Accessibility scan of rendered pages | Default (MPL-2.0) | Keep |
| [Playwright](https://github.com/microsoft/playwright) | Screenshots of real pages for the reviewer | Default (Apache-2.0) | Keep. Downloads browsers; flag it when installing |
| [Retouche](https://github.com/damien-schneider/retouche) (`retouche-dev`) | Dev overlay that marks typography and corner overrides; point at elements and send notes to the agent. For the owner, not an automatic check | Default (MIT) | Keep, as an option for reviewing by eye (0.1.5, checked 2026-12-06) |
| [Web Interface Guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) (Vercel) | Code review against about 190 lines of web UI rules, answers as file:line | Default (MIT) | Keep (checked 2026-12-06) |
| [ibelick skills](https://github.com/ibelick/skills): `baseline-ui`, `improve-ui`, `fixing-accessibility` | Hard code rules against AI-looking UI; a read-only audit that keeps only proven findings, at most three | Default (MIT) | Keep (checked 2026-12-06) |
| [Emil Kowalski skills](https://github.com/emilkowalski/skills): `break-ui`, `fix-layout-shift`, `mobile-native` | Worst-case data behind a toggle; layout shift; making a web app feel native on a phone | Default (MIT) | Keep (checked 2026-12-06) |

## Taste and mockups

| Name | For | Tier | Verdict |
|---|---|---|---|
| [ibelick skills](https://github.com/ibelick/skills): `extract-taste` | Turns a reference (site, screenshot, video) into a taste canvas: palette, fonts, rules with numbers, key pieces in real code. The source stays out of git | Default (MIT) | Keep. How the owner's own references feed mockups (checked 2026-12-06) |
| [ibelick skills](https://github.com/ibelick/skills): `create-design-md` | Writes down an existing product's real design system as `DESIGN.md` | Default (MIT) | Keep. First step of a revamp |
| [Emil Kowalski skills](https://github.com/emilkowalski/skills): `prototype` | Several genuinely different versions of one piece of UI, in the real app, behind a live switcher. Promote one, delete the rest | Default (MIT) | Keep. The form for mockups |
| [Emil Kowalski skills](https://github.com/emilkowalski/skills): `learn-taste` | Turns the owner's corrections into rules with their reasons. Only the owner's taste, proposed before written | Default (MIT) | Keep. Fills "Learned in this project" in the design standard |
| [Appllama](https://github.com/Appllama/appllama-skills): `appllama-usage` | Research real top-grossing mobile apps' screens and flows before designing | Paid (Appllama Pro MCP) | Maybe (checked 2026-12-06) |

## Motion in the app

| Name | For | Tier | Verdict |
|---|---|---|---|
| [Motion](https://github.com/motiondivision/motion) | Animation for React and JavaScript | Default (MIT) | Keep. The default for UI motion |
| [React View Transitions](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-view-transitions) (Vercel skill) | Page and route transitions with React's built-in View Transition API | Default (MIT) | Keep |
| [Emil Kowalski skills](https://github.com/emilkowalski/skills): `animate`, `review-animations`, `improve-animations`, `find-animation-opportunities`, `remove-animations`, `choreograph`, `gestures`, `apple-design` | When to animate, which easing and timing, and when not to | Default (MIT) | Keep (checked 2026-12-06) |
| [anime.js](https://github.com/juliangarnier/anime) | SVG and timeline animation, any framework | Default (MIT) | Maybe. Mostly overlaps Motion |

Not needed: Shifty, Ola, TweenJS (overlap Motion; TweenJS not updated since 2023). Lottie (lottie-web) left out: not maintained since 2025-09.

## Mobile

Two stacks: Expo (React Native) or native Swift. Each mobile project's setup asks which one it uses.

| Name | For | Tier | Verdict |
|---|---|---|---|
| [Expo skills](https://github.com/expo/skills): `expo-design-system`, `expo-native-ui`, `expo-ui`, `expo-router`, `expo-animation` | Official Expo guidance. `expo-design-system` names 20 tells of AI-made apps, many checkable by grep | Default (MIT) | Keep (checked 2026-12-06) |
| [Expo skills](https://github.com/expo/skills): `eas-app-stores`, `eas-update`, `eas-workflows`, `eas-hosting`, `eas-observe`, `expo-dev-client` | Shipping: builds, App Store and Google Play submission, over-the-air updates, automated release steps | Default (MIT) | Keep |
| [Appllama](https://github.com/Appllama/appllama-skills): `appllama-app-design-skill` | Native-feeling Expo screens, a countable anti-slop check, navigation rules, simulator screen recordings checked frame by frame | Default (MIT) | Keep (checked 2026-12-06) |
| [SwiftUI Pro](https://github.com/twostraws/SwiftUI-Agent-Skill) | Review of native SwiftUI code | Default (MIT) | Keep, for native Swift projects |
| [Emil Kowalski skills](https://github.com/emilkowalski/skills): `animate-expo` | Motion for React Native and Expo | Default (MIT) | Keep |

## Video, branding and artwork

| Name | For | Tier | Verdict |
|---|---|---|---|
| [Remotion](https://github.com/remotion-dev/remotion) and its [skills](https://github.com/remotion-dev/skills) | Videos made with React: launch films, product clips | Opt-in: free for individuals and companies of up to 3 people; larger companies need a paid license | Keep (checked 2026-12-06) |
| [Motion Canvas](https://github.com/motion-canvas/motion-canvas), [Manim](https://github.com/ManimCommunity/manim) | Explainer animations (Manim is Python, for maths) | Default (MIT) | Maybe |
| [Expo skills](https://github.com/expo/skills): `expo-mascot` (experimental) | A sheet of nine mascot concepts, pick one, then final art and animation | Default (MIT) | Maybe. A model for logos and icons |
| [Appllama](https://github.com/Appllama/appllama-skills): `references/image-assets.md` | Generated artwork: one style system first, icon sets as one sheet, several candidates | Default (MIT) | Keep, as method |
| [ibelick skills](https://github.com/ibelick/skills): `device-frames`, `photographing-software`, `filming-software` | Screenshots in device frames, product photos, product films | Default (MIT) | Maybe, for launch material |

## Effects, 3D and games (only when the idea calls for it)

| Name | For | Tier |
|---|---|---|
| [Two.js](https://github.com/jonobr1/two.js) | 2D drawing | Default (MIT) |
| [Konva](https://github.com/konvajs/konva) | Canvas graphics and design editors | Default (MIT) |
| [Proton](https://github.com/drawcall/Proton) | Particle effects | Default (MIT) |
| [Lume](https://github.com/lume/lume) | 3D with HTML elements | Default (MIT) |
| [Babylon.js](https://github.com/BabylonJS/Babylon.js) | 3D and game engine for the web | Default (Apache-2.0) |
| [Godot](https://github.com/godotengine/godot) | Game engine | Default (MIT) |
| [Blender](https://github.com/blender/blender) | 3D app, such as renders of a logo or icons | Default (GPL app, not a library) |
