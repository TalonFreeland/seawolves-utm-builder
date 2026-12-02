(function () {
  "use strict";
  const C = window.UTM_CONFIG;
  const LS_REG = "sw_utm_registry_v1";
  const LS_CAMP = "sw_utm_campaigns_v1";
  const LS_OWNER = "sw_utm_owner_v1";
  const $ = (id) => document.getElementById(id);

  // ---------- helpers ----------
  const slug = (s) =>
    String(s || "")
      .toLowerCase()
      .normalize("NFKD").replace(/[̀-ͯ]/g, "")
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2200);
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); ta.remove();
    }
  }

  function newId(year) {
    const yy = String(year).slice(-2);
    const reg = load(LS_REG, []);
    let id;
    do { id = `${C.idPrefix}${yy}-${Math.random().toString(36).slice(2, 6)}`; }
    while (reg.some((r) => r.id === id));
    return id;
  }

  // ---------- state ----------
  let registry = load(LS_REG, []);
  let currentId = null; // link id for the link being built

  // ---------- setup form ----------
  const today = new Date();
  $("year").value = today.getFullYear() + (today.getMonth() >= 10 ? 1 : 0); // Nov/Dec → next season
  $("cdate").value = today.toISOString().slice(0, 10);
  $("owner").value = load(LS_OWNER, "");

  C.destinations.forEach((d) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = d.label;
    b.onclick = () => { $("dest").value = d.url; update(); };
    $("destPicks").appendChild(b);
  });

  // channels grouped
  const groups = {};
  C.channels.forEach((c) => (groups[c.group] = groups[c.group] || []).push(c));
  $("channel").innerHTML = '<option value="">Choose a channel…</option>' +
    Object.entries(groups).map(([g, list]) =>
      `<optgroup label="${esc(g)}">` + list.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join("") + "</optgroup>"
    ).join("");

  $("format").innerHTML = C.formats.map((f) => `<option>${f}</option>`).join("");

  function refreshCampaignList() {
    const all = [...new Set([...C.campaigns, ...load(LS_CAMP, [])])].sort();
    $("campaignList").innerHTML = all.map((c) => `<option value="${c}">`).join("");
  }
  refreshCampaignList();

  function channel() { return C.channels.find((c) => c.id === $("channel").value); }

  function onChannel() {
    const ch = channel();
    const sel = $("sourceSel"), free = $("sourceFree");
    if (!ch) { sel.innerHTML = ""; sel.hidden = false; free.hidden = true; $("medium").value = ""; return; }
    $("medium").value = ch.medium;
    if (ch.sourceFree) {
      sel.hidden = true; free.hidden = false;
      free.placeholder = ch.sourceHint || "";
      free.value = "";
    } else {
      free.hidden = true; sel.hidden = false;
      sel.innerHTML = ch.sources.map((s) => `<option>${s}</option>`).join("");
    }
    // sensible default formats
    const fmtDefault = { lt: "bio-link", mc: "email-button", se: "email-button", pr: "release", news: "article", qr: "poster", paid: "ad" }[ch.id];
    if (fmtDefault) $("format").value = fmtDefault;
  }

  // ---------- build ----------
  function cleanDestination(raw) {
    let u;
    try { u = new URL(raw.trim()); } catch { return { error: "Enter a full URL starting with https://" }; }
    if (!/^https?:$/.test(u.protocol)) return { error: "URL must start with https://" };
    const stripped = [];
    [...u.searchParams.keys()].forEach((k) => {
      if (/^utm_/i.test(k)) { stripped.push(k); u.searchParams.delete(k); }
    });
    const host = u.hostname.toLowerCase();
    const allowed = C.allowedDomains.includes(host);
    return { url: u, stripped, allowed, host };
  }

  function values() {
    const ch = channel();
    const year = $("year").value;
    const camp = slug($("campaign").value);
    const d = $("cdate").value.replace(/-/g, "");
    const content = [d, $("format").value, slug($("variant").value)].filter(Boolean).join("-");
    return {
      ch,
      source: ch ? (ch.sourceFree ? slug($("sourceFree").value) : $("sourceSel").value) : "",
      medium: ch ? ch.medium : "",
      campaign: camp ? `${year}-${camp}` : "",
      content,
      term: slug($("term").value),
    };
  }

  let built = null;

  function update() {
    const v = values();
    const destRaw = $("dest").value;
    const warn = $("destWarn");
    warn.hidden = true; built = null;

    let dest = null;
    if (destRaw.trim()) {
      dest = cleanDestination(destRaw);
      const msgs = [];
      if (dest.error) msgs.push(dest.error);
      else {
        if (!dest.allowed) msgs.push(`${dest.host} isn't on the approved Seawolves domain list. Double-check the destination.`);
        if (dest.stripped.length) msgs.push(`Removed existing tags from the URL: ${dest.stripped.join(", ")}.`);
        if (dest.host === "www.seawolves.rugby" || dest.host === "seawolves.rugby") {
          if (/merch|holiday|bfcm/.test(v.campaign)) msgs.push("Merch campaign: consider linking straight to shop.seawolves.rugby.");
        }
      }
      if (/shop/.test(v.campaign)) msgs.push('Campaign contains "shop". GA4 will file it as Organic Shopping. Use "merch" instead.');
      if (msgs.length) { warn.innerHTML = msgs.map(esc).join("<br>"); warn.hidden = false; }
    } else if (/shop/.test(v.campaign)) {
      warn.textContent = 'Campaign contains "shop". GA4 will file it as Organic Shopping. Use "merch" instead.'; warn.hidden = false;
    }

    const ready = dest && !dest.error && v.ch && v.source && v.campaign && v.content;
    if (!currentId) currentId = newId($("year").value);

    const params = [
      ["utm_source", v.source], ["utm_medium", v.medium], ["utm_campaign", v.campaign],
      ["utm_content", v.content], ["utm_id", currentId],
    ];
    if (v.term) params.push(["utm_term", v.term]);

    $("params").innerHTML = params.map(([k, val]) => `<dt>${k}</dt><dd>${val ? esc(val) : '<span class="missing">missing</span>'}</dd>`).join("");

    if (ready) {
      const u = new URL(dest.url.toString());
      params.forEach(([k, val]) => val && u.searchParams.set(k, val));
      built = { url: u.toString(), dest: dest.url.toString(), ...v, id: currentId };
      $("fullUrl").textContent = built.url;
    } else {
      $("fullUrl").textContent = "Fill in destination, channel, source and campaign to build a link.";
    }
    $("copyBtn").disabled = $("saveBtn").disabled = !ready;

    // duplicate detection
    const dw = $("dupWarn"); dw.hidden = true;
    if (built) {
      const key = dupKey(built);
      const dup = registry.find((r) => !r.archived && dupKey(r) === key);
      if (dup) {
        dw.innerHTML = `A matching link already exists (${esc(dup.id)}${dup.short ? ", " + esc(dup.short) : ""}). Reuse it instead of making a new one.`;
        dw.hidden = false;
      }
    }
  }

  const dupKey = (r) => [r.dest, r.source, r.medium, r.campaign, r.content, r.term || ""].join("|");

  // ---------- actions ----------
  $("form").addEventListener("input", update);
  $("form").addEventListener("change", update);
  $("channel").addEventListener("change", () => { onChannel(); update(); });
  $("year").addEventListener("change", () => { currentId = null; update(); });

  $("copyBtn").onclick = async () => { if (!built) return; await copy(built.url); toast("Link copied."); };

  $("saveBtn").onclick = () => {
    if (!built) return;
    const short = $("shortUrl").value.trim();
    const owner = $("owner").value.trim();
    save(LS_OWNER, owner);
    const camp = slug($("campaign").value);
    const camps = load(LS_CAMP, []);
    if (camp && !C.campaigns.includes(camp) && !camps.includes(camp)) { camps.push(camp); save(LS_CAMP, camps); refreshCampaignList(); }

    registry.unshift({
      id: built.id,
      created: new Date().toISOString(),
      owner,
      channel: built.ch.label,
      source: built.source,
      medium: built.medium,
      campaign: built.campaign,
      content: built.content,
      term: built.term,
      dest: built.dest,
      url: built.url,
      short,
      notes: $("notes").value.trim(),
      archived: false,
    });
    save(LS_REG, registry);
    renderRegistry();
    toast(`Saved as ${built.id}.`);
    // new id for the next link; keep channel/campaign for quick repeats
    currentId = null; $("shortUrl").value = ""; $("variant").value = ""; $("notes").value = "";
    update();
  };

  $("resetBtn").onclick = () => {
    $("form").reset();
    $("year").value = today.getFullYear() + (today.getMonth() >= 10 ? 1 : 0);
    $("cdate").value = today.toISOString().slice(0, 10);
    $("owner").value = load(LS_OWNER, "");
    $("shortUrl").value = "";
    currentId = null; onChannel(); update();
  };

  // ---------- registry ----------
  function renderRegistry() {
    const q = $("search").value.toLowerCase();
    const showArch = $("showArchived").checked;
    const rows = registry.filter((r) =>
      (showArch || !r.archived) &&
      (!q || [r.id, r.campaign, r.source, r.medium, r.content, r.notes, r.owner, r.dest].join(" ").toLowerCase().includes(q))
    );
    $("regCount").textContent = registry.filter((r) => !r.archived).length;
    $("emptyReg").hidden = rows.length > 0;
    $("regTable").querySelector("tbody").innerHTML = rows.map((r) => `
      <tr class="${r.archived ? "archived" : ""}">
        <td class="mono">${esc(r.id)}</td>
        <td>${esc(r.created.slice(0, 10))}<br><span class="small">${esc(r.owner)}</span></td>
        <td>${esc(r.campaign)}${r.notes ? `<br><span class="small">${esc(r.notes)}</span>` : ""}</td>
        <td>${esc(r.source)} / ${esc(r.medium)}</td>
        <td class="mono">${esc(r.content)}</td>
        <td><span class="trunc" title="${esc(r.dest)}">${esc(r.dest.replace(/^https?:\/\//, ""))}</span></td>
        <td>${r.short ? `<a href="${esc(r.short)}" target="_blank" rel="noopener">${esc(r.short.replace(/^https?:\/\//, ""))}</a>` : '<span class="small">no short link</span>'}</td>
        <td class="btns">
          <button class="btn sm" data-copy="${esc(r.short || r.url)}">Copy</button>
          <button class="btn sm ghost" data-arch="${esc(r.id)}">${r.archived ? "Restore" : "Archive"}</button>
        </td>
      </tr>`).join("");
  }

  $("regTable").addEventListener("click", async (e) => {
    const c = e.target.closest("[data-copy]");
    if (c) { await copy(c.dataset.copy); c.textContent = "Copied"; setTimeout(() => (c.textContent = "Copy"), 1200); return; }
    const a = e.target.closest("[data-arch]");
    if (a) {
      const r = registry.find((x) => x.id === a.dataset.arch);
      if (r) { r.archived = !r.archived; save(LS_REG, registry); renderRegistry(); }
    }
  });
  $("search").addEventListener("input", renderRegistry);
  $("showArchived").addEventListener("change", renderRegistry);

  // CSV
  const COLS = ["id", "created", "owner", "channel", "source", "medium", "campaign", "content", "term", "dest", "url", "short", "notes", "archived"];
  const csvCell = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

  $("exportBtn").onclick = () => {
    const csv = [COLS.join(","), ...registry.map((r) => COLS.map((k) => csvCell(r[k])).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `seawolves-utm-registry-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  };

  function parseCsv(text) {
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') q = false;
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => c !== ""));
  }

  $("importFile").addEventListener("change", async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const rows = parseCsv(await f.text());
    const head = rows.shift() || [];
    let added = 0;
    rows.forEach((cells) => {
      const r = {}; head.forEach((h, i) => (r[h.trim()] = cells[i] ?? ""));
      if (!r.id || !r.url) return;
      r.archived = String(r.archived).toLowerCase() === "true";
      if (!registry.some((x) => x.id === r.id)) { registry.push(r); added++; }
    });
    registry.sort((a, b) => String(b.created).localeCompare(String(a.created)));
    save(LS_REG, registry); renderRegistry();
    alert(`Imported ${added} new link(s).`);
    e.target.value = "";
  });

  // ---------- tabs ----------
  document.querySelectorAll(".tab").forEach((t) =>
    t.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((x) => x.classList.toggle("active", x === t));
      document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== "view-" + t.dataset.view));
    })
  );

  // shared helpers for campaign.js
  window.UTM_APP = {
    slug, copy, esc, cleanDestination, dupKey,
    newId: (year) => newId(year),
    registry: () => registry,
    addLinks(rows) {
      rows.forEach((r) => registry.unshift(r));
      save(LS_REG, registry);
      renderRegistry();
    },
    rememberCampaign(camp) {
      const camps = load(LS_CAMP, []);
      if (camp && !C.campaigns.includes(camp) && !camps.includes(camp)) { camps.push(camp); save(LS_CAMP, camps); refreshCampaignList(); }
    },
    owner: (v) => (v === undefined ? load(LS_OWNER, "") : save(LS_OWNER, v)),
  };

  onChannel(); update(); renderRegistry();
})();
