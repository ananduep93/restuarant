# Demo · Restaurant & Café

A private walkthrough and test-order rehearsal for one fictional restaurant in Kozhikode. All food, people, places, prices and contact details are illustrative. Only test orders reach the local database. No payment gateway, messages, analytics, real restaurant integrations or deployment.

## Run and preview

Use **Node 24** with built-in SQLite. In PowerShell, open the project directory and run `node server.mjs` or `npm start`. No package installation, database account, extension, build step or Internet connection is needed to serve the app. Use Chrome on this computer and the exact loopback address. Keep the process running. To stop a manually started server, use Ctrl+C in its terminal. If the port is occupied, check for an existing preview first.

- [Walk through Demo](http://127.0.0.1:4178/) or [open the direct menu](http://127.0.0.1:4178/menu).
- [Try the kitchen comparison](http://127.0.0.1:4178/trial). Scroll both ways or choose a thumbnail. The trial bag is separate and cannot submit an order.
- [Open the staff screen](http://127.0.0.1:4178/staff) in another window. Use the generated owner or kitchen password in the local file `.private/staff.json`. Choose Enable sound after signing in. Staff sessions last one hour. The kitchen role handles tickets. The owner can change availability and prices, pause ordering and view the table codes.
- [Test the table 2 entry](http://127.0.0.1:4178/t/garden-2). The QR codes in [public/qr](public/qr/) point at this computer's loopback server on port 4178. Use the links for browser rehearsal. A separate phone would resolve that address to itself. No LAN or public listener has been opened.
- [Checkout](http://127.0.0.1:4178/checkout) reads this tab's selections. Use the bag's checkout action to retain in-memory notes. Reloading or navigating away clears notes. Use only fictional test choices. The store clock is set to noon within the 11 AM–10 PM sample window. Today's report uses the actual date in India and counts all tickets with completed order value shown separately.

### Motion preview

Start at the homepage for all eight chapters. Scroll back up to reverse the doors, dish changes and café transition. Move the pointer or drag gently over the food to tilt it. Swipe horizontally to change dishes. Tap the food or use the zoom button to inspect it. The raita switch changes the pictured serving and the total. Use the floating pause control to turn off scroll effects.

Run `node tests/motion.mjs` against the preview to check controls and capture phone and desktop stills. `node tests/preview.mjs` uses local Chrome, Playwright and FFmpeg to sample scroll positions. The video timing is illustrative. 

### Two-window demonstration

1. In the guest window open Prawn Biriyani, select extra raita, then add an Iced Latte. Takeaway totals ₹458. Increase the latte to two for ₹607. Delivery adds ₹40. Raita is enabled for each biriyani as a sample choice.
2. Choose dine-in with a confirmed test table, takeaway with a sample slot or delivery with a sample address. Choose test guest and phone. Place the test order.
3. The receipt displays a D-number. Use **Copy private link** while on the original receipt to save a 24-hour private link. Opening it exchanges the fragment for a scoped cookie and removes the fragment. The most recently opened receipt is remembered in that browser. The display number does not grant access.
4. In staff, accept and advance the ticket. Delivery has an extra Out for delivery step. Verify the guest status changes. Try a second test order to reject or cancel with a reason.
5. To start an independent rehearsal, stop the server and set `$env:DEMO_DIR = Join-Path $env:TEMP ([guid]::NewGuid().ToString())` before starting it again. The new directory holds its own database, signing key and passwords. The previous data stays intact. Start a fresh browser session too.

## Implementation and limits

This self-contained build uses ES modules, native HTML controls and dialogs, local Barlow Condensed, Fraunces and Manrope font files, WebGL 2, Node and SQLite. No software was installed. This is an alternative implementation of the analysis's workflows. It does not run Next.js, Supabase/PostgreSQL, GSAP or Blender. The server binds to 127.0.0.1 only and checks Host and the origin of JSON writes. It uses HTTP on loopback. It requires a browser that supports Secure cookies on trusted loopback, as tested in Chrome. Do not expose the server or publish the workspace.

- The room is a procedural camera path with simple architecture, 3D lid, native scrolling, layered imagery, a café transition, tray and gallery. Single-view dish cutouts texture curved WebGL surfaces for a limited tilt. The shop remains HTML. It is a stylised hybrid with no free orbit, scanned food or photorealistic venue model. Stills are available via the floating motion control, reduced motion, data saver and graphics failure. On short screens, use the product selectors.
- There are no client database credentials. SQLite has no PostgreSQL row-level security. The HTTP service enforces permissions and keeps private files outside the static roots. Staff and guests poll at 1.2 and 2 seconds respectively. No public table sessions or shared bills are supported. The QR mapping only labels a test order.
- `.private/` holds local test passwords in readable form for the presenter, the signing key and the persistent SQLite files. Never share these files. Anyone with filesystem access can read them. This demonstration assumes a trusted local machine. Public operation would require production auth, TLS, database policies, per-user controls, verified dining sessions, managed secrets, retention, monitoring, recovery, licensed content and kitchen approval.
- App files are in [public](public/). [orders.mjs](orders.mjs) controls service rules, identities and atomic writes. [server.mjs](server.mjs) handles routes, headers and static assets. The original analysis and briefs are unchanged.

## Tests

Use Node 24 and npm test for the isolated service and motion unit tests. For browser checks set PLAYWRIGHT_PATH to an existing Playwright module and run node tests/check.mjs with Chrome available. Screenshots and traces are written to evidence/. The original briefs and review materials are kept locally.
With the preview running, use `node tests/refresh.mjs` on the target monitor to sample animation callback rates in visible Chrome. Keep the window foregrounded for both passes. Hardware, first-time decoding, shader compilation and browser scheduling affect the results. Automatic Git deployments are disabled in vercel.json. The local service needs persistent storage and private authentication before any hosted rollout.
The Vercel production build uses node build-demo.mjs to publish a static walkthrough, trial, menu and tab-local bag. Checkout, staff access and order APIs remain local. Manual production deployments use the connected GitHub commit.

### Phone demo

Swipe the featured image or use the thumbnails to switch dishes. Customise sweetness, ice, spice or extras where available. The price updates with quantity. The table planner is a browser-only preview with no reservations or contact details. A tiny inline WebP in the hosted homepage covers slow script startup. Mobile food images use 512-pixel WebP files, with independent thumbnails as fallbacks.

Run node tests/phone.mjs with the local preview running, or set TEST_URL for the hosted walkthrough. The test simulates touch, 150 ms latency and 190 KB/s on the 390 px viewport. It blocks /mobile/ images on the 320 px viewport to test fallback loading. These are browser simulations.
