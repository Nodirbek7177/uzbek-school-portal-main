import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type SubmitPayload = {
  full_name?: unknown;
  phone?: unknown;
  email?: unknown;
  request_type?: unknown;
  subject?: unknown;
  message?: unknown;
  consent?: unknown;
  website?: unknown;
  attachment?: unknown;
};

const MAX_BODY_BYTES = 64 * 1024;
const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const RECEPTION_ATTACHMENTS_BUCKET = "reception-attachments";
const FIELD_LIMITS = {
  full_name: 150,
  phone: 50,
  email: 254,
  request_type: 100,
  subject: 200,
  message: 5000,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d\s\-()]{7,}$/;
const ALLOWED_REQUEST_TYPES = new Set(["ariza", "shikoyat", "taklif", "ma'lumot", "ma’lumot"]);
const ALLOWED_ATTACHMENT_MIME_TO_EXTENSIONS: Record<string, string[]> = {
  "application/pdf": ["pdf"],
  "application/msword": ["doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ["docx"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
};
const ALLOWED_ATTACHMENT_EXTENSIONS = new Set(["pdf", "doc", "docx", "jpg", "jpeg", "png"]);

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

function toBoolean(value: unknown) {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "1" || normalized === "on";
  }

  return false;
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

function generateRequestNumber() {
  const now = new Date();
  const year = now.getUTCFullYear();
  const random = Math.floor(100000 + Math.random() * 900000);
  return `VR-${year}-${random}`;
}

function getExtensionFromFileName(fileName: string) {
  const raw = fileName.split(".").pop()?.toLowerCase() ?? "";
  return raw.replace(/[^a-z0-9]/g, "");
}

function normalizeRequestType(value: string) {
  return value.replace(/\u02bb|\u2018|\u2019|`|´/g, "'");
}

function isImageAttachment(mimeType: string, extension: string) {
  return mimeType.startsWith("image/") || extension === "jpg" || extension === "jpeg" || extension === "png";
}

function detectAttachmentExtension(fileName: string, mimeType: string) {
  const fileExtension = getExtensionFromFileName(fileName);
  const mimeExtensions = ALLOWED_ATTACHMENT_MIME_TO_EXTENSIONS[mimeType] ?? [];

  if (fileExtension && mimeExtensions.includes(fileExtension)) {
    return fileExtension;
  }

  if (fileExtension && ALLOWED_ATTACHMENT_EXTENSIONS.has(fileExtension) && mimeExtensions.length === 0) {
    return fileExtension;
  }

  if (mimeExtensions.length > 0) {
    return mimeExtensions[0];
  }

  if (fileExtension && ALLOWED_ATTACHMENT_EXTENSIONS.has(fileExtension)) {
    return fileExtension;
  }

  return "";
}

function buildAttachmentObjectPath(extension: string) {
  const today = new Date().toISOString().slice(0, 10);
  return `${today}/${crypto.randomUUID()}.${extension}`;
}

function sanitizeFileName(fileName: string) {
  const cleaned = fileName.replace(/[\r\n]+/g, " ").trim();
  if (!cleaned) {
    return "attachment";
  }

  return cleaned.slice(0, 120);
}

function validatePayload(payload: SubmitPayload) {
  const fullName = toTrimmedString(payload.full_name);
  const phone = toTrimmedString(payload.phone);
  const email = toTrimmedString(payload.email);
  const requestTypeRaw = toTrimmedString(payload.request_type);
  const requestType = normalizeRequestType(requestTypeRaw);
  const subject = toTrimmedString(payload.subject);
  const message = toTrimmedString(payload.message);
  const consent = toBoolean(payload.consent);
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

  if (!requestType || !ALLOWED_REQUEST_TYPES.has(requestType)) {
    return { ok: false as const, message: "Murojaat turi noto'g'ri." };
  }
  if (requestType.length > FIELD_LIMITS.request_type) {
    return { ok: false as const, message: "Murojaat turi juda uzun." };
  }

  if (!subject || subject.length < 3) {
    return { ok: false as const, message: "Mavzu kiritilishi shart." };
  }
  if (subject.length > FIELD_LIMITS.subject) {
    return { ok: false as const, message: "Mavzu juda uzun." };
  }

  if (!message || message.length < 20) {
    return { ok: false as const, message: "Xabar kamida 20 belgidan iborat bo'lishi kerak." };
  }
  if (message.length > FIELD_LIMITS.message) {
    return { ok: false as const, message: "Xabar juda uzun." };
  }

  if (!consent) {
    return { ok: false as const, message: "Rozilik tasdiqlanishi shart." };
  }

  if (website) {
    return { ok: false as const, message: "So'rov noto'g'ri." };
  }

  return {
    ok: true as const,
    fullName,
    phone,
    email,
    requestType,
    subject,
    message,
  };
}

async function parsePayload(request: Request, origin: string | null) {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;

    try {
      formData = await request.formData();
    } catch {
      return { errorResponse: jsonResponse(400, { ok: false, error: "validation_error", message: "Forma ma'lumotini o'qib bo'lmadi." }, origin) };
    }

    const payload: SubmitPayload = {
      full_name: formData.get("full_name"),
      phone: formData.get("phone"),
      email: formData.get("email"),
      request_type: formData.get("request_type"),
      subject: formData.get("subject"),
      message: formData.get("message"),
      consent: formData.get("consent"),
      website: formData.get("website"),
      attachment: formData.get("attachment"),
    };

    return { payload, isMultipart: true as const };
  }

  if (contentType.includes("application/json")) {
    let payload: SubmitPayload;

    try {
      payload = (await request.json()) as SubmitPayload;
    } catch {
      return {
        errorResponse: jsonResponse(400, { ok: false, error: "validation_error", message: "JSON noto'g'ri formatda." }, origin),
      };
    }

    const size = new TextEncoder().encode(JSON.stringify(payload ?? {})).length;
    if (size > MAX_BODY_BYTES) {
      return {
        errorResponse: jsonResponse(413, { ok: false, error: "payload_too_large", message: "So'rov hajmi juda katta." }, origin),
      };
    }

    return { payload, isMultipart: false as const };
  }

  return {
    errorResponse: jsonResponse(
      415,
      {
        ok: false,
        error: "unsupported_media_type",
        message: "Faqat multipart/form-data yoki application/json qabul qilinadi.",
      },
      origin,
    ),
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

  const parsed = await parsePayload(request, origin);
  if (parsed.errorResponse) {
    return parsed.errorResponse;
  }

  const payload = parsed.payload;

  const validated = validatePayload(payload);
  if (!validated.ok) {
    return jsonResponse(400, { ok: false, error: "validation_error", message: validated.message }, origin);
  }

  const attachment = payload.attachment instanceof File && payload.attachment.size > 0 ? payload.attachment : null;
  let attachmentBytes: Uint8Array | null = null;
  let attachmentMimeType = "";
  let attachmentExtension = "";
  let attachmentObjectPath: string | null = null;
  let attachmentFileName = "";

  if (attachment) {
    if (attachment.size > MAX_ATTACHMENT_BYTES) {
      return jsonResponse(413, { ok: false, error: "validation_error", message: "Fayl hajmi 10MB dan oshmasligi kerak." }, origin);
    }

    attachmentMimeType = attachment.type.trim().toLowerCase();
    attachmentFileName = sanitizeFileName(attachment.name);
    attachmentExtension = detectAttachmentExtension(attachmentFileName, attachmentMimeType);

    if (!attachmentExtension) {
      return jsonResponse(
        400,
        { ok: false, error: "validation_error", message: "Faqat PDF, DOC, DOCX, JPG, JPEG yoki PNG fayl yuboring." },
        origin,
      );
    }

    try {
      attachmentBytes = new Uint8Array(await attachment.arrayBuffer());
    } catch {
      return jsonResponse(400, { ok: false, error: "validation_error", message: "Faylni o'qib bo'lmadi." }, origin);
    }
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(500, { ok: false, error: "server_misconfigured", message: "Server sozlanmagan." }, origin);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (attachmentBytes && attachmentExtension) {
    attachmentObjectPath = buildAttachmentObjectPath(attachmentExtension);

    const { error: uploadError } = await admin.storage
      .from(RECEPTION_ATTACHMENTS_BUCKET)
      .upload(attachmentObjectPath, attachmentBytes, {
        upsert: false,
        contentType: attachmentMimeType || undefined,
      });

    if (uploadError) {
      console.error("reception-submit attachment upload error", {
        message: uploadError.message ?? null,
      });
      return jsonResponse(
        500,
        {
          ok: false,
          error: "attachment_upload_failed",
          message: "Faylni yuklab bo'lmadi. Iltimos, qayta urinib ko'ring.",
        },
        origin,
      );
    }
  }

  let inserted:
    | {
        id: string;
        created_at: string;
        request_number: string;
      }
    | null = null;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const requestNumber = generateRequestNumber();

    const insertResult = await admin
      .from("reception_requests")
      .insert({
        request_number: requestNumber,
        full_name: validated.fullName,
        phone: validated.phone,
        email: validated.email,
        request_type: validated.requestType,
        subject: validated.subject,
        message: validated.message,
        attachment_url: attachmentObjectPath,
        status: "new",
      })
      .select("id, created_at, request_number")
      .single();

    if (!insertResult.error && insertResult.data) {
      inserted = insertResult.data as { id: string; created_at: string; request_number: string };
      break;
    }

    if (insertResult.error?.code !== "23505") {
      console.error("reception-submit insert error", {
        code: insertResult.error?.code ?? null,
        message: insertResult.error?.message ?? null,
      });
      break;
    }
  }

  if (!inserted) {
    if (attachmentObjectPath) {
      await admin.storage.from(RECEPTION_ATTACHMENTS_BUCKET).remove([attachmentObjectPath]);
    }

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

  let telegramNotified = false;
  const telegramBotToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
  const telegramChatId = Deno.env.get("TELEGRAM_CHAT_ID");

  if (telegramBotToken && telegramChatId) {
    const createdAt = formatTashkentDateTime(inserted.created_at);
    const telegramText = [
      "Yangi virtual qabulxona murojaati",
      "",
      `Murojaat raqami: ${inserted.request_number}`,
      `F.I.Sh.: ${clipForTelegram(validated.fullName, 150)}`,
      `Telefon: ${clipForTelegram(validated.phone, 80)}`,
      `Email: ${clipForTelegram(validated.email, 254)}`,
      `Murojaat turi: ${clipForTelegram(validated.requestType, 100)}`,
      `Mavzu: ${clipForTelegram(validated.subject, 200)}`,
      `Fayl: ${attachmentObjectPath ? attachmentFileName || "Biriktirilgan" : "Yo'q"}`,
      "",
      "Xabar:",
      clipForTelegram(validated.message, 1800),
      "",
      `Sana: ${createdAt}`,
      "Manba: Maktab sayti",
      `ID: ${inserted.id}`,
    ].join("\n");

    try {
      let telegramResponse: Response;

      if (attachmentBytes && attachmentObjectPath) {
        const endpoint = isImageAttachment(attachmentMimeType, attachmentExtension) ? "sendPhoto" : "sendDocument";
        const formData = new FormData();
        formData.append("chat_id", telegramChatId);
        formData.append("caption", telegramText);
        formData.append(
          endpoint === "sendPhoto" ? "photo" : "document",
          new Blob([attachmentBytes], {
            type: attachmentMimeType || "application/octet-stream",
          }),
          attachmentFileName || `attachment.${attachmentExtension}`,
        );

        telegramResponse = await fetch(`https://api.telegram.org/bot${telegramBotToken}/${endpoint}`, {
          method: "POST",
          body: formData,
        });
      } else {
        telegramResponse = await fetch(`https://api.telegram.org/bot${telegramBotToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: telegramChatId,
            text: telegramText,
            disable_web_page_preview: true,
          }),
        });
      }

      if (telegramResponse.ok) {
        telegramNotified = true;
      } else {
        console.error("reception-submit telegram non-200", { status: telegramResponse.status });
      }
    } catch {
      console.error("reception-submit telegram request failed");
    }
  } else {
    console.error("reception-submit telegram secrets missing");
  }

  return jsonResponse(
    200,
    {
      ok: true,
      submission_id: inserted.id,
      request_number: inserted.request_number,
      telegram_notified: telegramNotified,
    },
    origin,
  );
});
