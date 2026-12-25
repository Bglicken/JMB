# JM Business Solutions

Initial website scaffold for JM Business Solutions.

## Repository

This project is maintained in [Bglicken/JMB](https://github.com/Bglicken/JMB).

## Current structure

- `index.html` — public-facing homepage
- `assets/styles.css` — responsive site and portal styling
- `assets/site.js` — small public-site interactions
- `portal/index.html` — private portal placeholder

## Current positioning

The public site intentionally describes JM Business Solutions broadly. The exact service offering and business direction are still being determined, so the copy avoids committing to a specific niche, guarantees, client results, or an unverified track record.

## Important security status

The portal page is currently a visual placeholder, **not an authenticated or private application**. GitHub Pages serves static files publicly. A `noindex` tag does not provide access control and must not be treated as security.

Before adding real business information or enabling owner access:

1. Create a Supabase project.
2. Configure authentication for each owner with separate accounts.
3. Design the database tables for clients, projects, tasks, documents, and financial records.
4. Enable and test Row Level Security (RLS) policies for every table and storage bucket.
5. Connect the portal to Supabase using only the public anon/publishable key. Never commit service-role keys, passwords, tokens, or other secrets.
6. Test that signed-out visitors and unauthorized accounts cannot read or change private records.

## Before launch

- Confirm the business contact email, phone number, and preferred inquiry method.
- Confirm the final service descriptions and service area.
- Add approved business details, branding assets, and any verified credentials.
- Connect a real contact form endpoint before accepting inquiries.
- Configure GitHub Pages for the `main` branch after reviewing the site.
