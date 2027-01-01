# Fursat backend

NestJS modular monolith with Prisma and PostgreSQL. This slice covers signup, email verification, login, sessions, password reset and the signed-in user's own account.

## Setup

```powershell
cd backend
npm install
copy .env.example .env      # then fill in DATABASE_URL, TEST_DATABASE_URL and JWT_ACCESS_SECRET
npx prisma migrate deploy   # creates the tables
npm run prisma:generate
npm run test
npm run start:dev
```

Never commit `.env`. The `.env.example` file holds placeholders only.

## Endpoints in this slice

| Method and path | Purpose |
| --- | --- |
| `POST /auth/signup` | Create account (18+ check, date of birth required) |
| `POST /auth/verify-email` | Confirm email with the emailed one-time link token |
| `POST /auth/login` | Sign in; returns access and refresh tokens |
| `POST /auth/refresh` | Rotate refresh token; reuse ends all sessions |
| `POST /auth/logout` | End one session |
| `POST /auth/forgot-password` | Always returns the same reply |
| `POST /auth/reset-password` | Set a new password; ends all sessions |
| `GET /me` | The signed-in user's own account (no location, no password hash) |
| `GET /health` | Service and database check |

## Security in this slice

- Passwords hashed with Argon2id. Login time is the same for unknown emails.
- Access tokens last 15 minutes. Refresh tokens last 30 days, are stored hashed, and rotate on each use.
- Account locks for 15 minutes after 5 wrong passwords.
- Email links are single-use and expire (24 hours for verification, 1 hour for reset).
- Rate limits on signup, login, refresh and password reset (in memory, single instance).
- Input is validated and unknown fields are rejected.

## Not yet built

Email provider (Resend), discovery, swipes, matches, chat, blocks and reports, admin, photos and verification, deletion job, PostGIS location.
