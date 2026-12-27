# UI Rules

These rules define the shared visual and interaction patterns for GrabPic screens. The [UI tokens](./ui-tokens.md) are the source of truth for colors, type family, radius, and shadows. Approved design assets are the source of truth for brand marks and photography. When no approved asset exists, use the text name “GrabPic” and do not invent a logo or use decorative stock photos.

---

## Font

- Use the system sans serif stack defined by `--font-sans` in `src/globals.css`.
- Apply `font-sans` at the application shell so routes inherit it.
- Do not load remote fonts, add a font package, or override the global family within a feature.
- Use the typography hierarchy in this document. Do not use font size alone to communicate status or importance.

---

## Layout

- Use a mobile first layout. Pages MUST remain usable at narrow mobile widths without horizontal scrolling.
- Center primary content in a maximum width of `72rem` using `mx-auto`.
- Use `px-4` page gutters on narrow screens, `sm:px-6` at small breakpoints, and `lg:px-8` on wide screens.
- Start page content below the header with `py-6`; use `sm:py-8` when there is room.
- Separate major page sections with `space-y-6` or `gap-6`. Keep related labels, fields, and actions closer together.
- Keep forms and focused tasks narrower than the page container: use `max-w-md` for sign in and `max-w-xl` for standard forms.
- Use a two column photo grid on narrow screens, three columns from `md`, and four columns from `xl`. Preserve image aspect ratio and use consistent gaps.
- Keep primary actions visible near the content they affect. Do not place an essential action only in a footer or overflow menu.
- Do not use fixed width page layouts, arbitrary pixel spacing, or nested cards as a substitute for clear grouping.

---

## Navbar

- Use a `4rem` high application header with a surface background and a bottom border using the shared border token.
- Show the “GrabPic” text wordmark linking to `/`.
- On wide screens, show `Home` and, for authenticated users, `Create event`. In an event context, show `Overview`, `Upload photos`, and `My Photos` links using the current event ID.
- Keep event links visible only where the authenticated user has the required event membership. Never imply that a hidden link is an authorization control.
- Mark the current route with `aria-current="page"` and the accent text color with a subtle accent background. Inactive links use secondary text and a surface muted hover background.
- On narrow screens, provide the same available destinations in a keyboard accessible menu with a visible menu control and an accurate `aria-expanded` value.
- Show sign in when signed out and sign out in the authenticated account area. Do not display another user's identity or event data.
- Use `text-sm font-medium` for navigation. Do not rely on color alone for the active state.
- Do not add a generic “Join event” link without a valid join code. Joining uses the existing `/join/:joinCode` route.

---

## Cards

- Use `bg-surface`, `border border-border`, and `rounded-lg` for standard cards.
- Use `p-4 sm:p-6` for card content, adjusting only when a specific control needs tighter spacing.
- Use `shadow-card` only when a card is meaningfully elevated above the page. Do not add shadows to every bordered region.
- Use `rounded-xl` for large feature panels and dialogs. Keep nested content flat instead of placing cards inside cards.
- Make an entire card interactive only when it has one clear destination. Use a semantic link for navigation and a button for an action.
- Photo cards MUST keep image actions accessible and MUST NOT expose private paths or signed URLs as user facing text.

---

## Typography Hierarchy

| Content | Tailwind pattern | Rule |
|---|---|---|
| Page title | `text-2xl font-semibold sm:text-3xl` | One clear title near the start of each page. |
| Section heading | `text-lg font-semibold sm:text-xl` | Names a distinct content section. |
| Card or field group heading | `text-base font-semibold` | Keep subordinate to the page and section titles. |
| Body and primary content | `text-base text-text-primary` | Use for instructions, values, and essential content. |
| Secondary or helper text | `text-sm text-text-secondary` | Use for supporting information and form help. |
| Muted metadata | `text-sm text-text-muted` | Use only for nonessential dates, counts, or metadata. |
| Dashboard statistics | `text-2xl font-semibold text-text-primary` | Pair each number with a visible descriptive label. |

- Keep line length readable; use `max-w-prose` for long explanations.
- Use sentence case for headings and button labels.
- Do not use muted text for required instructions, errors, or important privacy information.

---

## Badges

- Use compact inline badges with `inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium`.
- Use neutral surface and secondary text for informational labels.
- Map upload states consistently:

| State | Visual treatment |
|---|---|
| `queued`, `processing`, `ready_to_upload`, `uploading` | Accent subtle background and accent text. |
| `completed` | Success subtle background and success text. |
| `duplicate` | Surface muted background and secondary text. |
| `failed` | Danger subtle background and danger text. |

- Include visible state text. A color dot or icon alone is not a sufficient status.
- Do not use badges for primary actions, long sentences, or decorative emphasis.

---

## Buttons

- Use buttons for actions and links for navigation. Do not nest links or buttons inside each other.
- All buttons MUST have a minimum `min-h-11` and a comfortable horizontal target of at least `px-4`.
- Keep one visually primary action per form or decision area. Use `bg-accent text-text-inverse` and `hover:bg-accent-hover` for it.
- Use `bg-surface border border-border text-text-primary` for secondary actions.
- Use transparent background and `text-text-secondary` for tertiary actions; add a surface muted hover state.
- Use `border border-danger text-danger hover:bg-danger-subtle` for destructive actions. Require a confirmation for event deletion and other irreversible actions.
- Disabled controls MUST use a disabled cursor and reduced opacity, and MUST not appear actionable.
- Icon only buttons MUST have an accessible name and a minimum 44 by 44 pixel target.
- Keep action labels short and specific, such as “Create event”, “Retry upload”, and “Delete face data”.
- Do not use “Click here”, vague “OK” labels for consequential actions, or fake loading/progress feedback.

---

## Form Inputs

- Place a persistent visible label above each input. A placeholder MUST NOT be the only label.
- Use a minimum `min-h-11`, `w-full`, `rounded-md`, `border border-border`, `bg-surface`, and `px-3` for standard text inputs and selects.
- Use `text-text-primary` for entered values and `placeholder:text-text-muted` for placeholders.
- On keyboard focus, show a visible outline using `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus`.
- On invalid input, set `aria-invalid="true"`, associate the error text with the field, and use the danger tokens in addition to the message.
- Put concise help text near the field it explains. Do not hide validation errors only in a toast.
- Disable submit actions only while a request is actually in progress or required input is invalid. Explain blocked actions when the reason is not obvious.
- File inputs MUST communicate supported formats and the configured size limit. Do not invent a size limit in the UI.
- Email allowlist inputs MUST explain normalization and show duplicate or invalid feedback without exposing the list to non-host members.
- Do not clear valid user input after a recoverable server or network error.

---

## Feature Components

### Upload queue

- Show each file as an independent item with its name, size, state, and available action.
- Show progress only when the upload API provides reliable progress; otherwise use an indeterminate state.
- Keep successful items visible while other items continue. One file failure MUST NOT make the entire batch appear failed.
- Provide retry for retryable failures and remove only where removal is valid. Clearly show when uploads pause for offline or membership reasons.

### Photo gallery and preview

- Preserve the database match ordering. Do not reorder results for visual layout.
- Use thumbnails in the grid and load an authorized image URL before rendering private content.
- Give each image meaningful alternative text when its subject is known; otherwise use a concise event photo description without guessing identities.
- Provide a clear selected state and selected count. Make selection controls keyboard accessible.
- Keep preview, download, and bulk download actions distinct. Do not imply that selecting a photo downloaded it.

### Selfie and camera

- Explain face processing and obtain explicit consent before requesting camera permission.
- Keep the consent control unchecked by default.
- Show distinct states for permission denied, unavailable camera, no face, multiple faces, and model failure.
- Provide retry and cancel actions where appropriate. Stop the camera stream after capture, on error, and when leaving the screen.
- Do not show or upload a selfie image outside the live capture flow.

### Dialogs and feedback

- Use dialogs only for focused decisions that require the user's attention, such as confirming event deletion.
- Name the affected event in destructive confirmations and explain what data is removed.
- Use inline messages for field errors and item specific upload status. Use global feedback only for events that are not tied to one field or queue item.
- Every error state MUST give a clear next step when recovery is possible.

---

## Empty States

- Provide an empty state whenever a screen has no content because nothing has been created, uploaded, or matched yet.
- Each empty state MUST include a short heading, one sentence explaining the situation, and a relevant action when the user can proceed.
- An empty event list should offer event creation and the existing join flow when a join link is available.
- An empty upload queue should explain how to select photographs.
- An empty My Photos gallery should explain that no matches are available and offer selfie registration when no selfie is registered, or refresh/retry when matching failed.
- Distinguish a valid empty result from a loading or error state. Never show an empty state as a success shaped fallback after a failed request.
- Use no decorative stock photos or fabricated event data in empty states.

---

## Tailwind v4 Note

- Use Tailwind CSS v4 with CSS first configuration. The shared `@theme` definitions in `src/globals.css` MUST match [ui-tokens.md](./ui-tokens.md).
- Use semantic utilities such as `bg-background`, `bg-surface`, `text-text-primary`, `border-border`, and `rounded-lg`.
- Use Tailwind's existing spacing and breakpoint scales. If a new shared token is needed, add it to `ui-tokens.md` and `src/globals.css` before consuming it.
- Use conditional class composition only for real state changes, such as active navigation, disabled controls, or validation errors.
- Do not introduce a second styling framework, CSS-in-JS library, global stylesheet with duplicate tokens, or arbitrary color/spacing values.
- Keep component specific CSS minimal and use it only when utilities cannot express the behavior clearly.

---

## Do Nots

- Do not invent new colors, font families, radii, shadows, spacing scales, or breakpoints in feature code.
- Do not use color alone to communicate success, warning, error, selection, or current navigation.
- Do not hide keyboard focus or provide controls with targets smaller than 44 by 44 pixels.
- Do not display fake photos, fake upload progress, or success states after failed requests.
- Do not make private images public or reveal private object paths to simplify a layout.
- Do not request camera permission before consent or persist selfie frames.
- Do not use placeholder text in place of labels or make an essential action accessible only through hover.
- Do not add decorative animation, gradients, or hover effects that reduce clarity or imply an action that does not exist.
- Do not override these rules for a single page without updating this document when the change is intended to become a shared pattern.
