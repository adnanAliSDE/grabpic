# Architecture

## Stack

  ------------------------------------------------------------------------
  Layer                   Tool                     Purpose
  ----------------------- ------------------------ -----------------------
  Framework               Vite + React             Client-side PWA and
                                                   application shell

  Language                TypeScript strict        Application code and
                                                   shared types

  Styling                 Tailwind CSS v4          Responsive UI with
                          `@theme` tokens in        shared design tokens
                          `context/ui-tokens.md`    

  Auth + DB + Storage     Supabase                 Authentication,
                                                   PostgreSQL, Storage and
                                                   database functions

  Vector extension        pgvector                 Store and compare
                                                   128-dimensional face
                                                   descriptors

  Face detection +        `@vladmandic/face-api`   Browser-side face
  embeddings                                       detection and
                                                   descriptor generation

  Local persistence       IndexedDB                Durable photo queue and
                                                   upload state

  Image processing        Browser Canvas APIs      Orientation-aware
                                                   resize, processing copy
                                                   and thumbnail
                                                   generation

  PWA                     Web App Manifest +       Cache app shell and
                          service worker           static assets

  QR code                 Unresolved --- select a  Render event join QR
                          maintained               
                          browser-compatible       
                          package                  

  Tests                   Vitest                   Unit tests and frontend
                                                   logic tests

  Database changes        Supabase SQL migrations  Versioned schema,
                                                   functions, indexes and
                                                   policies

  Hosting                 Unresolved --- static    Serve the PWA over
                          hosting compatible with  HTTPS
                          Vite                     
  ------------------------------------------------------------------------

### Stack Constraints

-   The application MUST remain a browser-based PWA. Native Android/iOS
    applications are out of scope.
-   Supabase is the only application backend for the MVP.
-   Face detection and embedding generation MUST run in the browser.
-   The MVP MUST NOT introduce a Python service, a separate inference
    service, or an Edge Function for face-model inference.
-   PostgreSQL with pgvector MUST perform similarity search. Do not add
    a separate vector database.
-   Exact vector search is sufficient for the demonstration. Do not add
    HNSW or IVFFlat indexes in the MVP.
-   Use one face-recognition model and compatible model weights for both
    uploaded-photo faces and guest selfies.
-   The model package, model asset source, exact model identifier and
    version MUST be pinned before implementation. These are unresolved
    configuration decisions; do not silently substitute a different
    model.
-   A 128-dimensional descriptor is required by the initial schema.
    Confirm the selected `@vladmandic/face-api` model actually emits the
    expected 128-dimensional descriptor before creating production
    migrations.
-   Similarity threshold `0.5` is a provisional starting value, not a
    universal accuracy guarantee.

------------------------------------------------------------------------

## Folder Structure

``` text
/
├── AGENTS.md
├── context/
│   ├── project-overview.md
│   ├── architecture.md
│   ├── ui-tokens.md                 → Shared UI tokens and usage rules
│   ├── ui-rules.md                  → Shared component and interaction rules
│   ├── ui-registry.md               → Implemented component inventory
│   ├── library-docs.md               → Third party library integration guidance
│   ├── code-standards.md            → TypeScript and code conventions
│   ├── build-plan.md                → Implementation phases
│   └── progress-tracker.md          → Completed work and current blockers
├── public/
│   ├── icons/
│   └── manifest.webmanifest         → PWA metadata
├── src/
│   ├── app/
│   │   ├── App.tsx                  → Application root
│   │   ├── router.tsx               → Route definitions
│   │   └── providers/               → Auth and application providers
│   ├── routes/
│   │   ├── HomePage.tsx             → Landing/dashboard
│   │   ├── AuthPage.tsx             → Email password and magic-link sign-in
│   │   ├── EventsPage.tsx           → Events hosted or joined by the current user
│   │   ├── CreateEventPage.tsx      → Event creation
│   │   ├── EventPage.tsx            → Event overview, share link and QR
│   │   ├── JoinEventPage.tsx        → Join by join code
│   │   ├── UploadPage.tsx           → Multi-photo selection and queue
│   │   ├── SelfiePage.tsx           → Consent and live selfie capture
│   │   └── MyPhotosPage.tsx         → Matched photo gallery
│   ├── components/
│   │   ├── ui/                      → Reusable presentational components
│   │   ├── layout/                  → Navigation and page layout
│   │   ├── events/                  → Event-specific UI
│   │   ├── uploads/                 → Upload queue and progress UI
│   │   ├── selfie/                  → Camera and consent UI
│   │   └── gallery/                 → Photo grid, preview and selection
│   ├── features/
│   │   ├── auth/                    → Authentication state and flows
│   │   ├── events/                  → Event use cases
│   │   ├── members/                 → Membership and selfie registration
│   │   ├── uploads/                 → Upload orchestration
│   │   ├── face-matching/           → Matching requests and result types
│   │   └── gallery/                 → Gallery and download behavior
│   ├── services/
│   │   ├── event-service.ts         → Event use cases
│   │   ├── upload-service.ts        → Queue processing and upload orchestration
│   │   ├── image-service.ts         → Hash, resize and thumbnail operations
│   │   ├── face-service.ts          → Model loading, detection and descriptors
│   │   ├── member-service.ts        → Selfie registration and deletion
│   │   ├── matching-service.ts      → Calls authorized matching RPC
│   │   └── storage-service.ts       → Private object upload and signed URLs
│   ├── repositories/
│   │   ├── event-repository.ts      → Event database operations
│   │   ├── member-repository.ts     → Membership database operations
│   │   ├── photo-repository.ts      → Photo and face persistence
│   │   └── queue-repository.ts      → IndexedDB queue persistence
│   ├── lib/
│   │   ├── supabase-client.ts       → Browser Supabase client
│   │   ├── face-model.ts            → Model configuration and loading
│   │   └── utils.ts                 → Small shared utilities
│   ├── db/
│   │   └── indexeddb/
│   │       ├── database.ts          → IndexedDB open/upgrade logic
│   │       ├── queue-store.ts       → Queue CRUD operations
│   │       └── queue-types.ts       → Persisted queue types
│   ├── hooks/                       → React hooks; no direct SQL
│   ├── types/
│   │   ├── database.ts              → Database-facing types
│   │   ├── domain.ts                → Application domain types
│   │   └── index.ts
│   ├── utils/
│   │   ├── hashing.ts               → SHA-256 helpers
│   │   ├── image.ts                 → Browser image helpers
│   │   └── validation.ts            → Input and embedding validation
│   └── main.tsx                     → Vite entry point
├── supabase/
│   ├── migrations/                  → Ordered SQL migrations
│   ├── seed.sql                     → Optional local demo data
│   └── config.toml
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── .env.example
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

Folder creation is incremental. Do not create empty abstractions before
a feature needs them.

------------------------------------------------------------------------

## System Boundaries

  -----------------------------------------------------------------------
  Folder                              Owns
  ----------------------------------- -----------------------------------
  `src/routes/`                       Route-level page composition and
                                      route parameters. No database
                                      queries or image-processing
                                      implementation.

  `src/components/`                   Presentation and user interaction.
                                      No direct Supabase queries and no
                                      direct IndexedDB access.

  `src/features/`                     Feature-specific state, hooks and
                                      orchestration boundaries.

  `src/services/`                     Application use cases and
                                      coordination between repositories
                                      and browser capabilities.

  `src/repositories/`                 Supabase database operations and
                                      IndexedDB persistence interfaces.

  `src/lib/`                          Third-party client initialization
                                      and face-model configuration only.

  `src/db/indexeddb/`                 IndexedDB schema, transactions and
                                      low-level queue persistence.

  `src/utils/`                        Pure reusable helpers without React
                                      or Supabase dependencies.

  `src/types/`                        Shared domain and infrastructure
                                      types.

  `supabase/migrations/`              Authoritative database schema, RPC
                                      functions, indexes, triggers and
                                      RLS/Storage policies.

  `tests/`                            Automated tests. Tests MUST NOT
                                      depend on production user data.
  -----------------------------------------------------------------------

### Dependency Direction

``` text
Routes
  ↓
Components / Feature Hooks
  ↓
Services
  ↓
Repositories
  ↓
Supabase / IndexedDB
```

Browser capabilities such as Canvas, Web Crypto and MediaDevices are
accessed through services or focused utilities. UI components MUST NOT
implement the face-processing pipeline themselves.

### System Invariants

-   React components MUST NOT issue raw Supabase queries.
-   React components MUST NOT access IndexedDB directly.
-   Services MUST NOT import React components.
-   Repositories MUST NOT contain UI behavior.
-   Face-model loading and inference MUST be isolated from route
    components.
-   All database schema changes MUST be committed as SQL migrations.
-   Client code MUST use only the Supabase publishable/anon key.
-   The service-role key MUST NEVER be included in frontend environment
    variables or browser bundles.
-   All application tables MUST have RLS enabled.
-   The Storage bucket MUST remain private.
-   The browser MUST NOT download the event's complete face-embedding
    collection.
-   The browser MUST NOT read other members' selfie embeddings.
-   All similarity searches MUST be scoped to the requested event and
    authenticated membership.
-   A photo MUST be considered complete only after its required Storage
    objects and database records have been persisted.
-   Upload retries MUST be idempotent.
-   The same event and original-file SHA-256 MUST NOT create multiple
    photo records.
-   Embeddings from incompatible model versions MUST NEVER be compared.
-   The original photo MUST be retained for viewing/download. The
    compressed processing image is not the original deliverable.
-   The guest selfie image MUST NOT be uploaded or persisted by the MVP.
    Only its embedding and consent metadata are stored.
-   No server-side face inference is part of the MVP.

------------------------------------------------------------------------

## System Overview

``` text
Host / Contributor / Guest
          ↓
     Vite React PWA
          ↓
 ┌────────┼─────────────────────────────┐
 ↓        ↓                             ↓
Auth   Browser processing          IndexedDB
 ↓        ↓                             ↓
Supabase  SHA-256 / resize / faces   Upload queue
Auth      ↓                             ↓
          Embeddings                 Sync on online/app open
                └──────────┬──────────┘
                           ↓
                    Supabase Storage
                    Original + thumbnail
                           ↓
                    Supabase PostgreSQL
                    Events / members / photos / faces
                           ↓
                    pgvector similarity search
                           ↓
                    Authorized matching RPC
                           ↓
                    My Photos gallery
```

### Runtime Responsibilities

  -----------------------------------------------------------------------
  Runtime                             Responsibility
  ----------------------------------- -----------------------------------
  Browser                             Authentication session, UI, camera
                                      capture, image processing, face
                                      inference, local queue and
                                      downloads

  Supabase Auth                       Email password and magic-link
                                      authentication and user identity

  PostgreSQL                          Relational data, membership checks,
                                      face-vector storage and similarity
                                      search

  Supabase Storage                    Private original images and
                                      thumbnails

  PostgreSQL RPC                      Join validation, selfie
                                      registration, matching and other
                                      controlled operations

  Service worker                      Cache application shell and static
                                      assets only
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## Data Flow

### Authentication

``` text
User opens application
        ↓
Supabase browser client restores session
        ↓
Session exists?
   ┌────┴────┐
  Yes        No
   ↓          ↓
Load app    Show sign-in or account creation
   ↓          ↓
Protected   User chooses password or email link
routes        ↓
   ↑        Supabase validates or sends email
   └──────────┤
              ↓
        Auth callback/session
              ↓
        Return to application
```

-   Use Supabase Auth email and password accounts, with email magic links as an alternative.
-   The redirect/callback URL MUST be configured in Supabase Auth
    settings.
-   Protected routes MUST wait for auth initialization before deciding
    whether to redirect.
-   A user ID MUST come from the authenticated Supabase session, never
    from a client-supplied identity field.

### Event Creation

``` text
Host submits event name and access mode
        ↓
Event service validates input
        ↓
Supabase insert / controlled database operation
        ↓
PostgreSQL creates event and host membership
        ↓
Generate or return unique join code
        ↓
Application constructs share URL
        ↓
QR code + copy-link UI
```

-   `join_code` MUST be generated from a cryptographically secure random
    source.
-   Join codes MUST be unique and unguessable.
-   The share URL contains the join code, not a database service
    credential.
-   Event creation MUST create the host's membership in the same
    database transaction where practical.

### Event Joining

``` text
Guest opens /join/{joinCode}
        ↓
Require authenticated session
        ↓
Call join_event(join_code)
        ↓
Database resolves event by join code
        ↓
Read access_mode
        ↓
 ┌───────────────────┴────────────────────┐
 ↓                                        ↓
access_mode = link                 access_mode = allowlist
 ↓                                        ↓
Authenticated user allowed         Compare auth email against
to join                             normalized allowed email
                                          ↓
                                  Listed email?
                                    ┌─────┴─────┐
                                   Yes          No
                                    ↓            ↓
                                  Join         Reject
                                    └─────┬──────┘
                                          ↓
                                Insert membership idempotently
                                          ↓
                                  Return event summary
```

-   `join_event` MUST use `auth.uid()` and the authenticated account
    email from the trusted auth context.
-   It MUST NOT trust a client-supplied user ID or email.
-   Allowlist email comparison MUST use a normalized form (trimmed and
    lowercased).
-   Repeated joins MUST be idempotent.
-   An invalid or unknown join code MUST return a controlled error.

### Photo Upload and Face Processing

``` text
Contributor selects files
        ↓
Create queue entry in IndexedDB
        ↓
Read original file bytes
        ↓
Calculate SHA-256
        ↓
Check local event/hash queue
        ↓
Already queued?
   ┌────┴────┐
  Yes        No
   ↓          ↓
Mark/skip   Create processing copy
duplicate      ↓
             Resize long edge to <= 2048 px
                ↓
             Create thumbnail
                ↓
             Load face model
                ↓
             Detect faces
                ↓
             Generate one descriptor per usable face
                ↓
             Persist blobs + descriptors + state in IndexedDB
                ↓
             Online?
             ┌──┴───┐
            Yes     No
             ↓       ↓
          Upload   Keep queued
             ↓       ↓
          Storage   Sync when app opens / online
             └───┬───┘
                 ↓
          Persist photo + face rows
                 ↓
          Mark queue item completed
```

#### Image Processing Rules

-   SHA-256 MUST be calculated from the original file bytes, before
    resizing or recompression.
-   The processing image MUST preserve aspect ratio and MUST NOT be
    upscaled.
-   The maximum processing-image long edge is 2048 pixels.
-   A thumbnail MUST be generated separately.
-   Browser decoding MUST account for image orientation where supported.
-   The original file MUST be retained for upload and download.
-   Face descriptors MUST be generated from the compressed processing
    image in the MVP.
-   If a face is too small or unusable, skip that face rather than
    storing a fabricated descriptor.
-   A photo with zero detected faces MAY still be uploaded and stored
    with zero face rows.
-   Processing concurrency MUST be limited to avoid high memory usage on
    mobile devices.
-   One failed image MUST NOT abort the entire selected batch.

#### Upload Persistence

Storage and PostgreSQL operations are not one atomic transaction. Use a
stable photo ID and an idempotent sequence:

``` text
Create/reserve photo record
        ↓
Upload original object
        ↓
Upload thumbnail object
        ↓
Insert face rows
        ↓
Mark photo/queue item complete
```

If any step fails:

-   Keep the queue item retryable.
-   Reuse the same photo ID and deterministic object paths.
-   Do not insert duplicate photo/face rows on retry.
-   If an object upload succeeds but database persistence fails, retry
    persistence rather than uploading a second logical photo.
-   Provide a simple cleanup path for orphaned Storage objects.

The exact reservation RPC and upload-state persistence strategy MUST be
finalized in the first upload implementation. Do not pretend Storage and
database writes are transactional.

### Offline Queue

``` text
Files selected while offline
        ↓
Hash + resize + face processing
        ↓
Save queue item to IndexedDB
        ↓
Show "Queued — waiting for connection"
        ↓
Connectivity returns or app opens
        ↓
Queue processor selects pending item
        ↓
Check event membership/session
        ↓
Upload and persist idempotently
        ↓
Mark completed / duplicate / failed
```

-   IndexedDB is the durable queue store.
-   Queue entries MUST contain enough data to retry without requiring
    the user to reselect the file, subject to browser storage retention.
-   Queue processor MUST use a bounded number of concurrent uploads.
-   Queue state changes MUST be persisted after each meaningful
    transition.
-   The app MUST NOT rely solely on Background Sync.
-   The app MUST attempt synchronization on application startup and on
    the browser's `online` event.
-   Matching and downloading require connectivity.
-   Browser storage can be evicted or cleared; the UI MUST NOT promise
    permanent offline retention.

### Selfie Registration

``` text
Guest opens selfie screen
        ↓
Explain face processing and request consent
        ↓
Consent accepted?
   ┌────┴────┐
  No         Yes
   ↓          ↓
Do not       Request camera permission
process          ↓
             Capture live camera frame
                 ↓
             Detect exactly one usable face
                 ↓
             Generate descriptor using same model
                 ↓
             Call register_selfie(event_id, embedding, model_version)
                 ↓
             Store embedding on authenticated membership
                 ↓
             Release camera stream and image resources
                 ↓
             Open My Photos
```

-   The selfie image MUST remain in browser memory and MUST NOT be
    uploaded.
-   Store only the descriptor, model version and consent timestamp.
-   If no face is detected, ask the guest to retry.
-   If multiple faces are detected, ask the guest to capture again.
-   The guest MUST be able to replace the stored embedding.
-   The guest MUST be able to delete their own stored face data.
-   The database operation MUST derive the user ID from `auth.uid()`.

### Similarity Search and Gallery

``` text
Guest opens My Photos
        ↓
Call get_my_photos(event_id)
        ↓
Database verifies authenticated membership
        ↓
Read caller's stored selfie embedding
        ↓
Filter photos/faces by event_id
        ↓
Compare compatible face vectors using Euclidean distance
        ↓
Group matches by photo_id and take minimum distance
        ↓
Apply provisional threshold T = 0.5
        ↓
Return unique matching photo metadata
        ↓
Client requests authorized signed URLs
        ↓
Render gallery
        ↓
Preview / select / download
```

-   Similarity search MUST execute in PostgreSQL.
-   The client MUST NOT fetch all event vectors and calculate matches
    locally.
-   The matching function MUST use the caller's stored selfie embedding.
-   Search MUST filter by event before applying the match threshold.
-   A photo is a match when at least one face is within the threshold.
-   Return one row per photo, ordered by its best matching distance.
-   Compare only compatible model versions.
-   Return only the metadata required by the gallery.
-   Use short-lived signed URLs for private Storage objects.
-   Exact search is the MVP strategy; do not add a vector index
    prematurely.

------------------------------------------------------------------------

## Supabase Database Schema

Enable pgvector in a migration. Use the extension schema consistently in
SQL and generated TypeScript/database types.

### `events`

  Column          Type          Notes
  --------------- ------------- -----------------------------
  `id`            uuid          Primary key, generated
  `host_id`       uuid          References `auth.users(id)`
  `name`          text          Required event name
  `join_code`     text          Unique, random join token
  `access_mode`   text          `link` or `allowlist`
  `created_at`    timestamptz   Creation timestamp

Constraints:

-   `host_id` MUST reference an authenticated user.
-   `access_mode` MUST be restricted to supported values.
-   `join_code` MUST be unique and non-null.

### `allowed_emails`

  Column       Type   Notes
  ------------ ------ --------------------------
  `event_id`   uuid   References events
  `email`      text   Normalized email address

Constraints:

-   Composite primary key: `(event_id, email)`.
-   Email MUST be trimmed and lowercased before storage.
-   Only the event host may manage the allowlist.

### `members`

  -----------------------------------------------------------------------
  Column                  Type                    Notes
  ----------------------- ----------------------- -----------------------
  `event_id`              uuid                    References events

  `user_id`               uuid                    References
                                                  `auth.users(id)`

  `selfie_embedding`      vector(128)             Nullable until selfie
                                                  registration

  `model_version`         text                    Model used for selfie
                                                  descriptor

  `consented_at`          timestamptz             Consent timestamp

  `created_at`            timestamptz             Membership creation
                                                  time
  -----------------------------------------------------------------------

Constraints:

-   Composite primary key: `(event_id, user_id)`.
-   A member can exist without a selfie embedding.
-   Only the authenticated member may register, replace or delete their
    own embedding.
-   Ordinary client reads MUST NOT expose selfie embeddings.
-   `model_version` MUST be present whenever `selfie_embedding` is
    present.

### `photos`

  Column          Type          Notes
  --------------- ------------- -------------------------------
  `id`            uuid          Primary key
  `event_id`      uuid          References events
  `uploader_id`   uuid          References `auth.users(id)`
  `path`          text          Private original object path
  `thumb_path`    text          Private thumbnail object path
  `sha256`        text          Hash of original bytes
  `created_at`    timestamptz   Record creation time

Constraints:

-   Unique constraint: `(event_id, sha256)`.
-   `path` MUST identify the original image object.
-   `thumb_path` MUST identify the thumbnail object.
-   Duplicate prevention is event-scoped.
-   A photo with no detected faces is valid and has no rows in `faces`.

### `faces`

  Column            Type          Notes
  ----------------- ------------- --------------------------------------------
  `id`              uuid          Primary key
  `photo_id`        uuid          References photos with `ON DELETE CASCADE`
  `embedding`       vector(128)   Face descriptor
  `model_version`   text          Recognition model version

Constraints:

-   One row represents one detected face.
-   A photo may have zero or many face rows.
-   `model_version` MUST be present.
-   Only authorized upload operations may insert face rows.
-   Ordinary client queries MUST NOT expose face embeddings.

### Relationships

``` text
auth.users
    ↓
events.host_id

auth.users
    ↓
members.user_id
    ↓
events.id

auth.users
    ↓
photos.uploader_id
    ↓
events.id
    ↓
photos.id
    ↓
faces.photo_id

events.id
    ↓
allowed_emails.event_id
```

### Required Indexes and Constraints

-   Primary keys on all tables.
-   Unique index on `events.join_code`.
-   Unique constraint on `photos(event_id, sha256)`.
-   Primary key on `members(event_id, user_id)`.
-   Primary key on `allowed_emails(event_id, email)`.
-   B-tree index on `photos(event_id)`.
-   B-tree index on `faces(photo_id)`.
-   B-tree index on `members(user_id)`.
-   Do not create HNSW or IVFFlat indexes for the MVP.

------------------------------------------------------------------------

## pgvector Matching

### Distance Metric

Use Euclidean distance consistently:

``` sql
face_embedding <-> selfie_embedding
```

Initial threshold:

``` text
T = 0.5
```

The threshold MUST be treated as a tunable model-specific value.
Validate it with representative event photos before the demonstration.

### Query Semantics

For a given member and event:

1.  Retrieve the member's selfie embedding and model version.
2.  Join `faces` to `photos`.
3.  Restrict to the requested event.
4.  Restrict to compatible model versions.
5.  Calculate Euclidean distance.
6.  Group by photo.
7.  Use the minimum face distance per photo.
8.  Return photos whose minimum distance is less than the threshold.
9.  Sort by ascending best distance.

Illustrative SQL:

``` sql
SELECT
    p.id,
    p.path,
    p.thumb_path,
    MIN(f.embedding <-> query_embedding) AS best_distance
FROM faces AS f
JOIN photos AS p ON p.id = f.photo_id
WHERE p.event_id = target_event_id
  AND f.model_version = target_model_version
GROUP BY p.id, p.path, p.thumb_path
HAVING MIN(f.embedding <-> query_embedding) < 0.5
ORDER BY best_distance ASC;
```

This query describes matching semantics. The actual exposed function
MUST obtain `query_embedding` and `target_model_version` from the
authenticated member's database record, not from arbitrary client input.

### Matching Function Contract

`get_my_photos(event_id)`:

  Input                Source                   Rule
  -------------------- ------------------------ ---------------------------------------
  `event_id`           Client                   Required; membership must be verified
  `user_id`            Auth context             MUST use `auth.uid()`
  `selfie_embedding`   `members`                Read internally
  `model_version`      `members`                Read internally
  threshold            Function configuration   Start at `0.5`

The function MUST reject:

-   Unauthenticated callers.
-   Users who are not event members.
-   Members without a registered selfie embedding.
-   Unsupported or incompatible model versions.

The function MUST return photo metadata only. It MUST NOT return face
vectors or other members' biometric data.

------------------------------------------------------------------------

## Supabase Storage

### Bucket

  -------------------------------------------------------------------------------------------------
  Bucket                  Path                                              Contents
  ----------------------- ------------------------------------------------- -----------------------
  `event-photos`          `events/{event_id}/photos/{photo_id}/original`    Original uploaded image

  `event-photos`          `events/{event_id}/photos/{photo_id}/thumbnail`   Thumbnail
  -------------------------------------------------------------------------------------------------

### Storage Rules

-   Bucket MUST be private.
-   Do not use public object URLs.
-   Original images and thumbnails MUST be stored separately.
-   Object paths MUST use generated event/photo IDs, not raw user
    filenames.
-   Uploads MUST be restricted to event members with upload permission.
-   Reads MUST be restricted to the host, uploader, or a member whose
    matching result authorizes that photo.
-   Storage policies MUST independently enforce access. Hiding paths in
    the frontend is not authorization.
-   Generate short-lived signed URLs after the application has
    established authorization.
-   Do not cache private photo responses in the service worker.
-   Event deletion MUST include Storage cleanup. A PostgreSQL cascade
    alone does not delete Storage objects.

### Storage Access Flow

``` text
Client requests photo
        ↓
Backend verifies event/photo access
        ↓
Caller authorized?
   ┌────┴────┐
  Yes        No
   ↓          ↓
Issue short  Reject
signed URL
   ↓
Client loads object
```

The exact Storage policy implementation depends on the final
photo-authorization function and schema. It MUST be implemented and
tested before the demo; do not replace it with public bucket access.

------------------------------------------------------------------------

## Authentication

-   Provider: Supabase Auth.
-   Methods: Email and password, or email magic link.
-   Browser client: Supabase JavaScript client.
-   Protected operations: event creation, event joining, event details,
    photo upload, selfie registration, matching, gallery and downloads.
-   Public routes: landing page and sign-in page.
-   Join links are not public photo-access grants. Sign-in and
    server-side membership validation remain required.
-   The authenticated user ID MUST be taken from the Supabase auth
    context.
-   Never trust `user_id`, email, host status or membership status
    supplied by the browser.

### Access Modes

  -----------------------------------------------------------------------
  Mode                                Join rule
  ----------------------------------- -----------------------------------
  `link`                              Authenticated user with valid join
                                      code can join

  `allowlist`                         Authenticated user's normalized
                                      account email must exist in
                                      `allowed_emails`
  -----------------------------------------------------------------------

Host-only operations:

-   Update event settings.
-   Manage allowed email addresses.
-   Delete the event.

Member operations:

-   View permitted event details.
-   Upload photos, subject to event membership.
-   Register or delete own selfie embedding.
-   Request own matching results.

A host may also upload photos and register a selfie. Roles are not
mutually exclusive.

------------------------------------------------------------------------

## Supabase Client Pattern

Use one browser Supabase client for the PWA. Do not introduce a
server-client pattern from a Next.js application; this project uses Vite
and does not have Next.js Server Components or Server Actions.

``` typescript
// src/lib/supabase-client.ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment configuration");
}

export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey,
);
```

Environment variables:

``` env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Rules:

-   The publishable/anon key is expected to be present in the browser
    and MUST be protected by RLS.
-   A service-role key MUST NEVER use a `VITE_` prefix or enter the
    frontend bundle.
-   All table access MUST be constrained by RLS.
-   Privileged operations MUST use narrowly scoped database functions
    and trusted auth context.
-   Do not create a second Supabase client for each component.

------------------------------------------------------------------------

## Face Model Pattern

The browser face model is loaded once and reused.

``` typescript
// Conceptual interface; exact model assets and API calls
// must follow the pinned @vladmandic/face-api version.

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

### Model Rules

-   Pin the package version and model asset version.
-   Load model assets from a stable, controlled location.
-   Do not load model weights separately for every image.
-   Do not block the entire application shell while the model loads.
-   Show model-loading and inference errors in the upload/selfie UI.
-   Validate descriptor length is exactly 128 before persistence.
-   Validate all descriptor values are finite numbers.
-   Use the same detection, alignment, preprocessing and descriptor
    model for uploaded images and selfies.
-   Store a model version string with every face row and member selfie
    embedding.
-   Do not compare incompatible model versions.
-   If the model cannot load, allow the user to retry. Server inference
    is not an MVP fallback.

### Processing Image and Original Image

``` text
Original file
    ├── SHA-256 → Duplicate key
    ├── Original blob → Private Storage → Download/preview
    ├── Resize (long edge <= 2048)
    │       ↓
    │   Face detection
    │       ↓
    │   128D descriptors → faces table
    └── Thumbnail → Private Storage → Gallery
```

The exact face-size minimum and crop fallback are unresolved tuning
decisions. Start with the selected library's supported detection
behavior and validate against group photographs. Do not silently claim
that all small faces will be recognized.

------------------------------------------------------------------------

## IndexedDB Queue Pattern

IndexedDB stores pending uploads and the data required to retry them.

### Queue Record

  Field              Type             Purpose
  ------------------ ---------------- ----------------------------------------
  `queueId`          string/UUID      Local queue identity
  `eventId`          string/UUID      Target event
  `uploaderId`       string/UUID      Authenticated uploader at enqueue time
  `sha256`           string           Original-file hash
  `originalBlob`     Blob             Original image bytes
  `thumbnailBlob`    Blob             Generated thumbnail
  `faceEmbeddings`   number\[\]\[\]   One vector per detected face
  `modelVersion`     string           Descriptor model version
  `status`           string           Queue state
  `attemptCount`     number           Retry count
  `lastError`        string/null      Last recoverable error
  `createdAt`        number           Local timestamp
  `updatedAt`        number           Local timestamp

### Queue States

  -----------------------------------------------------------------------
  State                               Meaning
  ----------------------------------- -----------------------------------
  `queued`                            Selected and waiting for processing

  `processing`                        Hash/image/face processing is
                                      running

  `ready_to_upload`                   Processing completed; waiting for
                                      network/upload slot

  `uploading`                         Storage/database persistence in
                                      progress

  `completed`                         Storage and database persistence
                                      completed

  `duplicate`                         Same event/hash already exists

  `failed`                            Non-recoverable or retry-exhausted
                                      error; user can retry where
                                      appropriate
  -----------------------------------------------------------------------

Transitions:

``` text
queued
  ↓
processing
  ↓
ready_to_upload
  ↓
uploading
  ├── success → completed
  ├── existing event/hash → duplicate
  └── recoverable error → ready_to_upload
```

Rules:

-   Persist state transitions in IndexedDB.
-   A reload MUST NOT lose a completed processing result that is waiting
    to upload.
-   A queue item MUST be scoped to its event.
-   Do not upload an item using a different authenticated user from the
    one expected without revalidating membership and uploader
    attribution.
-   Do not keep object URLs as persisted data; persist Blob data and
    recreate object URLs when needed.
-   Browser storage quota errors MUST be handled and shown to the user.
-   Queue processor MUST avoid concurrent processing of an unbounded
    number of full-resolution images.

------------------------------------------------------------------------

## Error Handling

  -----------------------------------------------------------------------
  Failure                             Required behavior
  ----------------------------------- -----------------------------------
  Invalid password                   Show a sign-in error and allow
                                      retrying or using an email link

  Magic link invalid/expired          Show sign-in error and allow
                                      requesting a new link

  Session missing                     Redirect to sign-in before
                                      protected operation

  Invalid join code                   Show event-not-found/invalid-link
                                      state

  Email not allowlisted               Reject join and explain access
                                      restriction

  Camera permission denied            Explain permission requirement and
                                      allow retry

  No face in selfie                   Ask guest to recapture

  Multiple faces in selfie            Ask guest to capture one face only

  Face model load failure             Keep item retryable; show model
                                      error

  Image decode failure                Mark that item failed; continue
                                      other files

  No faces in uploaded photo          Upload photo without face rows

  IndexedDB quota failure             Stop enqueueing and explain that
                                      local storage is unavailable/full

  Network unavailable                 Keep item queued; retry when
                                      online/app opens

  Storage upload fails                Preserve queue item and retry with
                                      same photo ID/path

  Database insert fails after Storage Retry idempotent persistence; do
  upload                              not create another logical photo

  Duplicate hash conflict             Mark queue item duplicate; do not
                                      create a second photo

  Matching RPC fails                  Keep gallery retryable and show
                                      error

  No matching photos                  Show empty state, not an error

  Signed URL expired                  Request a new authorized signed URL

  Unauthorized Storage read           Reject; never make bucket public as
                                      a workaround
  -----------------------------------------------------------------------

Errors MUST be logged sufficiently for debugging without logging raw
face embeddings, selfie image data, magic-link tokens or signed URLs.

------------------------------------------------------------------------

## PWA and Caching

-   Cache the application shell, manifest, icons and versioned static
    assets.
-   Do not cache authenticated API responses by default.
-   Do not cache private Storage objects in the service worker.
-   Do not cache selfie images or face embeddings in Cache Storage.
-   IndexedDB is used for the upload queue, not the service worker
    cache.
-   The application MUST work online without installation.
-   Offline functionality is limited to local photo selection,
    processing and queueing. Matching and downloads require
    connectivity.
-   Service-worker update behavior MUST not discard or reset IndexedDB
    queue data.

------------------------------------------------------------------------

## Testing

### Unit Tests

  -----------------------------------------------------------------------
  Area                                Cases
  ----------------------------------- -----------------------------------
  Hashing                             Stable SHA-256; same bytes produce
                                      same hash

  Image processing                    Aspect ratio preserved; no
                                      upscaling; invalid images handled

  Face service                        Zero/one/multiple faces; descriptor
                                      length; finite values

  Model compatibility                 Compatible versions accepted;
                                      incompatible versions rejected

  Queue                               Enqueue, duplicate event/hash,
                                      state persistence, retry

  Upload                              Idempotent retry and duplicate
                                      conflict handling

  Matching                            Group multiple face hits into one
                                      photo; threshold behavior

  Gallery                             Empty, loading, error and selection
                                      states
  -----------------------------------------------------------------------

### Database and Policy Tests

-   Unauthenticated event creation is rejected.
-   Link-mode join succeeds for a valid code.
-   Allowlist mode rejects an unlisted email.
-   Allowlist mode accepts a listed email.
-   Repeated membership insertion is idempotent.
-   Duplicate `(event_id, sha256)` photo insertion is rejected.
-   A non-member cannot read event photo metadata.
-   A member cannot read another member's selfie embedding.
-   Ordinary clients cannot list or read the `faces` table.
-   `get_my_photos` only searches the requested event.
-   `get_my_photos` returns no unmatched photos.
-   A member without a selfie cannot run matching.
-   A member cannot delete another member's face data.
-   Only the host can delete an event.
-   Unauthorized Storage reads are rejected.
-   Authorized photo access returns a short-lived signed URL.

### Manual Demo Tests

-   Use two or three real phones.
-   Create one event and join it from another account.
-   Test link and allowlist modes.
-   Upload group photographs with multiple faces.
-   Include side faces, glasses, low light and small faces.
-   Register a guest selfie and inspect My Photos.
-   Upload the same original file twice.
-   Drop network connectivity during an upload.
-   Refresh/reopen the app and restore connectivity.
-   Test a low-end phone with a larger batch.
-   Test unauthorized access using another account.

------------------------------------------------------------------------

## Unresolved Decisions

The following must be explicitly selected or validated during
implementation. AI coding agents MUST NOT invent these choices silently.

  -----------------------------------------------------------------------
  Decision                            Current status
  ----------------------------------- -----------------------------------
  Router library                      Unresolved; choose a lightweight
                                      Vite-compatible router

  QR-code package                     Unresolved

  Exact face-api model asset and      Must be pinned and verified
  version                             

  Model asset hosting location        Unresolved

  Exact minimum usable face size      Tune with event photographs

  Supabase project region and         Environment decision
  deployment project                  

  Static PWA hosting provider         Unresolved

  Final SQL function signatures and   Define in migrations
  grants                              

  Exact Storage policy implementation Define and test with photo
                                      authorization

  Partial-upload cleanup strategy     Implement a simple retry/cleanup
                                      path

  Bulk download behavior              MVP may download selected files
                                      individually; ZIP deferred
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## Invariants

Rules the AI coding agent MUST NEVER violate:

-   The frontend is Vite + React + TypeScript, not Next.js.
-   Supabase is the only backend for the MVP.
-   Browser inference is the only face-embedding generation path in the
    MVP.
-   No Python worker, AI inference Edge Function or separate vector
    database is introduced.
-   `photos(event_id, sha256)` is unique.
-   SHA-256 is calculated from original file bytes.
-   Original photos are retained separately from compressed processing
    copies and thumbnails.
-   Face descriptors and selfie descriptors use the same compatible
    model and preprocessing.
-   Descriptor dimension is validated as 128 before database insertion.
-   Model version is stored with every descriptor.
-   Incompatible model versions are never compared.
-   Matching runs in PostgreSQL using pgvector, not in the browser.
-   Matching is always scoped to an event and authenticated membership.
-   A photo is returned once even if multiple faces match.
-   The initial distance metric is Euclidean (`<->`) and threshold is
    provisionally `0.5`.
-   Do not add vector indexes before the MVP requires them.
-   The guest selfie image is never uploaded or stored by the MVP.
-   The guest selfie embedding is stored on that guest's event
    membership.
-   Members cannot read other members' embeddings.
-   Ordinary clients cannot read the `faces` table.
-   Every application table has RLS enabled.
-   Storage remains private.
-   Signed URLs are short-lived and issued only after authorization.
-   The service-role key is never exposed to the browser.
-   Queue state is persisted in IndexedDB.
-   Upload retries reuse the same logical photo identity and are
    idempotent.
-   The app does not rely solely on Background Sync.
-   Service-worker caching never includes private photo or biometric
    data.
-   Components contain no direct database or IndexedDB operations.
-   Database changes are made through versioned migrations.
-   Do not weaken RLS or Storage policies to make a feature work.
-   Do not implement out-of-scope production features without explicit
    approval.
