# Architecture rules

- Calculate personal goal progress through `src/lib/goalProgress.ts`, using completed sessions strictly after the persisted `started_at` timestamp and within the goal period; lifetime profile totals must not complete newly activated goals.
- Save profile photos through the avatars Storage API under the authenticated user's folder, resizing before upload; enforce bio length in both the shared client helper and the database constraint to prevent bypasses.
- Grant XP, levels, streaks, badges, goal rewards and weekly-challenge bonuses only inside the `complete_session` database function (every completed training counts, repeats included); never write them from the client.
- Read training lists through `get_training_catalog()` (`useTrainingCatalog`), which marks premium trainings as `locked`. Premium access, including the 3 free days, is decided by `has_premium_access()` in the database.
- Training list photos live in the private `training-thumbnails` bucket: `trainings.thumbnail_url` stores the storage path and `useThumbnailUrls` signs all of them in one request.
- Keep subscription status rules in `supabase/functions/_shared/revenuecat.ts` and `_shared/paddleStatus.ts`; an unknown store event must never remove access.
- Put every visible text in `LanguageContext` in Portuguese and English, and website prices only in `src/lib/pricing.ts` (`src/test/texts.test.ts` checks both).
