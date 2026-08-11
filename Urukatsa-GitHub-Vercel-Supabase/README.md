# Urukatsa

Urukatsa is a creator-led platform for original comics and video series. Visitors can browse by section or genre, open dedicated title pages, move through comic pages or video episodes, and join the discussion below each title. Verified members publish under a public pseudonym while keeping their legal identity private.

## What is included

- Separate comics and videos discovery controls
- Action, Adventure, Historical, Time travel, Thriller, Romance, Philosophical and Science fiction categories
- Search and category filters
- English interface by default, with French, Kiswahili and Kinyarwanda options
- Email/password membership with email confirmation
- Private real name, country and email; public creator pseudonym
- Poster, comic-page and video-episode uploads
- Dedicated title pages and comments
- 100-word description limit in both the form and database
- Row Level Security so only the uploader or admin can delete a title
- Responsive orange-and-black editorial design
- Original sample poster art and realistic demonstration titles

The application opens in a safe preview mode until Supabase keys are added. The public catalogue and all interface interactions work immediately; real accounts, uploads and comments activate after the database setup below.

## 1. Run locally

Requirements: Node.js 22 or newer and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. If this starter is being run with Vinext, use the address printed by the development command.

## 2. Create the Supabase backend

1. Create a project at [Supabase](https://supabase.com/dashboard).
2. Open **SQL Editor**, create a new query, paste the full contents of `supabase/schema.sql`, and run it once.
3. In **Project Settings → API**, copy the Project URL and Publishable key.
4. Put them in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
NEXT_PUBLIC_ADMIN_EMAIL=your-admin-email@example.com
```

The publishable key is designed for frontend use; never add the service-role key to this project. Supabase recommends Row Level Security for browser access, and the included SQL enables it on every public table and storage policy. [Supabase security guidance](https://supabase.com/docs/guides/database/secure-data)

## 3. Turn on confirmation emails

1. Open **Authentication → Providers → Email**.
2. Keep email/password signup enabled and enable **Confirm email**.
3. Open **Authentication → URL Configuration**.
4. Set **Site URL** to the final production domain, such as `https://urukatsa.com`.
5. Add these redirect URLs:

```text
http://localhost:3000/**
https://*-YOUR-VERCEL-ACCOUNT.vercel.app/**
https://urukatsa.com/**
```

Use your real Vercel account/team slug in the second line. Supabase requires confirmation and reset destinations to be allow-listed and recommends an exact production URL. [Supabase redirect URL guide](https://supabase.com/docs/guides/auth/redirect-urls)

For a branded message, copy `supabase/email-confirmation.html` into **Authentication → Email Templates → Confirm signup**. For reliable production delivery, connect your own SMTP provider under **Authentication → SMTP Settings**.

## 4. Make your account the admin

Deploy the site, create your own Urukatsa membership through the normal signup form, and confirm the email. Then run this in Supabase SQL Editor, replacing the address:

```sql
update public.profiles
set role = 'admin'
where lower(email) = lower('your-admin-email@example.com');
```

The uploader can delete only their own titles. A profile with `role = 'admin'` can delete any title. The interface also checks `NEXT_PUBLIC_ADMIN_EMAIL`, while the database role is the final security authority.

## 5. Put the project on GitHub

Create an empty GitHub repository named `urukatsa`, then run these commands from this folder:

```bash
git init
git add .
git commit -m "Launch Urukatsa"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/urukatsa.git
git push -u origin main
```

Do not commit `.env.local`; it is already ignored.

## 6. Deploy with Vercel

1. In [Vercel](https://vercel.com/new), choose **Add New Project** and import the GitHub repository.
2. Keep the detected framework as **Next.js**. `vercel.json` selects the standard Next.js build.
3. Add the three environment variables from `.env.local` under **Project Settings → Environment Variables** for Production, Preview and Development.
4. Select **Deploy**.
5. Copy the production URL into the Supabase **Site URL** and redirect list described above, then redeploy once.

Vercel automatically creates new deployments when changes are pushed to the connected GitHub branch. [Vercel Git deployment guide](https://vercel.com/docs/git/vercel-for-github)

## Upload limits and operations

The included setup allows poster images up to 10 MB, comic page images up to 15 MB, and video files up to 500 MB. Large video uploads may need resumable uploads or a dedicated streaming provider as the audience grows. The current version uses direct Supabase Storage URLs, which is appropriate for an early launch.

Before opening the platform publicly:

- Replace the sample titles or clearly label them as demonstrations.
- Add creator guidelines, copyright reporting and community rules.
- Configure custom SMTP so confirmation emails come from your domain.
- Add CAPTCHA/rate limits once signup traffic increases.
- Test one uploader account, one normal member account and the admin account.
- Upload one real comic and one real video series, then test deletion for each role.
- Add a privacy policy covering member identity, comments and uploaded media.

## Project structure

```text
app/                         Pages and global styling
components/                  Discovery, account, upload and detail experiences
lib/                         Content types, sample data and Supabase client
public/posters/              Original Urukatsa sample artwork
supabase/schema.sql          Tables, security rules and storage buckets
supabase/email-confirmation.html
.env.example                 Required environment variable names
vercel.json                  Vercel build configuration
```

## Useful commands

```bash
npm run dev            # Local development
npm run build:vercel   # Standard Next.js production build for Vercel
npm run build          # Urukatsa Sites/Vinext production build
```
