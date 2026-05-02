# CSE Learning Platform

## Overview
A full-stack, community-driven CSE study hub where students can browse semester-wise notes, PDFs, and practice questions. Contributors upload content and admins moderate it.

## Architecture

### Stack
- **Frontend**: React + Vite (`artifacts/cse-platform`) at `/`
- **Backend**: Express 5 + TypeScript (`artifacts/api-server`) at `/api`
- **Database**: PostgreSQL + Drizzle ORM (`lib/db`)
- **API Contracts**: OpenAPI spec → Orval codegen → React Query hooks + Zod schemas

### Monorepo Structure
```
artifacts/
  api-server/       — Express 5 REST API (port 8080)
  cse-platform/     — React + Vite frontend (port 24795)
lib/
  api-spec/         — OpenAPI spec + orval config
  api-client-react/ — Generated React Query hooks
  api-zod/          — Generated Zod schemas for server validation
  db/               — Drizzle ORM schema + migrations
```

## Key Features
- **Browse**: Semester → Subject → Topic navigation with resource/question counts
- **Resources**: PDF, notes, images, links with tags and bookmarking
- **Practice Mode**: Interactive MCQ with answer checking, explanations, score tracking
- **Search**: Full-text search across resources and questions with filters
- **Bookmarks**: Session-based bookmark list
- **Contribute**: Submit resources/questions (pending moderation)
- **Admin**: Approve/reject pending submissions, stats overview, subject breakdown

## Database Schema
- `semesters` — 6 semesters (1–6), CSE branch
- `subjects` — linked to semesters (9 subjects across sems 3–5)
- `topics` — linked to subjects (11 topics)
- `resources` — PDFs/notes linked to topics, status: pending/approved/rejected
- `questions` — MCQ/short/theory linked to topics, status: pending/approved/rejected
- `question_options` — MCQ options with isCorrect flag
- `bookmarks` — session-based (SESSION_ID = "default-session" until auth added)
- `attempts` — question attempts (table exists, not yet used)

## API Endpoints (all under /api)
- `GET /semesters`, `GET /semesters/:id`
- `GET /subjects?semesterId=`, `GET /subjects/:id`
- `GET /topics?subjectId=`, `GET /topics/:id`
- `GET /resources?topicId=&status=&type=&search=`, `POST /resources`, `GET /resources/:id`, `PATCH /resources/:id`, `DELETE /resources/:id`
- `GET /questions?topicId=&status=&difficulty=`, `POST /questions`, `GET /questions/:id`, `PATCH /questions/:id`, `POST /questions/:id/attempt`
- `GET /bookmarks`, `POST /bookmarks/:resourceId`, `DELETE /bookmarks/:resourceId`
- `GET /admin/pending-resources`, `GET /admin/pending-questions`
- `POST /admin/resources/:id/approve`, `POST /admin/resources/:id/reject`
- `POST /admin/questions/:id/approve`, `POST /admin/questions/:id/reject`
- `GET /search?q=&type=&subjectId=&semesterId=`
- `GET /stats/overview`, `GET /stats/popular-resources`, `GET /stats/recent-resources`, `GET /stats/subject-breakdown`

## Seeded Data
- 6 semesters (1–6)
- 9 subjects (3 each in semesters 3, 4, 5)
- 11 topics (4 in DS, 4 in DBMS, 3 in OS)
- 8 approved resources + 1 pending (by Vikram Nair)
- 5 approved MCQ questions with options

## Development
- API server: `pnpm --filter @workspace/api-server run dev`
- Frontend: `pnpm --filter @workspace/cse-platform run dev`
- Run codegen after API changes: `pnpm --filter @workspace/api-spec run codegen`
- DB migrations: `pnpm --filter @workspace/db run db:push`

## Important Notes
- No authentication yet — bookmarks use a hardcoded `SESSION_ID = "default-session"`
- Resources/questions default to `status: "pending"` on create; listing defaults to `approved`
- The `bookmarks.ts` route's `DELETE` removes all bookmarks for the session rather than just one — fix needed
- `attempts` table exists but isn't written to on question attempts (stateless check only)
