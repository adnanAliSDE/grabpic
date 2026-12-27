# 0002. GrabPic implementation assumptions

**Status**: Assumed
**Date**: 2026-12-27
**Authorized by**: Aftab, during /develop

## Owed decision

The build plan leaves several implementation choices unresolved.
This record covers the MVP choices needed to implement and verify the project.

## Assumption built on

- The router is `react-router-dom`.
- The QR component is `qrcode.react`.
- The face library is `@vladmandic/face-api`.
- The face model asset package is `@vladmandic/face-api` hosted model assets.
- The initial 128 dimensional `tinyFaceDetector` or `faceRecognitionNet` descriptor remains unverified until model assets run in the browser.
- The original upload limit is 20 MiB per file.
- Thumbnails are JPEG files with a 640 pixel long edge.
- The processing copy has a 2048 pixel long edge.
- The minimum usable face size is 64 pixels and is not a legal or accuracy guarantee.
- The signed URL lifetime is 300 seconds.
- The private Storage bucket is `event-photos`.
- The static host must serve HTTPS and allow the configured Supabase redirect origin.
- The photo lifecycle statuses are `reserved`, `uploading`, `completed`, and `failed`.

## Code area

- `src/app/`
- `src/routes/`
- `src/components/`
- `src/features/`
- `src/services/`
- `src/repositories/`
- `src/db/`
- `src/lib/`
- `src/types/`
- `src/utils/`
- `tests/`
- `supabase/migrations/`
- `public/`

## Requirements

- Deliver the host, contributor, guest and gallery user journeys.
- Use the existing Supabase project as the backend.
- Keep all biometric inference in the browser.
- Keep the selfie image out of Storage and browser persistence.
- Keep private photos out of public routes and caches.
- Build a complete browser PWA at desktop and mobile widths.

## Ratify

This decision was recorded by /develop, not deliberated.
Run `/architect GrabPic implementation assumptions` to deliberate and ratify it.
Until then it stays flagged as an owed decision.
It does not block implementation or marking the MVP complete.
