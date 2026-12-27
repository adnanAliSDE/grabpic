# Library Docs

This is GrabPic's project specific guide to selected third party libraries and their integration boundaries. It records intended usage, not proof that a package is installed or a feature is implemented. Update each section when the package version, configuration, or integration changes.

The architecture selects Vite, React, strict TypeScript, Tailwind CSS v4, `@supabase/supabase-js`, `@vladmandic/face-api`, and Vitest. The repository currently has no `package.json`, lockfile, or application source, so package versions and runtime integrations are not verified. Do not treat examples marked as target patterns as existing code.

---

## Before Using Any Library

Before adding or calling a library, developers and AI coding agents MUST:

1. Read the project root `AGENTS.md` and the nearest relevant nested `AGENTS.md` for installed skill references. No project `AGENTS.md` was found when this document was prepared. If that remains true, check available project skills directly.
2. Check whether a relevant skill is available and whether a relevant MCP server is configured in the project or current VS Code environment. No repository MCP configuration file was found when this document was prepared. Do not assume that a library MCP is available.
3. Read the relevant section in this document and follow the project's integration boundaries.
4. Check `package.json` and the lockfile for the installed version. Consult official documentation for that exact version when an API, configuration, return type, or behavior is not established here.
5. Prefer the project documents and the actual implementation over generic examples. Do not add a package, choose an unresolved provider, or copy version specific APIs without verifying the decision.
6. After selecting or changing a dependency, pin it using the project package manager, verify the integration, and update this document with the actual version, paths, types, and behavior.

### Source of truth

| Priority | Source | Use |
|---|---|---|
| 1 | User approved decisions and project `AGENTS.md` instructions | Scope, local skills, and nonnegotiable project requirements. |
| 2 | `context/project-overview.md`, `context/architecture.md`, `context/build-plan.md`, `context/code-standards.md`, `context/ui-tokens.md`, and `context/ui-rules.md` | Product scope, system boundaries, selected stack, and project conventions. |
| 3 | `package.json`, lockfile, and implemented source | Actual installed version and behavior currently in the repository. |
| 4 | Official documentation for the installed version | Verified library APIs and configuration details not specified by the project. |
| 5 | Other articles or examples | Use only when official sources do not answer the question; verify against the installed version. |

MCP output can help locate or explain documentation, but it does not override project decisions or official versioned documentation.

### Current repository checks

- No project root `AGENTS.md`, `package.json`, lockfile, or app source was found during preparation.
- The project test skill is available at `.agents/skills/test/SKILL.md`; use it for test authoring workflow when applicable.
- No repository MCP configuration was found. Check the current VS Code MCP list again before using a library specific server.
- These are point in time observations. Recheck before implementation.

---

## React and React DOM

**Check first:** Check the applicable `AGENTS.md` skills, current VS Code MCP configuration, and the [official React documentation](https://react.dev/learn) and [createRoot reference](https://react.dev/reference/react-dom/client/createRoot). No React specific project skill or repository MCP configuration was found.

### Initialization / Setup

The architecture places the browser entry point at `src/main.tsx` and the app root at `src/app/App.tsx`. The following is a target entry pattern, not implemented source:

```tsx
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import "./globals.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Missing application root element");
}

createRoot(rootElement).render(<App />);
```

### Client vs Server / Execution Context

- React renders the client side Vite PWA in the browser.
- GrabPic does not use Next.js Server Components, Server Actions, or a separate React server runtime.
- Supabase and browser API work MUST be delegated to feature hooks, services, and repositories, not embedded in presentation components.

### Important Operations

| Operation | Project use |
|---|---|
| `createRoot` and `root.render` | Mount the app once from `src/main.tsx`. |
| Components and props | Compose route pages and present data passed from feature boundaries. |
| State and effects | Keep state near its owning feature. Clean up subscriptions, event listeners, camera tracks, and object URLs in the lifecycle that created them. |

### Response Shapes / Type Definitions

`createRoot` returns a React root with `render` and `unmount` operations. React does not define GrabPic's domain response types. Use the project's domain types and do not pass database rows containing private fields into components.

### Project Integration Patterns

- Routes compose pages and route parameters.
- Components are presentational and MUST NOT call `supabase.from`, `supabase.rpc`, or IndexedDB directly.
- Services MUST NOT import React components.
- Use feature hooks for feature specific state and coordination, following the actual implementation once created.

### Rules and Constraints

- Use strict TypeScript and typed component props.
- Follow `context/ui-rules.md`, `context/ui-tokens.md`, and `context/ui-registry.md` for visual implementation.
- Do not add another state framework unless a demonstrated requirement and project decision support it.
- Do not create additional React roots for parts of this fully React application.

### Error Handling and Lifecycle Management

Show loading, empty, success, authorization, offline, and error states appropriate to each screen. Clean up effects and browser resources. Do not suppress errors or show success shaped fallback content.

---

## Vite

**Check first:** Check the applicable `AGENTS.md` skills, current VS Code MCP configuration, and [Vite environment and mode documentation](https://vite.dev/guide/env-and-mode). No Vite specific project skill or repository MCP configuration was found.

### Initialization / Setup

The selected build tool is Vite. Its exact version and configuration are not yet present. The project configuration is expected at `vite.config.ts`; choose any React integration plugin only when bootstrapping and document the actual selection.

GrabPic's only approved browser environment variables are:

| Variable | Purpose | Exposure |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL. | Included in the browser bundle. |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable/anon key used with RLS. | Included in the browser bundle; it is not a service secret. |

The client reads them through Vite's `import.meta.env`:

```ts
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
```

Both values MUST be checked before initializing the Supabase client. `.env.example` contains empty placeholders; real credentials MUST NOT be committed or logged.

### Client vs Server / Execution Context

- Vite builds and serves the browser application. GrabPic does not configure a server side application runtime.
- Variables with the `VITE_` prefix are exposed to client code. NEVER put service role keys, private credentials, or server secrets in them.
- Do not rely on server only `process.env` behavior in browser modules.

### Important Operations

Use Vite for development, build, and the configured static application output. Keep environment reads in the Supabase client configuration boundary, not in every component.

### Response Shapes / Type Definitions

Vite environment values are strings and may be absent. Handle missing values before client initialization. This document does not prescribe additional `ImportMetaEnv` declarations because no `tsconfig.json` or Vite type setup exists yet.

### Project Integration Patterns

The target environment access boundary is `src/lib/supabase-client.ts`. Vite variables are read there and passed to the single browser Supabase client.

### Rules and Constraints

- Keep the app compatible with Vite's browser build and static hosting requirement.
- Use only the two approved public variables above unless a documented decision adds another.
- Do not assume a hosting provider or callback origin; both remain project decisions.

### Error Handling and Lifecycle Management

Fail fast with a developer readable configuration error when a required public value is missing. Do not display configuration values in the UI or logs. Follow Vite documentation for the installed version when changing env typing or build configuration.

---

## TypeScript

**Check first:** Check applicable `AGENTS.md` skills and current VS Code MCP configuration, then use the [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro) and installed compiler documentation. The architecture requires strict TypeScript. No TypeScript specific project skill is referenced by a project `AGENTS.md`, because none was found.

### Initialization / Setup

The project will configure strict TypeScript in `tsconfig.json` during bootstrap. The file and compiler version are not present yet. Do not invent compiler flags here; verify the selected Vite and TypeScript setup when those files are created.

### Client vs Server / Execution Context

TypeScript checks application code at build and editor time. It does not validate network responses or user input at runtime.

### Important Operations

- Keep `src/types/domain.ts` for domain types and `src/types/database.ts` for generated database types, following the architecture.
- Generate or maintain database types from committed migrations.
- Narrow untrusted values with validation at runtime before treating them as domain values.

### Response Shapes / Type Definitions

Database row types are not UI models. Use narrow domain result types for services and component props. Supabase RPC types MUST be generated or maintained from the actual schema and function signatures; those signatures are not all implemented yet.

### Project Integration Patterns

- Keep strict type checking enabled.
- Use the repository's existing naming and export conventions from `context/code-standards.md`.
- Do not add unsafe casts to work around missing generated types. Resolve the schema or type source instead.

### Rules and Constraints

TypeScript is a compile time tool, not a substitute for RLS, database validation, runtime validation, or authorization. Do not treat a client type as a security boundary.

### Error Handling and Lifecycle Management

Represent expected failure cases in typed service results or the project's application error convention. Validate external data at its boundary; a successful compile does not prove a response is valid.

---

## `@supabase/supabase-js`

**Check first:** Check applicable `AGENTS.md` skills, current VS Code MCP configuration, and the [official Supabase JavaScript initialization](https://supabase.com/docs/reference/javascript/initializing), [Auth OTP](https://supabase.com/docs/reference/javascript/auth-signinwithotp), [RPC](https://supabase.com/docs/reference/javascript/rpc), and [Storage upload guide](https://supabase.com/docs/guides/storage/uploads/standard-uploads) for the installed SDK version. No Supabase specific project skill or repository MCP configuration was found.

### Initialization / Setup

Use exactly one browser client in `src/lib/supabase-client.ts`. This initialization pattern is specified by the architecture; the SDK is not yet installed:

```ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment configuration");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

Add a generated `Database` generic only after `src/types/database.ts` is generated from the migrated schema and the installed SDK supports the chosen typing pattern.

### Client vs Server / Execution Context

- The client runs in the browser and uses only the publishable/anon key.
- RLS and Storage policies are mandatory; the public key is not an authorization mechanism.
- A service role key MUST NEVER use a `VITE_` prefix or enter the bundle.
- Do not copy Next.js server client setup into this Vite application.

### Important Operations

| Operation | Project contract |
|---|---|
| `auth.signInWithOtp` | Request email magic link with `email` and `options.emailRedirectTo`. |
| `rpc` | Call narrowly scoped database functions such as `create_event`, `join_event`, `reserve_photo`, `register_selfie`, `delete_my_face_data`, and `get_my_photos`. Function names and arguments MUST match committed migrations. |
| `storage.from("event-photos").upload` | Upload original and thumbnail blobs to generated deterministic paths in the private bucket. Retry/upsert options are to be resolved with the photo lifecycle implementation. |
| Authorized signed URL request | Request a short lived URL only after the application's authorization flow permits access. Never create public URLs. |

Example magic link call:

```ts
const { error } = await supabase.auth.signInWithOtp({
  email,
  options: { emailRedirectTo },
});

if (error) {
  throw mapSupabaseError(error); // Project adapter, not an SDK method.
}
```

Example RPC invocation:

```ts
const { data, error } = await supabase.rpc("join_event", {
  p_join_code: joinCode,
});

if (error) {
  throw mapSupabaseError(error); // Map at the repository boundary.
}
```

`mapSupabaseError` is a project adapter to implement at the repository boundary; it is not part of the SDK.

### Response Shapes / Type Definitions

SDK calls expose `data` and `error`; exact data types depend on the generated database types and installed SDK version. The planned RPC outputs are:

| RPC | Documented result fields |
|---|---|
| `create_event` | `event_id`, `name`, `join_code`, `access_mode`, `created_at` |
| `join_event` | `event_id`, `event_name`, `access_mode`, `membership_status` |
| `reserve_photo` | `photo_id`, `original_path`, `thumbnail_path`, `upload_status` |
| `register_selfie` | `success`, `registered_at`; NEVER an embedding |
| `get_my_photos` | `photo_id`, `thumbnail_path`, `original_path`, optional `best_distance` |

These are build-plan contracts, not verified generated types. Do not assume `data` is a particular object or array until the migration and generated types define it.

### Project Integration Patterns

- Components call a service or feature hook. Repositories own Supabase access.
- Use RPCs for trusted identity, atomic operations, or sensitive biometric operations.
- Store face vectors only in database structures hidden from ordinary client reads. Do not select `faces.embedding` or another member's `selfie_embedding`.
- Upload to `events/{event_id}/photos/{photo_id}/original` and `events/{event_id}/photos/{photo_id}/thumbnail` in the private `event-photos` bucket. Never use user filenames as object paths.
- Use `context/architecture.md` and migrations as the authority for access policies and function contracts.

### Rules and Constraints

- Check `error` for every network operation and translate known failures to stable application errors.
- Do not trust client supplied identity, email, host status, event membership, or face vectors as authorization.
- Do not make the bucket public or expose vectors to work around a failed policy.
- Do not persist signed URLs in local storage or queue records.
- Never send the selfie image to Storage.

### Error Handling and Lifecycle Management

Map SDK failures to validation, authentication, authorization, network, or unexpected application errors at the repository/service boundary. Preserve queue data and retry transient failures idempotently. Recheck authentication and membership before queued uploads. Clean up auth subscriptions when their owning provider is disposed.

---

## `@vladmandic/face-api`

**Check first:** Check applicable `AGENTS.md` skills, current VS Code MCP configuration, the [official project README](https://github.com/vladmandic/face-api), and the exact model asset documentation and license. No face library specific project skill or repository MCP configuration was found.

### Initialization / Setup

The architecture selects this package for browser inference, but the exact package version, model assets, model identifier, model license, hosting location, and descriptor dimension have not been finalized. Do not write package initialization or model loading calls until those decisions are verified against the pinned version and assets.

### Client vs Server / Execution Context

Face detection and embedding generation MUST run in the browser. Server side inference, Python services, and inference Edge Functions are out of scope.

### Important Operations

The project service boundary is documented as:

```ts
export type FaceDescriptor = {
  values: number[];
  modelVersion: string;
};

export interface FaceService {
  loadModels(): Promise<void>;
  detectDescriptors(image: Blob): Promise<FaceDescriptor[]>;
  detectSingleDescriptor(image: Blob): Promise<FaceDescriptor>;
}
```

This is GrabPic's conceptual service contract, not an export from `@vladmandic/face-api`. Implement its internals only after the model API and preprocessing have been verified.

### Response Shapes / Type Definitions

The project descriptor uses `number[]` and `modelVersion`. The initial architecture expects 128 values, but the actual model output MUST be verified before schema creation. Validate dimension and finite values before persistence. Do not infer the library's detection result types from this domain contract.

### Project Integration Patterns

- Keep loading and model configuration in `src/lib/face-model.ts`; expose inference through a dedicated face service.
- Use the same model, preprocessing, detection, and alignment for uploaded photo copies and guest selfie frames.
- Load model assets once and reuse them. Store model version with each persisted descriptor.
- Run uploaded photo inference on the resized processing copy, never the original or thumbnail.
- Keep selfie frames in memory only. Persist only the descriptor and server generated consent timestamp.

### Rules and Constraints

- Pin the package and model asset versions and verify license and hosting terms before implementation.
- Do not silently substitute model weights or compare descriptors from incompatible versions.
- Reject wrong dimension or non finite vectors. Never pad, truncate, or fabricate a descriptor.
- A valid zero face result is an empty descriptor list, not an inference error.

### Error Handling and Lifecycle Management

Report model loading and inference failures separately from no face detected. Allow retry without cancelling other photo queue items. Release image resources after processing. Stop camera tracks after selfie capture, failure, or route exit. There is no server inference fallback.

---

## Tailwind CSS v4

**Check first:** Check applicable `AGENTS.md` skills, current VS Code MCP configuration, and the official [theme variables](https://tailwindcss.com/docs/theme) and [directives](https://tailwindcss.com/docs/functions-and-directives) documentation. No Tailwind specific project skill or repository MCP configuration was found.

### Initialization / Setup

Tailwind CSS v4 is selected by the UI token guide but is not yet installed. The intended global stylesheet is `src/globals.css`:

```css
@import "tailwindcss";

/* The complete project @theme block is maintained in context/ui-tokens.md. */
```

Use `context/ui-tokens.md` as the token source and `context/ui-rules.md` as the visual implementation constraints.

### Client vs Server / Execution Context

Tailwind processes project styles at build time and emits CSS for the browser. It does not own application state or server behavior.

### Important Operations

Use semantic generated utilities such as `bg-background`, `bg-surface`, `text-text-primary`, `border-border`, `rounded-lg`, and `shadow-card`. Do not re-declare token values in components.

### Response Shapes / Type Definitions

There is no application response object or TypeScript type from Tailwind. Its `@theme` variables define the project utility vocabulary.

### Project Integration Patterns

The token source is `context/ui-tokens.md`; the eventual runtime stylesheet is `src/globals.css`. `context/ui-registry.md` records only classes actually present in implemented components. The registry is currently empty.

### Rules and Constraints

- Use the selected Tailwind CSS v4 CSS first setup; do not copy Tailwind v3 configuration instructions without a project decision.
- Use default spacing and breakpoint scales unless the token guide is deliberately updated.
- Do not introduce a second styling framework, arbitrary palette values, or duplicate global tokens.

### Error Handling and Lifecycle Management

Build and type checks should catch invalid integration/configuration after setup. If utilities are missing, verify the installed Tailwind version, stylesheet import, content detection, and official versioned docs; do not silently replace tokens with one off CSS.

---

## Vitest

**Check first:** Check the available project test skill at `.agents/skills/test/SKILL.md`, current VS Code MCP configuration, and the official [Vitest guide](https://vitest.dev/guide/) and [test writing guide](https://vitest.dev/guide/learn/writing-tests.html). No Vitest MCP configuration was found.

### Initialization / Setup

The architecture and build plan select Vitest. No package manifest, `vitest.config.ts`, test preferences, or test source exists yet. Configure it during repository bootstrap and use the test environment chosen for the actual browser dependent cases.

### Client vs Server / Execution Context

Vitest executes tests in its configured environment. Keep pure utility tests independent of browser globals; configure a browser like environment only for tests that need DOM behavior. The exact environment is not yet selected.

### Important Operations

Use `describe`, `it` or `test`, and `expect` from the installed Vitest version. Keep unit and integration tests in the planned `tests/unit/` and `tests/integration/` areas, with fixtures in `tests/fixtures/`.

### Response Shapes / Type Definitions

Vitest reports test pass/fail results. It does not type check TypeScript tests; run the project's separate TypeScript check as required by the build plan.

### Project Integration Patterns

Test hashing, image helpers, face validation, queue transitions, service behavior, and authorization contracts at their appropriate boundaries. Mock external calls at the repository or service boundary; do not depend on production data.

### Rules and Constraints

- Add focused tests for behavior changed or introduced.
- Include important denied authorization and retry paths, not only successful calls.
- Do not write tests that assert unimplemented scaffolding behaves like a finished feature.
- Follow `.agents/skills/test/SKILL.md` when that workflow is invoked.

### Error Handling and Lifecycle Management

Await asynchronous assertions and clean up timers, listeners, mocks, and browser resources created by tests. A passing test run is not a substitute for type checking, migration tests, or manual mobile validation.

---

## pgvector

**Check first:** Check applicable `AGENTS.md` skills, current VS Code MCP configuration, the [Supabase vector columns guide](https://supabase.com/docs/guides/ai/vector-columns), and the [pgvector project documentation](https://github.com/pgvector/pgvector). No pgvector specific project skill or repository MCP configuration was found.

### Initialization / Setup

Enable the PostgreSQL extension through an ordered Supabase migration. The supported extension schema and verified descriptor dimension must be settled in that migration. Do not treat pgvector as a browser npm package.

### Client vs Server / Execution Context

Store and compare vectors in PostgreSQL only. The browser calls authorized RPCs through Supabase; it MUST NOT fetch a vector collection or perform matching locally.

### Important Operations

- Use Euclidean distance with the `<->` operator.
- Scope the query by event and authenticated member, filter incompatible model versions, group by photo, and use the minimum face distance.
- Start with threshold `0.5` only as the provisional model specific value from the architecture. Validate against representative images.
- Do not add HNSW or IVFFlat indexes for the MVP.

### Response Shapes / Type Definitions

The matching RPC returns photo metadata (`photo_id`, thumbnail and original paths, and optionally `best_distance`). It MUST NOT return face vectors or another member's biometric data. The descriptor dimension remains subject to model verification before migrations are finalized.

### Project Integration Patterns

Call matching through the authorized `get_my_photos(p_event_id)` RPC. The function derives the member's descriptor and model version from trusted database state; do not pass a selfie vector or user ID from the browser.

### Rules and Constraints

Keep extension setup, vector columns, constraints, RPCs, and grants in migrations. Ordinary member reads MUST NOT expose `faces.embedding` or `members.selfie_embedding`. Do not add another vector database or index strategy.

### Error Handling and Lifecycle Management

Reject unauthenticated callers, nonmembers, missing selfie registrations, and incompatible model versions with stable application errors. Do not translate a missing or invalid vector into an empty successful result.

---

## Unselected Library Decisions

Do not install or document a concrete integration until the project owner selects it:

| Concern | Status |
|---|---|
| Router package | Unresolved; choose a maintained Vite compatible router before route implementation. |
| QR code package | Unresolved; choose a maintained browser compatible package before event sharing. |
| Service worker package or integration | Unresolved; choose a Vite compatible approach before PWA implementation. |

IndexedDB, Web Crypto, Canvas, MediaDevices, and service workers are browser platform APIs, not selected third party libraries. Follow the architecture and build plan before adding wrappers or packages around them.