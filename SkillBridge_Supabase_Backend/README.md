# SkillBridge AI — Supabase backend for GitHub Pages

This is the recommended backend for the GitHub Pages edition: **GitHub Pages hosts the static frontend; Supabase provides authentication, PostgreSQL data storage, Row Level Security and private file storage.** No Flask, Render or PythonAnywhere is used.

> Important: a backend cannot run *inside GitHub Pages*. GitHub Pages is static hosting. Supabase is the backend service while GitHub remains the code repository and frontend host.

## 1. Create the Supabase project
1. Create a project at https://supabase.com/.
2. Open **SQL Editor → New query**.
3. Paste and run `supabase/schema.sql`.
4. In **Authentication → Providers → Email**, keep Email enabled. For testing you may disable email confirmation; for a public app, keep confirmation enabled.
5. In **Project Settings → API**, copy the Project URL and anon/publishable key. Never use the `service_role` key in frontend code.

## 2. Configure the frontend
The provided `backend.js` is a Supabase data/auth adapter for the GitHub-only edition. It is not a drop-in complete replacement until the frontend's old local `api()` function is wired to it.

Add Supabase JS v2 before your application script:
```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script>
  const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
  const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_KEY';
</script>
<script src="backend.js"></script>
```
Then replace calls to the local-demo `api(...)` adapter with `sbApi(...)` and remove the localStorage demo DB implementation. Keep the Supabase anon key public; Row Level Security is the security boundary.

### Authentication UI change required
Supabase password authentication uses email. Change the login field from `User ID` (`id="lu"`) to email (`id="lu"`, `type="email"`, label/placeholder `Email`) and pass it as `{email: g('lu'), password: $('#lp').value}`. Signup must require a real email address. The existing `user_id` remains the public SkillBridge username stored in `profiles`.

### Data model
- `profiles`: public username, display name and role linked to Supabase Auth.
- `workers`: skill provider profiles, availability, ratings and portfolio JSON.
- `tasks`: customer requests.
- `hires`: task/provider selections and ratings.
- `bookings`: appointment slots.
- `messages`: booking chat messages and location metadata.
- `skillbridge-files`: private attachment bucket.

## 3. GitHub Pages deployment
1. Put your static frontend and configured `backend.js` in the repository root.
2. Commit and push to GitHub.
3. Open **Repository → Settings → Pages**.
4. Select **Deploy from a branch**, branch `main`, folder `/ (root)`.
5. Save and wait for the published URL.

## Security and production notes
- Never commit a Supabase `service_role` key, database password or other server secret.
- The anon/publishable key is designed for browser use; configure RLS and test policies before launch.
- This starter schema uses RLS. Review the policies for your exact business rules before handling real user data.
- For chat attachments, use signed URLs for private objects. The included adapter is a starter and needs signed-URL retrieval for private attachment display; do not make the bucket public for convenience.
- Add rate limiting, abuse reporting, email verification, account recovery, moderation and privacy/terms pages before public launch.
- Matching in this starter is skill-keyword scoring, not an LLM model. A private AI model/API requires a server-side function or trusted external AI endpoint; do not put private AI keys in GitHub Pages JavaScript.

## Files
- `supabase/schema.sql` — database tables, auth trigger, RLS and storage bucket.
- `backend.js` — browser-side Supabase adapter for auth and core SkillBridge data operations.
