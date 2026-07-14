import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { getAdminSessionAndProfile } from "@/lib/admin-auth";
import { supabase } from "@/lib/supabase";
import { ABOUT_SCHOOL_SELECT, getAboutImageObjectPath, type AboutSchoolRow } from "@/lib/about-school";

type AboutForm = {
  title_uz: string;
  intro_uz: string;
  history_title_uz: string;
  history_text_uz: string;
  mission_title_uz: string;
  mission_text_uz: string;
  vision_title_uz: string;
  vision_text_uz: string;
  title_ru: string;
  intro_ru: string;
  history_title_ru: string;
  history_text_ru: string;
  mission_title_ru: string;
  mission_text_ru: string;
  vision_title_ru: string;
  vision_text_ru: string;
  title_en: string;
  intro_en: string;
  history_title_en: string;
  history_text_en: string;
  mission_title_en: string;
  mission_text_en: string;
  vision_title_en: string;
  vision_text_en: string;
  founded_year: string;
  students_count: string;
  teachers_count: string;
  classrooms_count: string;
  main_image_url: string;
  secondary_image_url: string;
};

const initialForm: AboutForm = {
  title_uz: "",
  intro_uz: "",
  history_title_uz: "",
  history_text_uz: "",
  mission_title_uz: "",
  mission_text_uz: "",
  vision_title_uz: "",
  vision_text_uz: "",
  title_ru: "",
  intro_ru: "",
  history_title_ru: "",
  history_text_ru: "",
  mission_title_ru: "",
  mission_text_ru: "",
  vision_title_ru: "",
  vision_text_ru: "",
  title_en: "",
  intro_en: "",
  history_title_en: "",
  history_text_en: "",
  mission_title_en: "",
  mission_text_en: "",
  vision_title_en: "",
  vision_text_en: "",
  founded_year: "",
  students_count: "",
  teachers_count: "",
  classrooms_count: "",
  main_image_url: "",
  secondary_image_url: "",
};

export const Route = createFileRoute("/admin/about")({
  beforeLoad: async () => {
    if (typeof window === "undefined") {
      return;
    }

    const result = await getAdminSessionAndProfile();

    if (result.status !== "authorized") {
      throw redirect({ to: "/admin/login" });
    }
  },
  component: AdminAboutPage,
});

function toNullableText(value: string) {
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

function toNullableInteger(value: string) {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatError(error: unknown) {
  if (!error || typeof error !== "object") {
    return "Noma'lum xatolik";
  }

  const maybe = error as {
    message?: string;
    code?: string;
    details?: string;
    hint?: string;
  };

  const parts = [maybe.message, maybe.code, maybe.details, maybe.hint]
    .filter((part) => typeof part === "string" && part.trim().length > 0)
    .map((part) => part!.trim());

  return parts.length > 0 ? parts.join(" | ") : "Noma'lum xatolik";
}

function mapRowToForm(row: AboutSchoolRow): AboutForm {
  return {
    title_uz: row.title_uz ?? "",
    intro_uz: row.intro_uz ?? "",
    history_title_uz: row.history_title_uz ?? "",
    history_text_uz: row.history_text_uz ?? "",
    mission_title_uz: row.mission_title_uz ?? "",
    mission_text_uz: row.mission_text_uz ?? "",
    vision_title_uz: row.vision_title_uz ?? "",
    vision_text_uz: row.vision_text_uz ?? "",
    title_ru: row.title_ru ?? "",
    intro_ru: row.intro_ru ?? "",
    history_title_ru: row.history_title_ru ?? "",
    history_text_ru: row.history_text_ru ?? "",
    mission_title_ru: row.mission_title_ru ?? "",
    mission_text_ru: row.mission_text_ru ?? "",
    vision_title_ru: row.vision_title_ru ?? "",
    vision_text_ru: row.vision_text_ru ?? "",
    title_en: row.title_en ?? "",
    intro_en: row.intro_en ?? "",
    history_title_en: row.history_title_en ?? "",
    history_text_en: row.history_text_en ?? "",
    mission_title_en: row.mission_title_en ?? "",
    mission_text_en: row.mission_text_en ?? "",
    vision_title_en: row.vision_title_en ?? "",
    vision_text_en: row.vision_text_en ?? "",
    founded_year: row.founded_year?.toString() ?? "",
    students_count: row.students_count?.toString() ?? "",
    teachers_count: row.teachers_count?.toString() ?? "",
    classrooms_count: row.classrooms_count?.toString() ?? "",
    main_image_url: row.main_image_url ?? "",
    secondary_image_url: row.secondary_image_url ?? "",
  };
}

async function uploadImage(file: File, folder: "main" | "secondary") {
  const ext = file.name.includes(".") ? file.name.split(".").pop() : "jpg";
  const safeExt = (ext ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const objectPath = `about/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

  const { error: uploadError } = await supabase.storage.from("news-images").upload(objectPath, file, {
    cacheControl: "3600",
    upsert: false,
  });

  if (uploadError) {
    throw new Error(`Rasm yuklash (${folder}) xatosi: ${formatError(uploadError)}`);
  }

  const { data } = supabase.storage.from("news-images").getPublicUrl(objectPath);
  return data.publicUrl;
}

async function cleanupOldImage(previousUrl: string | null | undefined, nextUrl: string | null | undefined) {
  const prevPath = getAboutImageObjectPath(previousUrl);
  const nextPath = getAboutImageObjectPath(nextUrl);

  if (!prevPath || prevPath === nextPath) {
    return;
  }

  await supabase.storage.from("news-images").remove([prevPath]);
}

function AdminAboutPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<AboutForm>(initialForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [mainImageFile, setMainImageFile] = useState<File | null>(null);
  const [secondaryImageFile, setSecondaryImageFile] = useState<File | null>(null);

  const sectionFields = useMemo(
    () => [
      {
        title: "O‘zbekcha",
        fields: [
          ["title_uz", "Sahifa sarlavhasi"],
          ["intro_uz", "Kirish matni"],
          ["history_title_uz", "Tarix sarlavhasi"],
          ["history_text_uz", "Tarix matni"],
          ["mission_title_uz", "Missiya sarlavhasi"],
          ["mission_text_uz", "Missiya matni"],
          ["vision_title_uz", "Vizyon sarlavhasi"],
          ["vision_text_uz", "Vizyon matni"],
        ] as const,
      },
      {
        title: "Русский",
        fields: [
          ["title_ru", "Заголовок страницы"],
          ["intro_ru", "Вводный текст"],
          ["history_title_ru", "Заголовок истории"],
          ["history_text_ru", "Текст истории"],
          ["mission_title_ru", "Заголовок миссии"],
          ["mission_text_ru", "Текст миссии"],
          ["vision_title_ru", "Заголовок видения"],
          ["vision_text_ru", "Текст видения"],
        ] as const,
      },
      {
        title: "English",
        fields: [
          ["title_en", "Page title"],
          ["intro_en", "Intro text"],
          ["history_title_en", "History title"],
          ["history_text_en", "History text"],
          ["mission_title_en", "Mission title"],
          ["mission_text_en", "Mission text"],
          ["vision_title_en", "Vision title"],
          ["vision_text_en", "Vision text"],
        ] as const,
      },
    ],
    [],
  );

  useEffect(() => {
    let mounted = true;

    async function init() {
      const auth = await getAdminSessionAndProfile();
      if (!mounted) {
        return;
      }

      if (auth.status !== "authorized") {
        router.navigate({ to: "/admin/login", replace: true });
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("about_school")
        .select(ABOUT_SCHOOL_SELECT)
        .eq("id", 1)
        .maybeSingle();

      if (!mounted) {
        return;
      }

      if (fetchError) {
        setError("Maktab haqida ma'lumotini yuklab bo'lmadi.");
        setLoading(false);
        return;
      }

      if (data) {
        setForm(mapRowToForm(data as AboutSchoolRow));
      }

      setLoading(false);
    }

    init();

    return () => {
      mounted = false;
    };
  }, [router]);

  const setField = (key: keyof AboutForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSuccess("");
  };

  const onSave = async () => {
    if (saving) {
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    let nextMainImageUrl = form.main_image_url.trim() || null;
    let nextSecondaryImageUrl = form.secondary_image_url.trim() || null;

    try {
      if (mainImageFile) {
        const uploadedMain = await uploadImage(mainImageFile, "main");
        await cleanupOldImage(form.main_image_url, uploadedMain);
        nextMainImageUrl = uploadedMain;
      }

      if (secondaryImageFile) {
        const uploadedSecondary = await uploadImage(secondaryImageFile, "secondary");
        await cleanupOldImage(form.secondary_image_url, uploadedSecondary);
        nextSecondaryImageUrl = uploadedSecondary;
      }

      const payload = {
        id: 1,
        title_uz: toNullableText(form.title_uz),
        intro_uz: toNullableText(form.intro_uz),
        history_title_uz: toNullableText(form.history_title_uz),
        history_text_uz: toNullableText(form.history_text_uz),
        mission_title_uz: toNullableText(form.mission_title_uz),
        mission_text_uz: toNullableText(form.mission_text_uz),
        vision_title_uz: toNullableText(form.vision_title_uz),
        vision_text_uz: toNullableText(form.vision_text_uz),
        title_ru: toNullableText(form.title_ru),
        intro_ru: toNullableText(form.intro_ru),
        history_title_ru: toNullableText(form.history_title_ru),
        history_text_ru: toNullableText(form.history_text_ru),
        mission_title_ru: toNullableText(form.mission_title_ru),
        mission_text_ru: toNullableText(form.mission_text_ru),
        vision_title_ru: toNullableText(form.vision_title_ru),
        vision_text_ru: toNullableText(form.vision_text_ru),
        title_en: toNullableText(form.title_en),
        intro_en: toNullableText(form.intro_en),
        history_title_en: toNullableText(form.history_title_en),
        history_text_en: toNullableText(form.history_text_en),
        mission_title_en: toNullableText(form.mission_title_en),
        mission_text_en: toNullableText(form.mission_text_en),
        vision_title_en: toNullableText(form.vision_title_en),
        vision_text_en: toNullableText(form.vision_text_en),
        founded_year: toNullableInteger(form.founded_year),
        students_count: toNullableInteger(form.students_count),
        teachers_count: toNullableInteger(form.teachers_count),
        classrooms_count: toNullableInteger(form.classrooms_count),
        main_image_url: nextMainImageUrl,
        secondary_image_url: nextSecondaryImageUrl,
      };

      const { data: updatedRow, error: updateError } = await supabase
        .from("about_school")
        .update(payload)
        .eq("id", 1)
        .select(ABOUT_SCHOOL_SELECT)
        .maybeSingle();

      if (updateError) {
        throw new Error(`About update xatosi: ${formatError(updateError)}`);
      }

      let savedRow = updatedRow as AboutSchoolRow | null;

      if (!savedRow) {
        const { data: insertedRow, error: insertError } = await supabase
          .from("about_school")
          .insert(payload)
          .select(ABOUT_SCHOOL_SELECT)
          .single();

        if (insertError) {
          throw new Error(`About insert xatosi: ${formatError(insertError)}`);
        }

        savedRow = insertedRow as AboutSchoolRow;
      }

      setForm(mapRowToForm(savedRow));
      setMainImageFile(null);
      setSecondaryImageFile(null);
      setSuccess("Maktab haqida ma'lumotlar saqlandi.");
    } catch (saveError) {
      const realError = formatError(saveError);
      console.error("about:save failed", saveError);
      setError(`Saqlashda xatolik yuz berdi. ${realError}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-blue-500" />
          <p className="text-sm text-slate-400">Yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-6xl rounded-xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl">
        <div className="mb-6">
          <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Admin</p>
          <h1 className="mt-2 text-3xl font-semibold">Maktab haqida boshqaruvi</h1>
          <p className="mt-2 text-sm text-slate-400">Maktab haqida sahifasining barcha tillardagi kontenti shu yerda boshqariladi.</p>
        </div>

        {error ? (
          <div className="mb-4 rounded-md border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        ) : null}

        {success ? (
          <div className="mb-4 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            {success}
          </div>
        ) : null}

        <div className="space-y-6">
          <Section title="Umumiy ko'rsatkichlar">
            <Field label="Tashkil etilgan yil" value={form.founded_year} onChange={(value) => setField("founded_year", value)} />
            <Field label="O‘quvchilar soni" value={form.students_count} onChange={(value) => setField("students_count", value)} />
            <Field label="O‘qituvchilar soni" value={form.teachers_count} onChange={(value) => setField("teachers_count", value)} />
            <Field label="Sinfxonalar soni" value={form.classrooms_count} onChange={(value) => setField("classrooms_count", value)} />
          </Section>

          <Section title="Rasmlar">
            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-wide text-slate-400">Asosiy rasm</label>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => setMainImageFile(event.target.files?.[0] ?? null)}
                className="block w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
              />
              {form.main_image_url ? (
                <a href={form.main_image_url} target="_blank" rel="noreferrer" className="text-xs text-blue-300 hover:text-blue-200">
                  Joriy rasmni ko'rish
                </a>
              ) : null}
            </div>
            <div className="space-y-2">
              <label className="block text-xs uppercase tracking-wide text-slate-400">Ikkinchi rasm</label>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => setSecondaryImageFile(event.target.files?.[0] ?? null)}
                className="block w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
              />
              {form.secondary_image_url ? (
                <a href={form.secondary_image_url} target="_blank" rel="noreferrer" className="text-xs text-blue-300 hover:text-blue-200">
                  Joriy rasmni ko'rish
                </a>
              ) : null}
            </div>
          </Section>

          {sectionFields.map((section) => (
            <Section key={section.title} title={section.title}>
              {section.fields.map(([key, label]) => (
                <TextField
                  key={key}
                  label={label}
                  value={form[key]}
                  multiline={key.includes("_text_") || key.includes("intro")}
                  onChange={(value) => setField(key, value)}
                />
              ))}
            </Section>
          ))}
        </div>

        <div className="mt-8 flex items-center justify-between border-t border-slate-800 pt-5">
          <button
            type="button"
            onClick={() => router.navigate({ to: "/admin" })}
            className="rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
          >
            Orqaga
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="rounded-md border border-slate-700 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-900 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "Saqlanmoqda..." : "Saqlash"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-800 bg-slate-950/70 p-5">
      <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">{title}</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs uppercase tracking-wide text-slate-400">{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-md border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100 outline-none focus:border-blue-500"
      />
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline: boolean;
}) {
  return (
    <label className="block md:col-span-2">
      <span className="mb-1.5 block text-xs uppercase tracking-wide text-slate-400">{label}</span>
      {multiline ? (
        <textarea
          value={value}
          rows={4}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500"
        />
      ) : (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-full rounded-md border border-slate-700 bg-slate-900 px-3 text-sm text-slate-100 outline-none focus:border-blue-500"
        />
      )}
    </label>
  );
}
