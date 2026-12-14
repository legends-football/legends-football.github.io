import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const SUPABASE_URL = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const FOOTBALL_DATA_TOKEN = Deno.env.get("FOOTBALL_DATA_TOKEN") || "";

const headers = {
  "Access-Control-Allow-Origin": "https://legends-football.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
};

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers });
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply({ error: "POST required" }, 405);
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !FOOTBALL_DATA_TOKEN) {
    return reply({ error: "Settlement service is not configured" }, 503);
  }

  try {
    const pendingResponse = await fetch(
      `${SUPABASE_URL}/rest/v1/fan_predictions?select=match_id&settled_at=is.null&order=created_at.asc&limit=500`,
      { headers: { apikey: SERVICE_ROLE_KEY, Authorization: `Bearer ${SERVICE_ROLE_KEY}` } },
    );
    if (!pendingResponse.ok) throw new Error(`Could not load predictions (${pendingResponse.status})`);
    const pending = await pendingResponse.json();
    const matchIds = [...new Set((pending || []).map((row: any) => String(row.match_id)).filter((id: string) => /^\d+$/.test(id)))].slice(0, 20);

    let settledMatches = 0;
    let settledPredictions = 0;
    const skipped: string[] = [];

    for (const matchId of matchIds) {
      const matchResponse = await fetch(`https://api.football-data.org/v4/matches/${encodeURIComponent(matchId)}`, {
        headers: { "X-Auth-Token": FOOTBALL_DATA_TOKEN, "Accept": "application/json" },
        signal: AbortSignal.timeout(10000),
      });
      if (!matchResponse.ok) {
        skipped.push(matchId);
        continue;
      }
      const match = await matchResponse.json();
      const score = match?.score?.fullTime;
      if (match?.status !== "FINISHED" || !Number.isInteger(score?.home) || !Number.isInteger(score?.away)) {
        continue;
      }

      const settleResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/settle_fan_prediction`, {
        method: "POST",
        headers: {
          apikey: SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          p_match_id: matchId,
          p_home_score: score.home,
          p_away_score: score.away,
        }),
      });
      if (!settleResponse.ok) {
        console.error("Prediction settlement failed", matchId, await settleResponse.text());
        skipped.push(matchId);
        continue;
      }
      const result = await settleResponse.json();
      settledPredictions += Number(result?.settled_predictions || 0);
      if (Number(result?.settled_predictions || 0) > 0) settledMatches++;
    }

    return reply({ ok: true, checked_matches: matchIds.length, settled_matches: settledMatches, settled_predictions: settledPredictions, skipped });
  } catch (error) {
    console.error("settle-predictions error", error);
    return reply({ error: error instanceof Error ? error.message : "Settlement failed" }, 500);
  }
});
