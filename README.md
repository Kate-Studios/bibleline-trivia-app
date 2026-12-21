# BibleLine

BibleLine is a mobile-friendly King James Version (KJV) Bible trivia app from [Kate Studios LLC](https://katestudiosllc.com).

This README describes the Firebase version on the `development` branch.

## Play and study

- Play Multiple Choice, True/False, Fill in the Blank, or Timed Challenge across six categories and three difficulty levels.
- Earn XP, build a streak, progress through 30 levels, and collect 30 free progression badges.
- Open Game History to review completed rounds. Use Study Missed Questions to practice missed answers with Scripture references and explanations.
- Administrators can preview and import question CSVs, check question bank coverage, and review question feedback at `/admin/questions`.

## Plans and Community

| Plan | Features |
| --- | --- |
| Free Forever | Core trivia, progression badges, Game History, and Study Missed Questions. |
| Supporter | Help keep BibleLine free for everyone and unlock the exclusive Supporter badge. |
| Premium | Earn 10 additional achievement badges and use one-to-one messaging in the adult Community beta. |

Checkout is currently disabled. Community is an invite-only beta for manually approved adults with verified accounts. Approved members can post discussions, reply, and send friend requests. Private messages require an accepted friendship, an active Premium plan on both accounts, and separate consent from each person. Community includes reporting, blocking, and moderator controls.

## Development

- `frontend/` contains the React and TypeScript app, built with Vite and Tailwind CSS. Vercel hosts the frontend preview.
- `functions/` contains the Node.js 22 Firebase Cloud Functions for scored gameplay, progression, question imports, and Community.
- `firebase.json`, `firestore.rules`, and `firestore.indexes.json` configure Firebase, database access, and indexes.

Install the frontend and Functions dependencies in their respective directories. Use Node.js 22 and the Firebase CLI for local development. Set `VITE_USE_FIREBASE_EMULATORS=true` in `frontend/.env.local` to use local Firebase services. Run these commands from two terminals:

```sh
# Repository root
firebase emulators:start --project demo-bibleline

# Second terminal
cd frontend
npx vite
```

Scored emulator rounds require question data in the local Firestore emulator. To verify a frontend build, run `npx vite build` from `frontend/`. For a hosted development build, configure the `VITE_FIREBASE_*` web app settings in Vercel and set `VITE_ENABLE_SCORED_GAMEPLAY=true` for scored gameplay. Keep service credentials and secrets out of the repository and frontend environment variables.

Push development changes to `development` for preview verification. Deploy Firebase changes separately to `bibleline-dev`, selecting only the functions or Firestore configuration that changed.

See [CHANGELOG.md](./CHANGELOG.md) for development history.

## License

MIT © [Kate Studios LLC](https://katestudiosllc.com)
