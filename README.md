# Silas Bambil — academic website

This repository contains the canonical Quarto project for <https://sdbambil1.github.io/>. Research manuscripts, software and personal writing are described according to their verified status.

## Build and publish

Render with Quarto to `_site/`, then run `python3 scripts/harden_site.py` and `python3 scripts/validate_site.py`. The Pages workflow publishes the reviewed static files in `public/` and retains the repository's pinned GitHub Actions and restricted Pages permissions. After a successful local build and validation, synchronize `_site/` to `public/` before committing. Do not place research data, credentials, or local configuration in either directory.

The website uses static hosting and has no public data-entry endpoint, visitor tracking, or external script CDN. GitHub Pages supplies HTTPS; site metadata cannot provide response headers such as `frame-ancestors` or a custom HSTS policy.

## Editing

Edit the Quarto `.qmd` sources, shared includes, and `academic-redesign.css`. Story entries and their cover attribution records are in `stories/` and `assets/story-covers/`. CV PDFs are protected source files and should remain byte-identical. `preview.R` starts a local preview when needed.
