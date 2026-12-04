# PROJECT_CONTEXT.md — Universal AI Growth Hub (Autonomous OS)

- Existing 6 Modules MUST NOT be broken or deleted:
  1. Daily Autopilot & Reach Studio
  2. Product Bible (Single Source of Truth)
  3. Content Factory + Content Calendar
  4. ASO / SEO & Competitor Spy
  5. Lead & Influencer Outreach CRM
  6. Analytics & CEO Daily Brief
- Core Rule: Zero-cost architecture. Never store binary files (images/videos) in Supabase DB. Only store text, JSON, and URLs.
- AI Rule: Always read the active product's `product_bible` before generating any copy, reply, or roadmap. Follow "DO NOT SAY" guardrails strictly.
- Safety Rule: Every autonomous action (post, email, reply) must support a toggle: `AUTO_MODE` vs `APPROVAL_MODE` (sends Approve/Reject to Telegram).
- Fallback Rule: All Gemini API calls must use `gemini-2.5-flash` with automatic retry + fallback to `gemini-2.5-flash-lite`.
