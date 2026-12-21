# BuzzChat — Vercel Deployable Website (Google Sheets + Apps Script)

Upgraded university E-Commerce final project built with **HTML, CSS, Vanilla JavaScript**, **Vercel Serverless Functions (`/api/*.js`)**, and **Google Sheets + Google Apps Script** (100% free, zero database setup required).

## Folder Structure

```
buzzchat-vercel/
├── index.html                  # Homepage (preserved design + newsletter + GA4/UTM)
├── pricing.html                # Dedicated Pricing page (Basic / Standard / Premium)
├── signup.html                 # Working Signup + Sandbox Checkout page
├── admin.html                  # Password-protected Admin Dashboard
├── privacy-policy.html         # Draft Privacy Policy
├── terms-of-service.html       # Draft Terms of Service
├── refund-policy.html          # Draft Refund Policy
├── vercel.json                 # Clean URLs + security/cache headers
├── .env.example                # Required environment variables (no real secrets)
├── google-apps-script/
│   └── Code.gs                 # Copy-paste Google Apps Script backend
├── assets/
│   ├── favicon.svg             # BuzzChat logo favicon
│   ├── css/styles.css          # Preserved design system + new page styles
│   └── js/
│       ├── analytics.js        # GA4 loader + UTM capture (strict no-PII allowlist)
│       ├── common.js           # Navbar, mobile drawer, FAQ, newsletter form
│       ├── home.js             # Language toggle + simulated inbox demo
│       ├── signup.js           # Validation, plan preselection, API submission
│       └── admin.js            # Auth, search/filter, CSV export
└── api/
    ├── signup.js               # POST /api/signup -> Google Sheets (Registrations)
    ├── newsletter.js           # POST /api/newsletter -> Google Sheets (Subscribers)
    └── admin/
        └── registrations.js    # GET /api/admin/registrations (Bearer ADMIN_PASSWORD)
```

## Step 1: Set Up Google Sheets + Apps Script (~5 minutes, Free)

1. Go to [sheets.google.com](https://sheets.google.com) and create a new blank spreadsheet (e.g., **BuzzChat Registrations**).
2. Click **Extensions -> Apps Script**.
3. Delete the default `myFunction` code and paste the entire contents of `google-apps-script/Code.gs`.
4. Replace `'CHANGE_ME_TO_A_STRONG_SECRET'` near the top with your own secret phrase (you will reuse this exact value in Vercel as `APPS_SCRIPT_SECRET`).
5. Click **Save** (disk icon), then click **Deploy -> New deployment**.
6. Click the gear icon next to *Select type* and choose **Web app**.
   - **Execute as:** Me
   - **Who has access:** Anyone
7. Click **Deploy**, authorize permissions if prompted (*Advanced -> Go to BuzzChat (unsafe) -> Allow*), and copy the **Web app URL** (ends in `/exec`).
   *(Tabs `Registrations` and `Subscribers` are created automatically on the first request!)*

## Step 2: Configure Google Analytics 4 (GA4) (~3 minutes, Free)

1. Go to [analytics.google.com](https://analytics.google.com) -> Admin -> Create Property -> Web Data Stream.
2. Copy your **Measurement ID** (`G-XXXXXXXXXX`).
3. Open `assets/js/analytics.js` and replace `'G-XXXXXXXXXX'` with your real Measurement ID.
4. Personal form fields (name, email, business name) are strictly blocked from being sent to GA4. Only non-PII events (`select_plan`, `signup_conversion`, `newsletter_signup`) are sent.

## Step 3: Deploy to Vercel (~5 minutes, Free)

1. Push this project folder to a GitHub repository (or deploy via Vercel CLI).
2. In [vercel.com](https://vercel.com), click **Add New -> Project** and import your repository.
3. Keep **Framework Preset** as **Other** (no build command needed).
4. Under **Settings -> Environment Variables**, add:
   - `APPS_SCRIPT_URL` — your Web app URL ending in `/exec`
   - `APPS_SCRIPT_SECRET` — the exact same secret string from `Code.gs`
   - `ADMIN_PASSWORD` — a strong password for unlocking `/admin`
5. Click **Deploy**.

## Step 4: Verify Live Deployment

1. Visit your live URL with UTM parameters: `https://your-site.vercel.app/?utm_source=demo&utm_medium=slides&utm_campaign=ecommerce_final`
2. Open **Pricing** (`/pricing`) -> click **Select Standard** -> confirm `/signup?plan=Standard` pre-selects Standard.
3. Tick **Mark as Test / Demo Submission** and submit a test signup. Confirm the `BC-XXXXXX` reference ID appears.
4. Open `/admin`, enter `ADMIN_PASSWORD`, and verify the saved registration (and UTM campaign) appears in the dashboard *and* inside your Google Sheet `Registrations` tab.
5. Submit the homepage **Product Updates** email form with consent checked, refresh `/admin`, and confirm it appears under **Email Marketing Subscribers** and the `Subscribers` tab.
6. Check **GA4 -> Reports -> Realtime** in another tab for live traffic and events.
7. Run your live URL at [pagespeed.web.dev](https://pagespeed.web.dev) for PageSpeed Insights screenshots.
