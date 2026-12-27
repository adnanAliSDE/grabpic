# 0001. GrabPic foundation architecture

## Context

GrabPic is an event photo sharing PWA.
It lets hosts create events, invite authenticated guests, collect photos and let guests find photos that contain their face.

The project already includes Vite, React, strict TypeScript, Tailwind CSS v4 and the Supabase JavaScript client.
The product context requires PostgreSQL, pgvector, browser face inference, private object storage and an offline resilient upload queue.

A separate application backend would add infrastructure and coordination costs before the MVP proves its workload.
The current team size and expected scale are not recorded, so a monolith is the simplest foundation that can evolve.

This foundation must keep three boundaries firm:

- All application tables and private storage use authorization through Supabase Auth and row level security.
- Face detection and embedding generation happen in the browser.
- Similarity search happens in PostgreSQL, not in a separate inference or vector service.

## Options considered

### Option 1: A browser PWA with one Supabase backend

Use Vite and React for the browser app.
Use Supabase Auth, PostgreSQL, pgvector and Storage for the backend.
Use browser processing for face detection and embeddings.

**Pros**:
- Matches the project that is already in place.
- Keeps infrastructure small and operations understandable.
- Reuses proven auth and managed database services.
- Fits a small team and an MVP validation stage.

**Cons**:
- Supabase and static hosting choices add vendor dependencies.
- Row level security and database functions must be designed carefully.
- Browser inference quality depends on model packaging and device capability.

### Option 2: A browser PWA with a custom API service

Use the browser PWA for UI and uploads.
Add a custom backend for authentication services, photo processing and matching.

**Pros**:
- Gives the backend more explicit control over background work and integrations.
- Can isolate server side processing from browser behavior.

**Cons**:
- Adds deployment, configuration and maintenance work.
- Requires a stateful or serverless runtime with a new database and auth integration.
- No recorded workload justifies that extra infrastructure.

### Option 3: Separate frontend and backend services

Split the app into independently deployed web, API, face processing and worker services.

**Pros**:
- Enables team ownership boundaries and independent scaling.
- Is suitable when processing or traffic has known service-specific bottlenecks.

**Cons**:
- Adds distributed deployment and observability complexity.
- Requires a larger team and more operations maturity.
- Creates service boundaries without evidence of benefit for this MVP.

## Rationale

Option 1 is the right choice because it is both consistent with the existing code and proportionate to the MVP.
The product has clear relational data, so PostgreSQL is a better fit than a document database or a separate data store.
Supabase reduces setup for auth, RLS, Storage and database functions.

Browser processing remains the chosen boundary because it keeps the biometric model and guest selfie out of a server service.
PostgreSQL remains the matching boundary because pgvector already has the required relations and access rules nearby.

No queue, cache or dedicated search service is approved for the MVP.
Those services should follow a measured need, not a hypothetical scale problem.

## References

Sources:
- README.md
- package.json
- context/project-overview.md
- context/architecture.md
- context/build-plan.md
- context/code-standards.md
- supabase/migrations/20261227081949_create_grabpic_todos.sql
