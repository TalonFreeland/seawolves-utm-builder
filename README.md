# Seawolves Campaign Link Builder (SOAR Media)

A free, static UTM link builder for Seattle Seawolves campaigns. Pick a destination, channel and campaign; it builds a clean, standardized UTM link that GA4 and Shopify can report on.

- **No server, no accounts, no API keys.** Plain HTML/CSS/JS.
- **Edit the allowed values** (channels, sources, campaigns, domains) in `config.js`.
- **Registry** is saved in each person's browser. Use Export CSV / Import CSV to share or paste into the team Google Sheet.
- **Short links:** shorten the full URL in Bitly (free) or TinyURL and paste the short link before saving.

## Run locally

```
python -m http.server 8765 --directory "UTM Link Builder"
```

Then open http://localhost:8765

## Host on GitHub Pages

Repo → Settings → Pages → Deploy from branch → `main` / root.

## Naming rules

| Param | Format | Example |
|---|---|---|
| utm_source | platform or outlet, lowercase | `instagram`, `seattle-times` |
| utm_medium | locked per channel | `social`, `paid-social`, `email`, `pr`, `referral`, `print` |
| utm_campaign | `yyyy-initiative` | `2027-season-tickets` |
| utm_content | `yyyymmdd-format-variant` | `20261202-reel-a` |
| utm_id | auto link ID | `sw27-k3f9` |

GA4: add custom channel groups for medium `pr` (Earned / PR) and `print` (QR / Offline), or they show as Unassigned. Never use "shop" in a campaign name (GA4 files it under Organic Shopping); use "merch".
