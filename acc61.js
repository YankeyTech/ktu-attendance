// ---- Update 61: "App accounts" tab (student accounts with actions per account) ----
(function () {
  const tabs = document.querySelector(".tabs"); const after = document.getElementById("t-tools"); if (!tabs || !after) return;
  const btn = document.createElement("button"); btn.className = "btn quiet"; btn.dataset.t = "acc"; btn.textContent = "App accounts";
  const stu = tabs.querySelector('[data-t="stu"]'); stu.insertAdjacentElement("afterend", btn);
  const sec = document.createElement("section"); sec.id = "t-acc"; sec.className = "card"; sec.hidden = true;
  sec.innerHTML = '<h2>App accounts</h2><p class="note">Students who created an account in the phone app. Open an account to see their attendance, correct their details, reset their password or block them.</p>' +
    '<div class="accstats" id="accSt"></div>' +
    '<div class="row accbar"><input id="accQ" placeholder="Search name, index, email or phone" aria-label="Search accounts"><select id="accF" aria-label="Filter"><option value="all">All accounts</option><option value="ok">Active</option><option value="blocked">Blocked</option><option value="off">Not on approved list</option></select><select id="accP" aria-label="Programme"><option value="">All programmes</option></select><button class="btn quiet" id="accX" type="button">Download list</button></div>' +
    '<p class="msg" id="accMsg" role="status"></p><div class="accgrid" id="accL"></div><button class="btn quiet" id="accMore" type="button" hidden>Show more</button>';
  after.insertAdjacentElement("beforebegin", sec);
  const css = document.createElement("style"); css.textContent =
    ".accstats{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:10px 0}.accstat{border-radius:14px;padding:10px 12px;background:linear-gradient(135deg,#1f6f4a,#2c9a68);color:#fff}.accstat b{display:block;font-size:1.5rem;line-height:1.1}.accstat span{font-size:.78rem;opacity:.9}.accstat.w{background:linear-gradient(135deg,#b7791f,#dd9b2b)}.accstat.r{background:linear-gradient(135deg,#a02c2c,#d04848)}.accstat.n{background:linear-gradient(135deg,#34495e,#4f6b86)}" +
    ".accbar{gap:8px;flex-wrap:wrap}.accbar input{flex:1 1 200px}.accbar select,.accbar .btn{flex:1 1 140px}.accgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:10px;margin:10px 0}" +
    ".acc{border:1px solid var(--line,#dde3e0);border-radius:16px;padding:12px;background:var(--card,#fff);display:flex;flex-direction:column;gap:8px}.acc.bl{border-color:#d04848;background:#fff5f5}.acc .atop{display:flex;gap:10px;align-items:center}.acc .av{width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#1f6f4a,#2c9a68);color:#fff;display:grid;place-items:center;font-weight:700;flex:none}.acc.bl .av{background:#a02c2c}.acc .nm{font-weight:700;overflow:hidden;text-overflow:ellipsis}.acc small{display:block;color:#667;overflow:hidden;text-overflow:ellipsis}.acc .btns{display:flex;flex-wrap:wrap;gap:6px}.acc .btns .btn{padding:6px 10px;font-size:.82rem}" +
    ".accov{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:90;display:grid;place-items:center;padding:12px}.accbox{background:var(--card,#fff);color:inherit;border-radius:18px;max-width:520px;width:100%;max-height:90vh;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:8px}.accbox label{font-size:.8rem;color:#667}.accbox input,.accbox select{width:100%}.hist{max-height:42vh;overflow:auto;border:1px solid var(--line,#dde3e0);border-radius:12px}.hist div{padding:7px 10px;border-bottom:1px solid var(--line,#eee);font-size:.85rem}";
  document.head.appendChild(css);
  const $ = (id) => document.getElementById(id); const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const dt = (v) => v ? new Date(v).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "";
  let all = [], limit = 36, loaded = false;
  const pop = $("accP"); try { (window.PROGRAMMES || []).forEach((g) => (g.items || g.list || []).forEach((p) => { const o = E("option", "", p); o.value = p; pop.appendChild(o); })); } catch (e) {}
  function say(t, k) { const m = $("accMsg"); m.textContent = t || ""; m.className = "msg " + (k || ""); }
  async function load() {
    const r = await sb.rpc("admin_student_accounts");
    if (r.error) return say(/function|schema cache|does not exist/i.test(r.error.message) ? "Run upgrade49.sql, upgrade50.sql and upgrade51.sql in Supabase first." : r.error.message, "warn");
    all = r.data || []; loaded = true; say(""); const set = new Set(all.map((a) => a.programme).filter(Boolean)); const cur = pop.value;
    pop.length = 1; [...set].sort().forEach((p) => { const o = E("option", "", p); o.value = p; pop.appendChild(o); }); pop.value = cur; draw();
  }
  function filtered() {
    const s = $("accQ").value.trim().toLowerCase(), f = $("accF").value, p = pop.value;
    return all.filter((a) => (!s || [a.full_name, a.index_number, a.email, a.phone].join(" ").toLowerCase().includes(s)) && (f === "all" || (f === "blocked" ? a.blocked : f === "off" ? !a.approved : !a.blocked)) && (!p || a.programme === p));
  }
  function stats() {
    const wk = Date.now() - 7 * 864e5; const n = all.length, b = all.filter((a) => a.blocked).length, o = all.filter((a) => !a.approved).length, nw = all.filter((a) => new Date(a.created_at) > wk).length;
    const st = $("accSt"); st.textContent = "";
    [[n, "Accounts", ""], [n - b, "Active", ""], [nw, "New this week", "n"], [o, "Not on list", "w"], [b, "Blocked", "r"]].forEach(([v, l, k]) => { const d = E("div", "accstat " + k); d.append(E("b", "", v), E("span", "", l)); st.appendChild(d); });
  }
  function overlay(build) { const ov = E("div", "accov"), box = E("div", "accbox"); ov.appendChild(box); ov.addEventListener("click", (e) => { if (e.target === ov) ov.remove(); }); build(box, () => ov.remove()); document.body.appendChild(ov); }
  function field(box, label, val, ph) { const l = E("label", "", label), i = E("input"); i.value = val || ""; if (ph) i.placeholder = ph; box.append(l, i); return i; }
  function edit(a) {
    overlay((box, close) => {
      box.appendChild(E("h3", "", "Edit " + a.full_name)); const n = field(box, "Full name", a.full_name), l = field(box, "Programme", a.programme), v = field(box, "Level", a.level), p = field(box, "Phone number", a.phone);
      box.appendChild(E("p", "note", "The index number cannot be changed. If it is wrong, delete the account and let the student register again."));
      const row = E("div", "btns"), ok = E("button", "btn", "Save"), no = E("button", "btn quiet", "Cancel"); row.append(ok, no); box.appendChild(row); const m = E("p", "msg"); box.appendChild(m);
      no.onclick = close; ok.onclick = async () => { ok.disabled = true; const r = await sb.rpc("admin_update_student_account", { p_user: a.user_id, p_name: n.value, p_programme: l.value, p_level: v.value, p_phone: p.value }); if (r.error || (r.data && r.data.error)) { m.textContent = r.error ? r.error.message : r.data.error; m.className = "msg bad"; ok.disabled = false; return; } close(); say("Saved.", "ok"); load(); };
    });
  }
  function history(a) {
    overlay((box, close) => {
      box.appendChild(E("h3", "", a.full_name + " · " + a.index_number)); const h = E("div", "hist", ""); box.appendChild(E("p", "note", "Loading…")); const x = E("button", "btn quiet", "Close"); x.onclick = close;
      sb.rpc("admin_student_history", { p_user: a.user_id }).then((r) => {
        box.querySelector(".note").textContent = r.error ? r.error.message : (r.data || []).length + " check-ins" + ((r.data || []).length ? " (latest first)" : " yet");
        (r.data || []).forEach((i) => { const d = E("div"); d.textContent = dt(i.checked_in_at) + " · " + (i.course || "") + " · " + (i.lecturer || "") + (i.manual ? " · added by lecturer" : i.in_range === false ? " · outside area" : "") + (i.late ? " · late" : ""); h.appendChild(d); });
        box.insertBefore(h, x);
      }); box.appendChild(x);
    });
  }
  function card(a) {
    const c = E("div", "acc" + (a.blocked ? " bl" : "")); const top = E("div", "atop"); const av = E("div", "av", String(a.full_name || "?").split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase());
    const m = E("div"); m.style.minWidth = 0; m.append(E("div", "nm", a.full_name), E("small", "", a.index_number + " · " + (a.email || "")), E("small", "", [a.programme, a.level, a.phone].filter(Boolean).join(" · ")), E("small", "", "Joined " + dt(a.created_at) + (a.blocked ? " · BLOCKED" : !a.approved ? " · not on approved list" : "")));
    top.append(av, m); const b = E("div", "btns");
    const mk = (t, cls, fn) => { const e = E("button", "btn " + (cls || "quiet"), t); e.type = "button"; e.onclick = () => fn(e); b.appendChild(e); };
    mk("Attendance", "", () => history(a)); mk("Edit", "", () => edit(a));
    mk("Reset password", "", async (e) => { if (!a.email) return alert("No email on this account."); e.disabled = true; const r = await sb.auth.resetPasswordForEmail(a.email, { redirectTo: (window.location.origin + window.location.pathname).replace(/[^/]*$/, "") + "reset.html" }); e.disabled = false; say(r.error ? r.error.message : "Password reset link sent to " + a.email + ".", r.error ? "bad" : "ok"); });
    if (a.phone) { const ph = String(a.phone).replace(/[^\d+]/g, ""); const wa = ph.replace(/^\+/, "").replace(/^0/, "233"); const c1 = E("a", "btn quiet", "Call"); c1.href = "tel:" + ph; const c2 = E("a", "btn quiet", "WhatsApp"); c2.href = "https://wa.me/" + wa; c2.target = "_blank"; c2.rel = "noopener"; b.append(c1, c2); }
    if (a.email) { const m1 = E("a", "btn quiet", "Email"); m1.href = "mailto:" + a.email; b.appendChild(m1); }
    mk(a.blocked ? "Unblock" : "Block", "quiet", async (e) => { if (!a.blocked && !confirm("Block " + a.full_name + "? They will not be able to check in.")) return; e.disabled = true; const r = await sb.rpc("admin_block_student_account", { p_user: a.user_id, p_block: !a.blocked }); say(r.error ? r.error.message : a.blocked ? "Unblocked." : "Blocked.", r.error ? "bad" : "ok"); load(); });
    mk("Delete", "quiet danger", async (e) => { if (!confirm("Delete the account of " + a.full_name + " (" + a.index_number + ")? They can register again. Past attendance is kept.")) return; e.disabled = true; const r = await sb.rpc("admin_delete_student_account", { p_user: a.user_id }); say(r.error ? r.error.message : (r.data && r.data.error) || "Account deleted.", r.error || (r.data && r.data.error) ? "bad" : "ok"); load(); });
    c.append(top, b); return c;
  }
  function draw() {
    stats(); const rows = filtered(), L = $("accL"); L.textContent = "";
    if (!rows.length) L.appendChild(E("p", "note", all.length ? "No accounts match." : "No student has created an account yet."));
    rows.slice(0, limit).forEach((a) => L.appendChild(card(a))); $("accMore").hidden = rows.length <= limit;
  }
  ["accQ"].forEach((i) => $(i).addEventListener("input", () => { limit = 36; draw(); })); ["accF", "accP"].forEach((i) => $(i).addEventListener("change", () => { limit = 36; draw(); }));
  $("accMore").onclick = () => { limit += 36; draw(); };
  $("accX").onclick = () => { if (typeof downloadXlsx === "function") downloadXlsx("App accounts", [{ name: "Accounts", rows: [["Name", "Index number", "Email", "Phone", "Programme", "Level", "Joined", "Status"]].concat(filtered().map((a) => [a.full_name, a.index_number, a.email || "", a.phone || "", a.programme || "", a.level || "", dt(a.created_at), a.blocked ? "Blocked" : a.approved ? "Active" : "Not on list"])) }]); };
  btn.addEventListener("click", () => { document.querySelectorAll(".tabs [data-t]").forEach((x) => x.classList.toggle("on", x === btn)); document.querySelectorAll("section.card[id^='t-']").forEach((s) => { s.hidden = s.id !== "t-acc"; }); load(); });
  document.querySelectorAll(".tabs [data-t]").forEach((x) => { if (x !== btn) x.addEventListener("click", () => { sec.hidden = true; }); });
})();
