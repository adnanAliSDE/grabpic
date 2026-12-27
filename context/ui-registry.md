# UI Registry

This is a living inventory of implemented UI components and patterns. Developers and AI coding agents MUST update it after building or materially changing a component.

---

## How to Use

- Before building a component, check this registry for an existing component or pattern that can be reused or extended.
- Do not add a registry entry for a planned, proposed, or unimplemented component.
- After building or materially changing a component, update its entry with the exact file path, classes, variants, purpose, and reuse notes from the implementation.
- Verify class strings against the source before recording them. Do not approximate styles or document classes that are only planned.
- Remove or correct entries when components are deleted or their implementation changes.
- Keep design token definitions in [ui-tokens.md](./ui-tokens.md) and shared implementation constraints in [ui-rules.md](./ui-rules.md). This registry records actual implementation details, not design proposals.

---

## Components

### Application shell

- **File:** `src/components/layout/AppShell.tsx`
- **Classes:** `h-16 border-b border-border bg-surface`, `mx-auto max-w-7xl px-4 sm:px-6 lg:px-8`
- **Purpose:** Shared product header, responsive navigation and route outlet.
- **Reuse:** Wraps every application route. Event navigation appears only when an event ID is in the route.

### Feedback states

- **File:** `src/components/feedback/Feedback.tsx`
- **Classes:** `rounded-xl border border-border bg-surface p-6`, `border-danger bg-danger-subtle`
- **Purpose:** Shared loading and error states.
- **Reuse:** Use route level loading and recoverable errors.

### Home page visual system

- **File:** `src/routes/HomePage.tsx`
- **Icon library:** `lucide-react`
- **Icons:** `Images`, `Users`, `Camera`, `Sparkles`, `LogIn`
- **Purpose:** Adds a clear event photo visual cluster and action affordances.
- **Reuse:** Import Lucide icons and hide decorative icons with `aria-hidden="true"`.
