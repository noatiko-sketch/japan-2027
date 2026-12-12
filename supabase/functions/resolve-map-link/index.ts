// Read-only resolver for Google Maps share links. Never fetch arbitrary hosts.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: cors });
const allowed = (u: URL) => u.protocol === 'https:' && !u.username && !u.password && !u.port && (
  u.hostname === 'maps.app.goo.gl' ||
  (u.hostname === 'goo.gl' && u.pathname.startsWith('/maps')) ||
  (['www.google.com', 'maps.google.com', 'www.google.co.jp'].includes(u.hostname) &&
    (u.pathname.startsWith('/maps') || u.hostname === 'maps.google.com'))
);
function parse(s: string) {
  let decoded = s; try { decoded = decodeURIComponent(s); } catch { /* retain URL */ }
  const m = decoded.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ||
    decoded.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ||
    decoded.match(/[?&](?:q|ll|query)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  if (!m) return null;
  const lat = Number(m[1]), lng = Number(m[2]);
  if (lat < 20 || lat > 47 || lng < 122 || lng > 154) throw Error('המקום לא נמצא ביפן');
  const name = (decoded.match(/\/maps\/place\/([^\/@?]+)/)?.[1] || '')
    .replace(/\+/g, ' ').replace(/[\u202a-\u202e\u2066-\u2069]/g, '').trim();
  return { lat, lng, name };
}
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  // Publishable keys are checked here; they are not JWTs. No admin client is used.
  const keys = Object.values(JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}'));
  keys.push('sb_publishable_kgSfSevaOLwUrc07YJ9n8A_rT7fnRND'); // current site's public key
  if (!keys.includes(req.headers.get('apikey'))) return json({ error: 'Unauthorized' }, 401);
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const body = await req.text(); if (body.length > 4096) return json({ error: 'הקישור ארוך מדי' }, 400);
    const input = JSON.parse(body).url;
    if (typeof input !== 'string') return json({ error: 'חסר קישור' }, 400);
    let url = new URL(input.trim()); const signal = AbortSignal.timeout(12000);
    for (let i = 0; i < 6; i++) {
      if (!allowed(url)) return json({ error: 'אפשר להוסיף כאן קישור של גוגל מפס בלבד' }, 400);
      const found = parse(url.href); if (found) return json({ ...found, url: url.href });
      const response = await fetch(url, { redirect: 'manual', signal, headers: { 'Accept-Language': 'en' } });
      const location = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && location) {
        await response.body?.cancel(); url = new URL(location, url); continue;
      }
      await response.body?.cancel();
      return json({ error: 'לא זיהיתי את המקום בקישור. אפשר לנסות את חיפוש המקום או להדביק קואורדינטות' }, 422);
    }
    return json({ error: 'לא הצלחתי לפתוח את הקישור. נסי קישור אחר של המקום' }, 422);
  } catch (e) {
    return json({ error: e instanceof Error && e.message.includes('ביפן') ? e.message : 'לא הצלחתי לקרוא את הקישור. נסי שוב או חפשי את שם המקום' }, 400);
  }
});
