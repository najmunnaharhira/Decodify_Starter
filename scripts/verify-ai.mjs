// Real provider smoke check. No mocks, no credentials printed.
const env = process.env;
if (env.VITE_AI_ENABLED !== 'true') {
  console.error('AI is disabled. Set VITE_AI_ENABLED=true in .env.local.');
  process.exit(1);
}
const target = (env.AI_UPSTREAM_BASE || (env.FREELLMAPI_URL || 'http://localhost:3001').replace(/\/+$/, '') + '/v1').replace(/\/+$/, '');
const model = env.VITE_AI_MODEL || 'auto';
const key = env.AI_PROXY_API_KEY || '';
if (['api.groq.com', 'generativelanguage.googleapis.com'].includes(new URL(target).hostname) && !key) {
  console.error('Missing AI_PROXY_API_KEY in .env.local.');
  process.exit(1);
}
const proxy = process.argv.includes('--proxy');
const endpoint = proxy ? 'http://localhost:5173/llm/v1/chat/completions' : target + '/chat/completions';
const started = performance.now();
try {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', ...(!proxy && key ? {Authorization: 'Bearer ' + key} : {})},
    body: JSON.stringify({
      model, temperature: 0.4,
      messages: [
        {role: 'system', content: 'You are PATCH in Decodify. Return exactly three nonempty short helpful strings as a JSON array. Each line must be <=100 characters. No markdown. Use only the supplied facts.'},
        {role: 'user', content: JSON.stringify({npc:'PATCH',level:'Corrupted Network',hint:'Restore 5 signals. Amber means a sentinel is about to charge.',lives:2,coins:2,requiredCoins:5})}
      ]
    }),
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' (check model, endpoint, key, quota)');
  const body = await response.json();
  const raw = body.choices?.[0]?.message?.content;
  if (typeof raw !== 'string') throw new Error('No model reply');
  const lines = JSON.parse(raw.replace(/^\s*```(?:json)?\s*/i,'').replace(/\s*```\s*$/,'').trim());
  if (!Array.isArray(lines) || lines.length !== 3 || !lines.every(line => typeof line === 'string' && line.trim().length > 0 && line.length <= 100 && !/[\u0000-\u001f\u007f]/.test(line))) throw new Error('Reply did not pass dialogue validation');
  console.log('LIVE AI CHECK PASS');
  console.log('Route:', proxy ? 'local Vite proxy' : new URL(target).origin);
  console.log('Model:', body.model || model);
  console.log('Latency:', Math.round(performance.now()-started) + 'ms');
  console.log(JSON.stringify(lines, null, 2));
} catch (error) {
  console.error('LIVE AI CHECK FAIL:', error.message);
  process.exitCode = 1;
}
