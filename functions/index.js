// Homepage (/): WhatsApp shows link pictures as a small square, so it gets a square picture.
// Everyone else gets the normal page untouched.
export async function onRequest({ request, env, next }) {
  const res = await next();
  if (!/WhatsApp/i.test(request.headers.get('user-agent') || '')) return res;
  const origin = new URL(request.url).origin;
  const set = (v) => ({ element(el) { el.setAttribute('content', v); } });
  return new HTMLRewriter()
    .on('meta[property="og:image"]', set(`${origin}/og-square.png`))
    .on('meta[property="og:image:width"]', set('600'))
    .on('meta[property="og:image:height"]', set('600'))
    .transform(res);
}
