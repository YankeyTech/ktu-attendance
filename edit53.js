/* Update 53b: change the programme / level of a class (single or combined), also after it has ended. Used by the lecturer and admin pages. */
(function () {
  const $e = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  const LEVELS = ["Level 100", "Level 200", "Level 300", "Level 400", "Postgraduate"];
  function progSelect(cur) {
    const sel = $e("select"); sel.appendChild(new Option("Select the programme", ""));
    try { if (typeof fillProgSel === "function") { fillProgSel(sel); } } catch (e) { /* ignore */ }
    if (cur && !Array.from(sel.options).some((o) => o.value === cur)) sel.appendChild(new Option(cur, cur));
    sel.value = cur || ""; return sel;
  }
  function levelSelect(cur, withAll) {
    const sel = $e("select"); sel.appendChild(new Option("Select the level", ""));
    (withAll ? ["All levels"] : []).concat(LEVELS).forEach((l) => sel.appendChild(new Option(l, l)));
    if (cur && !Array.from(sel.options).some((o) => o.value === cur)) sel.appendChild(new Option(cur, cur));
    sel.value = cur || ""; return sel;
  }
  window.editClassProgramme = function (s, onDone) {
    const ov = $e("div", "rpt"), box = $e("div", "rptc"); box.style.width = "min(560px,100%)"; ov.appendChild(box);
    const close = () => ov.remove(); ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
    let comb = !!s.combined; let groups = (s.class_groups || []).map((g) => ({ programme: g.programme, level: g.level }));
    const h = $e("h3", null, "Change programme: " + s.course);
    const note = $e("p", "note", "Use this if the wrong programme or level was picked. It works for classes that have already ended. Students already checked in stay as they are.");
    const seg = $e("div", "seg"); const bS = $e("button", null, "One programme"), bC = $e("button", null, "Combined class"); bS.type = bC.type = "button"; seg.append(bS, bC);
    const single = $e("div", "fgrid"), combBox = $e("div");
    const lp = $e("label", null, "Programme"), sp = progSelect(s.programme), ll = $e("label", null, "Level"), sl = levelSelect(s.level, false);
    single.append(lp, sp, ll, sl);
    const chips = $e("div", "chips"), addRow = $e("div", "fgrid"), gp = progSelect(""), gl = levelSelect("", true), addB = $e("button", "btn quiet", "Add this group"); addB.type = "button";
    addRow.append($e("label", null, "Add a programme to the combined class"), gp, gl, addB); combBox.append(chips, addRow);
    const msg = $e("p", "msg"); msg.setAttribute("role", "status");
    const save = $e("button", "btn", "Save change"), cancel = $e("button", "btn quiet", "Cancel"); save.type = cancel.type = "button";
    const row = $e("div", "row dbtns"); row.append(save, cancel);
    function drawChips() {
      chips.textContent = ""; if (!groups.length) chips.appendChild($e("p", "note", "No groups yet. Add at least one below."));
      groups.forEach((g, i) => { const c = $e("span", "chip", g.programme + ", " + g.level + "  "); const x = $e("button", "xchip", "×"); x.type = "button"; x.setAttribute("aria-label", "Remove " + g.programme); x.addEventListener("click", () => { groups.splice(i, 1); drawChips(); }); c.appendChild(x); chips.appendChild(c); });
    }
    function mode() { bS.className = comb ? "" : "on"; bC.className = comb ? "on" : ""; single.hidden = comb; combBox.hidden = !comb; drawChips(); }
    bS.addEventListener("click", () => { comb = false; mode(); }); bC.addEventListener("click", () => { comb = true; mode(); });
    addB.addEventListener("click", () => { if (!gp.value || !gl.value) { msg.className = "msg warn"; msg.textContent = "Choose a programme and a level to add."; return; } if (!groups.some((g) => g.programme === gp.value && g.level === gl.value)) groups.push({ programme: gp.value, level: gl.value }); msg.textContent = ""; gp.value = ""; gl.value = ""; drawChips(); });
    cancel.addEventListener("click", close);
    save.addEventListener("click", async () => {
      if (!comb && (!sp.value || !sl.value)) { msg.className = "msg warn"; msg.textContent = "Choose the programme and the level."; return; }
      if (comb && !groups.length) { msg.className = "msg warn"; msg.textContent = "Add at least one group."; return; }
      save.disabled = true; msg.className = "msg"; msg.textContent = "Saving…";
      const r = await sb.rpc("edit_class_programme", { p_id: s.id, p_combined: comb, p_programme: comb ? null : sp.value, p_level: comb ? null : sl.value, p_groups: comb ? groups : null });
      save.disabled = false;
      if (r.error || !r.data || !r.data.ok) { msg.className = "msg bad"; msg.textContent = r.error ? (/function|schema cache/i.test(r.error.message) ? "Run upgrade46.sql in Supabase first." : r.error.message) : (r.data && r.data.error) || "Could not save."; return; }
      Object.assign(s, comb ? { combined: true, class_groups: groups.map((g) => ({ ...g })), programme: null, level: null } : { combined: false, class_groups: null, programme: sp.value, level: sl.value });
      if (typeof toast === "function") toast("Programme updated."); close(); if (onDone) onDone(s);
    });
    box.append(h, note, seg, single, combBox, msg, row); document.body.appendChild(ov); mode();
  };
})();
