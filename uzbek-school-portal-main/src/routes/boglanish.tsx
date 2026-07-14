import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2 } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site/SiteLayout";
import { Section } from "@/components/site/Section";
import { useSiteSettings } from "@/hooks/use-site-settings";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/boglanish")({
  head: () => ({
    meta: [
      { title: "Bog‘lanish | 215-sonli maktab" },
      { name: "description", content: "215-sonli maktab bilan bog‘lanish, manzil, telefon va elektron pochta." },
    ],
  }),
  component: Contact,
});

function Contact() {
  const { settings } = useSiteSettings();
  const [sent, setSent] = useState(false);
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
    const subject = String(fd.get("subject") ?? "").trim();
    const message = String(fd.get("message") ?? "").trim();
    const website = String(fd.get("website") ?? "").trim();

    setSent(false);
    setSubmitError("");

    if (name.length < 2) err.name = "F.I.Sh. kiritilishi shart";
    if (name.length > 150) err.name = "F.I.Sh. juda uzun";
    if (!/^[+\d\s\-()]{7,}$/.test(phone)) err.phone = "Telefon raqami noto‘g‘ri";
    if (phone.length > 50) err.phone = "Telefon raqami juda uzun";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) err.email = "Email noto‘g‘ri";
    if (email.length > 254) err.email = "Email juda uzun";
    if (subject.length < 3) err.subject = "Mavzu kiritilishi shart";
    if (subject.length > 200) err.subject = "Mavzu juda uzun";
    if (message.length < 10) err.message = "Xabar kamida 10 belgidan iborat bo‘lishi kerak";
    if (message.length > 5000) err.message = "Xabar juda uzun";

    setErrors(err);

    if (Object.keys(err).length !== 0) {
      return;
    }

    setSubmitting(true);

    try {
      const { data, error } = await supabase.functions.invoke("contact-submit", {
        body: {
          full_name: name,
          phone,
          email,
          subject,
          message,
          website,
        },
      });

      if (error || data?.ok === false) {
        setSent(false);
        setSubmitError("Murojaatni yuborib bo‘lmadi. Iltimos, qayta urinib ko‘ring.");
        return;
      }

      setSubmitError("");
      setSent(true);
      (e.currentTarget as HTMLFormElement).reset();
    } catch {
      setSent(false);
      setSubmitError("Murojaatni yuborib bo‘lmadi. Iltimos, qayta urinib ko‘ring.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SiteLayout>
      <PageHeader
        title="Bog‘lanish"
        breadcrumbs={[{ label: "Bosh sahifa", to: "/" }, { label: "Bog‘lanish" }]}
        description="Savol yoki taklifingiz bo‘lsa, biz bilan bog‘laning."
      />
      <Section>
        <div className="grid gap-8 lg:grid-cols-5">
          <div className="lg:col-span-2 space-y-4">
            {[
              { icon: MapPin, label: "Manzil", value: settings.address },
              { icon: Phone, label: "Telefon", value: settings.phone },
              { icon: Mail, label: "Email", value: settings.email },
              { icon: Clock, label: "Ish vaqti", value: settings.workingHours },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex gap-4 rounded-md border border-border bg-background p-4 shadow-card">
                <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
                  <div className="mt-0.5 font-semibold text-foreground">{value}</div>
                </div>
              </div>
            ))}
            <div className="overflow-hidden rounded-md border border-border shadow-card">
              <iframe
                title="Xarita"
                src={settings.mapEmbedUrl}
                className="h-64 w-full"
                loading="lazy"
              />
            </div>
          </div>

          <div className="lg:col-span-3">
            <div className="rounded-md border border-border bg-background p-6 shadow-card md:p-8">
              <h2 className="font-display text-xl font-bold text-primary-dark">Xabar yuborish</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Quyidagi shakl orqali murojaat qoldiring. Sizga tez orada javob beramiz.
              </p>

              {sent && !submitError && (
                <div className="mt-5 flex items-start gap-3 rounded-md border border-success/40 bg-success/10 p-4 text-sm text-foreground">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-success" />
                  <div>
                    <div className="font-semibold">Murojaatingiz muvaffaqiyatli qabul qilindi.</div>
                    <div className="text-muted-foreground">Murojaatingiz uchun rahmat. Tez orada bog‘lanamiz.</div>
                  </div>
                </div>
              )}

              {submitError && !sent ? (
                <div className="mt-5 rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground">
                  {submitError}
                </div>
              ) : null}

              <form onSubmit={onSubmit} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
                <Field name="name" label="F.I.Sh." error={errors.name} required />
                <Field name="phone" label="Telefon raqami" placeholder="+998 __ ___-__-__" error={errors.phone} required />
                <Field name="email" label="Elektron pochta" type="email" error={errors.email} required />
                <Field name="subject" label="Mavzu" error={errors.subject} required />
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="website">Website</label>
                  <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-sm font-medium text-foreground">
                    Xabar <span className="text-destructive">*</span>
                  </label>
                  <textarea
                    name="message"
                    rows={5}
                    className={`w-full rounded-md border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring/30 ${
                      errors.message ? "border-destructive" : "border-border focus:border-primary"
                    }`}
                  />
                  {errors.message && <p className="mt-1 text-xs text-destructive">{errors.message}</p>}
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary-dark"
                  >
                    <Send className="h-4 w-4" />
                    {submitting ? "Yuborilmoqda..." : "Yuborish"}
                  </button>
                </div>
              </form>
            </div>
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
      <label className="mb-1.5 block text-sm font-medium text-foreground">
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
