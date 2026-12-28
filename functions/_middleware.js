// www.flowlessmusic.gr -> flowlessmusic.gr (ένα domain για τη Google)
// Μετά το FLOWSTATE η εικόνα που βγαίνει όταν στέλνεις το link της αρχικής γυρνάει μόνη της στο όνομα του label.
const LIVE_END = Date.parse('2027-01-17T06:00:00+02:00');

export async function onRequest(ctx) {
  const url = new URL(ctx.request.url);
  if (url.hostname.startsWith('www.')) {
    url.hostname = url.hostname.slice(4);
    return Response.redirect(url.toString(), 301);
  }
  const res = await ctx.next();
  const now = Date.parse(url.searchParams.get('ora') + ':00+02:00') || Date.now(); // ?ora=2027-01-17T07:00 για δοκιμή
  if (url.pathname !== '/' || now < LIVE_END || res.status !== 200) return res;
  const headers = new Headers(res.headers);
  headers.delete('content-length');
  headers.delete('etag');
  return new Response((await res.text()).replaceAll('/assets/og/flowstate.jpg', '/assets/og/label.jpg'), { status: 200, headers });
}
