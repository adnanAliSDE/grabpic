# GrabPic

GrabPic is a browser based event photo sharing app. It uses Vite, React, strict TypeScript, Tailwind CSS v4, and Supabase.

## Local setup

Install dependencies:

```sh
npm install
```

The workspace has an ignored `.env.local` for the supplied Supabase project. Do not commit environment files. For another setup, copy `.env.example` to `.env.local` and provide:

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL. |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable key. |

Start the app:

```sh
npm run dev
```

## Checks

```sh
npm run typecheck
npm run lint
npm run test
npm run build
```

The Supabase CLI is available as a development dependency. Run `npx supabase --help` for CLI commands. Do not push migrations or configuration to the hosted project without reviewing the proposed change and getting explicit approval.

See the files in `context/` for product scope, architecture, build order, code standards, UI tokens, UI rules, UI registry, and library integration guidance.

## Implementation status

The MVP source is implemented in the Vite application and Supabase migration.
The migration is in `supabase/migrations/20261227090000_grabpic_mvp.sql`.

Apply migrations only after review:

```sh
npx supabase db reset
```

For the linked hosted project, push only after explicit review:

```sh
npx supabase db push
```

The implementation assumes the face model assets in `public/models/`.
Do not change model assets or vector dimensions without reprocessing existing embeddings.

## Authentication callback URLs

Set `VITE_APP_URL` to the exact public origin when a preview or hosting provider
does not match `window.location.origin`.

The production value is:

```env
VITE_APP_URL=https://grabpic.netlify.app
```

For the hosted Supabase project, add the production callback URL to Supabase
Auth URL configuration:

```text
https://your-site.netlify.app/auth
```

The Site URL can be the production origin.
