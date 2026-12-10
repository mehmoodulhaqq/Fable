# Fable Design System

## Design Philosophy
Fable is a modern, professional AI character social platform designed for mobile-first, responsive experiences across mobile phones, tablets, and desktop/laptop screens. The interface avoids the "mobile-stretched-to-desktop" feeling by providing device-appropriate layouts.

## Color System

### Base Tokens (light/dark mode neutral)
- `--background`: #0c1724 (deep navy, default theme)
- `--surface`: #15364a (card/panel background)
- `--surface-raised`: #1b4359 (elevated cards)
- `--line`: #2a4f63 (dividers, input borders)
- `--foreground`: #edf7fa (primary text)
- `--muted`: #a4bfc9 (secondary text, placeholders)

### Primary Palette (from current theme system)
- `--primary`: #36bfc2 (cyan-teal accent, core interactive color)
- `--primary-contrast`: #052122 (readable on primary)
- `--accent`: #b6e5eb (light cyan, subtle highlights)
- `--danger`: #f17d8e (coral/red for errors/actions)
- `--danger-contrast`: #2b0710 (readable on danger)

### Theme Variants (already defined in globals.css)
Each theme has its own color variant that switches via `data-theme` attribute on `<html>`.

## Typography

### Font Family
- `--font-sans`: Geist Sans (Google Font), fallback: `ui-sans-serif, system-ui, sans-serif`
- Scale:
  - `--text-xs`: 0.75rem (12px)
  - `--text-sm`: 0.875rem (14px)
  - `--text-base`: 1rem (16px) — body text
  - `--text-lg`: 1.125rem (18px)
  - `--text-xl`: 1.25rem (20px)
  - `--text-2xl`: 1.5rem (24px)
  - `--text-3xl`: 2rem (32px)
  - `--text-4xl`: 2.5rem (40px)

### Typography Rules
- Body text: `text-base` with `leading-relaxed` (1.6 line height)
- Headings use scale above with appropriate `leading-tight`
- Max line length: 45-75 characters for body text
- `font-medium` for interactive elements, `font-semibold` for buttons

## Spacing Scale
- `--space-1`: 0.25rem (4px)
- `--space-2`: 0.5rem (8px)
- `--space-3`: 0.75rem (12px)
- `--space-4`: 1rem (16px) — default spacing
- `--space-5`: 1.25rem (20px)
- `--space-6`: 1.5rem (24px)
- `--space-8`: 2rem (32px)
- `--space-10`: 2.5rem (40px)
- `--space-12`: 3rem (48px)

### Spacing Application
- Page padding: `--space-6` to `--space-8`
- Component padding: `--space-3` to `--space-4`
- Gap between items: `--space-3` to `--space-4`
- Section vertical rhythm: multiples of `--space-4`

## Layout & Containers

### Mobile
- Full-width content with `--space-4` horizontal padding
- Single-column stacks
- No horizontal overflow

### Tablet (min-width: 640px)
- Max-width container: `max-w-md` (480px) or `max-w-lg` (768px)
- Two-column layouts where appropriate
- Navigation adapts to bottom or top

### Laptop/Desktop (min-width: 1024px)
- Max-width container: `max-w-2xl` (1536px)
- Standard content width: 640px-800px
- Sidebar possible for navigation on wide screens
- Multi-column grids for galleries, character lists

### Breakpoints (Tailwind default)
- `sm`: 640px — tablet threshold
- `md`: 768px — laptop threshold
- `lg`: 1024px — desktop threshold
- `xl`: 1280px — wide desktop
- `2xl`: 1536px — very wide

### Container Queries
- Use `container` queries where appropriate for component-level responsiveness
- Inner content max-widths based on container, not just viewport

## Components

### Buttons
- **Primary**: `--primary` background, `--primary-contrast` text
- **Secondary**: transparent with `--primary` text/hover
- **Danger**: `--danger` background, `--danger-contrast` text
- **Small**: `--space-2` padding height, `--text-sm` font
- **Medium**: `--space-3` padding height, `--text-base` font
- **Large**: `--space-4` padding height, `--text-lg` font
- **States**:
  - Hover: `--primary` with 10% opacity increase, or darken by 10%
  - Active: `--primary` with 20% opacity increase
  - Focus: 2px solid `--primary-contrast` outline with `--space-2` offset
  - Disabled: 0.5 opacity, no cursor/interaction

### Form Inputs
- Background: `--surface` or `#fff`
- Border: 1px solid `--line`
- Focus: 2px solid `--primary` outline with `--space-2` offset
- Padding: `--space-2` vertical, `--space-3` horizontal
- Text: `--text-sm` or `--text-base`
- Labels: `--text-sm` with `--muted` color, `--space-2` below input

### Cards
- Background: `--surface`
- Border: 1px solid `--line` or transparent
- Border-radius: `--radius-md` (0.5rem) or `--radius-lg` (0.75rem)
- Shadow: `0 1px 2px rgba(0,0,0,0.2)` or `0 4px 12px rgba(0,0,0,0.15)` for raised
- Padding: `--space-4` vertical, `--space-3` horizontal

### Navigational Elements
- **Top Bar**: `--space-4` vertical, `--space-6` horizontal on desktop
- **Bottom Nav**: fixed, `h-[calc(env(safe-area-inset-bottom)+56px)]` on mobile
- **Sidebar** (desktop): `w-[260px]` with height: 100vh, `--space-4` horizontal items
- **Tabs**: `--space-1` vertical padding, indicator line `--primary` at bottom

### avatars
- Initials circle with `--primary` background, `--primary-contrast` text
- Size: `--space-6` (24px) for small, `--space-8` (32px) for medium, `--space-10` (40px) for large
- Fallback gradient from theme colors

## Iconography
- Primary: Custom SVGs (Phosphor-style)
- Sizes: `--icon-sm` (16px), `--icon-md` (24px), `--icon-lg` (32px)
- Stroke consistency: 1.5px or 2px within same visual layer
- Fill vs outline: use one style per hierarchy level

## Responsive Grid

### Mobile (320px-639px)
- 1-column layout
- `grid-cols-1`
- Full-width buttons, cards, inputs

### Tablet (640px-1023px)
- `grid-cols-auto` or `grid-cols-2`
- Image galleries: 2-column
- Character cards: 2-column with appropriate spacing

### Desktop (1024px+)
- `grid-cols-2` or `grid-cols-3` for character lists
- `grid-cols-4` for galleries
- `grid-cols-[1fr_2fr]` or similar for asymmetrical layouts
- Main content `col-span-8` with sidebar `col-span-4` on `2xl`

## Shadows & Elevation
- `shadow-sm`: `0 1px 2px rgba(0,0,0,0.1)`
- `shadow-md`: `0 2px 4px rgba(0,0,0,0.1)`
- `shadow-lg`: `0 4px 12px rgba(0,0,0,0.15)`
- `shadow-xl`: `0 20px 25px rgba(0,0,0,0.15)`
- Use `shadow` sparingly; prefer `--surface-raised` for card elevation

## Animations & Transitions
- Base duration: 200ms (fade), 280ms (sheet), 150ms (button tap)
- Easing: `cubic-bezier(0.2, 0, 0, 1)` for fast actions, `cubic-bezier(0.4, 0, 0.2, 1)` for subtle
- Reduced motion: `prefers-reduced-motion` respects `no-animation` values
- Common transitions:
  - `background-color 200ms ease`
  - `color 200ms ease`
  - `transform 200ms cubic-bezier(0.2, 0, 0, 1)`
  - `opacity 200ms ease-out both`

## Accessibility
- Color contrast: >= 4.5:1 for normal text, >= 3:1 for large text (WCAG AA)
- Focus visible: 2px solid `--primary-contrast` with `--space-2` offset
- Touch targets: >= 44x44px, preferably >= 48x48dp
- Focus order: logical, matching visual order
- `prefers-reduced-motion`: respect with `animation: none`

## States
- **Loading**: Spinner centered or skeleton component with `animate-fade-in`
- **Empty**: Illustrative state with muted text, no content illustration
- **Error**: `--danger` border + icon + message with action button
- **Success**: `--primary` checkmark + message
- **Skeleton**: `animate-scale-in` or `animate-fade-in` with appropriate gray

## Image Handling
- Character images: max-width: 100%, border-radius: `--radius-md`
- Gallery thumbnails: square aspect ratio, object-cover
- Avatar: circle, max `--space-10` (40px)
- Image quality: optimized PNG/JPEG/WebP, lazy-loaded
- Signed URLs for private content, generated on retrieval

## State Management
- Consistent `data-state` attributes or Tailwind `data-[state]` variants
- `data-state="default" | "loading" | "success" | "error"`
- Transitions between states use shared animation tokens