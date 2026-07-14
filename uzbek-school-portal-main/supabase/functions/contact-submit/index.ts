import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type SubmitPayload = {
  full_name?: unknown;
  phone?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
  website?: unknown;
};

const MAX_BODY_BYTES = 64 * 1024;
const FIELD_LIMITS = {
  full_name: 150,
  phone: 50,
  email: 254,
  subject: 200,
  message: 5000,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d\s\-()]{7,}$/;

function getCorsHeaders(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
    Vary: origin ? "Origin" : "*",
  } as const;
}

function jsonResponse(status: number, body: Record<string, unknown>, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: getCorsHeaders(origin),
  });
}

function toTrimmedString(value: unknown) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

function clipForTelegram(value: string, max = 1200) {
  if (value.length <= max) {
    return value;
  }
  return `${value.slice(0, max)}...`;
}

function formatTashkentDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  const day = getPart("day");
  const month = getPart("month");
  const year = getPart("year");
  const hour = getPart("hour");
  const minute = getPart("minute");

  if (!day || !month || !year || !hour || !minute) {
    return value;
  }

  return `${day}.${month}.${year} ${hour}:${minute}`;
}

function validatePayload(payload: SubmitPayload) {
  const fullName = toTrimmedString(payload.full_name);
  const phone = toTrimmedString(payload.phone);
  const email = toTrimmedString(payload.email);
  const subject = toTrimmedString(payload.subject);
  const message = toTrimmedString(payload.message);
  const website = toTrimmedString(payload.website);

  if (!fullName) {
    return { ok: false as const, message: "F.I.Sh. kiritilishi shart." };
  }
  if (fullName.length > FIELD_LIMITS.full_name) {
    return { ok: false as const, message: "F.I.Sh. juda uzun." };
  }

  if (!phone || !PHONE_RE.test(phone)) {
    return { ok: false as const, message: "Telefon raqami noto'g'ri." };
  }
  if (phone.length > FIELD_LIMITS.phone) {
    return { ok: false as const, message: "Telefon raqami juda uzun." };
  }

  if (!email || !EMAIL_RE.test(email)) {
    return { ok: false as const, message: "Email noto'g'ri." };
  }
  if (email.length > FIELD_LIMITS.email) {
    return { ok: false as const, message: "Email juda uzun." };
  }

  if (!subject) {
    return { ok: false as const, message: "Mavzu kiritilishi shart." };
  }
  if (subject.length > FIELD_LIMITS.subject) {
    return { ok: false as const, message: "Mavzu juda uzun." };
  }

  if (!message) {
    return { ok: false as const, message: "Xabar kiritilishi shart." };
  }
  if (message.length > FIELD_LIMITS.message) {
    return { ok: false as const, message: "Xabar juda uzun." };
  }

  return {
    ok: true as const,
    fullName,
    phone,
    email,
    subject,
    message,
    website,
  };
}

Deno.serve(async (request) => {
  const origin = request.headers.get("origin");

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: getCorsHeaders(origin),
    });
  }

  if (request.method !== "POST") {
    return jsonResponse(405, { ok: false, error: "method_not_allowed", message: "Faqat POST ruxsat etiladi." }, origin);
  }

  let rawBody = "";
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse(400, { ok: false, error: "bad_request", message: "So'rovni o'qib bo'lmadi." }, origin);
  }

  if (rawBody.length === 0) {
    return jsonResponse(400, { ok: false, error: "validation_error", message: "So'rov bo'sh." }, origin);
  }

  if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
    return jsonResponse(413, { ok: false, error: "payload_too_large", message: "So'rov hajmi juda katta." }, origin);
  }

  let payload: SubmitPayload;
  try {
    payload = JSON.parse(rawBody) as SubmitPayload;
  } catch {
    return jsonResponse(400, { ok: false, error: "validation_error", message: "JSON noto'g'ri formatda." }, origin);
  }

  const validated = validatePayload(payload);
  if (!validated.ok) {
    return jsonResponse(400, { ok: false, error: "validation_error", message: validated.message }, origin);
  }

  // Honeypot: treat as accepted without storing to reduce bot signal.
  if (validated.website) {
    return jsonResponse(
      200,
      {
        ok: true,
        submission_id: null,
        telegram_notified: false,
      },
      origin,
    );
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { ok: false, error: "server_misconfigured", message: "Server sozlanmagan." }, origin);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const insertResult = await admin
    .from("contact_messages")
    .insert({
      full_name: validated.fullName,
      phone: validated.phone,
      email: validated.email,
      subject: validated.subject,
      message: validated.message,
      status: "new",
    })
    .select("id, created_at")
    .single();

  if (insertResult.error || !insertResult.data) {
    console.error("contact-submit insert error", {
      code: insertResult.error?.code ?? null,
      message: insertResult.error?.message ?? null,
    });

    return jsonResponse(
      500,
      {
        ok: false,
        error: "insert_failed",
        message: "Murojaatni yuborib bo'lmadi. Iltimos, qayta urinib ko'ring.",
      },
      origin,
    );
  }

  const submissionId = insertResult.data.id as string;
  let telegramNotified = false;

  const telegramBotToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const telegramChatId = Deno.env.get("TELEGRAM_CHAT_ID");

  if (telegramBotToken && telegramChatId) {
    const createdAt = formatTashkentDateTime(insertResult.data.created_at as string);

    const telegramText = [
      "Yangi murojaat",
      "",
      `F.I.Sh.: ${clipForTelegram(validated.fullName, 150)}`,
      `Telefon: ${clipForTelegram(validated.phone, 80)}`,
      `Email: ${clipForTelegram(validated.email, 254)}`,
      `Mavzu: ${clipForTelegram(validated.subject, 200)}`,
      "",
      "Xabar:",
      clipForTelegram(validated.message, 1800),
      "",
      `Sana: ${createdAt}`,
      "Manba: Maktab sayti",
      `Murojaat ID: ${submissionId}`,
    ].join("\n");

    try {
      const telegramResponse = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: telegramChatId,
          text: telegramText,
          disable_web_page_preview: true,
        }),
      });

      if (telegramResponse.ok) {
        telegramNotified = true;
      } else {
        console.error("contact-submit telegram non-200", { status: telegramResponse.status });
      }
    } catch {
      console.error("contact-submit telegram request failed");
    }
  } else {
    console.error("contact-submit telegram secrets missing");
  }

  return jsonResponse(
    200,
    {
      ok: true,
      submission_id: submissionId,
      telegram_notified: telegramNotified,
    },
    origin,
  );
});
