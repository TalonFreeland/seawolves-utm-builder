(function () {
  "use strict";
  const C = window.UTM_CONFIG;
  const A = window.UTM_APP;
  const $ = (id) => document.getElementById(id);
  const chById = (id) => C.channels.find((c) => c.id === id);

  let rows = [];

  // ---------- setup ----------
  const today = new Date();
  $("sYear").value = today.getFullYear() + (today.getMonth() >= 10 ? 1 : 0);
  $("sDate").value = today.toISOString().slice(0, 10);
  $("sOwner").value = A.owner();

  C.destinations.forEach((d) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = d.label;
    b.onclick = () => { $("sDest").value = d.url; checkDest(); };
    $("sDestPicks").appendChild(b);
  });

  $("placements").innerHTML = C.placements.map((p) => {
    const ch = chById(p.channel);
    return `<label class="place"><input type="checkbox" value="${p.id}" ${p.on ? "checked" : ""}>
      <span><b>${A.esc(p.label)}</b><small>${A.esc(ch.sources[0])} / ${A.esc(ch.medium)} · ${A.esc(p.format)}</small></span></label>`;
  }).join("");

  function toast(msg) {
    const t = $("sToast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2400);
  }

  function checkDest() {
    const msgs = [];
    const raw = $("sDest").value.trim();
    let dest = null;
    if (raw) {
      dest = A.cleanDestination(raw);
      if (dest.error) msgs.push(dest.error);
      else {
        if (!dest.allowed) msgs.push(`${dest.host} isn't on the approved Seawolves domain list. Double-check the destination.`);
        if (dest.stripped.length) msgs.push(`Removed existing tags from the URL: ${dest.stripped.join(", ")}.`);
      }
    }
    if (/shop/.test(A.slug($("sCampaign").value))) msgs.push('Campaign contains "shop". GA4 will file it as Organic Shopping. Use "merch" instead.');
    $("sWarn").innerHTML = msgs.map(A.esc).join("<br>");
    $("sWarn").hidden = !msgs.length;
    return dest;
  }
  ["sDest", "sCampaign"].forEach((id) => $(id).addEventListener("input", checkDest));

  // ---------- generate ----------
  $("sGenerate").onclick = () => {
    const dest = checkDest();
    const camp = A.slug($("sCampaign").value);
    const picked = [...$("placements").querySelectorAll("input:checked")].map((i) => C.placements.find((p) => p.id === i.value));
    const missing = [];
    if (!dest || dest.error) missing.push("a destination URL");
    if (!camp) missing.push("a campaign name");
    if (!picked.length) missing.push("at least one placement");
    if (missing.length) { $("sWarn").textContent = "Add " + missing.join(", ") + "."; $("sWarn").hidden = false; return; }

    const year = $("sYear").value;
    const campaign = `${year}-${camp}`;
    const date = $("sDate").value.replace(/-/g, "");
    const variant = A.slug($("sVariant").value);
    const used = new Set();

    rows = picked.map((p) => {
      const ch = chById(p.channel);
      const content = [date, p.format, variant].filter(Boolean).join("-");
      let id; do { id = A.newId(year); } while (used.has(id)); used.add(id);
      const u = new URL(dest.url.toString());
      const r = { id, channel: ch.label, placement: p.label, source: ch.sources[0], medium: ch.medium, campaign, content, term: "", dest: dest.url.toString() };
      [["utm_source", r.source], ["utm_medium", r.medium], ["utm_campaign", campaign], ["utm_content", content], ["utm_id", id]]
        .forEach(([k, v]) => u.searchParams.set(k, v));
      r.url = u.toString();
      // two placements with the same source+format would collide: add the placement id
      return r;
    });
    // de-dupe identical content (e.g. same channel + format twice)
    const seen = {};
    rows.forEach((r) => {
      const k = r.source + r.content;
      if (seen[k]) { r.content += "-" + A.slug(r.placement); const u = new URL(r.url); u.searchParams.set("utm_content", r.content); r.url = u.toString(); }
      seen[k] = true;
    });

    renderRows();
    $("setOut").hidden = false;
    $("setOut").scrollIntoView({ behavior: "smooth", block: "start" });
  };

  function renderRows() {
    const reg = A.registry();
    $("setTable").querySelector("tbody").innerHTML = rows.map((r, i) => {
      const dup = reg.find((x) => !x.archived && A.dupKey(x) === A.dupKey(r));
      return `<tr>
        <td><b>${A.esc(r.placement)}</b><br><span class="small">${A.esc(r.source)} / ${A.esc(r.medium)}</span>
          ${dup ? `<br><span class="dup">already saved as ${A.esc(dup.id)}</span>` : ""}</td>
        <td class="mono"><span class="linkcell">${A.esc(r.url)}</span></td>
        <td><input type="url" data-short="${i}" placeholder="https://bit.ly/..." value="${A.esc(r.short || "")}"></td>
        <td class="btns"><button class="btn sm primary" data-copy="${i}">copy</button></td>
      </tr>`;
    }).join("");
  }

  $("setTable").addEventListener("input", (e) => {
    const i = e.target.dataset.short;
    if (i !== undefined) rows[i].short = e.target.value.trim();
  });
  $("setTable").addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copy]"); if (!b) return;
    await A.copy(rows[b.dataset.copy].url);
    b.textContent = "copied"; setTimeout(() => (b.textContent = "copy"), 1200);
  });

  $("sCopyAll").onclick = async () => {
    const text = rows.map((r) => `${r.placement}: ${r.short || r.url}`).join("\n");
    await A.copy(text); toast(`Copied ${rows.length} links.`);
  };

  $("sCsv").onclick = () => {
    const cols = ["placement", "source", "medium", "campaign", "content", "id", "url", "short"];
    const cell = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const csv = [cols.join(","), ...rows.map((r) => cols.map((k) => cell(r[k])).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `${rows[0].campaign}-links.csv`;
    a.click(); URL.revokeObjectURL(a.href);
  };

  $("sSave").onclick = () => {
    if (!rows.length) return;
    const owner = $("sOwner").value.trim();
    A.owner(owner);
    A.rememberCampaign(A.slug($("sCampaign").value));
    const reg = A.registry();
    const fresh = rows.filter((r) => !reg.some((x) => !x.archived && A.dupKey(x) === A.dupKey(r)));
    const now = new Date().toISOString();
    A.addLinks(fresh.map((r) => ({
      id: r.id, created: now, owner, channel: r.channel, source: r.source, medium: r.medium,
      campaign: r.campaign, content: r.content, term: "", dest: r.dest, url: r.url,
      short: r.short || "", notes: r.placement, archived: false,
    })).reverse());
    renderRows();
    toast(fresh.length === rows.length ? `Saved ${fresh.length} links.` : `Saved ${fresh.length} new links (${rows.length - fresh.length} already saved).`);
  };
})();
