# Finora — AI Personal Finance Manager

A full-stack personal finance manager built with **React + Vite (JavaScript)**, **Supabase** (PostgreSQL, Auth, Storage, RLS, Edge Functions), and **Google Gemini 2.5 Flash**.

## Features
- **Authentication**: Email/password registration, login, logout, forgot password, password reset (`/reset-password`), persistent sessions, and protected routes.
- **Dashboard**: Dynamic KPIs (`Net Balance = Initial Balance + Total Income - Total Expenses`, `Total Income`, `Total Expenses`, `Total Savings` from goal contributions), interactive SVG charts, budget utilization, monthly comparison, AI insight banner, and recent transactions.
- **Transactions**: Full CRUD, search, type/category/date-range filters, sorting, pagination, and detail modal.
- **Budgets**: Monthly & yearly budgets with database-enforced overlap prevention, dynamic spent calculation from matching expense transactions, overspending warnings, and budget details drill-down modal.
- **Savings Goals**: Goals tracked strictly via `savings_contributions` with contribution history management.
- **Analytics & Reports**: `3M` / `6M` / `1Y` trends, category breakdowns, yearly comparisons, real PDF (`jsPDF`), CSV, and chart PNG exports.
- **AI Financial Assistant**: Authenticated Supabase Edge Function (`ai-financial-assistant`) calling Gemini 2.5 Flash grounded in SQL-aggregated user data (`get_financial_summary`), with persistent multi-session history, rename, clear, and delete.
- **Settings**: Profile editing, Supabase Storage avatar upload (`avatars` bucket), login email change, opening balance, currency (`INR` / `USD` / `EUR`), dark/light theme, privacy mode, and password reset.
- **Security**: Row Level Security (RLS) enabled on all 7 user-owned tables and `avatars` storage objects; `GEMINI_API_KEY` stays strictly server-side as a Supabase Edge Function secret.

## Run Locally

```bash
npm install
cp .env.example .env   # fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev            # http://localhost:5173
```

## Scripts

```bash
npm test       # run finance unit test suites
npm run build  # build production bundle to dist/
npm run preview
```

## Supabase Setup

1. Apply migrations in `supabase/migrations/`:
   - `20261219000000_finora_schema.sql`
   - `20261219010000_finora_storage_and_summary_rpc.sql`
2. Deploy `supabase/functions/ai-financial-assistant/index.ts`.
3. Set secrets in **Supabase Dashboard → Edge Functions → Secrets**:
   - `GEMINI_API_KEY` (required for AI Assistant)
   - `ALLOWED_ORIGIN` (optional, recommended for production CORS restriction)
4. Add `http://localhost:5173/reset-password` and your production `/reset-password` URL to **Authentication → URL Configuration → Redirect URLs**.

## Deployment

Deploy `dist/` to any static host (Vercel, Netlify, Cloudflare Pages) with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` configured and SPA fallback routing enabled.
