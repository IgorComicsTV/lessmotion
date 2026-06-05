# Less Motion

Less Motion is a localhost-first video generation workspace for producing ultra-long YouTube videos with a controlled, resumable pipeline.

## Stack

- Next.js App Router + TypeScript
- Remotion Player and Remotion render templates
- Prisma + SQLite
- Pexels API for stock photo/video search
- Kie AI API adapter scaffold for script, voiceover, and extra image jobs
- FFmpeg for final chunk concatenation

## Quick Start

```bash
npm install
cp .env.example .env
npm run db:push
npm run dev
```

Open `http://localhost:3000`.

## Local Folders

The app stores large or private runtime files outside git:

- `data/`
- `assets/`
- `renders/`
- `tmp/`
- `provider-cache/`

## Rendering Model

Long videos are rendered in deterministic chunks, then concatenated with FFmpeg. This lets a failed render resume from the remaining chunks without regenerating approved script or assets.
