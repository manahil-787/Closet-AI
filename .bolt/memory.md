# Project memory

## Product intent & audience

- Fashion/wardrobe app ("My Wardrobe") where users catalog their clothing items, likely for outfit organization.
- Users access from both phones and laptops; mobile-friendly photo capture matters.

## Brand personality & voice

- Bright, clean, friendly tone (e.g., "Tap to add a photo", friendly error messages).
- Green primary brand color suggests a fresh/natural fashion identity.

## Visual design & UX direction

- Intended look: bright, clean light mode with off-white background.
- Tailwind-based styling: white rounded cards with soft shadows, green primary buttons, full brand color palette across pages.
- Prefers real device interactions (camera/gallery) over manual input like pasting URLs.

## Decisions, constraints & rationale

- Fixed missing PostCSS config — Tailwind directives weren't compiling, causing unstyled preview output. Tailwind compilation now works.
- Photo uploads use project image storage bucket instead of image URLs.
- Upload constraints: max 5 MB; JPG/PNG/WebP only; client-side validation with friendly errors; instant preview before adding.
- Auth/permissions: photos are private — users can only see/manage their own wardrobe photos. Keep auth gating on storage access.

## Open questions & assumptions

- Exact brand color palette values beyond green primary not yet confirmed.
- Assume storage bucket access rules align with per-user privacy; verify server-side enforcement if features expand.