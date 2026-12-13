# Design notes: Cherry & Crema

**World:** one cup of coffee followed from the red cherry on the branch to the crema on top.

| | |
|---|---|
| Ground | milk foam `#F4EDE3`, raised `#FBF7F1`, deep foam `#EADFD0` |
| Text | espresso `#2B1A12`, roast `#5E463A`, husk `#74594B` |
| Accent | crema `#B0672E` (rail line, ring marker, chapter numbers), cherry `#9B2026` (errors only) |
| Type | Brygada 1918 (display, italic first line in the hero) / Figtree (body) |
| Signature | the coffee-ring stain: rail marker, logo, hero backdrop, chat avatar |

**Hero:** object-led. A 3D ceramic cup (lathe geometry, clearcoat glaze, crema texture, steam sprites, soft contact shadow) beside the headline. Drag to turn.

**Scroll story:** material reveal. A round porthole is pinned on the right; six chapter photos pour into it, even chapters behind a rising wavy liquid line (clip-path), odd ones through a steam bloom (radial mask). Each photo zooms toward its focal point while its chapter is read, so the scroll moves into the photo. 3D in front: about 26 cherries, 42 beans that change colour from green to roasted brown while tumbling, about 900 grounds settling into a filter bed, a coffee stream, and the cup filling.

**Nav:** vertical chapter rail on the left (Fruit, Dry, Roast, Grind, Pour, Cup, then Bar, Menu, Gallery, Order, Visit) with a crema progress line and the ring stain on the active item. On phones it narrows to a 48px strip of numbers with the active label shown as a pill.

**Form:** chat with the barista, one question at a time with quick-reply chips, short fields where needed, a "Change" link on every answer and a transcript summary card with Send on WhatsApp / Send by email / Start over.

**Gallery:** round coasters rising out of a dark espresso band, pointer tilt, dialog viewer.
