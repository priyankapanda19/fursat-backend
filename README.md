# fursat-backend

Fursat is a dating app for adults (18+) that connects people nearby who have chosen to match with each other. Profiles show only rounded distances, never exact locations, and people can block, report and unmatch at any time.

This repository holds both sides of the product:

| Folder | What it is |
| --- | --- |
| `frontend/` | Expo (React Native) app for Android, iOS and web. Currently uses mock data. |
| `backend/` | NestJS API with Prisma and PostgreSQL. Covers accounts, sessions, discovery and matching. |

## Architecture

A modular monolith: one backend service with separate modules (auth, me, discovery, matching, and later chat, safety, verification and admin), plus a worker for background jobs. See the architecture document for the full design.

## Status

- Frontend: first design (seven screens) in place.
- Backend: signup, email verification, login, sessions, password reset, own account, location, discovery, swipes, undo, matches and unmatch.
- Not yet built: chat, blocks and reports endpoints, photos, verification, admin, account deletion, push and email providers.

## Getting started

Backend:

```powershell
cd backend
npm install
copy .env.example .env   # fill in the values; never commit .env
npx prisma migrate deploy
npm test
npm run start:dev
```

Frontend:

```powershell
cd frontend
npm install
npm run web
```

Each folder has its own README with more detail.
