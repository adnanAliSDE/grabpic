# UI Tokens

GrabPic uses a calm, photo focused visual system with a light neutral canvas, clear text hierarchy, and an indigo action color. This document is the source of truth for shared UI tokens. It helps developers and coding agents keep screens consistent and accessible as the product grows.

---

## How to Use

The app uses **Tailwind CSS v4** with CSS first configuration. Define design tokens in the global stylesheet with `@theme`, then consume their generated utilities in React components. Keep the token definitions in one place. Do not copy raw color, font, shadow, or radius values into component styles.

The global stylesheet belongs at `src/globals.css` and MUST be imported once from the application entry point. Keep any later app wide base styles there, not repeated in individual routes.

### Framework and styling approach

- Use Tailwind CSS v4 utility classes for layout and token based styling.
- Use the semantic token names below for app colors, font, radius, and shadows.
- Use Tailwind's default spacing and responsive breakpoint scales. Do not define another spacing or breakpoint system without updating this document.
- Use the system sans serif font stack. Do not fetch a remote font or add a font dependency for the MVP.
- The defined palette is the light theme. Do not invent a dark theme until its colors and behavior are designed and added here.

### Token naming

| CSS token family | Generated utility examples | Intended use |
|---|---|---|
| `--font-*` | `font-sans` | Application typography. |
| `--color-background` | `bg-background` | Main page canvas. |
| `--color-surface*` | `bg-surface`, `bg-surface-muted`, `bg-surface-raised` | Cards, panels, and secondary surfaces. |
| `--color-text-*` | `text-text-primary`, `text-text-secondary` | Text hierarchy. |
| `--color-accent*` | `bg-accent`, `text-accent-foreground` | Primary actions and restrained emphasis. |
| `--color-border*` | `border-border`, `border-border-strong` | Dividers, outlines, and control boundaries. |
| `--color-success*`, `--color-warning*`, `--color-danger*` | `text-danger`, `bg-success-subtle` | State feedback. Pair color with a label or icon. |
| `--color-focus` | `outline-focus` | Keyboard focus indicator. |
| `--radius-*` | `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-xl` | Component corners. |
| `--shadow-*` | `shadow-card` | Elevated card surfaces. |

### Correct usage

```tsx
<main className="min-h-screen bg-background font-sans text-text-primary">
  <section className="rounded-xl border border-border bg-surface p-6 shadow-card">
    <h1 className="text-text-primary">My Photos</h1>
    <p className="text-text-secondary">Your event matches appear here.</p>
    <button className="rounded-md bg-accent px-4 py-2 text-text-inverse hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus">
      Upload photos
    </button>
  </section>
</main>
```

### Incorrect usage

```tsx
// Do not introduce one-off brand colors or pixel values in components.
<button className="rounded-[13px] bg-[#5856d6] text-white">
  Upload photos
</button>
```

```tsx
// Do not use color alone to communicate an important state.
<span className="text-danger" aria-label="Upload failed" />
```

Use the semantic `danger` color together with visible status text or an understandable icon. Keep keyboard focus visible, and do not remove outlines without providing an equivalent focus indicator.

---

## `globals.css` — Complete Token Definition

Create `src/globals.css` with the following Tailwind CSS v4 entry point and theme tokens:

```css
@import "tailwindcss";

@theme {
  /* Font */
  --font-sans: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,
    "Segoe UI", sans-serif;

  /* Backgrounds */
  --color-background: #f8fafc;
  --color-surface: #ffffff;
  --color-surface-muted: #f1f5f9;
  --color-surface-raised: #ffffff;

  /* Text */
  --color-text-primary: #0f172a;
  --color-text-secondary: #475569;
  --color-text-muted: #64748b;
  --color-text-inverse: #ffffff;

  /* Accent */
  --color-accent: #4f46e5;
  --color-accent-hover: #4338ca;
  --color-accent-subtle: #eef2ff;
  --color-accent-foreground: #ffffff;

  /* Status */
  --color-success: #15803d;
  --color-success-subtle: #f0fdf4;
  --color-warning: #a16207;
  --color-warning-subtle: #fefce8;
  --color-danger: #b91c1c;
  --color-danger-subtle: #fef2f2;

  /* Borders and focus */
  --color-border: #e2e8f0;
  --color-border-strong: #cbd5e1;
  --color-focus: #4f46e5;

  /* Radius */
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;
  --radius-full: 9999px;

  /* Elevation */
  --shadow-card: 0 1px 2px 0 rgb(15 23 42 / 0.08),
    0 1px 3px 0 rgb(15 23 42 / 0.1);
}
```

Status color mapping:

| Token | Use |
|---|---|
| `success` and `success-subtle` | Completed uploads and successful actions. |
| `warning` and `warning-subtle` | Pending work or attention needed. |
| `danger` and `danger-subtle` | Validation failures, access errors, and destructive actions. |

Use each status color with text or an icon so meaning does not depend on color alone. The values above are the sole source of truth; update this file before changing shared visual tokens elsewhere.
