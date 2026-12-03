# Putting the UAV Design Kit online with logins, shared design and files

You need: a free Supabase account, a free GitHub account, and your Cloudflare domain (finnos.fyi).
Until js/config.js is filled in, the site runs in local mode (no login, numbers saved per browser).

## 1. Supabase (logins, shared design, files) ~10 min
1. supabase.com > New project. Pick the London region. Save the database password somewhere.
2. SQL Editor > New query. Paste all of `supabase-setup.sql`, press Run.
3. Authentication > Sign In / Providers > Email: turn **Allow new users to sign up OFF**. This stops strangers making accounts.
4. Authentication > Users > Add user > Create new user: add each teammate's email and a password (tick Auto Confirm). Tell them the password; they can use "Forgot password" later.
5. Project Settings > API. Copy the **Project URL** and the **anon public** key (NOT the service_role key).
6. Open `js/config.js` and paste them in:
   window.CLOUD_CONFIG={url:"https://xxxx.supabase.co",key:"eyJ...",bucket:"team-files",designId:"team"};
   The anon key is meant to be public; the database rules above are what keep your data private.
7. Authentication > URL Configuration: set Site URL to https://uav.finnos.fyi (once step 2 below is done).

## 2. Cloudflare (hosting on your own address) ~10 min
1. Put this whole folder in a new GitHub repository (github.com > New repository > upload files).
2. Cloudflare dashboard > Workers & Pages > Create > Pages > Connect to Git > choose the repo.
   Build command: leave empty. Output directory: `/` (the root). Deploy.
3. In the new Pages project: Custom domains > Set up a domain > `uav.finnos.fyi`. Cloudflare adds the DNS record for you.
4. Every time you change a file in GitHub, the site redeploys by itself.

## 3. Getting Google to find it
- Search Console (search.google.com/search-console) > add `finnos.fyi` (Cloudflare can verify automatically) > URL inspection > Request indexing for https://uav.finnos.fyi
- Only the sign-in page is visible to Google. The tools, design numbers and files are behind the login.

## How sharing works
- One shared design for the whole team. Changes save about a second after you stop typing, and the bar at the top shows who saved last.
- If a teammate saves while you have the page open, a banner offers "Load it". Last save wins, so agree who is editing which tool.
- Files page: upload, download, folders, delete. Private bucket; downloads use 60-second links.
- Note: the site's code is public (anyone can view-source). Keep secrets out of it. Data and files are private.
