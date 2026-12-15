const crypto = require("node:crypto");
const {
  getConfig,
  getInfobipConfig,
  getInfobipEmailConfig,
  json,
  readBody,
  getIp,
  findUserByIdentifier,
  profileOf,
  normalizeEmail,
  isReservedEmail,
  updateUser,
  hashRecoveryDeliveryCode,
  sendInfobipSms,
  sendInfobipEmail,
  rateLimitHit,
  rateLimited,
  failUpstream,
  fail,
} = require("../../_lib/auth");

const CODE_LIFETIME_MS = 10 * 60 * 1000;
const RESEND_DELAY_MS = 60 * 1000;
const GENERIC_RESPONSE = {
  ok: true,
  expiresIn: CODE_LIFETIME_MS / 1000,
  resendAfter: RESEND_DELAY_MS / 1000,
};

module.exports = async (req, res) => {
  if (req.method !== "POST") return fail(res, 405, "method_not_allowed");
  const cfg = getConfig();
  if (!cfg || (!getInfobipConfig() && !getInfobipEmailConfig())) {
    return fail(res, 503, "not_configured");
  }

  let body;
  try {
    body = await readBody(req);
  } catch (error) {
    return fail(res, 400, error.message === "body_too_large" ? "body_too_large" : "invalid_json");
  }

  const identifier = String(body.identifier || "").trim();
  if (!identifier || identifier.length > 254) return fail(res, 400, "invalid_identifier");
  if (rateLimitHit(`recovery:${getIp(req)}`, 6, 15 * 60 * 1000)) {
    return rateLimited(res, 15 * 60);
  }

  try {
    const user = await findUserByIdentifier(cfg, identifier);
    if (!user) return json(res, 200, GENERIC_RESPONSE);
    const account = profileOf(user);
    let delivery = "";
    let destination = "";
    if (account.contactType === "email" && account.email) {
      delivery = "email";
      destination = account.email;
    } else if (account.contactType === "phone" && account.phone) {
      delivery = "sms";
      destination = account.phone;
    } else {
      const accountEmail = normalizeEmail(user.email || "");
      if (accountEmail && !isReservedEmail(accountEmail)) {
        delivery = "email";
        destination = accountEmail;
      }
    }
    if (!delivery) return json(res, 200, GENERIC_RESPONSE);

    const infobip = delivery === "email" ? getInfobipEmailConfig() : getInfobipConfig();
    if (!infobip) return json(res, 200, GENERIC_RESPONSE);

    const now = Date.now();
    const sentAtKey = `${delivery}RecoverySentAt`;
    const lastSentAt = Number(user.app_metadata?.[sentAtKey]) || 0;
    if (now - lastSentAt < RESEND_DELAY_MS) {
      return json(res, 200, GENERIC_RESPONSE);
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const recoveryHash = hashRecoveryDeliveryCode(cfg, user.id, code);
    const hashKey = `${delivery}RecoveryHash`;
    const expiresAtKey = `${delivery}RecoveryExpiresAt`;
    await updateUser(cfg, user.id, {
      appMetadata: {
        [hashKey]: recoveryHash,
        [expiresAtKey]: now + CODE_LIFETIME_MS,
        [sentAtKey]: now,
      },
    });

    let response;
    try {
      if (delivery === "email") {
        response = await sendInfobipEmail(
          infobip,
          destination,
          "Sunny Sport Club password reset",
          `Your Sunny Sport Club password reset code is ${code}. It expires in 10 minutes.`,
        );
      } else {
        response = await sendInfobipSms(
          infobip,
          destination,
          `Your Sunny Sport Club password reset code is ${code}. It expires in 10 minutes.`,
        );
      }
    } catch (error) {
      console.error("Infobip password recovery request failed.", error.name || "network_error");
      await updateUser(cfg, user.id, {
        appMetadata: { [hashKey]: null, [expiresAtKey]: null },
      });
      return json(res, 200, GENERIC_RESPONSE);
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(
        "Infobip password recovery request failed.",
        `http_${response.status}`,
        detail.slice(0, 300),
      );
      await updateUser(cfg, user.id, {
        appMetadata: { [hashKey]: null, [expiresAtKey]: null },
      });
    }
    return json(res, 200, GENERIC_RESPONSE);
  } catch (error) {
    return failUpstream(res, "Password recovery request failed.", error);
  }
};
