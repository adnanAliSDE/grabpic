# 0001. GrabPic foundation architecture

**Date**: 2026-12-27
**Status**: Proposed

## Summary

Use a browser based PWA (progressive web app) built with Vite, React and strict TypeScript.
Supabase provides authentication, PostgreSQL, private file storage and database functions.
Face processing stays in the browser. Matching stays in PostgreSQL with pgvector.

> Premise note: Starting the full product spans many independent decisions.
> This spec settles the foundation only.

## Requirements

This is a decision only architecture spec.
It does not add feature acceptance criteria or implementation tasks.
The linked MVP build work will be derived at implementation time.

## Decision

**Chosen option**: Option 1: A small browser monolith with Supabase.

Adopt a single deployed Vite and React application, with one Supabase backend and no separate application server.

**Implementation skills**: none identified

## Proposed stack

| Layer | Choice | Reason |
|---|---|---|
| Product shape | Browser PWA (progressive web app) | The MVP needs responsive web access, installability and a cached app shell, not native mobile applications. |
| Application pattern | Single deployable monolith | A small team and a focused MVP do not need distributed services. |
| Language | Strict TypeScript | It gives the browser and shared application code one type system. |
| Framework | Vite with React | It provides a fast browser build and a simple PWA shell. |
| Styling | Tailwind CSS v4 with shared theme tokens | It supports consistent responsive UI and keeps design tokens centralized. |
| Primary database | Supabase PostgreSQL | It is the existing backend, supports relational data, row level security and pgvector. |
| Vector search | pgvector with Euclidean distance | It keeps face matching in PostgreSQL and avoids a separate vector database. |
| Face processing | @vladmandic/face-api in the browser | It keeps biometric inference on the guest device and requires no separate inference service. |
| Local persistence | IndexedDB | It stores the photo upload queue and recovery state when the browser is offline or interrupted. |
| File storage | Private Supabase Storage bucket | It keeps original photos and thumbnails outside the database. |
| Authentication | Supabase Auth with email magic links and passwords | It uses the existing hosted auth system instead of custom authentication and supports password accounts alongside passwordless access. |
| API pattern | Direct Supabase client operations plus narrow database functions | It keeps standard CRUD close to PostgreSQL while using trusted functions for sensitive matching operations. |
| Background jobs | No dedicated broker for the MVP | Photo queue processing can begin in the browser and recover from app startup or network events. |
| Search | PostgreSQL only | The MVP does not need a separate search engine. |
| PWA caching | Web App Manifest plus a service worker | It provides installability and app shell caching. |
| Observability | Structured application logs plus Supabase logs | This adds useful operational visibility without a new analytics or monitoring platform in the MVP. |
| Database changes | Ordered Supabase SQL migrations | It makes schema, policies, functions and indexes reviewable and reproducible. |
| Hosting | Static HTTPS hosting compatible with Vite | It can serve the PWA while Supabase supplies the backend. The exact provider remains open. |
| Tests | Vitest with unit and frontend integration tests | It matches the existing TypeScript toolchain. |

## Consequences

**Positive**:
- One application deploy is easy to build, test and operate.
- Supabase keeps auth, data, storage and server side database logic together.
- Browser face processing avoids a separate inference service and reduces backend cost.
- Relational tables and row level security provide clear ownership and authorization boundaries.

**Negative / tradeoffs**:
- The Supabase browser client requires careful row level security for every table.
- Browser face processing depends on model loading, device capability and browser support.
- Supabase and static hosting are operating decisions that can add vendor coupling.
- Exact vector matching is adequate for the MVP, but may not scale for high photo volumes.

**Neutral**:
- The face model, model assets, QR library, router, static host and signed URL duration remain implementation decisions.
- The initial 0.5 Euclidean distance threshold is provisional and needs validation with real event photos.
- No PWA, analytics, billing, video, ZIP download or native application scope is added.

## Follow-up

- [ ] Set up the project foundation in a single Supabase project.
- [ ] Pin the face model package, assets and model version before defining production vectors.
- [ ] Select and verify a maintained Vite compatible router.
- [ ] Select a maintained browser compatible QR library.
- [ ] Choose the static HTTPS hosting provider and configure Supabase redirect origins.
- [ ] Define the exact private Storage policies and signed URL lifetime.
- [ ] Tune the recognition threshold and minimum usable face size with representative images.
- [ ] Add a root AGENTS.md for project wide implementation conventions.
- [ ] Add a nested src/AGENTS.md if browser and UI conventions grow beyond the project context files.

## Rationale

The full decision record and options considered are in [rationale.md](rationale.md).
