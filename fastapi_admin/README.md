# FastAPI portfolio dashboard

This package is separate from the existing Flask application. It targets a FastAPI host and a Supabase PostgreSQL database.

## Setup

1. Run `schema.sql` in the Supabase SQL editor on a database with no conflicting portfolio tables.
2. Install `pip install -r fastapi_admin/requirements.txt`.
3. Set the following environment variables in the FastAPI process.
   - `DATABASE_URL` — Supabase PostgreSQL connection string
   - `R2_ENDPOINT_URL` — R2 S3 endpoint
   - `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` — R2 credentials
   - `R2_BUCKET` — bucket name
   - `R2_PUBLIC_BASE_URL` — public base URL serving objects from that bucket
4. Mount `create_dashboard_router` and `create_admin_router` with your application's existing admin access dependency. Mount `public_router` for the public portfolio API. The dashboard redirects unauthenticated API requests to the host's `/admin/login` page.

The package does not include a password verifier, session implementation, or login page. These must be supplied by the host application before mounting the admin routes.

## Portfolio integration

- Read `GET /api/portfolio?track=data` or `?track=web` to obtain the hero subheadline, ordered published projects, availability, and current résumé URL. With no matching track, the endpoint returns all published projects in global order.
- After a visitor opens a link with a `ref` query parameter, send a JSON event to `POST /api/portfolio/events` with `slug` and `event_type`. Supported types are `view`, `project_click`, and `cv_download`. Only registered referral slugs are counted.
- Send the click and download events from the corresponding portfolio controls. Retain the referral slug across navigation if those controls live on separate pages.
- Markdown fields are stored as text. Render them in the public case-study view using your site's Markdown renderer.

Résumé uploads replace `resume.pdf` and update the URL stored in the settings row with a version query parameter. Project screenshots are converted to WebP and stored under the project ID.
