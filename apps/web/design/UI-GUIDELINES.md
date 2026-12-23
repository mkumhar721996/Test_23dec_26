# UI guidelines — Web App (storefront)

## Navigation and information architecture
- A top bar only, no sidebar, because the app has a single route today: the "Web App" name and one main navigation item, "Home", with a minimal footer. `layout.tsx` itself draws none of this, so the shell is a minimal frame around the page.
- Below 640px the navigation collapses behind a "Menu" button, so the bar never overflows a phone.
- When a second top-level section is added, add it to the nav in `app-shell.html` and this section together, so designs and the shell agree.
- Reach secondary actions from the page itself (`.btn`, `.menu`), not from global chrome, because the bar carries only destinations.

## Layout and density
- Spacious, content-first single column, capped at `container-max` and centered (`.container`), because the app is a storefront read on any device, not a console.
- Pad with `space-4` and separate blocks with `.stack` / `.stack-lg`; group related controls with `.cluster`, because rhythm should come from the spacing scale alone.
- Use `.grid` for product-like collections; it reflows from one column at phone width up, so no breakpoint rules are needed.
- Design phone-first at 375px and verify desktop; the content area must never scroll horizontally.

## Component usage
- One `.btn-primary` per view for the main action; `.btn-secondary` for alternates, `.btn-ghost` for low-emphasis, `.btn-danger` only for destructive confirmations, so the main action is unmistakable.
- Use `.card` for self-contained items a shopper scans or compares (products, summaries); a table only for comparing many attributes across rows; a plain list for short homogeneous text, because a card per row adds noise.
- Wrap every form control in `.field` with a visible label; show errors with `.is-invalid` plus the error text, never color alone.
- Use `.alert` for page-level messages that must persist, `.toast` for confirmation of a completed action, `.modal` only for decisions that block progress, `.drawer` for secondary work that keeps page context, because each interrupts progressively more.
- Use `.skeleton` for content that is loading, `.spinner` for an action in flight, `.empty-state` (with one `.btn-primary`) when there is nothing to show.
- Use `.badge` for status, `.chip` for filters and selections; don't use either as a button.

## Theme
- Light only, because the app's root layout is a white background with dark slate text and has no dark variant; don't add a dark theme without changing the tokens first.

## Voice and tone
- Plain, friendly and brief, in sentence case: "Add to bag", not "ADD TO BAG!", because shoppers skim.
- Say what happened and what to do next in errors: "Card number is too short. Check it and try again."
- Buttons start with a verb and name the outcome ("Save address", "Remove item"); avoid "OK" and "Submit".
