// Cloudflare Pages Function: /git/<kod>?src=wa|tg|ig|th -> HTTP 302 Affiliate Redirect
export async function onRequestGet(context) {
  const { params, request, env } = context;
  const kod = String(params.kod || "").trim();
  const reqUrl = new URL(request.url);
  const src = (reqUrl.searchParams.get("src") || "direkt").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24) || "direkt";

  try {
    const mapResp = await env.ASSETS.fetch(new URL("/links.json", reqUrl.origin));
    if (mapResp.ok) {
      const links = await mapResp.json();
      const rec = links[kod];
      if (rec && rec.target) {
        let target = String(rec.target)
          .replace(/__SRC__/g, encodeURIComponent(src))
          .replace(/subid=vitrin/g, "subid=" + encodeURIComponent(src))
          .replace(/sub_id=vitrin/g, "sub_id=" + encodeURIComponent(src))
          .replace(/ascsubtag=vitrin_/g, "ascsubtag=" + encodeURIComponent(src) + "_")
          .replace(/utm_source=vitrin/g, "utm_source=" + encodeURIComponent(src));
        if (env.CLICKS_KV) {
          const day = new Date().toISOString().slice(0, 10);
          const k = `clk:${day}:${src}:${kod}`;
          context.waitUntil((async () => {
            const cur = parseInt((await env.CLICKS_KV.get(k)) || "0", 10);
            await env.CLICKS_KV.put(k, String(cur + 1), { expirationTtl: 60 * 60 * 24 * 90 });
          })());
        }
        return Response.redirect(target, 302);
      }
    }
  } catch (e) {}
  return Response.redirect(reqUrl.origin + "/", 302);
}
