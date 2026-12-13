# Cherry & Crema

A Compass Digital showcase landing page for a coffee house. Cherry & Crema is a **fictional** cafe in Colombo, made to show what a coffee shop site can do. It is not a real business.

Live: https://compass-cafe-tau.vercel.app/

## What's on the page

- **Hero:** a glazed 3D cup on a saucer with steam and crema. Drag to turn it.
- **Story, cherry to cup (six chapters):** one round "porthole" stays pinned while the text scrolls. Each chapter's photo pours in over the last one, alternately as a rising liquid line or a puff of steam, and the photo slowly zooms in as you read. In front of it, 3D coffee cherries become green beans, roast brown in a tumbling drum, break into grounds, and a stream of coffee fills the cup.
- **Left chapter rail:** a vertical nav with a coffee-ring marker on the active chapter and a crema progress line. No top bar.
- **Behind the bar:** three services with photos.
- **Menu:** sample items and sample LKR prices, each with "Add to order".
- **Gallery:** round coaster photos that rise out of the dark coffee as you scroll, tilt under the pointer, open in a viewer.
- **Order ahead:** a chat with the barista, one question at a time (drink, how many, milk, pickup or table, when, name). Each answer can be changed. The summary goes to Compass Digital by WhatsApp or email. Nothing is paid.
- **Visit:** Compass Digital contact details.

## Stack

Static HTML, CSS and JavaScript, no build step on Vercel. three.js is bundled once with esbuild into `assets/js/scene.min.js` (committed).

```bash
npm ci
npm run build:scene   # rebuild assets/js/scene.min.js after editing src/scene.js
npm test
```

Without WebGL, with reduced motion turned on, or on very low-power devices, the 3D layer stays off and the page shows the photos; with reduced motion the story becomes plain stacked chapters.

Files: `index.html`, `style.css`, `script.js` (page behaviour, 3D starts last), `assets/js/order.js` (contacts and chat script), `src/scene.js` (3D source), `tests/site.test.mjs`.

See `DESIGN.md`, `PROJECT-HANDOVER.md` and `CREDITS.md`.
