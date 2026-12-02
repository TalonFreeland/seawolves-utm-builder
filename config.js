// =====================================================================
// SOAR Media x Seawolves — UTM Link Builder configuration
// Edit this file to change the allowed values. Keep everything lowercase,
// hyphens instead of spaces. GA4 is case-sensitive.
// =====================================================================

window.UTM_CONFIG = {
  // Prefix for the link ID (utm_id). Year is added automatically: sw27-xxxx
  idPrefix: "sw",

  // Destinations links are allowed to point at. Anything else shows a warning.
  allowedDomains: [
    "seawolves.rugby",
    "www.seawolves.rugby",
    "shop.seawolves.rugby",
    "tickets.seawolves.rugby",
  ],

  // Quick-pick destinations
  destinations: [
    { label: "Home", url: "https://www.seawolves.rugby/" },
    { label: "Tickets", url: "https://www.seawolves.rugby/tickets" },
    { label: "Ticket packs", url: "https://tickets.seawolves.rugby/packs" },
    { label: "Schedule", url: "https://www.seawolves.rugby/schedule" },
    { label: "Roster", url: "https://www.seawolves.rugby/roster" },
    { label: "News", url: "https://www.seawolves.rugby/news" },
    { label: "Shop", url: "https://shop.seawolves.rugby/" },
    { label: "Shop: new arrivals", url: "https://shop.seawolves.rugby/collections/new-arrivals" },
  ],

  // Channels. `sources` = fixed list (dropdown). `sourceFree: true` = type the
  // outlet / partner / placement name. `medium` is locked per channel so GA4
  // puts the traffic in the right Default Channel Group.
  channels: [
    { id: "social",    group: "Organic social", label: "Social (all platforms)", sources: ["social"], medium: "social" },
    { id: "ig",        group: "Organic social", label: "Instagram",           sources: ["instagram"], medium: "social" },
    { id: "fb",        group: "Organic social", label: "Facebook",            sources: ["facebook"],  medium: "social" },
    { id: "tt",        group: "Organic social", label: "TikTok",              sources: ["tiktok"],    medium: "social" },
    { id: "x",         group: "Organic social", label: "X",                   sources: ["x"],         medium: "social" },
    { id: "li",        group: "Organic social", label: "LinkedIn",            sources: ["linkedin"],  medium: "social" },
    { id: "yt",        group: "Organic social", label: "YouTube",             sources: ["youtube"],   medium: "social" },
    { id: "th",        group: "Organic social", label: "Threads",             sources: ["threads"],   medium: "social" },
    { id: "lt",        group: "Organic social", label: "Linktree (bio link)", sources: ["linktree"],  medium: "social" },

    { id: "paid",      group: "Paid social",    label: "Paid social ad",      sources: ["facebook", "instagram", "tiktok", "youtube", "linkedin"], medium: "paid-social" },

    { id: "mc",        group: "Email & SMS",    label: "Email (Mailchimp)",   sources: ["mailchimp"],     medium: "email" },
    { id: "se",        group: "Email & SMS",    label: "Email (Shopify Email)", sources: ["shopify-email"], medium: "email" },
    { id: "sms",       group: "Email & SMS",    label: "SMS",                 sources: ["sms"],           medium: "sms" },

    { id: "pr",        group: "Press",          label: "Press release",       sourceFree: true, sourceHint: "wire or outlet, e.g. press-release, mlr-wire", medium: "pr" },
    { id: "news",      group: "Press",          label: "News article (earned)", sourceFree: true, sourceHint: "outlet, e.g. seattle-times, kiro7", medium: "pr" },

    { id: "partner",   group: "Partners",       label: "Partner / sponsor",   sourceFree: true, sourceHint: "partner name, e.g. delta, mlr", medium: "referral" },

    { id: "qr",        group: "Offline",        label: "QR code / print",     sourceFree: true, sourceHint: "placement, e.g. stadium-poster, flyer", medium: "print" },
  ],

  // Placements for the "campaign set" tab: one link per ticked placement.
  // `channel` must match a channel id above. `on: true` = ticked by default.
  placements: [
    { id: "email",     label: "Email (Mailchimp)",        channel: "mc", format: "email", on: true },
    { id: "social",    label: "Social (all platforms)",   channel: "social", format: "social", on: true },
    { id: "ig-story",  label: "Instagram story (link sticker)", channel: "ig", format: "story" },
    { id: "ig-bio",    label: "Instagram bio link",       channel: "ig", format: "bio-link" },
    { id: "fb-post",   label: "Facebook post",            channel: "fb", format: "post" },
    { id: "fb-story",  label: "Facebook story",           channel: "fb", format: "story" },
    { id: "x-post",    label: "X post",                   channel: "x",  format: "post" },
    { id: "tt-bio",    label: "TikTok bio link",          channel: "tt", format: "bio-link" },
    { id: "li-post",   label: "LinkedIn post",            channel: "li", format: "post" },
    { id: "yt-desc",   label: "YouTube description",      channel: "yt", format: "video" },
    { id: "linktree",  label: "Linktree button",          channel: "lt", format: "bio-link" },
    { id: "shop-email",label: "Shopify Email",            channel: "se", format: "email-button" },
    { id: "sms",       label: "SMS",                      channel: "sms", format: "other" },
  ],

  // Content formats (used in utm_content: yyyymmdd-format-variant)
  formats: [
    "post", "reel", "story", "carousel", "video", "bio-link",
    "email", "social", "email-button", "email-header", "email-text", "banner",
    "article", "release", "poster", "flyer", "ad", "other",
  ],

  // Starter campaigns (initiative part of yyyy-initiative). New ones you add
  // are remembered in this browser.
  campaigns: [
    "season-tickets", "single-game", "schedule-release", "home-opener",
    "player-signings", "merch", "holiday-merch", "bfcm", "academy",
    "partnerships", "brand-awareness",
  ],
};
