# Dual implementation: editorial design and preservation contract

Status: first source-only candidate, not yet rendered or approved for deployment.

## Canonical content
The existing Quarto sources, the 19 original story files, approved CV PDFs, photographs and attribution records remain the authoritative content. The independent implementation must derive content from those sources rather than maintain a second editorial copy. Do not expose private research archives, unpublished evidence or repository links without authorization. Do not modify the source CV PDFs or story prose.

## Design
Academic editorial minimalism; Latin Modern Roman with Latin Modern Mono for code; warm paper and charcoal themes, muted blue links, readable 17–18 px prose, restrained hierarchy and visible keyboard focus. No ornamental gradients, marketing copy, tracking, or fake metrics. Homepage: introduction and contact only. Research: titles, verified authors, status, precise abstracts, links only when authorized. Software: bambaganaCI and ridgeShift only. Exclude all other packages from public-facing pages, metadata, navigation, and software listings in both implementations. Preserve all legacy page paths and meaningful anchors, with tested redirects as needed.

## Independent site
Astro is the provisional static implementation; build a small homepage vertical slice first using canonical index.qmd and existing local fonts. Extend to research, software, academic, professional, conferences, CV, projects, contact and all stories after the content adapter and path mapping are verified. The prototype must not modify public/ or trigger the production workflow.

## Acceptance
Before merging: render Quarto; verify hardening and static validation; update stale validator assertions to reflect page routing; build independent site with lockfile and deterministic content import; validate all 19 story URLs and exact CV bytes; test links, hashes, keyboard navigation, contrast, mobile widths and both appearance modes; compare actual performance and maintainability; confirm all public software references meet the current policy. Preserve the existing publishing workflow and main branch until review.
