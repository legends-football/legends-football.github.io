// LEGENDS PRO — Wikipedia article proxy for club dossiers (pilot: 3 clubs).
// Wikimedia content is cached for 12 hours and displayed with page/revision/license attribution.
const SUPABASE_URL = "https://mrkcarjkwmioljvdsbpl.supabase.co";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const ORIGIN = "https://legends-football.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Vary": "Origin",
};
const PILOT_CLUBS: Record<string, { enTitle: string; faQuery: string }> = {
  "man-city": { enTitle: "Manchester City F.C.", faQuery: "منچستر سیتی" },
  "real-madrid": { enTitle: "Real Madrid CF", faQuery: "رئال مادرید" },
  "barcelona": { enTitle: "FC Barcelona", faQuery: "باشگاه فوتبال بارسلونا" },
};
const MEMORY = new Map<string, { until: number; payload: any }>();
const TTL = 12 * 60 * 60 * 1000;

function json(body: unknown, status = 200, extra: Record<string,string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
}
function decodeEntities(value: string) {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_m, n) => String.fromCodePoint(parseInt(n, 16)));
}
function plainText(html: string) {
  return decodeEntities(html
    .replace(/<(script|style|noscript|figure|sup|math)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<span[^>]*class="[^"]*mw-editsection[^"]*"[^>]*>[\s\S]*?<\/span>/gi, " ")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/(p|li|tr|h[1-6]|section|div|ul|ol)>/gi, "\n")
    .replace(/<t[dh][^>]*>/gi, " · ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[[0-9]+\]/g, " ")
    .replace(/[\t\u00a0 ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim());
}
function parseSections(html: string) {
  const chunks = html.match(/<section\b[^>]*>[\s\S]*?<\/section>/gi) || [html];
  const sections: Array<{ heading: string; text: string }> = [];
  for (const chunk of chunks) {
    const headingMatch = chunk.match(/<h[2-6][^>]*>([\s\S]*?)<\/h[2-6]>/i);
    const heading = headingMatch ? plainText(headingMatch[1]).slice(0, 100) : "معرفی";
    if (/references|notes|external links|see also|bibliography|منابع|پیوند به بیرون|جستارهای وابسته/i.test(heading)) continue;
    const text = plainText(chunk.replace(/<h[2-6][^>]*>[\s\S]*?<\/h[2-6]>/i, " "));
    if (text.length > 35) sections.push({ heading, text: text.slice(0, 2600) });
  }
  return sections.slice(0, 14);
}
async function readCache(key: string) {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return { fresh: null, stale: null };
  try {
    const u = new URL(SUPABASE_URL + "/rest/v1/football_cache");
    u.searchParams.set("select", "payload,expires_at,updated_at");
    u.searchParams.set("cache_key", "eq." + key);
    u.searchParams.set("limit", "1");
    const r = await fetch(u, { headers: { apikey: SERVICE_ROLE_KEY, Authorization: "Bearer " + SERVICE_ROLE_KEY }, signal: AbortSignal.timeout(4500) });
    if (!r.ok) return { fresh: null, stale: null };
    const rows = await r.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row?.payload) return { fresh: null, stale: null };
    const fresh = Date.parse(row.expires_at || "") > Date.now() ? row.payload : null;
    const stale = Date.now() - Date.parse(row.updated_at || "") < 30 * 24 * 60 * 60 * 1000 ? row.payload : null;
    return { fresh, stale };
  } catch { return { fresh: null, stale: null }; }
}
async function writeCache(key: string, payload: any) {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return;
  try {
    await fetch(SUPABASE_URL + "/rest/v1/football_cache?on_conflict=cache_key", {
      method: "POST",
      headers: {
        apikey: SERVICE_ROLE_KEY,
        Authorization: "Bearer " + SERVICE_ROLE_KEY,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify({ cache_key: key, payload, expires_at: new Date(Date.now() + TTL).toISOString(), updated_at: new Date().toISOString() }),
      signal: AbortSignal.timeout(4500),
    });
  } catch (error) { console.warn("Wikipedia cache write failed", error); }
}
async function fetchWiki(clubKey: string, preferredLang: string) {
  const club = PILOT_CLUBS[clubKey];
  const ua = "LegendsFootball/1.0 (https://legends-football.github.io/; club dossier content reader)";
  const request = async (url: string) => {
    const r = await fetch(url, { headers: { "User-Agent": ua, "Api-User-Agent": ua, Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error("Wikimedia returned " + r.status);
    return await r.json();
  };

  let language = preferredLang;
  let title = club.enTitle;
  let summary: any = null;
  if (preferredLang === "fa") {
    try {
      const search = await request("https://fa.wikipedia.org/w/rest.php/v1/search/page?q=" + encodeURIComponent(club.faQuery) + "&limit=1");
      const candidate = search?.pages?.[0]?.title;
      if (candidate) {
        const candidateSummary = await request("https://fa.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(candidate.replace(/ /g, "_")));
        if (candidateSummary?.type === "standard" && candidateSummary?.extract) {
          title = candidateSummary.titles?.canonical || candidate;
          summary = candidateSummary;
        }
      }
    } catch (error) { console.warn("Persian Wikipedia lookup failed; falling back to English", error); }
  }
  if (!summary) {
    language = "en";
    summary = await request("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(club.enTitle.replace(/ /g, "_")));
    title = summary?.titles?.canonical || club.enTitle;
  }

  let page: any = null;
  try {
    page = await request("https://" + language + ".wikipedia.org/w/rest.php/v1/page/" + encodeURIComponent(title.replace(/ /g, "_")) + "/with_html");
  } catch (error) { console.warn("Wikipedia full article unavailable; summary only", error); }
  const html = typeof page?.html === "string" ? page.html : "";
  const sections = html ? parseSections(html) : [];
  const intro = sections.find(s => s.heading === "معرفی")?.text || sections[0]?.text || summary.extract || "";
  const honours = sections.find(s => /honou?rs?|trophies|titles|achievements|افتخارات|جام‌ها|قهرمانی‌ها/i.test(s.heading)) || null;
  const pageUrl = summary?.content_urls?.desktop?.page || ("https://" + language + ".wikipedia.org/wiki/" + encodeURIComponent(title.replace(/ /g, "_")));
  return {
    club: clubKey,
    language,
    title: summary.title || page?.title || title,
    pageUrl,
    revision: page?.latest?.id || summary?.revision || null,
    updatedAt: page?.latest?.timestamp || summary?.timestamp || null,
    license: page?.license || null,
    summary: (summary.extract || intro).slice(0, 2200),
    sections: sections.slice(0, 10),
    honoursSection: honours ? { heading: honours.heading, text: honours.text.slice(0, 4200) } : null,
    fullArticleAvailable: !!html,
    fetchedAt: new Date().toISOString(),
  };
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET") return json({ error: "Method not allowed" }, 405);
  const url = new URL(req.url);
  const club = url.searchParams.get("club") || "";
  const lang = url.searchParams.get("lang") === "en" ? "en" : "fa";
  if (!PILOT_CLUBS[club]) return json({ error: "Club is not in the current Wikipedia pilot." }, 404);
  const key = "wiki:v1:" + club + ":" + lang;
  const mem = MEMORY.get(key);
  if (mem && mem.until > Date.now()) return json({ ...mem.payload, cacheStatus: "HIT" });
  const shared = await readCache(key);
  if (shared.fresh) {
    MEMORY.set(key, { until: Date.now() + TTL, payload: shared.fresh });
    return json({ ...shared.fresh, cacheStatus: "HIT" });
  }
  try {
    const payload = await fetchWiki(club, lang);
    MEMORY.set(key, { until: Date.now() + TTL, payload });
    await writeCache(key, payload);
    return json({ ...payload, cacheStatus: "MISS" });
  } catch (error) {
    if (shared.stale) return json({ ...shared.stale, cacheStatus: "STALE", warning: "نمایش نسخه ذخیره‌شده به‌دلیل اختلال منبع." });
    return json({ error: error instanceof Error ? error.message : "Wikipedia fetch failed" }, 502);
  }
});
