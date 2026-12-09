// /p/TOKEN — رابط المعاينة المباشرة القصير.
// بيقدّم صفحة المعاينة من غير ما يغيّر الرابط، والصفحة بتقرا التوكن من آخر
// جزء في المسار.
export async function onRequest(context) {
  const url = new URL(context.request.url);
  const token = (url.pathname.split('/').filter(Boolean)[1] || '').trim();
  if (!token) return new Response('missing token', { status: 400 });

  const target = new URL('/preview/', url.origin);
  const response = await context.env.ASSETS.fetch(new Request(target.toString(), {
    headers: context.request.headers,
  }));

  const headers = new Headers(response.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'public, max-age=60');
  return new Response(response.body, { status: 200, headers });
}
