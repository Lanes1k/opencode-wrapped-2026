// "Minutes with OpenCode": the union of all activity at one-minute resolution, so
// parallel sessions are not counted twice. Consecutive events ≤ 20 min apart fill
// the whole gap (the agent was working or you were reading); otherwise 3 minutes.
const MIN = 60_000;

function addRange(set, fromMin, toMin) {
  for (let m = fromMin; m <= toMin; m++) set.add(m);
}

function fromTimes(times, { maxGap = 20, tail = 3 } = {}) {
  const set = new Set();
  const mins = [...new Set(times.map((t) => Math.floor(t / MIN)))].sort((a, b) => a - b);
  for (let i = 0; i < mins.length; i++) {
    const next = mins[i + 1];
    if (next !== undefined && next - mins[i] <= maxGap) addRange(set, mins[i], next);
    else addRange(set, mins[i], mins[i] + tail - 1);
  }
  return set;
}

export function buildActivity({ history }) {
  const all = new Set();
  const perProject = new Map();
  const bySource = { code: new Set(), web: new Set() };

  for (const s of history.sessions || []) {
    const set = fromTimes(s.times || []);
    if (!perProject.has(s.project)) perProject.set(s.project, new Set());
    const p = perProject.get(s.project);
    for (const m of set) { p.add(m); all.add(m); bySource[s.source === 'web' ? 'web' : 'code'].add(m); }
  }

  const daily = {};
  const hour = Array(24).fill(0);
  for (const m of all) {
    const d = new Date(m * MIN);
    const day = d.toLocaleDateString('sv');
    daily[day] = (daily[day] || 0) + 1;
    hour[d.getHours()]++;
  }
  const days = Object.keys(daily).sort();
  let best = { days: 0 }, run = 0, runStart = null, prev = null;
  for (const day of days) {
    const contiguous = prev && (Date.parse(day) - Date.parse(prev)) / 86_400_000 === 1;
    run = contiguous ? run + 1 : 1;
    if (!contiguous) runStart = day;
    if (run > best.days) best = { days: run, from: runStart, to: day };
    prev = day;
  }
  const busiest = Object.entries(daily).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  const monthly = {};
  for (const [day, n] of Object.entries(daily)) monthly[day.slice(0, 7)] = (monthly[day.slice(0, 7)] || 0) + n;

  return {
    total: all.size,
    code: bySource.code.size,
    web: bySource.web.size,
    activeDays: days.length,
    longestStreak: best,
    busiestDay: { date: busiest[0], minutes: busiest[1] },
    hour,
    monthly,
    perProject: new Map([...perProject].map(([k, v]) => [k, v.size])),
  };
}
