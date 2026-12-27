Build Plan

## Core Principle

Build GrabPic as a sequence of small, vertical, independently testable features. Each feature MUST leave the repository in a working state and MUST integrate with the preceding features before the next dependency is started.

The implementation target is the MVP defined in `project-overview.md` and the technical boundaries defined in `architecture.md`. Those documents are authoritative for product scope and system design. This plan converts their requirements into an execution order; it MUST NOT silently expand scope or replace an architectural decision.

### Implementation Workflow

For every feature:

1. Read the relevant sections of `context/project-overview.md`, `context/architecture.md` and this Build Plan.
2. Inspect the existing repository before creating or changing files.
3. State the intended change, affected layers, dependencies and acceptance criteria.
4. Implement the smallest complete vertical slice.
5. Add or update tests for validation, state transitions, failure paths and authorization-sensitive behavior.
6. Run formatting, linting, TypeScript checks, tests and production build.
7. Fix failures. Do not suppress type errors or weaken tests to obtain a passing result.
8. Update the progress tracker and report changed files, commands run, results, known issues and the next feature.

### Global Implementation Rules

-   Use Vite, React and TypeScript. Supabase is the only application backend for the MVP.
-   Keep UI components presentational. Components MUST NOT issue raw Supabase queries or access IndexedDB directly.
-   Use services to orchestrate use cases and repositories to encapsulate persistence.
-   Commit every database change as an ordered Supabase SQL migration.
-   Use Supabase Auth, PostgreSQL with pgvector and a private Storage bucket.
-   Face detection and embedding generation MUST run in the browser. Do not add a Python service, inference worker or Edge Function for face inference.
-   Use one pinned face model and compatible preprocessing for both contributor photographs and guest selfies. Confirm the actual descriptor dimension before finalizing the vector column.
-   Generate photo embeddings from a resized processing copy. Upload and retain the original image for viewing and download; also upload a thumbnail.
-   Store the guest selfie embedding on the authenticated event membership. The selfie image MUST remain in browser memory and MUST NOT be uploaded.
-   Use IndexedDB for the upload queue. Queue processing MUST resume on app startup and the browser `online` event; do not rely only on Background Sync.
-   Similarity search MUST execute in PostgreSQL and MUST be scoped to the requested event and authenticated member.
-   The initial Euclidean-distance threshold `0.5` is provisional. It MUST be validated with representative images; it is not an accuracy guarantee.
-   All application tables MUST have RLS enabled. The Storage bucket MUST remain private. Never expose a service-role key in browser code.
-   Do not implement video, native apps, server-side inference, vector indexes, perceptual duplicate detection, ZIP generation, advanced liveness, billing or automatic expiry in the MVP.
-   Do not add third-party analytics in the MVP. Feature-specific analytics names below are instrumentation suggestions for a future provider; they MUST NOT introduce an analytics dependency or block core behavior.

### Dependency Order

``` text
Repository and tooling
        ↓
Application shell and authentication
        ↓
Database schema, access policies and event lifecycle
        ↓
Event sharing and membership
        ↓
Image processing and face model
        ↓
Upload queue and private photo persistence
        ↓
Selfie registration
        ↓
pgvector matching
        ↓
Gallery, preview and downloads
        ↓
Offline recovery, PWA and end-to-end validation
```

A feature is complete only when its UI (where applicable), service logic, persistence behavior, error states and tests are implemented. Mock data is permitted only in the explicitly identified UI scaffolding step; it MUST be removed before connecting the real feature.

---

## Phase 1 — Repository Foundation

### 01 Project Bootstrap

Create the Vite + React + TypeScript application and establish the repository baseline.

**UI:**
-   Render a minimal GrabPic application shell with a neutral loading/empty screen.
-   Do not build final visual design or feature screens in this task.
-   Confirm the application starts and renders on desktop and mobile viewport sizes.

**Logic:**
-   Initialize the project with strict TypeScript.
-   Add scripts for development, production build, linting, formatting and tests.
-   Add Vitest and the required testing environment.
-   Add `.env.example` with empty `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` placeholders.
-   Add `.gitignore` entries for environment files, build output, local Supabase state and temporary artifacts.
-   Do not commit credentials or generated face-model weights unless the model distribution terms and repository size have been reviewed.
-   Pin dependency versions through the package lockfile.

**Acceptance criteria:**
-   `npm run dev` starts the application.
-   `npm run build`, type checking and the test command complete successfully.
-   No secret or real Supabase credential is committed.

**Dependencies:** None.

### 02 Application Structure and Route Skeleton

Create the feature-oriented structure and route boundaries defined in `architecture.md`.

**UI:**
-   Add route placeholders for `/`, `/auth`, `/events/new`, `/events/:eventId`, `/join/:joinCode`, `/events/:eventId/upload`, `/events/:eventId/selfie` and `/events/:eventId/my-photos`.
-   Each placeholder MUST show a clear page title and a temporary “not implemented” state.
-   Add a shared responsive layout and navigation shell.
-   Use mock data only for layout verification. Do not make mock records look like persisted user data.

**Logic:**
-   Configure the selected React router.
-   Create folders incrementally for routes, components, features, services, repositories, libraries, IndexedDB, types and utilities.
-   Keep route components limited to route parameters and page composition.
-   Add a not-found route and a reusable error boundary.
-   Add a small typed application error convention for validation, authentication, authorization, network and unexpected failures.

**Acceptance criteria:**
-   Every listed route renders its placeholder.
-   Unknown routes render the not-found page.
-   Route components contain no direct Supabase or IndexedDB operations.

**Dependencies:** 01.

### 03 Supabase Project Configuration

Connect the browser application to the Supabase project.

**UI:**
-   Show a clear configuration error screen when required public environment variables are missing.
-   Do not display environment values or credentials in the UI or logs.

**Logic:**
-   Create one browser Supabase client in `src/lib/supabase-client.ts`.
-   Read only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
-   Fail fast with a developer-readable error when either value is absent.
-   Do not add a service-role key or server-only credential to the Vite environment.
-   Add a health/configuration check that verifies the client can reach Supabase without exposing private data.
-   Keep Supabase initialization out of React components.

**Acceptance criteria:**
-   The client initializes with valid configuration.
-   Missing configuration produces a controlled application error.
-   A repository or service can execute a harmless authenticated-state check.

**Dependencies:** 01, 02.

---

## Phase 2 — Authentication and Event Access

### 04 Email Password and Magic-Link Authentication

Implement Supabase email and password authentication while retaining email magic links.

**UI:**
-   `/auth` MUST provide email and password sign-in, account creation, and email magic-link options.
-   Password account creation MUST show confirmation instructions when email verification is required.
-   Validate email format before submission.
-   Provide a sign-out action when authenticated.
-   Show useful messages for expired links, invalid callbacks, rate limits and network failures.
-   Protect event creation, joining, upload, selfie and gallery routes.
-   Preserve a requested join destination through the sign-in flow where possible.

**Logic:**
-   Use Supabase Auth `signInWithPassword`, `signUp`, and `signInWithOtp`.
-   Use the configured `/auth` callback for account confirmation and magic links.
-   Configure the redirect URL in Supabase Auth settings and document local and deployed callback URLs.
-   Restore the session on page reload using the Supabase client.
-   Subscribe to auth state changes and clean up the subscription on unmount.
-   Provide a typed `AuthService` and auth repository/provider boundary.
-   Never accept a browser-supplied user ID as authenticated identity.
-   On sign-out, clear in-memory user-specific state and stop any active upload worker. Do not delete durable queue records automatically.

**Acceptance criteria:**
-   A valid magic link authenticates the user.
-   A valid email and password authenticates the user.
-   A new user can create an account and sees confirmation instructions when required.
-   Session state survives a page reload while valid.
-   Protected routes redirect unauthenticated users to `/auth`.
-   Sign-out removes authenticated access.
-   Invalid or expired callbacks show a recoverable message.

**Analytics events:** `auth_magic_link_requested`, `auth_signed_in`, `auth_signed_out`, `auth_error` (future instrumentation only).

**Dependencies:** 03.

### 05 Initial Database Migration

Create the first authoritative database schema.

**UI:**
-   No feature UI is required.
-   Add developer-facing migration instructions to the README.

**Logic:**
-   Enable the pgvector extension in the supported extension schema.
-   Create the `events`, `allowed_emails`, `members`, `photos` and `faces` tables.
-   Use UUID primary keys and `timestamptz` creation timestamps.
-   Use the composite primary keys and uniqueness rules below.
-   Add foreign keys and deliberate delete behavior.
-   Add B-tree indexes for relational filters.
-   Do not add HNSW or IVFFlat indexes.
-   Confirm the selected face model's actual output dimension before choosing `vector(128)`. If it differs, update this migration and every related contract before data is created; never pad or truncate embeddings to force compatibility.
-   Store a model identifier/version with every face and selfie descriptor.

Core constraints:

``` sql
-- Illustrative constraints; include them in ordered migrations.
PRIMARY KEY (event_id, user_id)              -- members
PRIMARY KEY (event_id, email)                -- allowed_emails
UNIQUE (join_code)                           -- events
UNIQUE (event_id, sha256)                    -- photos
FOREIGN KEY (photo_id) REFERENCES photos(id)
```

**Logic — table responsibilities:**

| Table | Responsibility |
|---|---|
| `events` | Host-owned event metadata, join code and access mode |
| `allowed_emails` | Normalized email allowlist managed by host |
| `members` | Event membership and that member's selfie descriptor/consent metadata |
| `photos` | Original/thumbnail paths, uploader, event and original-file SHA-256 |
| `faces` | One row per usable detected face descriptor in a photo |

-   `photos` MUST support a photo with zero face rows.
-   `faces` MUST cascade when its parent photo is deleted.
-   Event deletion MUST NOT assume PostgreSQL cascades remove Storage objects.
-   Ordinary member reads MUST NOT expose `members.selfie_embedding` or `faces.embedding`.
-   Use check constraints for supported access modes and any upload lifecycle values introduced by the implementation.
-   Generate TypeScript database types from the migrated schema or maintain a checked-in generated type file.

**Acceptance criteria:**
-   Migrations apply cleanly to a fresh Supabase project.
-   Constraints reject duplicate event join codes and duplicate event/hash photo records.
-   A photo can exist without face rows.
-   Database types match the committed schema.

**Dependencies:** 03.

### 06 Row-Level Security and Database Grants

Implement the minimum access-control baseline before building data-dependent screens.

**UI:**
-   No standalone UI is required.
-   User-facing operations MUST translate authorization failures into “You do not have access to this event” rather than exposing SQL or policy details.

**Logic:**
-   Enable RLS on every application table.
-   Define host-only event updates, allowlist management and event deletion.
-   Define member-only event detail reads and membership-safe operations.
-   Restrict members so users can register, replace or delete only their own selfie data.
-   Prevent ordinary client reads of face descriptors and other members' selfie descriptors.
-   Restrict face insertion to an authorized photo upload flow.
-   Revoke broad table privileges where needed; RLS does not replace appropriate grants.
-   Use `auth.uid()` and trusted `auth.jwt()` claims for identity. Never trust user ID, email or host flags supplied in request JSON.
-   Add SQL tests or Supabase integration tests for allowed and denied access.
-   Use `SECURITY DEFINER` only for narrowly scoped RPCs that require it. Set a safe `search_path`, validate all inputs and avoid dynamic SQL.

**Acceptance criteria:**
-   Anonymous users cannot read or mutate application data.
-   A member cannot read another member's biometric descriptors.
-   A non-host cannot edit event settings or the allowlist.
-   A user cannot insert faces into a photo belonging to an event they do not belong to.

**Dependencies:** 05.

### 07 Event Creation

Implement host event creation and the event overview.

**UI:**
-   `/events/new` MUST contain event name and access mode fields.
-   Access modes: `link` and `allowlist`.
-   Validate required event name and display inline errors.
-   After creation, navigate to `/events/:eventId` and display the event name, access mode and share controls.
-   `/events/:eventId` MUST distinguish loading, not found, unauthorized and loaded states.

**Logic:**
-   Add `EventRepository` and `EventService`.
-   Create an authenticated event with `host_id` derived from `auth.uid()`.
-   Generate a cryptographically random, high-entropy join code. Do not use sequential IDs or the event UUID as the join token.
-   Insert the host membership in the same database transaction/RPC as event creation.
-   Return only the event summary needed by the client.
-   Prevent clients from setting another user's `host_id`.
-   Use a database function such as `create_event(name, access_mode)` if atomic event + host-membership creation cannot be guaranteed with direct client inserts.

**API contract:**

``` text
RPC: create_event(p_name text, p_access_mode text)

Authenticated identity: auth.uid()
Returns: event_id, name, join_code, access_mode, created_at
Errors: unauthenticated, invalid_name, invalid_access_mode
```

**Acceptance criteria:**
-   An authenticated user can create an event.
-   The creator is the host and a member.
-   An unauthenticated or invalid request is rejected.
-   Repeated form submission does not create accidental duplicate events without user intent.

**Analytics events:** `event_created` with event ID and access mode only; do not include allowlist emails or biometric data.

**Dependencies:** 04, 05, 06.

### 08 Allowlist Management

Implement host management of allowed email addresses.

**UI:**
-   Show allowlist controls only to the event host.
-   Provide an email input and add/remove actions.
-   Display normalized email entries and duplicate/invalid feedback.
-   Show an empty state when no addresses are configured.
-   Explain that allowlist mode prevents unlisted accounts from joining.

**Logic:**
-   Normalize email by trimming whitespace and lowercasing before storage and comparison.
-   Use `allowed_emails(event_id, email)` with a composite primary key.
-   Expose host-authorized insert/delete operations through repository methods.
-   Validate event ownership in RLS/database logic, not only in the UI.
-   Treat adding an existing email as idempotent.
-   Reject malformed addresses with a validation error.
-   Do not expose the allowlist to ordinary non-host members unless explicitly required by a later product decision.

**Acceptance criteria:**
-   Host can add and remove normalized email addresses.
-   Duplicate entries do not create duplicate rows.
-   Non-host attempts are rejected by the database.

**Dependencies:** 07.

### 09 Event Joining and Membership

Implement join-by-code and the two access modes.

**UI:**
-   `/join/:joinCode` MUST show the event summary when it can be safely resolved.
-   Require authentication before joining.
-   Show distinct states for joining, already a member, invalid code, allowlist rejection and network failure.
-   After success, navigate to the event overview.
-   Do not reveal whether a particular email is on an allowlist before the authenticated join attempt.

**Logic:**
-   Implement `join_event(p_join_code text)` as an authenticated database RPC.
-   Resolve the event by join code, not by accepting an arbitrary event UUID as proof of access.
-   For `link`, permit any authenticated user with the valid join code.
-   For `allowlist`, compare the authenticated account email from trusted auth context against the normalized allowlist.
-   Insert `(event_id, user_id)` idempotently.
-   Return only a safe event summary.
-   Reject unknown codes and unlisted emails with stable application error codes.
-   Do not accept `user_id` or email as RPC arguments.

**API contract:**

``` text
RPC: join_event(p_join_code text)

Identity: auth.uid() and trusted authenticated email
Returns: event_id, event_name, access_mode, membership_status
Errors: unauthenticated, invalid_join_code, email_not_allowed
```

**Acceptance criteria:**
-   Link-mode join succeeds for an authenticated user with a valid code.
-   Allowlist mode rejects an unlisted email and accepts a listed email.
-   Repeated joins are idempotent.
-   Knowing an event UUID alone does not grant membership.

**Analytics events:** `event_join_succeeded`, `event_join_rejected` with reason category only.

**Dependencies:** 04, 05, 06, 07, 08.

### 10 Event Link and QR Sharing

Implement shareable event URL and QR display.

**UI:**
-   Show a copy-link action and QR code on the event overview.
-   Show copy success/failure feedback.
-   Make the QR code large enough to scan from another phone.
-   Provide a fallback URL that can be copied if QR rendering fails.

**Logic:**
-   Construct the URL from the deployed application origin and the event join code: `/join/{joinCode}`.
-   The QR code MUST encode only the join URL. It MUST NOT contain credentials, signed Storage URLs or user information.
-   Use a maintained browser-compatible QR package.
-   Use the Clipboard API when available and provide a selectable text fallback.
-   The join URL MUST still require sign-in and server-side membership validation.

**Acceptance criteria:**
-   A second device can scan/open the URL and reach the join flow.
-   Copy link works or provides a manual-copy fallback.
-   QR failure does not block access through the URL.

**Dependencies:** 07, 09.

---

## Phase 3 — Browser Image and Face Processing

### 11 Image File Selection and Validation

Implement multi-image selection and per-file validation.

**UI:**
-   `/events/:eventId/upload` MUST provide a multi-file image picker.
-   Display selected file name, size and initial queue state.
-   Support removing an item before upload begins.
-   Show per-file validation errors without rejecting valid files in the same batch.
-   Do not show fake progress for work that has not started.

**Logic:**
-   Accept supported raster image types only. Define the supported MIME allowlist in one shared constant.
-   Validate MIME type, file signature where practical, file size and decodability.
-   Reject zero-byte, corrupt and unsupported files.
-   Set an explicit maximum file size as a configuration value. The initial numeric limit MUST be chosen before implementation and documented; do not silently invent a limit.
-   Treat MIME type as untrusted client metadata.
-   Preserve the original `File` bytes for hashing and eventual upload.
-   Use stable queue IDs generated with `crypto.randomUUID()`.
-   One invalid file MUST NOT abort the rest of the batch.

**Acceptance criteria:**
-   Multiple valid images can be selected.
-   Invalid files receive a clear reason.
-   Valid files remain in the queue when another file fails validation.

**Dependencies:** 09.

### 12 Original-File Hashing and Duplicate Preflight

Implement exact duplicate detection using SHA-256 of original bytes.

**UI:**
-   Display `Duplicate` for a file already queued or already stored in the same event.
-   Do not mark a file duplicate based only on filename or file size.
-   Allow the user to remove a duplicate queue entry.

**Logic:**
-   Calculate SHA-256 with Web Crypto `crypto.subtle.digest("SHA-256", bytes)`.
-   Hash the original file before resizing or recompression.
-   Store the lowercase hexadecimal digest.
-   Check IndexedDB for the same `(event_id, sha256)` in queued/processing/uploading states.
-   Query the backend for an existing event/hash where authorized and practical.
-   Enforce `UNIQUE(event_id, sha256)` in PostgreSQL as the authoritative guard against concurrent uploads.
-   The same bytes may exist in different events.
-   Handle a database unique-constraint conflict as `duplicate`, not as an unhandled upload failure.

**Acceptance criteria:**
-   Identical original bytes in one event produce one photo record.
-   Identical bytes in different events may be uploaded independently.
-   Renamed copies are still detected as exact duplicates.
-   Different bytes with the same filename are not treated as duplicates.

**Dependencies:** 05, 11.

### 13 Image Orientation, Processing Copy and Thumbnail

Create the processing image and thumbnail while retaining the original.

**UI:**
-   Show a processing state while derivatives are generated.
-   Display the thumbnail in the queue when available.
-   Show a recoverable error when a file cannot be decoded or processed.

**Logic:**
-   Decode images using browser APIs that correctly account for orientation where supported.
-   Preserve aspect ratio and never upscale.
-   Create a processing copy with a maximum long edge of 2048 pixels.
-   Create a separate thumbnail suitable for gallery cards.
-   Keep the original file unchanged for upload and download.
-   Choose and document the thumbnail dimensions and output format before implementation; use one consistent format.
-   Release `ImageBitmap`, object URLs, canvas buffers and temporary resources after use.
-   Limit concurrent image-processing tasks to avoid mobile memory exhaustion.
-   A processing failure MUST affect only that file.

**Acceptance criteria:**
-   Portrait and landscape images retain correct orientation.
-   Processing copy does not exceed the configured long-edge limit.
-   Original bytes remain unchanged.
-   Thumbnail is generated independently.
-   Temporary browser resources are released after success and failure.

**Dependencies:** 11, 12.

### 14 Face Model Setup and Compatibility Gate

Integrate the browser face model before generating persistent descriptors.

**UI:**
-   Show a model-loading state only when processing requires it.
-   Show a recoverable model-load error with a retry action.
-   Do not expose raw model paths or stack traces to users.

**Logic:**
-   Pin `@vladmandic/face-api` and the exact compatible model assets.
-   Confirm the model's descriptor dimension, expected input preprocessing, runtime requirements, license and hosting approach before committing the database vector dimension.
-   Record a stable `model_version` identifier with every descriptor.
-   Load model assets once and reuse the initialized model.
-   Do not silently fall back to another model or model weights.
-   Add a startup compatibility assertion for descriptor length.
-   Keep model loading/inference in `src/lib/face-model` and a dedicated service, not in React route components.
-   If the model cannot be legally or technically pinned, stop this feature and report the unresolved blocker instead of inventing an alternative.

**Acceptance criteria:**
-   The selected model loads on supported target browsers.
-   A known test image produces a descriptor of the confirmed dimension.
-   The model version is stable and available to upload/selfie services.
-   An incompatible descriptor is rejected before persistence.

**Dependencies:** 01, 03, 13.

### 15 Face Detection and Photo Embedding Generation

Generate descriptors for usable faces in each processing image.

**UI:**
-   Show processing progress per photo.
-   Show the number of detected faces when available.
-   A photo with no detected face remains eligible for upload and displays “No faces detected”.
-   Do not block the entire batch when one photo has an inference error.

**Logic:**
-   Run detection on the resized processing copy, not the original and not the thumbnail.
-   Detect all usable faces in the image.
-   Generate one descriptor per accepted face using the pinned model.
-   Validate descriptor length and that all values are finite numbers.
-   Apply a documented minimum usable face-size/quality rule only after testing the selected model. This numeric cutoff is an explicit pre-implementation decision; do not invent it.
-   Store descriptors with `model_version`.
-   A zero-face result is valid and yields an empty descriptor list.
-   Do not fabricate a descriptor for an unusable face.
-   Limit inference concurrency and release image/model resources.
-   Treat model errors separately from “no face detected”.

**Acceptance criteria:**
-   A multi-face photo produces multiple descriptors.
-   A no-face photo produces zero descriptors and remains uploadable.
-   Invalid, wrong-dimension or non-finite descriptors are rejected.
-   One inference failure does not cancel other batch items.

**Dependencies:** 13, 14.

### 16 IndexedDB Upload Queue

Persist selected files and processing results so uploads can resume.

**UI:**
-   Display queue states: `queued`, `processing`, `ready_to_upload`, `uploading`, `completed`, `duplicate` and `failed`.
-   Show per-file progress and retry/remove actions where valid.
-   Explain that browser storage may be cleared or evicted and is not permanent archival storage.

**Logic:**
-   Create an IndexedDB database with a versioned schema.
-   Store queue ID, event ID, uploader ID, SHA-256, original Blob, thumbnail Blob, descriptors, model version, state, attempt count, last error and timestamps.
-   Persist each meaningful state transition.
-   Add indexes for event ID, state and event/hash lookup.
-   Use transactions for state changes that must be atomic.
-   Do not store auth tokens in queue records.
-   On account change, do not upload records under a different user. Verify the current authenticated user matches `uploader_id` before processing.
-   Define a safe behavior for expired event membership: pause the item and request rejoining; do not discard the original.
-   Handle IndexedDB quota errors with a clear message and preserve the selected file in memory only while the current page remains open.
-   Keep queue persistence behind a repository; UI components MUST NOT access IndexedDB directly.

**Acceptance criteria:**
-   Queue entries survive refresh and browser restart when browser storage remains available.
-   State transitions are persisted.
-   A queue item cannot be uploaded under a different account.
-   Quota and database errors are visible and recoverable where possible.

**Dependencies:** 11, 12, 13, 15.

---

## Phase 4 — Photo Upload and Persistence

### 17 Photo Reservation and Idempotent Upload Contract

Define the stable photo ID and database lifecycle before uploading objects.

**UI:**
-   Show `Uploading` only after the queue worker starts the upload.
-   Show `Failed — Retry` for retryable failures.
-   Show `Duplicate` for a uniqueness conflict.

**Logic:**
-   Implement an idempotent reservation operation using `(event_id, sha256)`.
-   The operation MUST verify authenticated membership and derive `uploader_id` from `auth.uid()`.
-   Generate or return one stable `photo_id` for the event/hash pair.
-   Repeated reservation calls MUST return the same logical photo record.
-   Store deterministic object paths:
  
``` text
events/{event_id}/photos/{photo_id}/original
events/{event_id}/photos/{photo_id}/thumbnail
```

-   Do not use user-supplied filenames in object paths.
-   Decide and document the photo upload lifecycle fields/statuses in the migration before implementation.
-   A reserved/incomplete photo MUST NOT appear in guest matching results or normal completed galleries.
-   Return stable error codes for unauthorized, duplicate, invalid event and conflicting reservation states.

**API contract:**

``` text
RPC: reserve_photo(p_event_id uuid, p_sha256 text)

Identity: auth.uid()
Returns: photo_id, original_path, thumbnail_path, upload_status
Idempotency key: (event_id, sha256)
```

**Acceptance criteria:**
-   Concurrent attempts for the same event/hash resolve to one photo ID.
-   A retry reuses deterministic paths.
-   A non-member cannot reserve a photo.
-   Incomplete records are not returned by guest matching.

**Dependencies:** 05, 06, 12, 16.

### 18 Private Storage Upload

Upload original and thumbnail objects to Supabase Storage.

**UI:**
-   Show per-file upload progress when the Storage client exposes reliable progress.
-   If precise progress is unavailable, show an indeterminate upload state; do not invent percentages.
-   Keep successful items visible while other files continue.

**Logic:**
-   Create the `event-photos` bucket as private.
-   Upload original and thumbnail to the reserved deterministic paths.
-   Use authenticated Supabase Storage requests.
-   Apply Storage policies that independently verify event membership and upload permission.
-   Use an upsert/retry strategy consistent with the stable photo ID and path.
-   Never generate public object URLs.
-   Do not mark the photo complete after only one object succeeds.
-   On partial failure, retain the queue item and retry only missing/failed steps.
-   Do not assume Storage and PostgreSQL writes are one transaction.

**Acceptance criteria:**
-   Both objects are stored in the private bucket.
-   Unauthorized users cannot upload to another event's path.
-   Repeated upload attempts do not create a second logical photo.
-   Private objects cannot be fetched anonymously.

**Dependencies:** 06, 17.

### 19 Face Record Persistence and Photo Completion

Persist descriptors and mark the photo complete only after all required data exists.

**UI:**
-   Show `Done` only when original, thumbnail, photo metadata and all face rows are persisted.
-   Show a retryable failure if database persistence fails after Storage upload.
-   Show “No faces detected” as a valid completed photo status when the image has zero descriptors.

**Logic:**
-   Implement an authorized idempotent operation to persist face rows for a reserved photo.
-   Validate descriptor dimension, finite values and model version server-side in SQL/RPC validation where practical.
-   Replace or insert face rows idempotently for a photo; retries MUST NOT duplicate them.
-   Ensure all face rows for a photo use the same model version as the processing result.
-   Mark the photo `completed` only after both Storage objects and face records are confirmed.
-   A photo with zero faces may transition to `completed` with no face rows.
-   If Storage succeeds but database persistence fails, retry database persistence using the same photo ID.
-   Provide a documented cleanup path for abandoned incomplete records and orphaned objects. Automated scheduled cleanup is out of MVP scope.

**API contract:**

``` text
RPC: persist_photo_faces(p_photo_id uuid, p_faces jsonb, p_model_version text)
RPC: complete_photo(p_photo_id uuid)

Both operations:
- Require authenticated uploader or host authorization.
- Verify event/photo relationship.
- Are idempotent.
- Reject invalid vector dimension or model version.
```

**Acceptance criteria:**
-   Face rows are associated with the correct photo.
-   Retry does not duplicate face rows.
-   No-face photos complete successfully.
-   Incomplete uploads never enter the matching query.

**Dependencies:** 14, 15, 17, 18.

### 20 Upload Queue Worker and Retry

Connect the queue to the real upload pipeline.

**UI:**
-   Display aggregate counts for queued, processing, uploading, completed, duplicate and failed items.
-   Provide retry for retryable failures and remove for items not yet committed.
-   Explain when upload is paused because the user is offline or no longer a member.

**Logic:**
-   Implement a bounded worker loop with a small configurable concurrency limit.
-   Process one queue item through reservation, original upload, thumbnail upload, face persistence and completion.
-   Persist state and attempt count after each meaningful transition.
-   Use exponential backoff with a maximum retry delay for transient network/server errors.
-   Do not retry permanent validation, unsupported model or authorization failures without user action.
-   Resume eligible items on application startup and the browser `online` event.
-   Revalidate session and event membership before upload.
-   Treat uniqueness conflicts as duplicate completion.
-   Ensure two tabs do not process the same queue item concurrently; use an IndexedDB transaction/lease strategy and an expiry for stale leases.
-   Do not rely exclusively on Background Sync.
-   Do not delete local blobs until the item is confirmed completed or the user explicitly removes it.

**Acceptance criteria:**
-   Multiple files upload independently.
-   A failed item can retry without duplicating records or objects.
-   A network interruption leaves a resumable queue item.
-   Two tabs do not create duplicate logical uploads.
-   A user can leave and return to see pending items.

**Analytics events:** `photo_queued`, `photo_processing_started`, `photo_upload_started`, `photo_upload_completed`, `photo_upload_failed`, `photo_duplicate_detected` (future instrumentation only; no file names, image content or embeddings).

**Dependencies:** 16, 17, 18, 19.

---

## Phase 5 — Selfie Registration and Matching

### 21 Consent and Selfie Explanation

Implement the explicit consent step before camera access or embedding generation.

**UI:**
-   `/events/:eventId/selfie` MUST explain that the camera image is used to generate a face descriptor to find event photos.
-   Explain that the selfie image itself is not uploaded or stored by the MVP; the generated descriptor and consent timestamp are stored for the event.
-   Provide an explicit unchecked consent control and continue action.
-   Provide a cancel/back action.
-   Do not request camera permission before consent.

**Logic:**
-   Persist consent only as part of successful selfie registration, not merely because the page was opened.
-   Record `consented_at` using server/database time.
-   Do not start face inference if consent is absent.
-   Do not store the selfie frame in IndexedDB, localStorage, sessionStorage or Supabase Storage.
-   Provide a delete-face-data path in the event membership.
-   The final consent wording is a product/legal copy decision and MUST be reviewed by the project owner before release.

**Acceptance criteria:**
-   Camera access is not requested before consent.
-   No descriptor is generated or stored when consent is declined.
-   Consent timestamp is recorded only after successful registration.

**Dependencies:** 04, 06, 09, 14.

### 22 Live Camera Capture and Selfie Embedding

Capture one live face and generate the member's descriptor.

**UI:**
-   Request camera permission only after the guest continues from consent.
-   Show live camera preview, capture action, processing state and retry action.
-   Provide clear errors for denied permission, unavailable camera and unsupported browser.
-   Ask the guest to retry when no face or multiple faces are detected.
-   Stop camera tracks when leaving the screen, after capture or on error cleanup.

**Logic:**
-   Use `navigator.mediaDevices.getUserMedia` with a user-facing camera preference.
-   Capture a frame in browser memory.
-   Detect exactly one usable face.
-   Generate the descriptor using the same model version and preprocessing contract as uploaded photos.
-   Validate dimension and finite numeric values.
-   Do not upload the image or save it to browser persistence.
-   Release the `MediaStream`, frame/canvas resources and object URLs after inference.
-   If the model version is not compatible with the stored event-photo descriptors, block registration and display a controlled compatibility error.

**Acceptance criteria:**
-   A single-face capture produces a valid descriptor.
-   Zero or multiple faces produce a retry prompt.
-   Camera tracks stop on route exit and completion.
-   The selfie image is not persisted or uploaded.

**Dependencies:** 14, 21.

### 23 Register, Replace and Delete Selfie Descriptor

Persist the current authenticated member's descriptor.

**UI:**
-   Show registration success and navigate to My Photos.
-   If a descriptor already exists, show “Replace selfie” and allow a new capture.
-   Provide a clearly labeled “Delete my face data” action with confirmation.
-   Show a state indicating that deleting the descriptor removes matching access but does not delete event photographs.

**Logic:**
-   Implement `register_selfie(p_event_id, p_embedding, p_model_version)` as a database RPC.
-   Derive user ID from `auth.uid()` and verify event membership.
-   Store the descriptor, model version and server-generated `consented_at`.
-   Permit the authenticated member to replace only their own descriptor.
-   Implement `delete_my_face_data(p_event_id)` to clear the descriptor, model version and consent metadata according to the agreed data policy.
-   Do not return the embedding from registration or any ordinary member read.
-   Validate vector dimension and supported model version.
-   Return a minimal success response.

**API contract:**

``` text
RPC: register_selfie(
  p_event_id uuid,
  p_embedding vector,
  p_model_version text
)

RPC: delete_my_face_data(p_event_id uuid)

Identity: auth.uid()
Returns: success, registered_at
Never returns: stored embedding
```

**Acceptance criteria:**
-   A member can register and replace their own descriptor.
-   A member cannot modify another user's descriptor.
-   Delete clears the member's descriptor and consent metadata.
-   Matching rejects members without a registered descriptor.

**Analytics events:** `selfie_consent_accepted`, `selfie_registered`, `selfie_replaced`, `selfie_data_deleted`. Never include the vector or camera image.

**Dependencies:** 05, 06, 21, 22.

### 24 pgvector Matching Function

Implement event-scoped similarity search in PostgreSQL.

**UI:**
-   No direct vector search UI is required in this feature.
-   The client receives only photo metadata and match distance if the UI needs it; never receive vectors.

**Logic:**
-   Enable and use pgvector with the confirmed descriptor dimension.
-   Implement `get_my_photos(p_event_id uuid)`.
-   Require authentication and event membership.
-   Read the caller's selfie embedding and model version internally.
-   Reject missing selfie descriptors.
-   Filter faces by the requested event through the parent photo.
-   Compare only compatible model versions.
-   Use Euclidean distance (`<->`) consistently.
-   Group by photo and use the minimum face distance.
-   Return each completed photo once, sorted by ascending best distance.
-   Apply the configured provisional threshold `0.5`; keep the threshold in one database configuration location.
-   Do not create HNSW/IVFFlat indexes for the MVP.
-   Do not accept a caller-supplied selfie embedding or user ID.
-   Return only photo ID, thumbnail path, original path or the minimum metadata required by the authorized gallery flow.
-   Ensure incomplete photos and photos from other events cannot be returned.

**API contract:**

``` text
RPC: get_my_photos(p_event_id uuid)

Inputs:
- p_event_id: required event UUID

Derived internally:
- user_id: auth.uid()
- selfie_embedding: members row for caller/event
- model_version: members row for caller/event
- threshold: database configuration, initial value 0.5

Returns:
- photo_id
- thumbnail_path
- original_path
- best_distance (optional display/debug metadata)

Errors:
- unauthenticated
- not_event_member
- selfie_not_registered
- unsupported_model_version
```

**Acceptance criteria:**
-   Search returns only event-scoped completed photos.
-   A photo is returned once even if multiple faces match.
-   The minimum distance determines ordering.
-   No face vectors or other members' biometric data are returned.
-   A member without a selfie cannot call matching successfully.

**Dependencies:** 05, 06, 15, 19, 23.

---

## Phase 6 — Gallery and Photo Access

### 25 Authorized Photo Access and Signed URLs

Implement backend and Storage authorization for viewing matched photographs.

**UI:**
-   Render images only after an authorized URL or authorized object response is available.
-   Show an unavailable/expired image state and a retry action.
-   Do not expose raw private object paths as if they were access grants.

**Logic:**
-   Keep `event-photos` private.
-   Implement Storage read policies that independently check the caller's permission.
-   Permit access only to the host, uploader or a member whose authorized matching result grants access to that photo, according to the product rule.
-   Use a narrowly scoped authorization function/policy. Do not make the bucket public to avoid policy complexity.
-   Generate short-lived signed URLs only after authorization, or use an equivalent authenticated Storage request protected by policy.
-   Keep signed URL expiry configurable and short enough for the demo.
-   Do not cache private photo responses in the service worker.
-   Test direct object access without first loading the gallery; hiding a URL in React is not authorization.

**Acceptance criteria:**
-   An unauthorized member cannot fetch a photo by guessing its path.
-   Host and uploader access follows the agreed policy.
-   A guest can fetch only photos returned by their authorized matching result.
-   Expired URLs can be renewed after reauthorization.

**Dependencies:** 06, 18, 24.

### 26 My Photos Gallery

Implement the guest's matched-photo gallery using real database results.

**UI:**
-   `/events/:eventId/my-photos` MUST show loading, empty, loaded and error states.
-   Display thumbnails in a responsive grid.
-   Show the number of matched photos.
-   Provide refresh/retry.
-   Provide a clear prompt to register a selfie when none exists.
-   Do not render placeholder/mock photos once real matching is connected.

**Logic:**
-   Call `get_my_photos(event_id)` through the matching repository.
-   Request authorized thumbnail URLs for returned photo records.
-   Do not query `faces` directly from the browser.
-   Do not fetch every event photo and filter locally.
-   Preserve database sort order by best match distance.
-   Handle zero results as a valid empty state, not an error.
-   Handle missing/deleted Storage objects gracefully and allow refresh.
-   Keep selection state local to the current gallery session.

**Acceptance criteria:**
-   Guest sees only matching photos returned by the database function.
-   A guest with no selfie is directed to selfie registration.
-   Empty results display a useful message.
-   No mock records remain in the production gallery path.

**Dependencies:** 24, 25.

### 27 Photo Preview, Selection and Downloads

Implement individual and bulk photo downloads without server-side ZIP generation.

**UI:**
-   Open a larger photo preview when a thumbnail is selected.
-   Support selecting/deselecting individual photos.
-   Provide “Download photo” and “Download selected” actions.
-   Display selected count and download progress/status where measurable.
-   Provide an empty selection state and clear selection action.
-   On mobile, use browser-compatible download behavior and show a message if the browser opens the image instead of downloading it.

**Logic:**
-   Reauthorize and obtain a fresh signed URL before each download or batch.
-   Download one photo at a time or with bounded concurrency.
-   For bulk download, trigger individual file downloads. Do not implement ZIP generation.
-   Use safe generated filenames based on event/photo IDs or a sanitized original display name if one is stored.
-   Handle expired signed URLs by requesting a new authorized URL once.
-   Handle partial bulk-download failures without marking successful downloads as failed.
-   Do not persist private signed URLs in IndexedDB or localStorage.

**Acceptance criteria:**
-   A user can preview and download one matched photo.
-   A user can select and download multiple matched photos.
-   One failed download does not cancel all remaining downloads.
-   Unauthorized and expired URL cases are handled.

**Analytics events:** `matched_gallery_opened`, `photo_preview_opened`, `photo_download_started`, `photo_download_completed`, `bulk_download_started` (future instrumentation only; no image content or face data).

**Dependencies:** 25, 26.

### 28 Event Deletion and Data Cleanup

Implement host deletion and the associated Storage cleanup path.

**UI:**
-   Show a destructive-action confirmation that identifies the event by name.
-   Explain that event photos and event membership data will be removed.
-   Show deletion progress and a recoverable error state.
-   Navigate away from the event after successful deletion.

**Logic:**
-   Implement a host-only `delete_event(p_event_id uuid)` operation.
-   Verify `auth.uid()` is the event host.
-   Enumerate and remove all event Storage objects before or as part of a documented deletion workflow.
-   Delete relational rows in a deliberate order or use configured cascades where safe.
-   Because Storage and PostgreSQL are not one transaction, record or return partial-cleanup status and make deletion retryable.
-   Do not report success while private objects remain unless the UI explicitly reports a pending cleanup state.
-   Do not rely on a database cascade to delete Storage files.
-   Ensure a deleted event cannot be joined or accessed through a previously shared join code.

**Acceptance criteria:**
-   Only the host can delete the event.
-   Event database data and Storage objects are removed or a visible retryable cleanup state is recorded.
-   Existing join links no longer grant access.

**Dependencies:** 06, 07, 18.

---

## Phase 7 — Offline Readiness, PWA and Validation

### 29 Offline Status and Queue Recovery

Complete the offline upload behavior.

**UI:**
-   Display an offline/online indicator.
-   Explain that photos can be selected and queued offline but matching and downloads require connectivity.
-   Show queued items waiting for connection.
-   Show a retry/sync action when online.
-   Never promise that uploads continue after the browser is closed.

**Logic:**
-   Listen to `online` and `offline` browser events and remove listeners on cleanup.
-   Attempt queue processing on application startup and when connectivity returns.
-   Recheck authentication and event membership before resuming each item.
-   Preserve original and thumbnail blobs in IndexedDB until upload completion.
-   Treat browser storage eviction as a known limitation.
-   Do not rely exclusively on Background Sync or assume it runs consistently on mobile browsers.
-   Matching, signed URL creation and downloads MUST require connectivity.
-   Handle expired sessions by pausing upload and asking the user to sign in again.

**Acceptance criteria:**
-   A photo selected while offline remains queued.
-   The queue resumes after connectivity returns while the app is open.
-   A page refresh does not discard persisted queue work.
-   Expired authentication pauses work without losing the local queue item.

**Dependencies:** 16, 20.

### 30 PWA Manifest and App-Shell Caching

Make the application installable and resilient to reloads without caching private data.

**UI:**
-   Add app name, short name, theme/background colors and required icon sizes to the manifest.
-   Provide an install experience only when the browser supports it; installation is not required for the demo.
-   Ensure the app remains usable at mobile viewport sizes.

**Logic:**
-   Add a service worker using a maintained, Vite-compatible approach.
-   Cache the application shell and versioned static assets.
-   Update cached assets safely when a new build is deployed.
-   Do not cache authenticated API responses, private Storage objects, signed URLs, selfie frames or embeddings.
-   Provide an offline fallback route/screen.
-   Test service-worker update and stale-cache behavior.
-   Do not let service-worker caching bypass Supabase authorization.

**Acceptance criteria:**
-   App shell loads after a previous successful visit while offline.
-   Private event content is not served from a shared cache.
-   A new deployment can update the cached application shell.

**Dependencies:** 02, 29.

### 31 End-to-End, Authorization and Mobile Validation

Validate the complete MVP on real browsers and multiple devices.

**UI:**
-   Fix only issues that block the documented host, contributor and guest journeys.
-   Verify responsive behavior for event creation, upload, selfie, gallery and downloads.
-   Ensure loading, empty, validation, permission and network-error states are understandable.

**Logic:**
-   Add automated tests for pure utilities, queue transitions, repositories/services and critical RPC behavior.
-   Add authorization tests for anonymous, non-member, member, uploader and host cases.
-   Test exact duplicate uploads, concurrent reservations and retry after partial Storage failure.
-   Test no-face and multi-face photographs.
-   Test incompatible model versions and invalid descriptor dimensions.
-   Test selfie deletion and subsequent matching rejection.
-   Test event deletion and Storage cleanup.
-   Test airplane-mode queueing, refresh, reconnect and expired session.
-   Test on at least two mobile devices and one desktop browser.
-   Use a controlled dataset with known people and expected photo matches. Record observed false matches and missed matches; do not claim accuracy from a handful of images.
-   Verify that the selected threshold is reasonable for the demo dataset. Keep it documented as model-specific.
-   Run production build and test the deployed HTTPS origin, not only localhost.

**Manual demo checklist:**

``` text
Host signs in
    ↓
Creates link-access event
    ↓
Shares QR/link
    ↓
Second account joins
    ↓
Contributor selects multiple photos
    ↓
Photos process and upload
    ↓
Exact duplicate is blocked
    ↓
Guest accepts consent and captures selfie
    ↓
Guest opens My Photos
    ↓
Matching photographs appear
    ↓
Guest previews and downloads photos
    ↓
Guest deletes face data
    ↓
Matching is no longer available until re-registration
    ↓
Offline upload is queued and resumes after reconnect
```

**Acceptance criteria:**
-   Every MVP success criterion in `project-overview.md` is demonstrated.
-   No critical authorization or data-isolation test fails.
-   Production build succeeds.
-   Known limitations and unresolved decisions are documented.

**Dependencies:** 04–30.

---

## Feature Count

| Phase | Phase name | Features |
|---|---|---:|
| 1 | Repository Foundation | 3 |
| 2 | Authentication and Event Access | 7 |
| 3 | Browser Image and Face Processing | 6 |
| 4 | Photo Upload and Persistence | 4 |
| 5 | Selfie Registration and Matching | 4 |
| 6 | Gallery and Photo Access | 4 |
| 7 | Offline Readiness, PWA and Validation | 3 |
| **Total** | **All MVP features** | **31** |

## Build Completion Rules

A phase is complete only when:

-   Every feature in the phase meets its acceptance criteria.
-   Tests for the phase pass.
-   Type checking, linting and production build pass.
-   No unresolved blocker is hidden by mock data or a client-only workaround.
-   Documentation and the progress tracker reflect the actual implementation.

### Explicit Decisions Required Before Their Dependent Features

The following are not to be silently guessed by an AI coding agent. Resolve each item before implementing the feature that depends on it.

| Decision | Required before | Rule |
|---|---|---|
| Face model package version, model asset source, model identifier and descriptor dimension | 05, 14 | Verify actual output dimension and compatibility; update schema before data exists |
| Model license and hosting/distribution approach | 14 | Do not bundle or host assets without checking terms |
| Router package | 02 | Choose a maintained Vite-compatible router |
| QR package | 10 | Choose a maintained browser-compatible library |
| Maximum original upload size | 11 | Set and document an explicit numeric limit |
| Thumbnail dimensions and output format | 13 | Choose once and use consistently |
| Minimum usable face-size/quality cutoff | 15 | Validate against the selected model and sample photos |
| Exact photo lifecycle status fields | 17 | Define reserved/uploading/completed/failed semantics in migration |
| Photo reservation and face-persistence RPC transaction boundaries | 17–19 | Must be idempotent; Storage and PostgreSQL are not atomic together |
| Storage read authorization for matched guests | 25 | Must independently enforce host/uploader/matched-photo rule |
| Signed URL lifetime | 25 | Choose a short configurable expiry |
| Consent wording | 21 | Project owner must review before release |
| Static hosting provider and deployed callback origins | 04, 30, 31 | Must support HTTPS and configured Supabase redirect URLs |

### Out of Scope — Do Not Implement

-   Native Android or iOS applications.
-   Nearby Share or peer-to-peer transfer.
-   Video upload and processing.
-   Server-side face inference, Python inference services or inference Edge Functions.
-   HNSW/IVFFlat indexes or a separate vector database.
-   Perceptual-hash or semantic duplicate detection.
-   Server-generated ZIP downloads.
-   Advanced liveness detection or identity verification.
-   Billing, subscriptions, moderation workflows or complex reporting.
-   Automatic event expiry and scheduled retention automation.
-   Third-party analytics integration.
-   Multi-region deployment or large-scale observability infrastructure.

The MVP is complete when the full event lifecycle works: a host creates and shares an event, contributors upload photographs, a guest consents and registers a selfie, PostgreSQL returns event-scoped matches, and the guest can preview and download authorized photographs. Reliability and access-control requirements are part of that working journey; production-scale extensions remain documented future work