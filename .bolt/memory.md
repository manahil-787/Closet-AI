# Project memory

## Product intent & audience

- ClosetAI: student fashion & rental marketplace app ("My Wardrobe" + "Rent & Earn"), targeting university students in Taxila/Islamabad region.
- Dual use: catalog clothing with AI outfit generation, and rent/sell items to other students.
- Users on phones and laptops; mobile-friendly photo capture matters.

## Brand personality & voice

- Bright, clean, friendly tone (e.g., "Tap to add a photo", friendly error messages).
- Green primary brand color; fresh/natural fashion identity.

## Visual design & UX direction

- Bright, clean light mode with off-white background; Tailwind styling: white rounded cards, soft shadows, green primary buttons.
- Prefers real device interactions (camera/gallery) over manual input like pasting URLs.
- Interactive Taxila & Islamabad map with km distance calculator — explicitly kept intact; treat as a protected feature.
- Trust cues matter: "🪪 Verified Student ID" badge on listings, status trackers with clear step progression.
- Notification bell in header (all pages, desktop + mobile) with red unread-count badge; dropdown lists alerts, marks them read on open, and tapping an alert navigates to Rent & Earn.

## Decisions, constraints & rationale

- Fixed missing PostCSS config; Tailwind compilation works.
- Photo uploads use project image storage bucket (not image URLs). Constraints: max 5 MB, JPG/PNG/WebP, client-side validation with friendly errors, instant preview.
- Auth/permissions: photos private per user; keep auth gating on storage access. Student ID card uploads are private, never shown publicly.
- Category taxonomy: Tops, Bottoms, Outerwear, Footwear, Jewellery (Earrings, Necklace, Watch, Bangles) across wardrobe and AI generator.
- AI occasions include "Festive / Cultural Events" and "Weddings / Formal Dinner", pairing traditional outfits with jewellery + styling tips.
- Verification requires University Registration/Roll Number + Student ID card photo; never store actual credential values in memory.
- Marketplace listings: Refundable Security Deposit (PKR), Safe Campus Handover Point selector (Main Gate, Student Cafe, Library, etc.), 3-step Rental Status tracker (Requested → Handed Over → Returned & Deposit Refunded), owner-advanceable.
- Listings support "For Rent (Per Day)" or "For Sale (Pre-loved)" with matching price fields and All/Rent/Sale filters.
- In-app chat drawer/modal on Rent & Earn via "Offer Outfit & Earn" / "Message Student"; designed so students avoid sharing phone numbers immediately.
- Notifications implemented via database triggers recording rental status changes and new chat messages; header bell polls for alerts. Build passes.
- Known limitation: starter/demo listings display verified badge without completed verification; new listings only show it post-verification.

## Open questions & assumptions

- Exact brand palette beyond green primary unconfirmed.
- Assume storage bucket rules enforce per-user privacy; verify server-side enforcement as features expand.
- Demo listings' verified badge may need gating or removal to avoid misleading trust signals.
- Notification gaps to address: bell not in mobile menu (still accessible via header), no alerts for new offers on listings, no per-message chat notifications for borrowers, chat persistence/notifications scope beyond basics undefined.