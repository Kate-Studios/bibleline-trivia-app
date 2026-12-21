\# BibleLine Development Changelog



\## 2026-12-11



\### Completed

\- Created development branch.

\- Configured Vercel deployment.

\- Created Firebase development project.

\- Enabled Firebase Authentication and Firestore.

\- Installed Firebase SDK.

\- Created Firebase connection module.



\### Testing

\- Original application build: PASSED.

\- Firebase initialization: PASSED.

\- Firestore unauthorized access protection: PASSED.



\### Next

\- Migrate authentication from Supabase to Firebase.

\### Firebase Authentication

\- Created Firebase authentication service.

\- Registration: PASSED.

\- Login: PASSED.

\- Verified test account in Firebase Console.

\- Password recovery: testing pending.

\- Original application interface unchanged.

\### Firebase Authentication Interface

\- Created Firebase authentication context.

\- Migrated original login and registration screens.

\- Fixed immediate username updates.

\- Tested registration, login, logout and session persistence.

\- Preserved original interface design.

\- Password recovery and email verification pending.

\### Firebase Authentication Integration

\- Integrated Firebase authentication into the main application.

\- Migrated homepage and navigation header.

\- Implemented protected routes and email verification.

\- Implemented password recovery.

\- All authentication functional tests passed locally.

\- Preserved existing application design.

\- Legacy gameplay and database features pending migration.

\### Firestore User Profiles

\- Created secure Firestore user collection.

\- Implemented persistent user profiles.

\- Connected profile page to Firebase.

\- Protected XP and premium membership fields.

\- All five profile security tests passed.

\## 2026-12-12



\### Firebase Gameplay

\- Migrated 20 original Bible trivia questions.

\- Connected gameplay to Firestore.

\- Restored all four game modes.

\- Restored category and difficulty filtering.

\- Fixed timed question expiration.

\- Implemented practice scoring and answer explanations.

\- All four gameplay modes tested successfully.

\- Trusted scoring and persistent results pending.

\### Server-side scoring and progression

\- Added server-side scoring, timed answers, and duplicate reward protection.

\- Completed games save history, XP, level, and streak together.

\- Verified the gameplay and profile flow in the browser using the Firebase emulators.

\- Passed all 13 backend checks, including game history privacy and XP write protection.

\- Advancement beyond Level 4 is pending migration of achievement and milestone requirements.

\- Removed the unused Supabase frontend entry point (`frontend/AppSupabase.tsx`). Verified with `npx vite build`.
- Added Game History for emulator play. Verified that completed rounds appear newest first with the correct score and XP, and that the game completion screen links to history.

- Added Game History for emulator play. Verified the link from the completion screen, newest-first ordering, and matching scores and XP.
- Removed the unused Clerk publishable-key configuration. Verified the Vite build and local homepage and sign-in screens.
- Removed the unused Supabase question exporter. Verified that a local Firebase emulator round still loads questions.

- Removed the unused Supabase connection test component. Verified the Vite build and local homepage and sign-in screens.
- Added a preview configuration switch for server-scored play and Game History. Verified the Vite build.
- Added a blue hover border, soft shadow, and 8-pixel lift to the landing-page feature cards. The lift respects reduced-motion preferences.
- Fixed direct visits and refreshes on BibleLine pages in Vercel.
- Added a BibleLine pricing page with Free Forever, Supporter, and Premium plans. Paid plans are marked Coming soon.
- Removed the unused Supabase Premium page after replacing it with the Firebase pricing page.
- Removed the retired PCMS dashboard and its unused UI components.








## 2026-12-18

- Added an admin-only CSV question importer with duplicate review and create-only writes.


- Bounded Firestore question reads per game while preserving game settings and randomized rounds.


- Let Timed Challenge share the multiple-choice question bank and reserve timers for timed rounds.

- Scaled the perfect-round XP bonus with the number of questions played.

- Added daily sign-in XP and one-time streak bonuses based on the player time zone.

- Styled the daily sign-in XP notification to match BibleLine.

- Added a graduated XP bonus for strong scored rounds.

- Kept the question and submitted answer visible in scored game feedback.

- Simplified correct-answer feedback and kept the answer comparison for missed questions.

- Added a homepage link to Game History and question review for newly completed scored rounds.

- Added missed-question study sessions with distinct progress tracking and saved answer choices.

- Extended progression to level 30 with an XP cap, local qualifying play days, and next-level progress.

- Added a live question coverage report to the admin importer.

- Added a question feedback flag and a grouped admin review queue.

- Added the 41-badge catalog and automatic free progression awards.

- Added metallic badge artwork and earned-only hover effects.

- Added server-verified membership status to the Plans page.

- Enabled the BibleLine Supporter badge for active Supporter members.

- Enabled Premium badges based on verified gameplay and Hard Study retries.

- Added an invite-only Community beta with reporting, blocking, and moderation.

- Made Community discussions easier to open and reply to.

- Added a blocked members list and an unblock control in Community.

- Added Community friend requests, mutual chat consent, and Premium private messages.

- Applied a shared midnight-blue theme across BibleLine.

- Refined the game settings, profile progression, and badge styling.

- Showed the player screen name in the Profile header.

- Made the signup username the Profile heading and added inline editing.

- Extended the midnight theme to messages, Community forms, notifications, and dialogs.

- Added private Premium Study Lists for questions saved from Game History.

- Added Premium practice sessions for personal Study Lists.

- Updated Plans copy for Study Lists, Supporter, and the adult messaging beta.

- Added earned badge profile pictures and complimentary Premium access.
