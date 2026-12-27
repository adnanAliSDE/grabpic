# GrabPic --- Project Overview

> **Purpose:** This document is the product and engineering brief for
> building the GrabPic MVP with AI coding tools such as OpenAI Codex and
> GitHub Copilot.
>
> **Product promise:** Upload event photos once. Guests take a selfie
> and find the event photos in which they appear.

## 1. Product summary

GrabPic is a web-based event photo-sharing application. After an event,
contributors upload photographs to a shared event. A guest joins the
event, gives consent, captures a selfie, and receives a gallery
containing photographs in which the guest appears.

The MVP is deliberately focused. It must demonstrate the complete
journey from event creation through photo upload to face-based photo
discovery. It is not intended to be a production-scale biometric
platform.

### 1.1 Problem

After an event, photographs are scattered across many phones. Sharing
them is inconvenient, and finding the photographs containing one
particular person is time-consuming.

### 1.2 Users and roles

A single account may hold more than one role in an event.

-   **Host:** creates an event, configures access, shares the event link
    or QR code, and manages the event.
-   **Contributor:** uploads photographs to an event. A host may also
    contribute.
-   **Guest:** joins an event, provides a selfie for matching, and
    browses/downloads matched photographs. A guest may also be a
    contributor.

### 1.3 MVP success criteria

The MVP is successful when a demonstrator can:

1.  Create an account or sign in with an email and password, or use an email magic link.
2.  Create an event.
3.  Share an event link and QR code.
4.  Join an event using either link-based access or an allowed-email
    list.
5.  Select and upload multiple photographs.
6.  See upload progress and duplicate detection.
7.  Capture a selfie and save its face embedding.
8.  Open **My Photos** and see photographs containing a matching face.
9.  Preview and download one or all matched photographs.
10. Demonstrate that a queued upload can resume after connectivity
    returns.

The core demo should work on a modern mobile browser without requiring a
native app installation.

------------------------------------------------------------------------

## 2. Scope boundaries

### 2.1 In scope

-   Progressive Web App (PWA).
-   Vite, React and TypeScript.
-   Supabase Auth using email passwords and magic links.
-   Supabase PostgreSQL and pgvector.
-   Supabase private Storage bucket.
-   Browser-side image processing and face embedding generation.
-   IndexedDB upload queue.
-   Event creation and joining.
-   Public-link and email-allowlist access modes.
-   Face similarity search scoped to one event.
-   Photo gallery, preview and downloads.
-   Basic consent and face-data deletion.
-   Vitest tests for important logic.

### 2.2 Explicitly out of scope for the MVP

Do not build these unless the project owner explicitly changes scope:

-   Native Android or iOS applications.
-   Nearby Share or device-to-device transfer.
-   Video uploads.
-   Server-side face embedding generation or an AI inference worker.
-   A separate Python inference service.
-   HNSW/IVFFlat vector indexing or other premature search optimization.
-   Perceptual-hash near-duplicate detection.
-   Server-generated ZIP archives.
-   Advanced liveness detection or identity verification.
-   Complex moderation, reporting, billing or subscription features.
-   Automatic event expiry and retention automation.
-   Large-scale observability infrastructure.
-   Multi-region deployment.

### 2.3 MVP security baseline

Although advanced security hardening is deferred, the demo must not
expose private photos or users' biometric embeddings.

Minimum requirements:

-   Supabase Auth is required for event actions.
-   RLS is enabled on all application tables.
-   Storage bucket is private.
-   Client-side code never contains the Supabase service-role key.
-   Guests cannot read other members' selfie embeddings or the faces
    table directly.
-   Photo access is checked by the backend and Storage policies.
-   Event membership is checked before event data is returned.
-   Consent is requested before generating and storing a selfie
    embedding.
-   A guest can delete their own selfie embedding.
-   Host deletion of an event removes its associated data and files, or
    uses a clearly documented cleanup process.

This is a demonstration-level baseline, not a claim of production-grade
biometric security.

------------------------------------------------------------------------

## 3. Technology stack

  ------------------------------------------------------------------------
  Layer                   Technology               Responsibility
  ----------------------- ------------------------ -----------------------
  Frontend                Vite + React +           PWA and user interface
                          TypeScript               

  Styling                 Tailwind CSS v4 with    Responsive UI and
                          shared `@theme` tokens  design tokens

  Authentication          Supabase Auth            Email and password,
                                                   or magic-link sign-in

  Database                Supabase PostgreSQL      Events, memberships,
                                                   photos and faces

  Vector search           pgvector                 Store and compare face
                                                   embeddings

  File storage            Supabase Storage         Original photographs
                                                   and thumbnails

  Browser face processing `@vladmandic/face-api`   Face detection and
                                                   128-dimensional
                                                   descriptors

  Local queue             IndexedDB                Persist selected photos
                                                   and upload state

  QR code                 A small maintained       Render event join QR
                          QR-code library          

  Tests                   Vitest                   Unit and
                                                   integration-level
                                                   frontend tests

  PWA                     Web App Manifest +       Installable/cached app
                          service worker           shell; installation is
                                                   not required
  ------------------------------------------------------------------------

### 3.1 Important model compatibility rule

The browser is the only face-embedding inference environment in the MVP.

Use the same face-recognition model and model weights for:

-   Faces detected in contributor photographs.
-   The guest's selfie.

Record a model identifier/version with stored embeddings. Do not compare
vectors generated by incompatible models or preprocessing pipelines.

A 128-dimensional vector from another model is not automatically
compatible merely because it has the same dimensions.

### 3.2 Supabase configuration

Use environment variables:

``` env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

The anon/publishable key may be used by the browser with RLS correctly
configured. Never expose a service-role key through a `VITE_` variable
or frontend bundle.

Provide `.env.example` with empty placeholders. Do not commit real
credentials.

------------------------------------------------------------------------

## 4. Main user journeys

### 4.1 Host journey

1.  Host opens GrabPic.
2.  Host creates an account or signs in with an email and password, or requests an email sign-in link.
3.  Host selects **Create event**.
4.  Host enters the event name.
5.  Host chooses an access mode:
    -   **Anyone with the link:** a signed-in user with the join link
        can request membership.
    -   **Allowed email addresses:** only signed-in users whose email is
        on the event allowlist can join.
6.  App creates the event and a high-entropy, unguessable join code.
7.  App displays a shareable URL and QR code.
8.  Host can view event details and upload photographs.
9.  Host can delete the event.

### 4.2 Guest journey

1.  Guest scans the QR code or opens the shared link.
2.  App requires sign-in.
3.  Guest selects **Join event**.
4.  Backend validates the join code and access mode.
5.  If the event uses an allowlist, backend checks the authenticated
    account's email against the allowed email list.
6.  Guest is shown a clear explanation of face processing and storage.
7.  Guest explicitly consents.
8.  Guest captures a selfie using the live camera.
9.  Browser detects a face and generates the face embedding.
10. App saves the embedding against that user's event membership.
11. Guest opens **My Photos**.
12. App requests matching photo records from a database function.
13. Guest previews, selects and downloads photographs.

The selfie image should be processed in browser memory and should not be
uploaded or retained by the MVP. Persist the embedding, not the selfie
image.

### 4.3 Contributor journey

1.  Contributor opens an event link and signs in.
2.  Contributor joins the event.
3.  Contributor selects multiple image files.
4.  App creates queue entries in IndexedDB.
5.  Each image is hashed, processed and prepared for upload.
6.  App displays per-photo states:
    -   Queued
    -   Processing
    -   Uploading
    -   Done
    -   Duplicate
    -   Failed / Retry available
7.  When online, queued items upload.
8.  Photo metadata and face records are saved.
9.  Contributor can leave and return; pending queue entries remain
    available in the same browser.

------------------------------------------------------------------------

## 5. Functional requirements

### FR-01: Authentication

-   Use Supabase email password authentication and email magic links.
-   Protect event creation, joining, uploading and gallery routes.
-   Restore the authenticated session on page reload.
-   Provide sign-out.
-   Handle invalid credentials, account confirmation, and expired or invalid magic links with useful messages.

**Acceptance criteria**

-   An unauthenticated user cannot create an event or access member-only
    event data.
-   A valid magic link signs the user in.
-   A valid email and password signs the user in, and a new user can create an account with an email and password.
-   A refreshed page restores the session when the Supabase session is
    still valid.

### FR-02: Event creation

Event fields:

-   Event name.
-   Host user ID.
-   Join code.
-   Access mode.
-   Creation timestamp.

Generate join codes using a cryptographically secure random source. Do
not use sequential IDs or predictable event identifiers as access
tokens.

**Acceptance criteria**

-   An authenticated user can create an event.
-   The creator is recognized as the host.
-   A unique join code and shareable URL are produced.
-   The host can view the event's QR code.

### FR-03: Event joining and access modes

Support two access modes:

1.  `link`: any authenticated user with the valid join code may join.
2.  `allowlist`: only an authenticated user whose email is on the
    event's allowed-email list may join.

Implement joining through a database function such as
`join_event(join_code)`. The function must use the authenticated user
identity and validate the access mode on the server. Do not trust a
client-provided `user_id` or email as proof of identity.

**Acceptance criteria**

-   A valid link-mode join succeeds for a signed-in user.
-   An unlisted email is rejected in allowlist mode.
-   A listed email can join.
-   Repeated joins are idempotent and do not create duplicate
    memberships.
-   A user cannot join an event by guessing its database UUID; the join
    code is required.

### FR-04: Photo selection and processing

Support multiple image selection from the browser's file picker.

For each image:

1.  Read the original file.
2.  Calculate SHA-256 from the original file bytes.
3.  Check the local queue for the same event/hash.
4.  Check the backend for an existing event/hash where practical.
5.  Create a resized processing copy with a maximum long edge of
    approximately 2048 pixels.
6.  Create a smaller thumbnail.
7.  Detect all usable faces in the processing image.
8.  Generate one 128-dimensional descriptor per detected face.
9.  Save the queue item and processing results in IndexedDB.
10. Upload when online.

Keep the original image available for the final photo and downloads. The
compressed processing copy is for face detection/embedding generation;
it should not silently replace the original unless the product
explicitly chooses an image-quality trade-off.

**Image processing considerations**

-   Preserve aspect ratio.
-   Do not upscale small images.
-   Handle EXIF orientation correctly.
-   Handle unsupported, corrupt and extremely large files gracefully.
-   Limit processing concurrency to avoid exhausting mobile memory.
-   Release object URLs and temporary image resources.
-   If no face is detected, the photo can still be uploaded, but it has
    no face rows.
-   If a detected face is too small or low quality, it may be skipped;
    avoid inventing an embedding.
-   Do not block the entire batch because one image fails.

### FR-05: Duplicate prevention

Use SHA-256 of the original file bytes as the exact-duplicate key.

Database constraint:

``` sql
UNIQUE (event_id, sha256)
```

The same original file uploaded twice to the same event must result in
one photo record.

The same file may legitimately exist in two different events.

The client-side queue should also prevent adding the same event/hash
more than once while it is queued or uploading.

Handle simultaneous uploads safely. A preflight lookup alone is not
sufficient; the database unique constraint is authoritative.

### FR-06: Upload queue and retry

Use IndexedDB for durable local queue state.

Suggested queue fields:

-   `queue_id`
-   `event_id`
-   `uploader_id`
-   `sha256`
-   `original_blob`
-   `thumbnail_blob`
-   `face_embeddings`
-   `model_version`
-   `status`
-   `attempt_count`
-   `last_error`
-   `created_at`
-   `updated_at`

Use a small, controlled worker loop rather than processing every
selected image simultaneously.

Recommended states:

-   `queued`
-   `processing`
-   `ready_to_upload`
-   `uploading`
-   `completed`
-   `duplicate`
-   `failed`

The queue should survive refreshes and browser restarts where IndexedDB
data remains available.

When connectivity returns, retry pending items. Do not rely exclusively
on Background Sync; browser support and execution behavior vary. Also
attempt synchronization when the app opens and when the browser reports
that it is online.

Retries must be idempotent. A retry must not create duplicate photo or
face records.

### FR-07: Upload storage and database records

Use a private Supabase Storage bucket, for example `event-photos`.

Suggested storage layout:

``` text
events/{event_id}/photos/{photo_id}/original
events/{event_id}/photos/{photo_id}/thumbnail
```

Use generated IDs in paths. Do not use user-supplied filenames as
trusted storage paths.

Recommended upload sequence:

1.  Create or reserve a photo record using an idempotent backend
    operation, or otherwise establish a stable photo ID.
2.  Upload original and thumbnail objects.
3.  Insert face rows using the stable photo ID.
4.  Mark processing/upload state complete.

Because Storage operations and PostgreSQL transactions are not one
atomic transaction, implement cleanup or retry handling for partial
failures. For the MVP, a simple, documented recovery path is acceptable.

Do not mark a photo fully complete until the expected storage objects
and database records are present.

### FR-08: Selfie capture and embedding

-   Request camera permission only when the guest starts the selfie
    flow.
-   Explain why the selfie is used before asking for consent.
-   Capture using the live camera interface.
-   Detect a usable face.
-   If no face or multiple ambiguous faces are detected, ask the guest
    to try again.
-   Generate the embedding with the same model used for contributor
    photographs.
-   Store the embedding on the guest's membership record for that event.
-   Do not upload or persist the selfie image.
-   Allow the guest to replace their selfie embedding.
-   Provide a **Delete my face data** action.

### FR-09: Similarity matching

Use PostgreSQL with pgvector.

For the MVP:

-   Use Euclidean distance (`<->`) consistently.
-   Start with a provisional threshold of `0.5`.
-   Filter by `event_id` before considering matches.
-   A photo matches if at least one face in that photo is within the
    threshold of the member's selfie embedding.
-   Return each photo once.
-   Sort by the best (minimum) matching distance.
-   Do not create a vector index initially; exact search is sufficient
    for a small demonstration event.

The threshold is provisional. Test it with actual event photographs and
tune it based on false matches and missed matches. Do not describe `0.5`
as universally correct.

Example query concept:

``` sql
SELECT
    p.id,
    MIN(f.embedding <-> query_embedding) AS best_distance
FROM faces AS f
JOIN photos AS p ON p.id = f.photo_id
WHERE p.event_id = target_event_id
GROUP BY p.id
HAVING MIN(f.embedding <-> query_embedding) < 0.5
ORDER BY best_distance ASC;
```

The production function should obtain the authenticated user's stored
selfie embedding internally rather than accepting an arbitrary guest
embedding from the caller. It must verify event membership before
searching.

### FR-10: My Photos gallery

-   Show only photos returned by the authorized matching function.
-   Display thumbnails first.
-   Open a larger preview when selected.
-   Support selecting individual photos.
-   Support downloading one photo.
-   Support downloading all selected/matched photos.
-   Use short-lived signed URLs for private Storage objects.
-   Show useful empty, loading and error states.

For the MVP, bulk download may download selected files individually. A
server-generated ZIP is deferred.

### FR-11: QR code and share link

-   Construct a URL containing the join code, not privileged
    credentials.
-   Render a QR code for that URL.
-   Provide a copy-link action.
-   The link must still require sign-in.
-   The backend must validate the join code and access mode.

### FR-12: PWA and offline behavior

-   Provide a web app manifest.
-   Cache the application shell and static assets using a service
    worker.
-   Do not cache private photo responses or authenticated API responses
    indiscriminately.
-   Allow contributors to select and queue photographs while offline,
    subject to browser storage availability.
-   Matching and downloads require a network connection.
-   Display offline/online status and explain when queued items are
    waiting to sync.

------------------------------------------------------------------------

## 6. Data model

The initial relational model has five core tables. Add supporting
columns where required, but avoid building a generalized permissions or
job framework for the MVP.

### 6.1 `events`

  Column          Type          Notes
  --------------- ------------- ----------------------------------
  `id`            uuid          Primary key
  `host_id`       uuid          References `auth.users(id)`
  `name`          text          Event name
  `join_code`     text          Unique, random, unguessable code
  `access_mode`   text/enum     `link` or `allowlist`
  `created_at`    timestamptz   Default current time

### 6.2 `allowed_emails`

  Column       Type   Notes
  ------------ ------ -----------------------------
  `event_id`   uuid   References events
  `email`      text   Normalize before comparison

Use a composite primary key on `(event_id, normalized_email)`.

### 6.3 `members`

  Column               Type          Notes
  -------------------- ------------- ------------------------------
  `event_id`           uuid          References events
  `user_id`            uuid          References auth.users
  `selfie_embedding`   vector(128)   Nullable until selfie setup
  `model_version`      text          Model used for the embedding
  `consented_at`       timestamptz   Consent timestamp
  `created_at`         timestamptz   Membership creation

Primary key: `(event_id, user_id)`.

A membership may exist before a selfie is registered.

### 6.4 `photos`

  Column          Type          Notes
  --------------- ------------- ------------------------
  `id`            uuid          Primary key
  `event_id`      uuid          References events
  `uploader_id`   uuid          References auth.users
  `path`          text          Original object path
  `thumb_path`    text          Thumbnail object path
  `sha256`        text          Hash of original bytes
  `created_at`    timestamptz   Upload creation time

Unique constraint: `(event_id, sha256)`.

### 6.5 `faces`

  Column            Type          Notes
  ----------------- ------------- ---------------------------------------
  `id`              uuid          Primary key
  `photo_id`        uuid          References photos with cascade delete
  `embedding`       vector(128)   Face descriptor
  `model_version`   text          Recognition model version

One photo can have zero, one or many face records.

### 6.6 Relationship overview

``` text
auth.users
  |                 |
  |                 +---- events.host_id
  |
  +---- members ---- events
  |
  +---- photos.uploader_id ---- events
                                  |
                                  +---- photos
                                          |
                                          +---- faces

events ---- allowed_emails
```

Use foreign keys, appropriate indexes for relational filters, and
cascade behavior deliberately. Do not cascade-delete an event's Storage
objects automatically through a database foreign key; Storage cleanup
needs an explicit operation.

------------------------------------------------------------------------

## 7. Backend functions and API responsibilities

Prefer a small number of clear database functions and Storage
operations. Avoid exposing privileged table access to the browser.

Suggested operations:

  ----------------------------------------------------------------------------------------------------
  Operation                                                        Responsibility
  ---------------------------------------------------------------- -----------------------------------
  `create_event(...)` or direct RLS-protected insert               Create event and host membership

  `join_event(join_code)`                                          Validate join code/access mode and
                                                                   create membership

  `get_event_details(event_id)`                                    Return event details to an
                                                                   authorized member

  `register_selfie(event_id, embedding, model_version, consent)`   Save the authenticated member's
                                                                   embedding

  `delete_my_face_data(event_id)`                                  Clear the authenticated member's
                                                                   embedding and consent metadata as
                                                                   defined by the product

  `get_my_photos(event_id)`                                        Search using the stored member
                                                                   embedding and return matching photo
                                                                   metadata

  `create_photo_record(...)`                                       Create an idempotent photo record

  `add_photo_faces(photo_id, embeddings, model_version)`           Insert face descriptors for an
                                                                   authorized uploader

  `delete_event(event_id)`                                         Host-only event deletion and
                                                                   associated Storage cleanup
  ----------------------------------------------------------------------------------------------------

The exact implementation may use Supabase RPC/database functions,
RLS-protected table operations, and Storage APIs. Keep privileged
operations server-side.

### 7.1 Matching function behavior

`get_my_photos(event_id)` should:

1.  Read `auth.uid()`.
2.  Confirm the caller is a member of the event.
3.  Read only that member's selfie embedding and model version.
4.  Reject the request if no selfie embedding exists.
5.  Search faces joined to photos where `photos.event_id` equals the
    requested event.
6.  Compare only compatible model versions.
7.  Group by photo and calculate minimum distance.
8.  Apply the provisional threshold.
9.  Return unique photo IDs, thumbnail paths, original paths or other
    minimum metadata.
10. Ensure the caller is permitted to access returned photo objects.

Do not return face vectors or other members' biometric data.

### 7.2 Storage authorization

The Storage bucket must be private. Use policies that check the event
and photo relationship and the caller's permission. Do not assume that
hiding a URL in the frontend is authorization.

Issue short-lived signed URLs only after authorization. Avoid exposing
permanent public URLs.

------------------------------------------------------------------------

## 8. Frontend structure

Use a straightforward feature-oriented structure. Do not over-abstract a
small MVP.

Suggested layout:

``` text
grabpic/
├── public/
│   ├── icons/
│   └── manifest.webmanifest
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── providers/
│   ├── components/
│   │   ├── layout/
│   │   ├── feedback/
│   │   └── ui/
│   ├── features/
│   │   ├── auth/
│   │   ├── events/
│   │   ├── members/
│   │   ├── uploads/
│   │   ├── face-matching/
│   │   └── gallery/
│   ├── lib/
│   │   ├── supabase/
│   │   └── face-model/
│   ├── services/
│   │   ├── event-service.ts
│   │   ├── upload-service.ts
│   │   ├── matching-service.ts
│   │   └── storage-service.ts
│   ├── repositories/
│   │   ├── event-repository.ts
│   │   ├── photo-repository.ts
│   │   └── member-repository.ts
│   ├── db/
│   │   └── indexeddb/
│   ├── hooks/
│   ├── types/
│   ├── utils/
│   └── main.tsx
├── supabase/
│   ├── migrations/
│   └── config.toml
├── tests/
├── .env.example
├── package.json
└── README.md
```

This is a suggested starting point, not a requirement to create empty
folders. Create modules when their functionality is implemented.

### 8.1 Architecture rules

-   React components should not contain raw Supabase queries.
-   Components should call feature hooks or services.
-   Services coordinate application use cases.
-   Repositories encapsulate Supabase database access.
-   Image processing and face-model code should be isolated from UI
    components.
-   IndexedDB access should be encapsulated behind a queue/repository
    module.
-   Keep TypeScript types for database records and application-level
    models.
-   Do not create a large generic framework or dependency-injection
    system.
-   Keep error handling explicit and user-readable.

------------------------------------------------------------------------

## 9. Suggested routes and screens

  ------------------------------------------------------------------------------
  Route                          Screen                  Access
  ------------------------------ ----------------------- -----------------------
  `/`                            Landing / dashboard     Signed-in or public
                                                         shell

  `/events`                      My events               Authenticated

  `/auth`                        Email sign-in           Public

  `/events/new`                  Create event            Authenticated

  `/events/:eventId`             Event overview          Event member

  `/join/:joinCode`              Join event              Authenticated

  `/events/:eventId/upload`      Upload photographs      Event member with
                                                         upload permission

  `/events/:eventId/selfie`      Consent and selfie      Event member
                                 capture                 

  `/events/:eventId/my-photos`   Matched gallery         Event member with
                                                         selfie
  ------------------------------------------------------------------------------

A host may also be a contributor and guest. Do not make roles mutually
exclusive.

### 9.1 Essential UI states

Every network-backed screen should account for:

-   Initial loading.
-   Empty state.
-   Success state.
-   Recoverable error.
-   Permission denied.
-   Offline state where relevant.

Upload UI must show progress per photo and an overall batch summary.

------------------------------------------------------------------------

## 10. Testing strategy

Use Vitest for unit tests and appropriate Supabase local/test setup for
database and policy tests where practical.

Write tests before or alongside implementation for critical logic.

### 10.1 Unit tests

-   SHA-256 hashing produces stable output.
-   Same file bytes produce the same hash.
-   Image resizing preserves aspect ratio and does not upscale.
-   Queue prevents duplicate event/hash entries.
-   Queue state survives reload/reinitialization.
-   Retry logic increments attempts and does not lose the item.
-   Face processing handles zero, one and multiple detected faces.
-   Embedding dimension validation rejects invalid vectors.
-   Model-version compatibility is enforced.
-   Matching result grouping returns one photo even if multiple faces
    match.

### 10.2 Backend tests

-   Event creation requires authentication.
-   Link-mode joining succeeds for a valid code.
-   Allowlist mode rejects an unlisted email.
-   Allowlist mode accepts a listed email.
-   Duplicate membership insertion is safe.
-   Duplicate photo insertion is blocked by `(event_id, sha256)`.
-   Non-members cannot read event photos.
-   Users cannot read other members' selfie embeddings.
-   `get_my_photos` only searches the requested event.
-   `get_my_photos` does not return unmatched photos.
-   A user without a registered selfie cannot search.
-   A user cannot delete another user's face data.
-   Only the host can delete the event.

### 10.3 Manual demonstration checklist

Use two or three real phones if possible.

-   Create an event on one device.
-   Join from another device using its QR code.
-   Test both access modes.
-   Upload a small batch of group photographs.
-   Include photographs with side faces, glasses, different lighting and
    different face sizes.
-   Register a guest selfie.
-   Confirm that the guest sees matching photographs.
-   Confirm that unrelated photographs are not returned.
-   Upload the same original file twice and confirm one photo record.
-   Drop network connectivity during upload.
-   Reopen the app and confirm pending queue items remain.
-   Restore connectivity and confirm uploads complete.
-   Try accessing a private photo as a non-member.
-   Test on a lower-end phone and observe memory/performance.

Do not claim a particular recognition accuracy from a handful of demo
images. Record observed results and known limitations.

------------------------------------------------------------------------

## 11. Implementation sequence

Build vertically: each phase should leave a usable, testable part of the
product.

### Phase 1 --- Foundation

-   Initialize Vite + React + TypeScript.
-   Configure routing and basic responsive layout.
-   Configure Supabase client and environment variables.
-   Implement email password and magic-link authentication.
-   Add initial SQL migration and RLS policies.
-   Implement event creation and event joining.
-   Implement QR and share link.

**Done when:** a host can sign in, create an event, share it, and
another signed-in user can join according to the selected access mode.

### Phase 2 --- Photo pipeline

-   Implement IndexedDB queue.
-   Implement SHA-256.
-   Implement image orientation handling, resize and thumbnail creation.
-   Load the face model.
-   Detect faces and generate descriptors.
-   Save processing output in the queue.
-   Upload original and thumbnail to private Storage.
-   Insert photo and face records idempotently.
-   Implement progress, duplicate and retry UI.

**Done when:** a contributor can upload multiple photos, each photo is
stored once per event, and its detected face descriptors are persisted.

### Phase 3 --- Selfie and matching

-   Implement consent screen.
-   Implement live camera capture.
-   Generate selfie embedding.
-   Save embedding to the member record.
-   Implement the database matching function.
-   Implement My Photos gallery.
-   Implement preview and individual downloads.

**Done when:** a guest can register a selfie and see only the event
photographs returned by the matching function.

### Phase 4 --- Offline behavior and demo polish

-   Persist pending upload work in IndexedDB.
-   Resume pending work on app open and online event.
-   Add service worker and app-shell caching.
-   Add QR/share polish.
-   Improve empty, loading and error states.
-   Test on multiple phones.
-   Fix demo-blocking issues.

**Done when:** a photo selected while offline remains queued and uploads
after connectivity returns; the main demo flow works end-to-end.

------------------------------------------------------------------------

## 12. Recognition quality and known limitations

The face-recognition threshold is model- and dataset-dependent.

Start with Euclidean distance threshold `0.5` only as an initial
experiment. Validate it against real event photographs.

Track at least:

-   Correctly returned photographs.
-   Missed photographs containing the guest.
-   Incorrectly returned photographs.
-   Performance on small faces and group shots.

The product's initial goal is to retrieve the guest's photographs. Do
not optimize the system solely for a low threshold or solely for fewer
false matches without observing the user experience.

Known limitations to document in the demo/PPT:

-   A person may submit another person's picture as a selfie.
-   Browser model performance varies by device.
-   Very small, obscured or profile faces may not be detected reliably.
-   Different model versions cannot safely be mixed without
    compatibility validation or reprocessing.
-   Client-generated embeddings are not independently verified in the
    MVP.
-   Browser storage can be cleared or evicted by the operating system.
-   Offline queueing does not guarantee background upload after the
    browser is closed.
-   Face similarity is not identity verification.

------------------------------------------------------------------------

## 13. Future roadmap --- do not implement in the MVP

These are possible future improvements to explain in the presentation.

### Reliability and scale

-   Server-side face processing worker.
-   Resumable uploads.
-   Job queue and dead-letter handling.
-   HNSW vector index.
-   Server-generated ZIP downloads.
-   Automatic event expiration and storage cleanup.
-   Near-duplicate detection using perceptual hashes.

### Recognition quality

-   Evaluate alternative face-recognition models.
-   Improve small-face handling.
-   Add face-quality filtering.
-   Reprocess all embeddings when changing models.
-   Build a labeled evaluation dataset and tune thresholds.

### Security and privacy

-   Stronger selfie liveness checks.
-   More comprehensive consent and retention controls.
-   Auditing and abuse monitoring.
-   Rate limiting and upload quotas.
-   More detailed access reviews and security testing.
-   Configurable deletion/retention policies.

### Product improvements

-   Host dashboard and upload analytics.
-   Event moderation.
-   Better contributor attribution.
-   Download selections and ZIP packaging.
-   Notifications when new photos are uploaded.

------------------------------------------------------------------------

## 14. Instructions for Codex and GitHub Copilot

AI coding agents should treat this document as the product source of
truth.

### 14.1 Working rules

1.  Read this file before making architectural changes.
2.  Implement only the current MVP scope.
3.  Do not add a server-side AI worker, native app, video support or
    vector index unless explicitly requested.
4.  Do not replace Supabase, pgvector, IndexedDB or the selected browser
    face model without asking.
5.  Do not invent Supabase capabilities. Check the installed SDK version
    and official documentation when an API is uncertain.
6.  Do not expose service-role credentials or face embeddings to
    ordinary client queries.
7.  Add or update tests for important behavior.
8.  Use SQL migrations for database changes; do not rely on undocumented
    manual dashboard edits.
9.  Keep migrations, TypeScript types and application code consistent.
10. Do not silently weaken RLS or Storage policies to make a failing
    feature work.
11. Handle errors and loading states; do not leave placeholder buttons
    that appear functional.
12. Prefer small, reviewable changes over a large rewrite.
13. After each phase, report files changed, tests run, known issues and
    the next recommended task.
14. Ask before making a decision that changes product scope, data
    ownership, recognition model or security boundaries.

### 14.2 Recommended agent workflow

For each feature:

1.  Read the relevant requirements and inspect the existing repository.
2.  Summarize the intended implementation briefly.
3.  Identify database, UI and service changes.
4.  Write tests for important logic first.
5.  Implement the smallest complete solution.
6.  Run tests, type checking and build.
7.  Fix failures rather than suppressing them.
8.  Update documentation and report what remains.

### 14.3 Do not do these things

-   Do not put Supabase queries directly in every React component.
-   Do not create a second backend or a separate Python service for the
    MVP.
-   Do not generate embeddings from different models and compare them as
    if they were compatible.
-   Do not store the guest's selfie image when only the embedding is
    required.
-   Do not download all event embeddings to the browser for matching.
-   Do not expose the `faces` table to ordinary member reads.
-   Do not rely on client-side duplicate checks as the only duplicate
    protection.
-   Do not assume Background Sync works consistently across mobile
    browsers.
-   Do not make private Storage objects public to simplify image
    display.
-   Do not claim that a similarity threshold guarantees identity.

------------------------------------------------------------------------

## 15. Definition of done

The MVP is ready for demonstration when all of the following are true:

-   [ ] Host can sign in.
-   [ ] Host can create an event.
-   [ ] Host can choose link or allowlist access.
-   [ ] Event link and QR code work.
-   [ ] Another user can sign in and join.
-   [ ] An unlisted email is rejected in allowlist mode.
-   [ ] Contributor can select multiple photos.
-   [ ] Photos are hashed and exact duplicates are blocked.
-   [ ] Images are resized for processing and thumbnails are created.
-   [ ] Face descriptors are generated in the browser.
-   [ ] Original images and thumbnails upload to private Storage.
-   [ ] Photo and face records are persisted.
-   [ ] Upload queue survives a page refresh.
-   [ ] Guest can consent and capture a selfie.
-   [ ] Selfie embedding is saved against event membership.
-   [ ] Guest can open My Photos.
-   [ ] Matching is performed in PostgreSQL using pgvector.
-   [ ] Gallery contains only returned, authorized matches.
-   [ ] Guest can preview and download photographs.
-   [ ] Guest can delete their own stored face embedding.
-   [ ] Basic RLS and Storage access tests pass.
-   [ ] Main flow has been tested on real mobile browsers.

## 16. Product principle

**GrabPic should make finding your event photographs feel effortless.**

Every MVP engineering decision should support that experience. Build the
complete journey first, keep the architecture understandable, and
document advanced production improvements as the next stage rather than
implementing them prematurely.