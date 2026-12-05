// Tokens and cost, straight from the database: every assistant message carries its
// own input, output, reasoning and cache counts, and its cost.
import { modelName } from './names.mjs';

const sum = (u) => (u.in || 0) + (u.out || 0) + (u.reasoning || 0) + (u.cacheRead || 0) + (u.cacheWrite || 0);

export function buildTokens({ history, config }) {
  const usage = history.modelUsage || {};
  let total = 0, output = 0, reasoning = 0, cacheRead = 0, cacheWrite = 0, cost = 0;
  // The same model id can come from several providers: one bar per display name.
  const byName = new Map();
  for (const u of Object.values(usage)) {
    const name = modelName(u.model) || 'Model';
    const m = byName.get(name) || { model: u.model, name, output: 0, total: 0 };
    m.output += u.out || 0;
    m.total += sum(u);
    byName.set(name, m);
    total += sum(u);
    output += u.out || 0;
    reasoning += u.reasoning || 0;
    cacheRead += u.cacheRead || 0;
    cacheWrite += u.cacheWrite || 0;
    cost += u.cost || 0;
  }
  const models = [...byName.values()].sort((a, b) => b.total - a.total);
  const totalSum = models.reduce((n, m) => n + m.total, 0) || 1;
  return {
    total: Math.round(total),
    output: Math.round(output),
    reasoning: Math.round(reasoning),
    cacheRead: Math.round(cacheRead),
    cacheWrite: Math.round(cacheWrite),
    apiCostUSD: Math.round(cost * 100) / 100,
    estimated: false,
    models: models.slice(0, 6).map((m) => ({ ...m, output: Math.round(m.output), total: Math.round(m.total), share: m.total / totalSum })),
    allModels: models.length,
    plan: config.plan || null,
  };
}
