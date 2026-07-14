import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Send, CheckCircle2, Paperclip, ShieldCheck } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site/SiteLayout";
import { Section } from "@/components/site/Section";
import { supabase } from "@/lib/supabase";

const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_ATTACHMENT_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg",
  "image/png",
]);

type ReceptionSubmitSuccess = {
  ok: true;
  request_number: string;
};

function parseReceptionResponse(raw: unknown): ReceptionSubmitSuccess | null {
  const parsed =
    typeof raw === "string"
      ? (() => {
          try {
            return JSON.parse(raw) as unknown;
          } catch {
            return null;
          }
        })()
      : raw;

  if (!parsed || typeof parsed !== "object") {
    return null;
  }

  const candidate = parsed as Record<string, unknown>;
  if (candidate.ok !== true) {
    return null;
  }

  if (typeof candidate.request_number !== "string" || candidate.request_number.trim().length === 0) {
    return null;
  }

  return {
    ok: true,
    request_number: candidate.request_number,
  };
}

export const Route = createFileRoute("/virtual-qabulxona")({
  head: () => ({
    meta: [
      { title: "Virtual qabulxona | 215-sonli maktab" },
      { name: "description", content: "Onlayn murojaat yuborish uchun virtual qabulxona." },
    ],
  }),
  component: VirtualReception,
});

function VirtualReception() {
  const [result, setResult] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (submitting) {
      return;
    }

    const fd = new FormData(e.currentTarget);
    const err: Record<string, string> = {};
    const name = String(fd.get("name") ?? "").trim();
    const phone = String(fd.get("phone") ?? "").trim();
    const email = String(fd.get("email") ?? "").trim();
    const requestType = String(fd.get("type") ?? "").trim();
    const subject = String(fd.get("subject") ?? "").trim();
    const message = String(fd.get("message") ?? "").trim();
    const attachment = fd.get("attachment");
    const consent = fd.get("consent");
    const website = String(fd.get("website") ?? "").trim();
    const attachmentFile = attachment instanceof File && attachment.size > 0 ? attachment : null;

    setResult(null);
    setSubmitError("");

    if (name.length < 2) err.name = "F.I.Sh. kiritilishi shart";
    if (name.length > 150) err.name = "F.I.Sh. juda uzun";
    if (!/^[+\d\s\-()]{7,}$/.test(phone)) err.phone = "Telefon noto‘g‘ri";
    if (phone.length > 50) err.phone = "Telefon juda uzun";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) err.email = "Email noto‘g‘ri";
    if (email.length > 254) err.email = "Email juda uzun";
    if (!requestType) err.type = "Murojaat turini tanlang";
    if (subject.length < 3) err.subject = "Mavzu kiritilishi shart";
    if (subject.length > 200) err.subject = "Mavzu juda uzun";
    if (message.length < 20) err.message = "Xabar kamida 20 belgidan iborat bo‘lishi kerak";
    if (message.length > 5000) err.message = "Xabar juda uzun";
    if (attachmentFile && !ALLOWED_ATTACHMENT_TYPES.has(attachmentFile.type)) {
      err.attachment = "Faqat PDF, DOC, DOCX, JPG, JPEG yoki PNG fayl yuklash mumkin";
    }
    if (attachmentFile && attachmentFile.size > MAX_ATTACHMENT_SIZE_BYTES) {
      err.attachment = "Fayl hajmi 10MB dan oshmasligi kerak";
    }
    if (!consent) err.consent = "Roziligingizni tasdiqlang";

    setErrors(err);

    if (Object.keys(err).length !== 0) {
      return;
    }

    setSubmitting(true);

    try {
      const body = new FormData();
      body.set("full_name", name);
      body.set("phone", phone);
      body.set("email", email);
      body.set("request_type", requestType);
      body.set("subject", subject);
      body.set("message", message);
      body.set("consent", "true");
      body.set("website", website);

      if (attachmentFile) {
        body.set("attachment", attachmentFile, attachmentFile.name);
      }

      const { data, error } = await supabase.functions.invoke("reception-submit", {
        body,
      });

      const successPayload = parseReceptionResponse(data);

      if (error || !successPayload) {
        setResult(null);
        setSubmitError("Murojaatni yuborib bo‘lmadi. Iltimos, qayta urinib ko‘ring.");
        return;
      }

      setSubmitError("");
      setResult(successPayload.request_number);
      (e.currentTarget as HTMLFormElement).reset();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setResult(null);
      setSubmitError("Murojaatni yuborib bo‘lmadi. Iltimos, qayta urinib ko‘ring.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SiteLayout>
      <PageHeader
        title="Virtual qabulxona"
        breadcrumbs={[{ label: "Bosh sahifa", to: "/" }, { label: "Virtual qabulxona" }]}
        description="Rasmiy murojaatingizni onlayn tarzda yuboring. Har bir murojaat qonun doirasida ko‘rib chiqiladi."
      />
      <Section>
        <div className="mx-auto max-w-3xl">
          {result && (
            <div className="mb-6 flex items-start gap-3 rounded-md border border-success/40 bg-success/10 p-5">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-success" />
              <div>
                <div className="font-display text-lg font-bold text-foreground">Murojaatingiz qabul qilindi</div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Murojaatingiz uchun rahmat. Javob elektron pochtangizga yuboriladi.
                </p>
                <div className="mt-3 inline-flex items-center gap-2 rounded-md bg-background px-3 py-2 text-sm">
                  <span className="text-muted-foreground">Murojaat raqami:</span>
                  <span className="font-mono font-semibold text-primary">{result}</span>
                </div>
              </div>
            </div>
          )}

          {submitError ? (
            <div className="mb-6 rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground">
              {submitError}
            </div>
          ) : null}

          <div className="rounded-md border border-border bg-background p-6 shadow-card md:p-8">
            <form onSubmit={onSubmit} noValidate className="grid gap-5 sm:grid-cols-2">
              <Field name="name" label="F.I.Sh." error={errors.name} required />
              <Field name="phone" label="Telefon" placeholder="+998 __ ___-__-__" error={errors.phone} required />
              <Field name="email" label="Elektron pochta" type="email" error={errors.email} required />
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Murojaat turi <span className="text-destructive">*</span>
                </label>
                <select
                  name="type"
                  className="h-11 w-full rounded-md border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
                  defaultValue="ariza"
                >
                  <option value="ariza">Ariza</option>
                  <option value="shikoyat">Shikoyat</option>
                  <option value="taklif">Taklif</option>
                  <option value="ma’lumot">Ma’lumot so‘rovi</option>
                </select>
                {errors.type && <p className="mt-1 text-xs text-destructive">{errors.type}</p>}
              </div>
              <div className="sm:col-span-2">
                <Field name="subject" label="Mavzu" error={errors.subject} required />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium">
                  Xabar <span className="text-destructive">*</span>
                </label>
                <textarea
                  name="message"
                  rows={6}
                  className={`w-full rounded-md border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring/30 ${
                    errors.message ? "border-destructive" : "border-border focus:border-primary"
                  }`}
                />
                {errors.message && <p className="mt-1 text-xs text-destructive">{errors.message}</p>}
              </div>
              <div className="sm:col-span-2">
                <label className="flex cursor-pointer items-center gap-3 rounded-md border border-dashed border-border bg-surface-muted px-4 py-3 text-sm text-muted-foreground hover:border-primary/50">
                  <Paperclip className="h-4 w-4 text-primary" />
                  Fayl biriktirish (ixtiyoriy) — PDF, DOC, DOCX, JPG, JPEG, PNG
                  <input
                    type="file"
                    name="attachment"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png"
                    className="hidden"
                  />
                </label>
                {errors.attachment && <p className="mt-1 text-xs text-destructive">{errors.attachment}</p>}
              </div>
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>
              <div className="sm:col-span-2">
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" name="consent" className="mt-1 h-4 w-4 accent-primary" />
                  <span className="text-muted-foreground">
                    Shaxsiy ma’lumotlarim qonunchilikka muvofiq qayta ishlanishiga roziman.
                  </span>
                </label>
                {errors.consent && <p className="mt-1 text-xs text-destructive">{errors.consent}</p>}
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                <div className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                  <ShieldCheck className="h-4 w-4 text-success" />
                  Barcha ma’lumotlar himoyalangan
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-dark"
                >
                  <Send className="h-4 w-4" /> {submitting ? "Yuborilmoqda..." : "Murojaat yuborish"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </Section>
    </SiteLayout>
  );
}

function Field({
  name,
  label,
  type = "text",
  placeholder,
  error,
  required,
}: {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium">
        {label} {required && <span className="text-destructive">*</span>}
      </label>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        className={`h-11 w-full rounded-md border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring/30 ${
          error ? "border-destructive" : "border-border focus:border-primary"
        }`}
      />
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
