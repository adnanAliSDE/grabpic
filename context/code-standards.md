# Code Standards

These standards govern implementation of the GrabPic MVP for developers and AI coding agents. Follow them alongside [project-overview.md](./project-overview.md), [architecture.md](./architecture.md), and [build-plan.md](./build-plan.md). The overview defines product scope, the architecture defines system design, and the build plan defines implementation order; this document defines how code must be written within those boundaries.

---

## Engineering Mindset

- Developers and AI agents MUST read the relevant product, architecture, and build-plan requirements before changing code.
- Before using or adding a third-party library, read its section in `context/library-docs.md`, check the installed version and official documentation, and verify any relevant skills or MCP integrations.
- Implement only the current MVP scope and the smallest complete vertical slice that satisfies its acceptance criteria.
- Inspect the current repository and reuse its established patterns before introducing a new pattern or dependency.
- Preserve the architecture's dependency direction and security invariants. A client-side workaround MUST NOT replace a required database or Storage authorization check.
- Do not silently decide unresolved product, model, privacy, security, or architecture questions. Resolve them with the project owner before implementing dependent work.
- Keep each change reviewable. Do not rewrite unrelated code, add speculative abstractions, or create empty modules for hypothetical features.
- Add or update focused tests for changed behavior, especially validation, authorization, retries, state transitions, and error paths.
- Run the repository's available formatter, linter, type check, tests, and production build that cover the change. Fix failures rather than suppressing diagnostics or weakening tests.
- Keep documentation, migrations, generated database types, and implementation consistent. Report unresolved blockers and known limitations accurately.

---

## Approved Technology and Dependencies

Use the technologies already selected for the MVP. A dependency not listed as selected below MUST NOT be added without an implementation need and approval of any unresolved choice.

| Area | Selected approach | Rule |
|---|---|---|
| Application | Vite, React, strict TypeScript | The application MUST remain a browser-based PWA. |
| Authentication, database, storage | Supabase Auth, `@supabase/supabase-js`, PostgreSQL, Supabase Storage | Supabase is the only application backend for the MVP. |
| Similarity search | PostgreSQL with pgvector | Keep matching in PostgreSQL; do not add another vector database or vector index. |
| Face processing | `@vladmandic/face-api` in the browser | Pin and verify the exact package and model assets before use. |
| Local upload queue | Browser IndexedDB | Encapsulate it behind the queue repository; do not add a queue server. |
| Image processing | Browser Canvas APIs and browser image capabilities | Preserve original bytes and process a separate copy. |
| Tests | Vitest | Use the configured project test environment and fixtures. |
| Database changes | Ordered Supabase SQL migrations | Migrations are authoritative; undocumented dashboard-only schema changes are prohibited. |
| PWA | Web App Manifest and a Vite-compatible service worker | Cache shell/static assets only, never private content. |
| Styling | Tailwind CSS v4 with `@theme` tokens from `context/ui-tokens.md`, UI rules from `context/ui-rules.md`, and implemented patterns in `context/ui-registry.md` | Check and reuse registered patterns before building; update the registry after implementation changes. |
| Router, QR library, service-worker package, hosting | **Unresolved** | Select and document each before its dependent feature; do not silently add a package. |

- Keep dependencies minimal. Before adding one, verify that existing platform APIs and selected packages cannot meet the requirement.
- Pin dependency versions through the package manager's lockfile when the application is bootstrapped.
- Do not add analytics, server-side inference, a Python service, an Edge Function for inference, video processing, ZIP generation, or an out-of-scope feature to the MVP.

---

## File Naming and Project Organization

Use the architecture's feature-oriented structure and add files incrementally. Do not create empty folders or layers ahead of a feature that needs them.

| Location | Responsibility |
|---|---|
| `src/app/` | Application root, route configuration, and shared providers. |
| `src/routes/` | Route parameters and page composition; no direct persistence or image-processing implementation. |
| `src/components/` | Reusable presentation and interaction; no raw Supabase queries or direct IndexedDB access. |
| `src/features/` | Feature-specific state, hooks, and coordination close to the feature. |
| `src/services/` | Use cases and coordination across repositories and browser capabilities. |
| `src/repositories/` | Supabase database operations and IndexedDB persistence boundaries. |
| `src/lib/` | Third-party client initialization and face-model configuration. |
| `src/db/indexeddb/` | IndexedDB schema, upgrade logic, transactions, and low-level persistence. |
| `src/utils/` | Small, reusable, side-effect-light helpers; do not import React or Supabase here. |
| `src/types/` | Shared application and infrastructure types. |
| `supabase/migrations/` | Ordered schema, RPC, index, trigger, grant, and policy changes. |
| `tests/` | Automated tests and non-production fixtures. |

- Use `PascalCase.tsx` for React components and route pages, `kebab-case.ts` for non-component modules, and `kebab-case.test.ts` (or the configured Vitest equivalent) for tests.
- Name types and interfaces in `PascalCase`; name functions and variables in `camelCase`; use `SCREAMING_SNAKE_CASE` only for true module-level constants.
- Keep a module focused on one feature or responsibility. Split it when there is a concrete readability or reuse benefit, not to manufacture layers.
- Prefer named exports for reusable modules. Use a default export only when required by the selected framework or an established repository convention.
- Keep database-generated types separate from domain types. Do not use database row shapes as UI state models when the application needs a narrower or safer representation.
- Never edit generated output by hand; regenerate it from the migrated schema or update the checked-in generated type file using the established project workflow.

---

## TypeScript and React

- TypeScript MUST remain strict. Preserve type safety at module boundaries and handle nullable or optional values explicitly.
- Do not use `any`, unsafe type assertions, non-null assertions, or type suppression to bypass an unclear contract. Narrow values with guards or correct the underlying type.
- Components MUST stay presentational: render props/state and emit user actions. They MUST NOT issue Supabase queries, access IndexedDB, or implement the face-processing pipeline.
- Route components MUST handle route parameters and compose feature UI. Put asynchronous use cases in services or feature hooks.
- Services MUST NOT import React components. Repositories MUST NOT contain UI behavior.
- Keep React state local to the feature that owns it unless another feature genuinely needs it. Do not introduce global state infrastructure without a demonstrated requirement.
- Give each network-backed screen explicit loading, empty, success, recoverable-error, and permission-denied states; include offline states where relevant.
- Do not display fake progress. Report numeric progress only when the underlying API provides measurable progress; otherwise show an indeterminate state.
- Clean up subscriptions, event listeners, camera tracks, object URLs, `ImageBitmap` instances, and other browser resources at the lifecycle boundary that owns them.
- Do not assume a router or styling library. Follow the selected, documented implementation once those decisions are made.

---

## Application Boundaries and Data Access

Follow this dependency direction:

```text
Routes
  -> Components / feature hooks
  -> Services
  -> Repositories
  -> Supabase / IndexedDB
```

- UI components and route pages MUST NOT issue raw Supabase queries.
- UI components MUST NOT access IndexedDB directly.
- Services MUST coordinate use cases; repositories MUST encapsulate persistence.
- Browser APIs such as Web Crypto, Canvas, MediaDevices, and online/offline events MUST be accessed through a focused service or utility rather than scattered through presentation components.
- Initialize exactly one browser Supabase client in `src/lib/supabase-client.ts`. Do not create a client per component.
- Use only the browser publishable/anon key in client code. A service-role key MUST NEVER use a `VITE_` prefix, enter the browser bundle, or be exposed to a user.
- Model and face-inference setup MUST live behind `src/lib/face-model.ts` and a dedicated face service; route components MUST NOT load model assets or call inference APIs directly.
- Keep Supabase operations behind repository/service boundaries and return minimal typed domain results to the UI.

Example: a service delegates persistence to a repository rather than querying from a component.

```ts
export class EventService {
  constructor(private readonly events: EventRepository) {}

  createEvent(name: string, accessMode: EventAccessMode) {
    const normalizedName = validateEventName(name);
    return this.events.create(normalizedName, accessMode);
  }
}
```

```tsx
// Correct: UI calls the feature boundary; persistence remains elsewhere.
function CreateEventForm({ onCreate }: { onCreate: (name: string) => Promise<void> }) {
  // Render inputs and call onCreate from the submit handler.
  return <form>{/* presentational controls */}</form>;
}
```

```tsx
// Incorrect: components must not own persistence.
function EventPage() {
  // Do not call supabase.from(...), supabase.rpc(...), or IndexedDB here.
  return null;
}
```

---

## Supabase, APIs, and Database Changes

GrabPic is a Vite browser application, not a Next.js server-rendered application. It has no Next.js Server Actions or independent application API server. Use typed services and repositories to call Supabase Auth, Storage, table operations, and narrowly scoped PostgreSQL RPCs.

- Use Supabase Auth email magic-link and password APIs for sign-in. Derive identity from the authenticated Supabase context; never accept a browser-supplied user ID, email, host flag, or membership claim as proof of identity.
- Implement controlled multi-row or privileged operations as narrowly scoped PostgreSQL functions when required for atomicity or trusted identity. Validate every function input and derive identity using `auth.uid()` and trusted auth claims.
- Use `SECURITY DEFINER` only when necessary. Set a safe `search_path`, validate inputs, avoid dynamic SQL, and grant execution only to the intended roles.
- Every application table MUST have RLS enabled, and grants MUST be no broader than required. RLS does not replace correct PostgreSQL grants.
- Storage policies MUST independently enforce access. Hiding an object path or button in the UI is not authorization.
- Keep the `event-photos` bucket private. Never create public URLs or make the bucket public to work around an authorization failure.
- Commit every schema, RPC, index, trigger, grant, and policy change as an ordered migration. Test migrations against a fresh database/project where the available setup permits it.
- Keep generated TypeScript database types synchronized with migrations.
- Use UUID primary keys and `timestamptz` creation timestamps as defined by the architecture. Use foreign keys, explicit delete behavior, check constraints, and B-tree indexes for relational filters.
- Preserve the required uniqueness and relationship rules, including `(event_id, email)` for allowlists, `(event_id, user_id)` for membership, and `(event_id, sha256)` for photos. A photo with no face rows is valid; deleting a photo cascades to its face rows.
- Never assume a PostgreSQL cascade removes Supabase Storage objects. Event deletion MUST include a deliberate, retryable Storage cleanup path.
- Ordinary member reads MUST NOT expose `members.selfie_embedding` or `faces.embedding`. The browser MUST NOT download all event face vectors or compute matching locally.
- Similarity searches MUST be executed in PostgreSQL, scoped to the requested event and authenticated member, use only compatible model versions, group results by photo, and return metadata only.
- Use Euclidean distance (`<->`) and the provisional threshold `0.5` only as documented by the architecture. Keep the threshold in one database configuration location and validate it with representative images; it is not an accuracy guarantee.
- Do not create HNSW or IVFFlat indexes for the MVP.
- Treat Storage and PostgreSQL operations as non-transactional across systems. Use stable photo IDs, deterministic generated object paths, idempotent persistence, and retryable partial-failure handling.

Illustrative repository call:

```ts
const { data, error } = await supabase.rpc("join_event", {
  p_join_code: joinCode,
});

if (error) {
  throw mapSupabaseError(error);
}

return parseJoinResult(data);
```

The RPC MUST validate the trusted session and event access in the database; the client MUST NOT pass a user ID or email to assert identity.

---

## Validation and Domain Rules

- Validate all untrusted inputs at the boundary where they enter the application and again in the database for security-sensitive operations.
- Normalize allowlist emails by trimming whitespace and lowercasing before storage and comparison. Do not reveal allowlist membership before the authenticated join attempt.
- Validate image MIME type, file signature where practical, size, and decodability. MIME metadata alone is not proof of file content.
- The maximum original upload size MUST be a single documented configuration value chosen before upload implementation; do not invent or scatter a limit.
- Calculate SHA-256 from the original file bytes before resizing or recompression. Store lowercase hexadecimal and use the database unique constraint as the authoritative duplicate guard.
- Process a separate orientation-aware image copy with preserved aspect ratio and no upscaling; its maximum long edge is 2048 pixels. Preserve the original bytes for upload and download.
- Thumbnail dimensions/format and minimum usable face-size/quality cutoff MUST be explicitly selected and documented before their respective implementations.
- Validate every face descriptor's exact confirmed dimension and finite numeric values before persistence. Do not pad, truncate, or fabricate vectors.
- The architecture initially specifies 128 dimensions, but the model output MUST be verified before schema creation. If the selected model differs, resolve and update the database dimension and all related contracts before data exists.
- Store a stable model identifier/version with every face descriptor and selfie descriptor. Never compare incompatible models or preprocessing pipelines.
- A zero-face photo is a valid upload and MUST persist with no face rows. Distinguish a valid zero-face result from model/inference failure.
- Request explicit consent before camera permission or selfie inference. The selfie image MUST remain in browser memory and MUST NOT be uploaded or persisted; persist only the approved descriptor and server-generated consent timestamp.
- Validate state transitions for the upload queue and photo lifecycle. Do not invent lifecycle values; settle them in the migration before implementing reservation and completion.

---

## Error Handling and Logging

- Use explicit, typed application errors for validation, authentication, authorization, network, and unexpected failures, consistent with the application error convention established during foundation work.
- Translate known backend error codes into stable application errors at the repository/service boundary. UI code MUST display useful user-facing messages without exposing SQL, policy details, stack traces, or credentials.
- Do not swallow errors, silently fall back to success, or return invalid-input defaults. Preserve useful diagnostic context and show a recoverable state or a clear failure.
- Handle each selected file independently. One invalid image, decode error, or inference failure MUST NOT abort valid work in the rest of the batch.
- Retry transient network/server failures with bounded exponential backoff. Do not automatically retry permanent validation, authorization, or incompatible-model failures.
- Keep queue items and original blobs until upload completion is confirmed or the user explicitly removes them. Handle IndexedDB quota failures explicitly and do not promise permanent browser storage.
- Recheck authentication and event membership before resuming queued uploads. Never upload an item under a different user from its recorded uploader.
- Stop camera tracks and release temporary processing resources after success, error, capture, or route exit.
- Logs MUST NOT contain face embeddings, selfie image data, magic-link tokens, service credentials, signed URLs, or unnecessary personal data. Do not add third-party analytics in the MVP.
- Analytics event names listed in the build plan are future instrumentation only. They MUST NOT introduce an analytics dependency or block core behavior; never include image content, allowlist emails, selfie data, or embeddings in event payloads.

---

## Security and Privacy

- Treat the database and Storage authorization policy as the security boundary; client checks improve UX but MUST NOT grant access.
- Protect event creation, joining, uploads, selfie registration/deletion, matching, gallery access, and downloads with authenticated identity and server-side authorization.
- A join code is a high-entropy access token for requesting membership, not a photo-access grant. Never use an event UUID as a join token.
- Validate host-only actions (event settings, allowlist management, and deletion) in database policy/function logic.
- Only a member may register, replace, or delete their own selfie descriptor. Registration MUST NOT return the stored vector.
- Matching MUST use the authenticated member's stored descriptor, not a caller-provided vector or user ID. Return no vectors or other members' biometric data.
- Restrict photo reads to the host, uploader, or a member authorized by the agreed matched-photo rule. Obtain short-lived signed URLs only after authorization; the exact policy and expiry remain implementation decisions to resolve before the dependent feature.
- Do not persist signed URLs, auth tokens, or selfie frames in IndexedDB, localStorage, sessionStorage, or Cache Storage.
- The service worker MUST cache only the app shell and versioned static assets. It MUST NOT cache authenticated API responses, private Storage content, signed URLs, selfie images, or embeddings.
- Use test fixtures and controlled test accounts. Tests MUST NOT depend on production user data or real biometric material.

---

## Constants, Environment, and Event Names

Keep shared values in one authoritative place. Do not duplicate literal values across components, services, repositories, and migrations.

| Name | Location/owner | Rule |
|---|---|---|
| `VITE_SUPABASE_URL` | `.env.example` and Vite configuration | Public project URL; required for client initialization. |
| `VITE_SUPABASE_ANON_KEY` | `.env.example` and Vite configuration | Browser publishable/anon key; RLS MUST protect access. |
| Service-role key | Server-side secret management only, if ever introduced | Not part of the MVP browser app; MUST NOT use a `VITE_` prefix or enter the bundle. |
| `2048` processing-image maximum long edge | Shared image-processing configuration | Keep one source of truth; do not upscale. |
| `0.5` initial matching threshold | Database configuration | Provisional/model-specific; validate before the demo. |
| Descriptor dimension and model version | Model configuration plus migration contract | Verify exact model output before schema creation; keep all layers compatible. |
| Image size limit, thumbnail dimensions/format, face-quality cutoff, signed-URL expiry | Project configuration/documentation | Explicitly unresolved; choose and document before dependent implementation. |
| Future analytics events | Build plan; no provider in the MVP | `auth_magic_link_requested`, `auth_signed_in`, `auth_signed_out`, `auth_error`, `event_created`, `event_join_succeeded`, `event_join_rejected`, `photo_queued`, `photo_processing_started`, `photo_upload_started`, `photo_upload_completed`, `photo_upload_failed`, `photo_duplicate_detected`, `selfie_consent_accepted`, `selfie_registered`, `selfie_replaced`, `selfie_data_deleted`, `matched_gallery_opened`, `photo_preview_opened`, `photo_download_started`, `photo_download_completed`, `bulk_download_started`. These are names only; do not add analytics instrumentation or sensitive payloads in the MVP. |

- `.env.example` MUST contain empty placeholders only. Never commit `.env` values, credentials, or real project secrets.
- Read only the public Supabase configuration from Vite environment variables. Do not log environment values or show them in the UI.
- Define analytics event names centrally if instrumentation is ever approved. The current MVP has no analytics provider; event names in the build plan are suggestions only.

---

## Testing and Definition of Done

- Use Vitest for unit and frontend logic tests. Keep test code independent of production data.
- Add focused tests for behavior changed or introduced. Prefer testing public behavior and boundary conditions over implementation details.
- Test validation and error paths alongside success paths, including zero/one/multiple faces, invalid dimensions/non-finite vectors, duplicate conflicts, retry after partial upload, quota errors, and incompatible model versions when relevant.
- Test database policies and RPCs for anonymous, non-member, member, uploader, and host access as applicable. Include denied-access tests; a UI-only test is not a substitute.
- Verify event scoping, RLS, Storage authorization, private object access, and the fact that vectors are not returned to ordinary clients.
- Verify queue persistence, account attribution, idempotent upload retries, and online/startup recovery without relying exclusively on Background Sync.
- Run the smallest relevant test/lint/type-check/build commands available in the repository. Do not claim a command passed if it was not run.
- A feature is done only when its acceptance criteria, relevant tests, type checking, linting, and production build pass; documentation and progress tracking reflect reality; and no unresolved blocker is hidden by mock data or client-only checks.

---

## Unresolved Decisions and Scope Protection

The following choices MUST be resolved before implementing their dependent features. Record each decision in the architecture or build plan so future sessions use the same choice.

| Decision | Required before |
|---|---|
| Router package | Route/UI implementation |
| QR-code package | Event sharing |
| Face model package/assets/version, license, hosting, preprocessing, and actual descriptor dimension | Schema/model integration |
| Maximum original file size | File selection and validation |
| Thumbnail dimensions and output format | Image derivative generation |
| Minimum usable face-size/quality rule | Face descriptor generation |
| Photo lifecycle fields/states and reservation/persistence transaction boundaries | Photo upload implementation |
| Matched-guest Storage authorization policy and signed-URL lifetime | Photo reads and downloads |
| Consent wording | Selfie release |
| Static hosting provider and deployed auth callback origins | Authentication deployment and PWA validation |

- When a decision blocks work, explain the blocker and ask the project owner; do not substitute a guess, silently change a security boundary, or implement a success-shaped placeholder.
- Stay within the MVP. Native apps, video, server-side inference, vector indexes, perceptual duplicate detection, ZIP generation, advanced liveness, billing, automatic expiry, third-party analytics, and large-scale infrastructure are out of scope unless the project owner explicitly changes scope.
