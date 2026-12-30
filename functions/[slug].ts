// Cloudflare Pages Function: /functions/[slug].ts
import {
  PUBLISHED_HTML_SECURITY_HEADERS,
  validatePublishSlug,
  renderNotFoundHtml,
} from "../shared/publishUtils";

interface Env {
  MISSION_REPORTS?: any; // Cloudflare KV or R2 bucket
}

export const onRequestGet = async (context: {
  request: Request;
  env: Env;
  params: { slug: string };
}) => {
  const { params, env } = context;
  const slugCheck = validatePublishSlug(params.slug);
  if (!slugCheck.ok) {
    return new Response("Invalid slug", { status: 400 });
  }
  const slug = slugCheck.cleanSlug;

  // Check Cloudflare KV / R2
  if (env.MISSION_REPORTS && typeof env.MISSION_REPORTS.get === "function") {
    const storedHtml = await env.MISSION_REPORTS.get(slug);
    if (storedHtml) {
      const headers: Record<string, string> = { ...PUBLISHED_HTML_SECURITY_HEADERS };
      if (typeof storedHtml === "string" && storedHtml.includes('name="robots" content="noindex')) {
        headers["X-Robots-Tag"] = "noindex, nofollow, noarchive, nosnippet";
      }
      return new Response(storedHtml, { headers });
    }
  }

  // Unified editorial alabaster 404 fallback
  return new Response(renderNotFoundHtml(slug), {
    status: 404,
    headers: { ...PUBLISHED_HTML_SECURITY_HEADERS },
  });
};
