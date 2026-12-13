---
applyTo: "**/*.test.*,**/*.spec.*"
---

# Testing Instructions (`**/*.test.*`, `**/*.spec.*`)

1. **What Every New Feature Must Test:**
   - **Shared Formatters & Validators:** Paise-to-INR (`₹` `en-IN`) formatting, Indian `+91` mobile validation, date range validation (`checkOut > checkIn`).
   - **UI Components:** Render all key states (`loading` skeleton, `empty`, `error` with retry, `success`), interactive state changes, and accessibility attributes (`role`, `aria-label` / `accessibilityLabel`, disabled state).
   - **Critical Flows:**
     - Booking UI never displays confirmed state on pending/failed/409 responses.
     - Ask Me UI distinguishes verified marketplace inventory cards from AI suggestions; visible mobile branding uses Hopstay.
     - Wishlist toggle reverts cleanly if backend mutation fails.
     - Mobile Bottom Nav renders the exact 5 tabs (`Explore`, `Ask Me`, `Wishlist`, `Trips`, `Profile`).

2. **Test Hygiene:**
   - Use realistic, explicitly labelled Indian test fixtures (Goa, Jaipur, Udaipur, Manali, Indore; integer paise amounts).
   - Never mock out the assertion itself or weaken assertions to make a failing test pass.
   - Avoid brittle snapshot tests for fast-evolving layouts; assert user-visible text, roles, states, and network/callback contracts instead.
