---
name: "Sunlit Terracotta"
description: "Warm, sunlit editorial travel design system for Hopstay combining terracotta accents, pine-green mobility badges, and crisp geometric typography."
---

## Overview

Hopstay is a modern travel marketplace that unites curated stays with independent nearby scooty and car rentals and an always-ready AI trip companion ("Ask Me"). The visual language feels like a sunlit coastal and mountain field guide—warm, tactile, and immediately trustworthy, avoiding sterile corporate blues or generic marketplace clutter. Every surface invites weekend explorers and vacationers to scan stays, compare nearby two-wheelers or cars at a glance, and ask natural-language questions without friction.

## Colors

The palette pairs a rich **Sunlit Terracotta** primary (`#A6331B` / `#C84B31`) for primary booking actions and brand presence with a **Pine Green** secondary (`#2C694E`) that distinguishes nearby scooty and car rental availability. Warm alabaster surfaces (`#FBF9F6` and `#F5F3F0`) keep photography vibrant while maintaining high legibility for charcoal ink (`#1B1C1A`).

- **Primary:** Terracotta — reserved for primary CTAs, active search pills, and brand highlights.
- **Secondary:** Pine Green — signals nearby vehicle availability, instant pickup badges, and eco/local mobility cues.
- **Tertiary:** Deep Ocean Teal — reserved for the AI "Ask Me" assistant surfaces and smart route callouts.
- **Surfaces:** Warm sunlit off-whites in light mode and deep warm charcoal in dark mode, stepped via tonal containers.

```yaml
colors:
  light:
    primary: "#A6331B"
    on-primary: "#FFFFFF"
    primary-container: "#C84B31"
    on-primary-container: "#FFFBFF"
    secondary: "#2C694E"
    on-secondary: "#FFFFFF"
    secondary-container: "#AEEECB"
    on-secondary-container: "#316E52"
    tertiary: "#00647D"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#007F9D"
    on-tertiary-container: "#FAFDFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FBF9F6"
    on-background: "#1B1C1A"
    surface: "#FBF9F6"
    surface-dim: "#DBDAD7"
    surface-bright: "#FBF9F6"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F5F3F0"
    surface-container: "#EFEEEB"
    surface-container-high: "#EAE8E5"
    surface-container-highest: "#E4E2DF"
    on-surface: "#1B1C1A"
    surface-variant: "#FDDBD4"
    on-surface-variant: "#58413C"
    outline: "#8C716B"
    outline-variant: "#E0BFB9"
    inverse-surface: "#30312F"
    inverse-on-surface: "#F2F0ED"
    inverse-primary: "#FFB4A4"
  dark:
    primary: "#FFB4A4"
    on-primary: "#640D00"
    primary-container: "#C84B31"
    on-primary-container: "#FFFBFF"
    secondary: "#95D4B3"
    on-secondary: "#003824"
    secondary-container: "#12533A"
    on-secondary-container: "#87C6A5"
    tertiary: "#77D2F3"
    on-tertiary: "#003544"
    tertiary-container: "#007F9D"
    on-tertiary-container: "#FAFDFF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#131412"
    on-background: "#E4E2DF"
    surface: "#131412"
    surface-dim: "#131412"
    surface-bright: "#393938"
    surface-container-lowest: "#0E0E0D"
    surface-container-low: "#1B1C1A"
    surface-container: "#1F201E"
    surface-container-high: "#2A2A28"
    surface-container-highest: "#343533"
    on-surface: "#E4E2DF"
    surface-variant: "#58413C"
    on-surface-variant: "#E0BFB9"
    outline: "#A78A84"
    outline-variant: "#58413C"
    inverse-surface: "#E4E2DF"
    inverse-on-surface: "#30312F"
    inverse-primary: "#AA361E"
```

## Typography

A geometric-humanist pairing built for effortless scanning across destination titles, rental specs, and pricing. **Outfit** brings friendly geometric confidence to headlines and section headers. **Hanken Grotesk** powers body copy, host notes, and search inputs with open counters and clean legibility on mobile. **Reddit Mono** renders tabular pricing, distances (`500m`), and engine/fuel specs cleanly.

```yaml
typography:
  display-lg:
    fontFamily: "Outfit"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Outfit"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Outfit"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Outfit"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Outfit"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Hanken Grotesk"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Hanken Grotesk"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Hanken Grotesk"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Hanken Grotesk"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Hanken Grotesk"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Hanken Grotesk"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Reddit Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Reddit Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Hopstay uses a **Fluid Grid** on mobile (`390px`, 16px outer margins, 12px–16px gutters) and a **Fixed-Max-Width Grid** on web (`1280px` max-width container with 32px horizontal padding and 24px grid gutters). An 8px base rhythm (with 4px half-steps for micro-alignment inside badges and chips) governs all padding and gaps. Listing cards maintain generous breathing room above and below photography, never crowding more than 4 data points per card.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface layering** paired with **subtle 1px hairline borders** (`outline-variant`) rather than heavy drop shadows. Base pages sit on `surface` (`#FBF9F6`), grouped sections or search bars sit on `surface-container-lowest` (`#FFFFFF`) or `surface-container-low` (`#F5F3F0`), and interactive hover states step gently upward. Only floating action pills (such as the AI "Ask Me" trigger or sticky mobile bottom bar) use a soft, warm ambient shadow.

## Shapes

A **Soft Tactile** shape language makes cards approachable and easy to tap. Listing photography and cards use `rounded-lg` (`16px`), nested media badges step down to `rounded` (`8px`), and search bars, category chips, and primary action buttons use `rounded-full` (`9999px`) for an airy, pill-led navigation rhythm.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and grounded. Button presses and filter chip toggles respond within `120ms` (`ease-out`), while AI assistant drawers and modal sheets enter over `240ms` with a decelerating curve. Photography cards scale subtly on hover (`transform`) without shifting surrounding grid tracks.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, practical, and local-savvy—like a well-traveled friend who knows which beach shack has clean rooms and which corner shop rents reliable scooties. Avoids corporate buzzwords ("elevate", "seamlessly", "reimagine").
- **Capitalisation:** Sentence case for all headings, tabs, buttons, and labels. Proper nouns for destinations and vehicle models.
- **Terminology:** Always use **Stays**, **Scooty & Car Rentals** (or **Scooties** / **Cars**), and **Ask Me** (for the AI trip assistant). Never call rentals "assets" or "fleet units".
- **Button and action labels:** Action-oriented verb phrases (`Search stays`, `Book scooty`, `Ask TravelGo AI`, `Reserve stay`).
- **Numbers, dates, and units:** Tabular numerals for all prices (`₹3,450/night`, `₹499/day`, `₹1,850/day`), ratings (`4.92`), and distances (`350m away`, `1.2 km`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
