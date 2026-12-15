const {
  getConfig,
  getInfobipConfig,
  getInfobipEmailConfig,
  json,
  fail,
} = require("./_lib/auth");

async function supabaseStatus(cfg) {
  const headers = {
    apikey: cfg.serviceKey,
    Authorization: `Bearer ${cfg.serviceKey}`,
  };

  try {
    const response = await fetch(
      `${cfg.url}/rest/v1/keepalive?select=touched_at&id=eq.1`,
      { headers, signal: AbortSignal.timeout(8000) },
    );
    if (response.ok) return "up";
    if (response.status !== 404) return `http_${response.status}`;
  } catch {
    // Fall back to the auth health endpoint below.
  }

  try {
    const response = await fetch(`${cfg.url}/auth/v1/health`, {
      headers: { apikey: cfg.anonKey },
      signal: AbortSignal.timeout(8000),
    });
    return response.ok ? "up" : `http_${response.status}`;
  } catch {
    return "down";
  }
}

module.exports = async (req, res) => {
  if (req.method !== "GET") return fail(res, 405, "method_not_allowed");

  const cfg = getConfig();
  if (!cfg) {
    return json(res, 503, {
      ok: false,
      supabase: "not_configured",
      recovery: "not_configured",
    });
  }

  const supabase = await supabaseStatus(cfg);
  const sms = Boolean(getInfobipConfig());
  const email = Boolean(getInfobipEmailConfig());
  const recovery =
    sms && email ? "configured" : sms || email ? "partial" : "not_configured";
  const ok = supabase === "up";

  return json(res, ok ? 200 : 503, {
    ok,
    supabase,
    recovery,
    recoveryEmail: email,
    recoverySms: sms,
    checkedAt: new Date().toISOString(),
  });
};
