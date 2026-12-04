# Kinetic + Frappe: QR & POS Receipt Portal integration

Two folders, each mirrors the real project layout.

## kinetic/  (copy into the iitb-kinetic repo)
- apps/mfe-qr-pos/   NEW app:
    - card (last on the Today screen)
    - 5 sidebar entries (QR & POS Receipts, Upload POS statement, List POS transactions, Upload Receipt Data, Manage And Add Masters), each with its own route
    - /qr-pos page that embeds the Frappe app in an iframe, sends the Kinetic theme (postMessage), asks it to hide its own header
- frontend-iitb/src/components/HubContent.tsx   adds the "today-end" slot after Action Required
- frontend-iitb/src/App.tsx                     (a) extra sidebar icons (briefcase, sliders)
                                                (b) back arrow fires a cancelable "kinetic:portal-back" event so an embedded app can go back inside itself
- scripts/pos-proxy.mjs   forwards 0.0.0.0:8001 -> Frappe 127.0.0.1:8000 so other machines can reach it
Then: pnpm install && pnpm dev    (and: node scripts/pos-proxy.mjs)
NOTE: App.tsx is the full file from this machine; if yours changed, apply only the two changes above.

## frappe/  (copy into apps/pos_recon/)
- pos_recon/templates/includes/embedded_mode.html   NEW: embedded layout, theme listener, hide-header flag (hides the whole header incl. Home link), "kinetic:back" handler, reports its path to the hub
- 4 portal pages (www/pos-portal.html, pos-masters.html, pos-transactions.html, templates/includes/upload_page.html)
  each have ONE added line in <head>:  {% include "pos_recon/templates/includes/embedded_mode.html" %}
NOTE: these page files are the versions from this machine; if yours changed, add only that include line.

## Settings
- QrPosApp.tsx: HIDE_POS_HEADER (true/false); VITE_POS_APP_URL overrides the Frappe URL (production)
- The frame follows the hub address on port 8001 (same host => the Frappe login cookie is kept)

## Known gaps
- sidebar highlight does not follow clicks made inside the frame
- sidebar shows all 4 entries to every user (Frappe hides upload/masters for users without permission)
