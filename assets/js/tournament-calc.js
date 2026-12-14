/* Tournament calculations shared by the website and the admin panel (identical copy in both projects).
   Everything is derived from the stored match marks, so standings, ranking, qualifiers and the champion
   update automatically whenever a result is entered. No DOM access here. */
(function (root) {
  "use strict";
  const num = v => (v === null || v === undefined || v === "" ? null : Number(v));
  const isDone = m => m.status === "completed" || m.is_bye || (num(m.team_a_marks) !== null && num(m.team_b_marks) !== null);
  /** result of a match computed from its marks: 'team_a' | 'team_b' | 'draw' | null */
  function resultOf(m) {
    if (!m.team_b_id || m.is_bye) return m.team_a_id ? "team_a" : null;
    const a = num(m.team_a_marks), b = num(m.team_b_marks);
    if (a === null || b === null) return null;
    return a > b ? "team_a" : b > a ? "team_b" : "draw";
  }
  const byRank = (t) => (x, y) => {
    const keys = t.rank_by === "marks" ? ["total", "pts", "won"] : ["pts", "total", "won"];
    for (const k of keys) if (y[k] !== x[k]) return y[k] - x[k];
    return String(x.team.name).localeCompare(String(y.team.name));
  };
  /** Standing rows for every team (league matches only). */
  function table(t, teams, matches) {
    const rows = new Map(teams.map(team => [team.id, { team, played: 0, won: 0, lost: 0, draw: 0, pts: 0, marksFor: 0, marksAgainst: 0, total: 0, byes: 0 }]));
    for (const m of matches) {
      if (m.match_type !== "league") continue;
      const r = resultOf(m); if (!r) continue;
      const A = rows.get(m.team_a_id), B = m.team_b_id ? rows.get(m.team_b_id) : null;
      if (!A) continue;
      if (!m.team_b_id || m.is_bye) { A.byes++; if (t.bye_counts_as_win !== false) { A.played++; A.won++; A.pts += Number(t.points_win ?? 2); } continue; }
      if (!B) continue;
      const a = num(m.team_a_marks), b = num(m.team_b_marks);
      A.played++; B.played++; A.marksFor += a; A.marksAgainst += b; B.marksFor += b; B.marksAgainst += a;
      if (r === "team_a") { A.won++; B.lost++; A.pts += Number(t.points_win ?? 2); B.pts += Number(t.points_loss ?? 0); }
      else if (r === "team_b") { B.won++; A.lost++; B.pts += Number(t.points_win ?? 2); A.pts += Number(t.points_loss ?? 0); }
      else { A.draw++; B.draw++; A.pts += Number(t.points_draw ?? 1); B.pts += Number(t.points_draw ?? 1); }
    }
    rows.forEach(r => { r.total = Math.round(r.marksFor * 100) / 100; r.marksFor = r.total; });
    return [...rows.values()];
  }
  function rankRows(t, rows) {
    rows.sort(byRank(t));
    const key = r => (t.rank_by === "marks" ? [r.total, r.pts] : [r.pts, r.total]).join("|");
    let rank = 0, prev = null;
    rows.forEach((r, i) => { const k = key(r); if (k !== prev) { rank = i + 1; prev = k; } r.rank = rank; });
    return rows;
  }
  /** Group-wise tables, or ONE combined table when no team has a group. */
  function standings(t, teams, matches) {
    const rows = table(t, teams, matches);
    const names = [...new Set(teams.map(x => x.group_name).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const grouped = names.length > 0;
    const groups = grouped
      ? names.map(n => ({ name: n, rows: rankRows(t, rows.filter(r => r.team.group_name === n)) }))
      : [{ name: null, rows: rankRows(t, rows.slice()) }];
    const ungrouped = grouped ? rows.filter(r => !r.team.group_name) : [];
    if (ungrouped.length) groups.push({ name: "Other", rows: rankRows(t, ungrouped) });
    const overall = rankRows(t, rows.slice());
    return { grouped, groups, overall };
  }
  /** Matches grouped by round (ordered), each match sorted by date then number. */
  function rounds(matches) {
    const map = new Map();
    for (const m of matches) { const k = m.round_no + "|" + m.round_name; if (!map.has(k)) map.set(k, { no: m.round_no, name: m.round_name, matches: [] }); map.get(k).matches.push(m); }
    const out = [...map.values()].sort((a, b) => a.no - b.no || String(a.name).localeCompare(String(b.name)));
    out.forEach(r => r.matches.sort((a, b) => String(a.scheduled_at || "9").localeCompare(String(b.scheduled_at || "9")) || (a.match_no || 0) - (b.match_no || 0)));
    return out;
  }
  function qualifiers(teams, matches) {
    const byId = new Map(teams.map(x => [x.id, x]));
    const inType = type => { const s = new Set(); matches.filter(m => m.match_type === type).forEach(m => { if (m.team_a_id) s.add(m.team_a_id); if (m.team_b_id) s.add(m.team_b_id); }); return s; };
    const semiAuto = inType("semi_final"), finalAuto = inType("final");
    const pick = (auto, flag) => teams.filter(x => auto.has(x.id) || x[flag]).map(x => ({ team: x, manual: !!x[flag] }));
    return { semifinalists: pick(semiAuto, "is_semifinalist"), finalists: pick(finalAuto, "is_finalist"), manual: teams.filter(x => x.is_semifinalist || x.is_finalist), byId };
  }
  /** Final match + champion / runner-up (admin override wins; otherwise the winner of a completed, non-drawn final). */
  function finalResult(t, teams, matches) {
    const byId = new Map(teams.map(x => [x.id, x]));
    const match = matches.filter(m => m.match_type === "final").sort((a, b) => String(b.scheduled_at || "").localeCompare(String(a.scheduled_at || "")))[0] || null;
    let champion = null, runnerUp = null, source = null;
    if (t.champion_team_id && byId.get(t.champion_team_id)) { champion = byId.get(t.champion_team_id); runnerUp = t.runner_up_team_id ? byId.get(t.runner_up_team_id) || null : null; source = "admin"; }
    else if (match) { const r = resultOf(match); if (r === "team_a" || r === "team_b") { champion = byId.get(r === "team_a" ? match.team_a_id : match.team_b_id) || null; runnerUp = byId.get(r === "team_a" ? match.team_b_id : match.team_a_id) || null; source = "match"; } }
    if (source === "admin" && !runnerUp && match) { const r = resultOf(match); if (r && r !== "draw") { const w = r === "team_a" ? match.team_a_id : match.team_b_id; if (w === champion.id) runnerUp = byId.get(w === match.team_a_id ? match.team_b_id : match.team_a_id) || null; } }
    return { match, champion, runnerUp, source };
  }
  function stats(teams, matches) { return { teams: teams.length, groups: new Set(teams.map(x => x.group_name).filter(Boolean)).size, matches: matches.length, played: matches.filter(m => resultOf(m) && m.team_b_id).length, upcoming: matches.filter(m => !resultOf(m)).length }; }
  const api = { resultOf, isDone, table, standings, rounds, qualifiers, finalResult, stats };
  root.HACDC_TCALC = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
