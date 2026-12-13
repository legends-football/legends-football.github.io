// LEGENDS PRO — Wikipedia article proxy for every active club in the five-league archive.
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
const CLUBS: Record<string, { enTitle: string; faQuery: string }> = {
  "4": { enTitle: "Arsenal FC", faQuery: "آرسنال" },
  "8": { enTitle: "Aston Villa FC", faQuery: "استون ویلا" },
  "5": { enTitle: "Chelsea FC", faQuery: "چلسی" },
  "78": { enTitle: "Coventry City FC", faQuery: "کاونتری سیتی" },
  "15": { enTitle: "Crystal Palace FC", faQuery: "کریستال پالاس" },
  "9": { enTitle: "Everton FC", faQuery: "اورتون" },
  "16": { enTitle: "Fulham FC", faQuery: "فولهام" },
  "80": { enTitle: "Ipswich Town FC", faQuery: "ایپسویچ تاون" },
  "66": { enTitle: "Leeds United FC", faQuery: "لیدز یونایتد" },
  "3": { enTitle: "Liverpool FC", faQuery: "لیورپول" },
  "1": { enTitle: "Manchester City FC", faQuery: "منچسترسیتی" },
  "2": { enTitle: "Manchester United FC", faQuery: "منچستریونایتد" },
  "7": { enTitle: "Newcastle United FC", faQuery: "نیوکاسل" },
  "14": { enTitle: "Nottingham Forest FC", faQuery: "ناتینگهام فارست" },
  "67": { enTitle: "Sunderland AFC", faQuery: "ساندرلند" },
  "6": { enTitle: "Tottenham Hotspur FC", faQuery: "تاتنهام" },
  "23": { enTitle: "Athletic Club", faQuery: "اتلتیک بیلبائو" },
  "19": { enTitle: "Club Atlético de Madrid", faQuery: "اتلتیکو مادرید" },
  "81": { enTitle: "Deportivo Alavés", faQuery: "آلاوس" },
  "18": { enTitle: "FC Barcelona", faQuery: "بارسلونا" },
  "85": { enTitle: "Málaga CF", faQuery: "مالاگا" },
  "87": { enTitle: "RC Celta de Vigo", faQuery: "سلتاویگو" },
  "88": { enTitle: "RC Deportivo La Coruña", faQuery: "دپورتیوو لاکرونیا" },
  "70": { enTitle: "RCD Espanyol de Barcelona", faQuery: "اسپانیول" },
  "25": { enTitle: "Real Betis Balompié", faQuery: "رئال بتیس" },
  "17": { enTitle: "Real Madrid CF", faQuery: "رئال مادرید" },
  "22": { enTitle: "Real Sociedad de Fútbol", faQuery: "رئال سوسیداد" },
  "20": { enTitle: "Sevilla FC", faQuery: "سویا" },
  "21": { enTitle: "Valencia CF", faQuery: "والنسیا" },
  "24": { enTitle: "Villarreal CF", faQuery: "ویارئال" },
  "90": { enTitle: "1. FC Köln", faQuery: "کلن" },
  "91": { enTitle: "1. FC Union Berlin", faQuery: "یونیون برلین" },
  "30": { enTitle: "Bayer 04 Leverkusen", faQuery: "بایر لورکوزن" },
  "28": { enTitle: "Borussia Dortmund", faQuery: "دورتموند" },
  "65": { enTitle: "Borussia Mönchengladbach", faQuery: "مونشن‌گلادباخ" },
  "31": { enTitle: "Eintracht Frankfurt", faQuery: "آینتراخت فرانکفورت" },
  "27": { enTitle: "FC Bayern München", faQuery: "بایرن مونیخ" },
  "33": { enTitle: "FC Schalke 04", faQuery: "شالکه ۰۴" },
  "64": { enTitle: "Hamburger SV", faQuery: "هامبورگ" },
  "29": { enTitle: "RB Leipzig", faQuery: "لایپزیگ" },
  "34": { enTitle: "SV Werder Bremen", faQuery: "وردربرمن" },
  "32": { enTitle: "VfB Stuttgart", faQuery: "اشتوتگارت" },
  "37": { enTitle: "AC Milan", faQuery: "آث میلان" },
  "42": { enTitle: "ACF Fiorentina", faQuery: "فیورنتینا" },
  "39": { enTitle: "AS Roma", faQuery: "رم" },
  "41": { enTitle: "Atalanta BC", faQuery: "آتالانتا" },
  "99": { enTitle: "Bologna FC 1909", faQuery: "بولونیا" },
  "100": { enTitle: "Cagliari Calcio", faQuery: "کالیاری" },
  "36": { enTitle: "FC Internazionale Milano", faQuery: "اینتر" },
  "103": { enTitle: "Genoa CFC", faQuery: "جنوا" },
  "35": { enTitle: "Juventus FC", faQuery: "یوونتوس" },
  "73": { enTitle: "Parma Calcio 1913", faQuery: "پارما" },
  "40": { enTitle: "SS Lazio", faQuery: "لاتزیو" },
  "38": { enTitle: "SSC Napoli", faQuery: "ناپولی" },
  "104": { enTitle: "Torino FC", faQuery: "تورینو" },
  "105": { enTitle: "Udinese Calcio", faQuery: "اودینزه" },
  "108": { enTitle: "Venezia FC", faQuery: "ونتزیا" },
  "109": { enTitle: "AJ Auxerre", faQuery: "اوسر" },
  "46": { enTitle: "AS Monaco FC", faQuery: "موناکو" },
  "111": { enTitle: "ES Troyes AC", faQuery: "تروا" },
  "112": { enTitle: "FC Lorient", faQuery: "لورین" },
  "113": { enTitle: "Le Havre AC", faQuery: "لو آور" },
  "114": { enTitle: "Le Mans FC", faQuery: "لو مان" },
  "47": { enTitle: "Lille OSC", faQuery: "لیل" },
  "115": { enTitle: "OGC Nice", faQuery: "نیس" },
  "44": { enTitle: "Olympique de Marseille", faQuery: "مارسی" },
  "45": { enTitle: "Olympique Lyonnais", faQuery: "لیون" },
  "43": { enTitle: "Paris Saint-Germain FC", faQuery: "پاری‌سن‌ژرمن" },
  "117": { enTitle: "Racing Club de Lens", faQuery: "لانس" },
  "118": { enTitle: "RC Strasbourg Alsace", faQuery: "استراسبورگ" },
  "120": { enTitle: "Stade Rennais FC 1901", faQuery: "رن" },
  "121": { enTitle: "Toulouse FC", faQuery: "تولوز" },
};
const MEMORY = new Map<string, { until: number; payload: any }>();
const TTL = 12 * 60 * 60 * 1000;

function json(body: unknown, status = 200, extra: Record<string,string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300, stale-while-revalidate=43200", ...extra },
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
  return sections.slice(0, 30);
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
  const club = CLUBS[clubKey];
  const ua = "LegendsFootball/1.0 (https://legends-football.github.io/; club dossier content reader)";
  const request = async (url: string) => {
    const r = await fetch(url, { headers: { "User-Agent": ua, "Api-User-Agent": ua, Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error("Wikimedia returned " + r.status);
    return await r.json();
  };

  let language = preferredLang;
  let title = club.enTitle;
  let summary: any = null;
  const findPage = async (lang: string, query: string) => {
    const search = await request("https://" + lang + ".wikipedia.org/w/rest.php/v1/search/page?q=" + encodeURIComponent(query) + "&limit=5");
    const pages = Array.isArray(search?.pages) ? search.pages : [];
    return pages[0]?.title || "";
  };
  if (preferredLang === "fa") {
    try {
      const candidate = await findPage("fa", club.faQuery + " باشگاه فوتبال");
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
    try {
      const candidate = await findPage("en", club.enTitle);
      if (candidate) title = candidate;
    } catch (error) { console.warn("English Wikipedia search failed; trying the registered title", error); }
    summary = await request("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title.replace(/ /g, "_")));
    title = summary?.titles?.canonical || title;
  }
  let page: any = null;
  try {
    page = await request("https://" + language + ".wikipedia.org/w/rest.php/v1/page/" + encodeURIComponent(title.replace(/ /g, "_")) + "/with_html");
  } catch (error) { console.warn("Wikipedia full article unavailable; summary only", error); }
  const html = typeof page?.html === "string" ? page.html : "";
  const sections = html ? parseSections(html) : [];
  const intro = sections.find(s => s.heading === "معرفی")?.text || sections[0]?.text || summary.extract || "";
  const honoursSections = sections.filter(s => /honou?rs?|trophies|titles|achievements|cup history|major honours|domestic honours|international honours|افتخارات|جام|قهرمانی|عناوین/i.test(s.heading)).slice(0, 5);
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
    sections: sections.slice(0, 20),
    honoursSection: honoursSections[0] ? { heading: honoursSections[0].heading, text: honoursSections[0].text.slice(0, 4200) } : null,\n    honoursSections: honoursSections.map(section => ({ heading: section.heading, text: section.text.slice(0, 4200) })),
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
  if (!CLUBS[club]) return json({ error: "Club is not in the active archive." }, 404);
  const key = "wiki:v2:" + club + ":" + lang;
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
