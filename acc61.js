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
    ".accstats{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:10px;margin:10px 0}.accstat{border-radius:18px;padding:12px 14px;background:var(--card);border:1px solid var(--line);box-shadow:inset 0 4px 0 var(--blue)}.accstat b{display:block;font-size:1.7rem;font-weight:800;letter-spacing:-.8px;line-height:1.1;color:var(--ink)}.accstat span{font-size:.8rem;color:var(--mut)}.accstat.w{box-shadow:inset 0 4px 0 var(--gold)}.accstat.r{box-shadow:inset 0 4px 0 var(--bad)}.accstat.n{box-shadow:inset 0 4px 0 var(--blue2)}" +
    ".accbar{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:8px 0}.accbar>*{width:100%;margin:0;min-width:0}.accbar input{grid-column:1/-1}@media(min-width:700px){.accbar input{grid-column:auto}}" +
    ".accgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;margin:12px 0;align-items:start}" +
    ".acc{position:relative;border:1px solid var(--line);border-radius:20px;padding:14px;background:var(--card);display:flex;flex-direction:column;gap:12px;box-shadow:var(--shadow)}.acc.bl{background:color-mix(in srgb,var(--bad) 6%,var(--card));border-color:color-mix(in srgb,var(--bad) 40%,var(--line))}" +
    ".acc .atop{display:flex;gap:12px;align-items:center;min-width:0}.acc .av{width:46px;height:46px;border-radius:50%;background:var(--navy);color:var(--gold);display:grid;place-items:center;font-weight:800;flex:none}.acc.bl .av{background:var(--bad);color:#fff}" +
    ".acc .who{min-width:0;flex:1}.acc .nm{font-weight:800;font-size:1rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.acc small{display:block;color:var(--mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.8rem;margin-top:1px}" +
    ".acc .pill{flex:none;padding:3px 10px;border-radius:999px;font-size:.72rem;font-weight:800;background:color-mix(in srgb,var(--ok) 15%,var(--card));color:var(--ok)}.acc .pill.w{background:color-mix(in srgb,var(--gold) 30%,var(--card));color:#8a5a00}.acc .pill.r{background:color-mix(in srgb,var(--bad) 14%,var(--card));color:var(--bad)}" +
    ".acc .meta{display:grid;grid-template-columns:1fr 1fr;gap:8px}.acc .meta div{background:color-mix(in srgb,var(--mut) 8%,var(--card));border-radius:12px;padding:8px 10px;min-width:0}.acc .meta span{display:block;font-size:.68rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--mut)}.acc .meta b{display:block;font-size:.84rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".acc .actrow{display:flex;gap:8px}.acc .actrow .btn{flex:1;min-height:42px;margin:0}.acc .actrow .more{flex:0 0 46px;padding:0;font-size:1.3rem;line-height:1}" +
    ".accmenu{position:absolute;right:12px;bottom:60px;z-index:40;min-width:210px;background:var(--card);border:1px solid var(--line);border-radius:16px;box-shadow:0 14px 40px rgba(14,42,36,.28);padding:6px;display:flex;flex-direction:column}.accmenu.down{bottom:auto;top:calc(100% - 4px)}.accmenu[hidden]{display:none}" +
    ".accmenu button,.accmenu a{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;padding:11px 12px;border-radius:11px;font-size:.92rem;font-weight:600;color:var(--ink);cursor:pointer}.accmenu button:hover,.accmenu a:hover{background:color-mix(in srgb,var(--blue) 10%,var(--card))}.accmenu .dng{color:var(--bad)}.accmenu hr{margin:4px 6px;border:0;border-top:1px solid var(--line)}" +
    ".accov{position:fixed;inset:0;background:rgba(8,20,16,.5);z-index:90;display:grid;place-items:center;padding:12px}.accbox{background:var(--card);color:var(--ink);border-radius:22px;max-width:520px;width:100%;max-height:90vh;overflow:auto;padding:18px;display:flex;flex-direction:column;gap:8px}.accbox label{font-size:.8rem;color:var(--mut)}.accbox input,.accbox select{width:100%}.accbox .btns{display:flex;gap:8px}.accbox .btns .btn{flex:1}.hist{max-height:42vh;overflow:auto;border:1px solid var(--line);border-radius:14px}.hist div{padding:9px 12px;border-bottom:1px solid var(--line);font-size:.86rem}";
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
  function closeMenus() { document.querySelectorAll(".accmenu").forEach((m) => { m.hidden = true; }); }
  document.addEventListener("click", (e) => { if (!e.target.closest(".accmenu") && !e.target.closest(".more")) closeMenus(); });
  function card(a) {
    const c = E("div", "acc" + (a.blocked ? " bl" : ""));
    const top = E("div", "atop"); const av = E("div", "av", String(a.full_name || "?").split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase());
    const who = E("div", "who"); who.append(E("div", "nm", a.full_name), E("small", "", a.email || "No email"));
    const st = a.blocked ? ["Blocked", "r"] : !a.approved ? ["Not on list", "w"] : ["Active", ""]; top.append(av, who, E("span", "pill " + st[1], st[0]));
    const meta = E("div", "meta"); const mk2 = (l, v) => { const d = E("div"); d.append(E("span", "", l), E("b", "", v || "-")); meta.appendChild(d); };
    mk2("Index number", a.index_number); mk2("Level", a.level); mk2("Programme", a.programme); mk2("Phone", a.phone); mk2("Joined", dt(a.created_at).split(",")[0]);
    const row = E("div", "actrow"); const view = E("button", "btn", "Attendance"); view.type = "button"; view.onclick = () => history(a);
    const more = E("button", "btn quiet more", "\u22EF"); more.type = "button"; more.setAttribute("aria-label", "More actions for " + a.full_name); row.append(view, more);
    const menu = E("div", "accmenu"); menu.hidden = true;
    const item = (t, fn, cls) => { const b = E("button", cls || "", t); b.type = "button"; b.onclick = () => { closeMenus(); fn(b); }; menu.appendChild(b); };
    item("Edit details", () => edit(a));
    item("Send password reset link", async () => { if (!a.email) return alert("No email on this account."); const r = await sb.auth.resetPasswordForEmail(a.email, { redirectTo: (window.location.origin + window.location.pathname).replace(/[^/]*$/, "") + "reset.html" }); say(r.error ? r.error.message : "Password reset link sent to " + a.email + ".", r.error ? "bad" : "ok"); });
    if (a.phone) { const ph = String(a.phone).replace(/[^\d+]/g, ""); const wa = ph.replace(/^\+/, "").replace(/^0/, "233"); const c1 = E("a", "", "Call " + a.phone); c1.href = "tel:" + ph; const c2 = E("a", "", "WhatsApp"); c2.href = "https://wa.me/" + wa; c2.target = "_blank"; c2.rel = "noopener"; menu.append(c1, c2); }
    if (a.email) { const m1 = E("a", "", "Email student"); m1.href = "mailto:" + a.email; menu.appendChild(m1); }
    menu.appendChild(E("hr"));
    item(a.blocked ? "Unblock student" : "Block student", async () => { if (!a.blocked && !confirm("Block " + a.full_name + "? They will not be able to check in.")) return; const r = await sb.rpc("admin_block_student_account", { p_user: a.user_id, p_block: !a.blocked }); say(r.error ? r.error.message : a.blocked ? "Unblocked." : "Blocked.", r.error ? "bad" : "ok"); load(); });
    item("Delete account", async () => { if (!confirm("Delete the account of " + a.full_name + " (" + a.index_number + ")? They can register again. Past attendance is kept.")) return; const r = await sb.rpc("admin_delete_student_account", { p_user: a.user_id }); say(r.error ? r.error.message : (r.data && r.data.error) || "Account deleted.", r.error || (r.data && r.data.error) ? "bad" : "ok"); load(); }, "dng");
    more.onclick = () => { const open = !menu.hidden; closeMenus(); if (open) return; menu.hidden = false; menu.classList.remove("down"); const r = menu.getBoundingClientRect(); if (r.top < 8) menu.classList.add("down"); };
    c.append(top, meta, row, menu); return c;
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
