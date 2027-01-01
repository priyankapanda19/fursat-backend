# Fursat frontend (v1 design)

React Native app built with Expo and Expo Router. Runs on Android, iOS and web.
All screens use mock data. No backend calls yet.

## Screens

| Route | Screen |
| --- | --- |
| `/login` | Sign in |
| `/signup` | Create account (18+ check, phone stored but not verified) |
| `/profile-setup` | Photos, bio, interests, goal, preferences |
| `/(tabs)` | Discover (like, pass, undo), Matches, Profile |
| `/chat/[id]` | Chat with a match |
| `/settings` | Edit profile, deactivate, delete, log out |

## Run it

```bash
cd frontend
npm install
npm run web        # browser
npm run android    # needs Expo Go or an emulator
npm run ios        # needs a Mac
npm run typecheck
```

## Design values

All colours, radii, spacing and font sizes live in `src/theme.ts`.
Change them there only.

- Primary `#7F2F80`, accent `#F45B69` (icons and shapes only, not small text), background `#F6F5F0`.

## Next steps

1. Replace mock data in `src/mockData.ts` with API calls once the backend endpoints exist.
2. Add secure token storage for the session (never `EXPO_PUBLIC_` variables for secrets).
3. Connect chat to Socket.IO.
