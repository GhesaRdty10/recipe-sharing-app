# Dapur Bersama

UAS Pemrograman Mobile · Recipe sharing app · Version 1.0.0

Browse community recipes, publish a dish with step-by-step photos, discuss it with other cooks and keep a private list of favorites. The app uses TypeScript, React Native, Expo Router and Supabase Auth, Postgres and Storage.

**Returning to an existing setup?** If dependencies, `.env` and Supabase are already configured, run `npx expo start` from `recipe-sharing-app`. Skip the database setup. If the project has been idle for a week, check its status in the Supabase dashboard first.

## Requirements

| Component | Version or requirement |
| --- | --- |
| Development machine | Windows PowerShell and npm. The local checks used Node.js 24.22.1 and npm 11.19.1. For Node 24, use 24.3.0 or later in that line. |
| App | Expo SDK 58, `expo` 58.1.3, Expo Router 58.1.0, React Native 0.88.2 and React 19.3.0 |
| Phone | Expo Go with **SDK 58** support. Expo’s SDK 58 reference builds on 16 December 2026 were **58.0.9 for iOS** and **58.0.7 for Android**. |
| Backend | A Supabase project with Email Auth, Postgres and Storage |
| Connection | Internet access for Supabase and a network shared by the phone and computer for the Expo development server |

Use the SDK 58 build of Expo Go. The app’s Expo package and the phone’s Expo Go client have separate version numbers. The iPhone tests confirmed SDK 58 support. The phone’s exact Expo Go patch version is unknown.

## Set up on Windows

### 1. Install the app dependencies

Open PowerShell in the folder containing `recipe-sharing-app`. Skip the first command if you are already inside the app folder.

```powershell
Set-Location -LiteralPath .\recipe-sharing-app
npm install
```

Keep `package-lock.json`. The project pins `react-native-worklets` 0.13.0 and `react-native-reanimated` 4.7.1 to match SDK 58. A mismatch can cause a native startup error even when TypeScript passes. If PowerShell blocks npm scripts, use `npm.cmd` and `npx.cmd` for the commands in this guide.

### 2. Prepare Supabase once

1. For a **new, empty project**, open the Supabase SQL Editor. Paste the entire contents of `supabase/schema.sql` and run it **once**, before registering users. Skip this step if the schema has already been applied.
2. This version has no migrations. If a later release includes `supabase/migrations/NNN_name.sql` files, apply only the outstanding files once each in numeric order after the base schema.
3. In Table Editor, check for eight public tables with row level security (RLS) enabled. The six rows in `categories` are Breakfast, Lunch, Dinner, Dessert, Snack and Drink. A new project starts without recipes.
4. In Storage, check that **both** `recipe-images` and `avatars` are **Public**. Anyone with an image link can view it. Signed-in users can write only inside their own user ID folder. Use photos you are comfortable sharing publicly.
5. In **Authentication → Sign In / Providers**, enable email and password sign-up, turn **Confirm email OFF** and save. Supabase’s default SMTP service delivers only to project team members. This demo setting lets test users sign in without verifying email ownership.

The schema creates profiles on sign-up. The `save_recipe` function saves the recipe, ingredients and ordered steps in one database transaction after the app uploads the photos. Like totals come from `recipe_likes`. RLS keeps bookmarks private to their owner.

### 3. Configure the app

Run this in the app folder. It copies the empty template only when `.env` is absent.

```powershell
if (-not (Test-Path -LiteralPath '.env')) {
    Copy-Item -LiteralPath '.env.example' -Destination '.env'
}
```

Fill in the two existing names in your local `.env` using the same Supabase project.

| Variable | Value to enter locally |
| --- | --- |
| `EXPO_PUBLIC_SUPABASE_URL` | Project URL from the project’s Connect panel |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key from Project Settings → API Keys |

Expo bundles public variables into the app. Never put a secret key, service role key or database password in these fields. Keep `.env` private and leave `.env.example` empty apart from the variable names and equals signs.

### 4. Start Expo Go

```powershell
npx expo start
```

Keep the terminal running. On iPhone, scan the QR code with Camera and open Expo Go. On Android, use the QR scanner in Expo Go. If you change the configuration, stop the server with Ctrl+C and restart with `npx expo start --clear`.

## Try the app

### Browse as a guest

On first launch, tap **Tap to continue**, then **Next → Get Started** or **Skip**. Later launches open Home directly. **Log in** is also available from Welcome.

Guests have **read-only** access to Home, Search, Recipe Detail, ingredients, steps, like counts, comments and public cook profiles. Guest recommendations use popular recipes. Likes, bookmarks, comments, publishing, Favorites and personal settings require an account. The Profile tab shows a sign-in prompt for guests. After signing in from a prompt, tap the original action again.

### Create a test account

1. Tap **+** as a guest and select **Register**.
2. Use a display name of at least two characters, a valid email address you control and a unique test password of at least six characters. Repeat the password and tap **Register**.
3. Open **Profile** and check the display name. To use a second account, choose **Profile → Settings → Logout**, confirm, then register with a different address or log in to another test account.

### Add test data through the app

1. With the first account signed in, tap **+** again. Allow gallery access, choose a dish photo, enter the name and description, then set the category, whole minutes for prep and cooking, servings and difficulty.
2. Tap **Next: Ingredients & Steps**. Add ingredients with names, quantities and units. Add two instructions, attach a photo to one and try the up/down controls. Publishing requires at least one ingredient and one nonempty step.
3. Tap **Publish Recipe → View Recipe**. Check the step order. Repeat with another category to make Search and recommendations easier to demonstrate.

| Example title | Category | Prep + cook | Servings | Difficulty |
| --- | --- | --- | --- | --- |
| Banana Toast | Breakfast | 5 + 10 min | 1 | Easy |
| Iced Ginger Tea | Drink | 10 + 15 min | 2 | Medium |
| Vegetable Rice | Dinner | 15 + 30 min | 3 | Hard |

4. With the second account, like the Breakfast recipe, bookmark the Drink recipe and post a comment. Check Popular, recommendations and Favorites. Search for part of a title and try the 15-minute filter. It uses prep plus cook time.
5. Switch back to the first account. Check that the second account’s bookmark is private and that only the comment author sees its edit and delete controls.

## Troubleshooting and local checks

| Symptom | What to do |
| --- | --- |
| Supabase stopped responding after a break | The Free plan can pause projects after a week of inactivity or very low database use. In the Supabase dashboard, open the paused project, select **Resume project**, confirm and wait for it to become active. Tap **Try Again** in the app. Keep the existing schema. |
| The app shows **Set up Supabase** | Check that the local file is named `.env` and both variable names above are present and filled in. Restart Expo with the cache cleared. |
| A new user cannot receive confirmation mail | Check that **Confirm email** is off for this demo project before registering. The default SMTP service restricts delivery to team members. |
| Expo Go reports an incompatible SDK or Worklets mismatch | Check that the phone supports SDK 58. Restore dependencies with `npm install` using the project lockfile, check the pinned versions above and restart with `npx expo start --clear`. |
| A photo cannot be selected | Allow photo access for Expo Go in the phone settings and select the photo again. |

Run these checks from the app folder.

```powershell
npx tsc --noEmit
npx expo-doctor
npx expo install --check
```

**Known Expo Doctor warning.** This folder is outside a Git repository. Expo Doctor reported 19/20 checks passed and said `.expo` was unignored even though `.gitignore` contains `.expo/`. This is the known false warning for this workspace. No Git setup is needed. Investigate any additional failures separately.

## Final checklist for the 11 assignment pages

**Written** means the implementation is in the listed files. **Executed** records a command or setup action that ran. **Tested** records a local check or simulation. **Verified** applies only to the results the project owner confirmed on iPhone or in Supabase. Every unreported device result is **unknown**, including cases beyond the examples in the last column.

| Page and requirement | Main files | Verified evidence on iPhone | Device result unknown |
| --- | --- | --- | --- |
| a. Login & Register with onboarding and persistent session | `app/welcome.tsx`, `app/(auth)/login.tsx`, `app/(auth)/register.tsx`, `components/AuthScreen.tsx`, `context/AuthContext.tsx` | Get Started and Skip opened guest Home. Restart skipped onboarding. Registration from + returned to Search without creating a recipe. Validation, wrong password, successful login and session persistence passed. | Registration with no returned session and return from every other sign-in prompt |
| b. Home feed, categories, recommendations and quick actions | `app/(tabs)/index.tsx`, `hooks/useRecipes.ts`, `components/RecipeCards.tsx` | Guest browsing, latest and popular order, category filtering, empty category, recommendations from likes and bookmarks, exclusion of own recipes, synchronized reactions, restart persistence and offline rollback passed. | Exact guest and no-history recommendation ordering |
| c. Search by name, filters and sort | `app/(tabs)/search.tsx`, `hooks/useRecipes.ts` | Partial and case-insensitive names, combined and individual filters, both sort orders, Reset retaining the keyword, empty results, returning from Detail and Home sync passed. | Every time boundary and each guest filter combination |
| d. Recipe Detail with author, ingredients, steps and reactions | `app/recipe/[id]/index.tsx`, `hooks/useRecipe.ts` | Guest access, recipe information, ordered steps with photo, like count, saved reactions, comment count and owner-only Edit passed. | Opening a previously deleted recipe from a stale link |
| e. Create Recipe with photo and validated basics | `app/recipe-form/basics.tsx`, `context/RecipeDraftContext.tsx`, `lib/storage.ts` | A gallery photo, six categories, form validation, draft retention and creation with a photo passed. | Denied photo access and every invalid numeric boundary |
| f. Manage ingredients and steps, then publish | `app/recipe-form/manage.tsx`, `context/RecipeDraftContext.tsx`, `hooks/useRecipe.ts` | Different units, step photo, reorder, validation, publishing and View Recipe passed. Offline publishing offered retry and left no partial recipe. | Back to Home from the success dialog and interrupted upload after an earlier photo succeeds |
| g. Edit and delete an owned recipe | `app/recipe-form/basics.tsx`, `app/recipe-form/manage.tsx`, `hooks/useRecipe.ts` | Edits retained the ID. Cover replacement, delete cancellation, confirmed deletion and absence of Edit on another cook’s recipe passed. | Direct non-owner editor link and failed image cleanup |
| h. Private Favorites with category filtering | `app/(tabs)/favorites.tsx`, `hooks/useFavorites.ts` | Saved list, categories, removal, empty state, persistence, synchronization and two-account privacy passed. | Failed removal initiated specifically from Favorites |
| i. Comments with author, time and owner controls | `app/recipe/[id]/comments.tsx`, `hooks/useComments.ts` | Guest reading, newest first, relative time, add, edit, cancel, confirmed delete, empty state, retained draft on failure and two-account controls passed. | Offline edit and delete failures considered separately |
| j. Own and public profiles, recipe and like totals, editable photo, name and bio | `app/(tabs)/profile.tsx`, `app/user/[id].tsx`, `components/Profile.tsx`, `hooks/useProfile.ts` | Name and bio persisted. Replaced photos appeared on cards, Detail and Comments. Other profiles were read-only. Account switches loaded the right profile immediately. Offline retry recovered. | Independent count reconciliation, initials fallback and guest access to another cook’s profile |
| k. Settings for password, theme, logout and app info | `app/settings.tsx`, `context/AuthContext.tsx`, `context/ThemeContext.tsx` | Wrong current password and mismatched passwords were rejected. Password change, theme persistence, app name and version, logout cancellation and confirmation, and guest browsing after logout passed. | Network failure during password change or logout |

### Evidence shared across pages

- **Executed and Verified in Supabase.** The owner applied the schema once and confirmed eight RLS tables, six categories, 26 public schema policies, four Storage policies and both public buckets. Anonymous access was SELECT only on seven tables, excluding bookmarks. Profile creation and the missing-name fallback, recipe and comment rows, stored photos, cover replacement and deletion cleanup were confirmed.
- **Executed locally.** TypeScript and the Expo dependency check passed. Expo Doctor reported the one warning above. Both iOS and Android bundles exported successfully during Step 9.
- **Tested locally.** Simulations covered account changes, timeout and retry, stale responses, motion settings, toast behavior and 54 loading, error and empty cases across nine views and two themes. Contrast checks covered 27 color pairs per theme.
- **Verified on iPhone after polish.** Tab and Detail transitions, list fade-up, four sheet types, heart pop, bookmark toast, validation shake, empty Search, Favorites and Comments, offline recovery, all three theme modes and Reduce Motion passed. Creating, editing and deleting a recipe with a photo, logging back into Profile and adding a comment also passed again.
- **Device result unknown.** VoiceOver, Android runtime behavior, a fresh installation following this guide and individual loading, error or accessibility states without an explicit device report remain unknown. Local checks do not establish these results.
