# SkillBridge AI — One account per email, multiple service profiles

This package updates the Supabase backend rules for the account model you requested:

- **One account per email address.** Supabase Auth enforces unique email addresses. Users sign up once and sign in with that email + password.
- **One account profile per account.** `public.profiles.id` is the Auth user UUID and is a primary key, so one Auth user can have only one account profile row.
- **Multiple service/provider profiles per account.** `public.workers` has its own generated `id` and an `owner` foreign key. There is deliberately NO unique constraint on `workers.owner`, so one signed-in user can create multiple service profiles.
- Each service profile belongs to its owner. Row Level Security prevents other users from editing or deleting it.

## Files

- `supabase/schema.sql` — tables, unique account profile, auth trigger, RLS policies and storage bucket.
- `backend.js` — browser-side Supabase adapter. Includes `/my-profiles` and `/workers` GET to retrieve all service profiles owned by the logged-in user, and `/workers` POST to create another profile.

## Setup

1. Create a Supabase project: https://supabase.com/
2. In Supabase **SQL Editor**, run `supabase/schema.sql`.
3. In **Authentication → Providers → Email**, enable Email/password authentication. Keep email confirmation enabled for a public app (or temporarily disable it while testing).
4. Add Supabase JS v2 to the frontend before `backend.js`:

```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script>
  const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
  const SUPABASE_ANON_KEY = 'YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY';
</script>
<script src="backend.js"></script>
```

Only use the anon/publishable key in browser code. NEVER put the `service_role` key in GitHub or frontend JavaScript.

## Signup and login examples

Signup creates one account. `user_id` is a public username, not a login credential:

```js
await sbApi('/signup', 'POST', {
  name: 'Asha',
  user_id: 'asha_01',
  email: 'asha@example.com',
  password: 'use-a-strong-password',
  role: 'both'
});
```

Login must use the same email address:

```js
await sbApi('/login', 'POST', {
  email: 'asha@example.com',
  password: 'use-a-strong-password'
});
```

Supabase Auth rejects another signup using an email already registered. Depending on the project's email-enumeration settings, Supabase may return a generic confirmation response rather than explicitly saying that the email already exists. The unique-email rule still applies.

## Create multiple service profiles under one account

Call `/workers` POST once per service profile. All profiles are linked to the same logged-in Auth user:

```js
await sbApi('/workers', 'POST', {
  name: 'Web Development',
  desc: 'I build responsive websites using HTML, CSS and JavaScript',
  avail: true
});

await sbApi('/workers', 'POST', {
  name: 'Python Tutoring',
  desc: 'Beginner Python lessons and programming support',
  avail: true
});
```

Get all profiles owned by the current account:

```js
const myProfiles = await sbApi('/my-profiles', 'GET');
// or: await sbApi('/workers', 'GET')
console.log(myProfiles);
```

Edit/delete a specific profile using its individual worker profile ID:

```js
await sbApi('/workers/PROFILE_ID', 'PATCH', { name: 'Updated profile name' });
await sbApi('/workers/PROFILE_ID', 'DELETE');
```

## Important integration notes

- The frontend's signup form must collect `name`, `user_id`, `email`, and `password`.
- The login form must ask for **email**, not username. Pass `email` to `/login`.
- The UI should label the `workers` records as **Service Profiles** or **Provider Profiles**, to distinguish them from the single account profile.
- This is a backend adapter package, not a complete rebuilt frontend. Wire your frontend's API calls to `sbApi()` and configure your Supabase URL/key before deployment.
- GitHub Pages hosts the static frontend only; Supabase provides the authentication and database backend.
