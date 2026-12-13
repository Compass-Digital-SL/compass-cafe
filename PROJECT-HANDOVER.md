# Handover: Cherry & Crema

This is a concept page. Before it is used for a real coffee house:

## Replace before a real launch
- **Name, logo and story:** Cherry & Crema and the C&C ring mark are made up.
- **Photos:** all are free Unsplash photos (see `CREDITS.md`), hotlinked from images.unsplash.com. Use the cafe's own photos of its bar, staff, drinks and space, and host them in `assets/img/`.
- **Menu and prices:** every item and LKR price is a sample (`data-sample`). Put in the real menu.
- **Services:** "espresso bar", "slow bar" and "beans to take home" are examples.
- **Contacts:** the chat and links send to Compass Digital (`assets/js/order.js` CONFIG, plus the static fallback links in `index.html`). Change both to the cafe's WhatsApp, phone, email and address.
- **Opening hours and address:** not shown, because none exist for a concept. Add them to the Visit section.
- **Concept notices:** remove the "fictional", "concept" and "nothing is paid here" lines once it is real, and update the JSON-LD (use `CafeOrCoffeeShop` with real details).
- **Domain:** canonical, og:url, sitemap and robots point at https://compass-cafe-tau.vercel.app/ (Vercel gave this address because compass-cafe.vercel.app was taken). Change them for a real domain.

## How orders work
No payment and no server. The chat builds a text message and opens WhatsApp (`wa.me`) or the mail app. The bar confirms by hand.

## 3D
Source is `src/scene.js`; run `npm run build:scene` after editing it and commit `assets/js/scene.min.js`. The 3D start call must stay the last line of `script.js` (a test checks it).
