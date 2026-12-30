# RealMax Mineral Exchange
## Folder structure
    .env.example
    .github/workflows/ci.yml
    .gitignore
    README.md
    app/account/page.tsx
    app/admin/[section]/page.tsx
    app/admin/layout.tsx
    app/admin/page.tsx
    app/auth/callback/route.ts
    app/dashboard/page.tsx
    app/error.tsx
    app/globals.css
    app/info/[page]/page.tsx
    app/invoice/[id]/Print.tsx
    app/invoice/[id]/page.tsx
    app/layout.tsx
    app/loading.tsx
    app/login/page.tsx
    app/manifest.ts
    app/market/[id]/page.tsx
    app/market/page.tsx
    app/messages/[id]/page.tsx
    app/mfa/page.tsx
    app/not-found.tsx
    app/notifications/page.tsx
    app/offers/page.tsx
    app/page.tsx
    app/reset/page.tsx
    app/supplier/[id]/page.tsx
    components/ListingCard.tsx
    components/Shell.tsx
    lib/actions.ts
    lib/chat.ts
    lib/extra.ts
    lib/more.ts
    lib/photo.ts
    lib/supabase.ts
    middleware.ts
    next.config.ts
    package.json
    public/icon-192.png
    public/icon-512.png
    public/offline.html
    public/sw.js
    render.yaml
    supabase/002_features.sql
    supabase/003_security_offers.sql
    supabase/004_storefront.sql
    supabase/005_chat_reviews.sql
    supabase/schema.sql
    tsconfig.json

## 1. Supabase
1. Create a project at supabase.com.
2. SQL Editor > New query > paste all of supabase/schema.sql > Run (once, on a new project). Then run supabase/002_features.sql and supabase/003_security_offers.sql , supabase/004_storefront.sql and supabase/005_chat_reviews.sql the same way, in that order.
3. Copy the Project URL and the anon/publishable key (Project Settings > API). Never use the service_role/secret key here.

## 2. GitHub (web only)
1. Create a new private repository.
2. Unzip on your computer. Add file > Upload files > drag in the CONTENTS of the realmax folder. Commit.
3. Hidden files are often skipped. If .github/workflows/ci.yml is missing: Add file > Create new file, type that full path, paste, commit. Same for .gitignore.
4. Actions tab: wait for a green tick. If red, open the failed step and copy the error.
To edit later, press the . key in the repository (github.dev editor).

## 3. Render
1. New > Blueprint > connect the repository (it reads render.yaml).
2. Enter NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY when asked. Deploy.
3. The free plan sleeps when idle; use a paid plan for real users.

## 4. Connect auth
1. Supabase > Authentication > URL Configuration: set Site URL to your Render address and add https://YOUR-SITE/auth/callback under Redirect URLs.
2. Set up custom SMTP (Authentication settings). The built-in email sender is for testing only and will not reliably reach the public.

## 5. First admin
Register on your site, confirm the email, then run in Supabase SQL Editor:
    update profiles set role='admin' where email='you@example.com';

## 6. Test before launch
Register a seller and a buyer. Seller adds a listing; admin approves; buyer finds it and enquires; seller replies; admin records a deal.

## Two-factor login
Staff are sent to /mfa the first time they open Admin. In Supabase > Authentication, check that TOTP multi-factor is enabled.
Lost phone: run  delete from auth.mfa_factors where user_id=(select id from profiles where email='you@example.com');

## Before launch
Test every role. Notifications are in-app only. The website rate limit assumes one Render instance.
Get legal advice on mineral licensing and AML before facilitating real trades.

## Install as an app
Android (Chrome): menu > Install app. iPhone (Safari): Share > Add to Home Screen. Computer (Chrome/Edge): install icon in the address bar.
