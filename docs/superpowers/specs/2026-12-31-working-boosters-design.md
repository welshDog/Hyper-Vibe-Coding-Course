# Boosters that do something

**Why:** five Pet Boosters and the Legendary Vibe Treat took coins and did nothing. Three toys had no effect either.

**What each does** (used on one pet the student picks, from the Pets page):

| Item | Effect |
|---|---|
| Evolution Potion | Next stage now. XP goes up to that stage's start if it was lower. Refused, and kept, if the pet can evolve for free or is a Legend |
| XP Booster | Double pet XP from lessons and care for 48 hours |
| Hyper Kibble | Hunger to 100, and care pays 5x XP for 24 hours |
| Happiness Max | Happiness held at 100 and mood held at Hype for 24 hours |
| Quantum Shard | Permanent holo glow and Quantum tag. One per pet |
| Legendary Vibe Treat | Hunger, cleanliness and happiness to 100 |
| Code Ball, Laser Pointer, Webhook Whistle | Now work as Play toys |

**Rules:** only pet XP is boosted, so the leaderboard can't be bought. Using a second timed booster adds time. XP Booster and Hyper Kibble stack. The Deploy Button still does nothing, as it says.

**Approaches:** (1) one new `use_pet_booster` function plus columns on `pets` (picked: small, atomic, easy to show); (2) stretch `use_care_item` (it is built around one bar per item); (3) a separate effects table (more than six items need).

**Order:** database first, then the page. The old page keeps working with the new database.
