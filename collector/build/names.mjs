// Display names for ids that come out of the database.
const KNOWN = {
  'deepseek-v4.1-flash-1017': 'DeepSeek v4.1 Flash',
  'deepseek-v4.1-flash': 'DeepSeek v4.1 Flash',
  'deepseek-v4.1-flash-uncensored': 'DeepSeek v4.1 Flash',
  'gpt-6.1-sol': 'GPT-6.1 Sol',
  'gpt-6-luna': 'GPT-6 Luna',
  'glm-5.3': 'GLM 5.3',
  'kimi-k3': 'Kimi K3',
  'mimo-v2.6-flash-free': 'MiMo v2.6 Flash',
  'space-bunny-free': 'Space Bunny',
};

export function modelName(id = '') {
  const clean = String(id).replace(/^.*\//, '');
  if (KNOWN[clean]) return KNOWN[clean];
  const key = Object.keys(KNOWN).find((k) => clean === k || clean.startsWith(`${k}-`));
  if (key) return KNOWN[key];
  const low = clean.toLowerCase();
  if (low.includes('deepseek') && low.includes('4.1') && low.includes('flash')) return 'DeepSeek v4.1 Flash';
  return clean
    .replace(/[-_]/g, ' ')
    .replace(/\b(free|default|high|low)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\w/, (c) => c.toUpperCase());
}
