# Hemmas Mohamed — Developer Portfolio (Vercel + GitHub)

Personal portfolio for **Hemmas Mohamed** (WordPress & Web Developer), exported into a fast static site (`public/`) paired with a Vercel Serverless Function (`/api/contact`) using **Resend** and **Cal.com**.

## Structure

- `public/` — Static HTML, CSS, JavaScript, optimized images (`assets/images/`), and `data/projects.json`.
- `api/contact.js` — Vercel Serverless Function (`POST /api/contact`) validating inputs, checking honeypot/timing anti-spam guards, and sending emails via Resend.
- `vercel.json` — Configures `public` as the static output directory alongside `/api/*`.

## Adding or Editing Projects

Edit `public/data/projects.json` and commit to GitHub. Vercel automatically rebuilds and updates the cards, deliverables, tags, modals, and category filter counts.

## Deploying to Vercel via GitHub

1. Push this repository to GitHub (`main` branch).
2. Import the repository at **https://vercel.com/new**.
3. Keep the root directory as `./` (`vercel.json` handles `public/` and `/api/contact` automatically).
4. In **Project Settings -> Environment Variables**, add:
   - `RESEND_API_KEY` — Your API key from [Resend](https://resend.com/api-keys)
   - `CONTACT_TO_EMAIL` — `hemmasmohamed7@gmail.com`
   - `CONTACT_FROM_EMAIL` — `Hemmas Portfolio <onboarding@resend.dev>` (or your verified domain sender)
5. Deploy (or redeploy after adding environment variables).
