import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Target, Eye, Building2 } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site/SiteLayout";
import { Section } from "@/components/site/Section";
import { Counter } from "@/components/site/Counter";
import { supabase } from "@/lib/supabase";
import { ABOUT_SCHOOL_SELECT, type AboutSchoolRow } from "@/lib/about-school";
import { getLocalizedValue, useLanguage } from "@/lib/language";
import heroSchool from "@/assets/hero-school.jpg";
import heroClassroom from "@/assets/hero-classroom.jpg";

export const Route = createFileRoute("/maktab-haqida")({
  head: () => ({
    meta: [
      { title: "Maktab haqida | 215-sonli maktab" },
      { name: "description", content: "215-sonli umumiy o‘rta ta’lim maktabining tarixi, missiyasi, qadriyatlari va moddiy-texnik bazasi." },
    ],
  }),
  component: About,
});

function About() {
  const { locale, t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [about, setAbout] = useState<AboutSchoolRow | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadAbout() {
      const { data, error: fetchError } = await supabase
        .from("about_school")
        .select(ABOUT_SCHOOL_SELECT)
        .eq("id", 1)
        .maybeSingle();

      if (!mounted) {
        return;
      }

      if (fetchError) {
        setError(t("about.error"));
        setLoading(false);
        return;
      }

      setAbout((data ?? null) as AboutSchoolRow | null);
      setLoading(false);
    }

    loadAbout();

    return () => {
      mounted = false;
    };
  }, [t]);

  const content = useMemo(() => {
    if (!about) {
      return null;
    }

    return {
      title: getLocalizedValue(locale, { uz: about.title_uz, ru: about.title_ru, en: about.title_en }),
      intro: getLocalizedValue(locale, { uz: about.intro_uz, ru: about.intro_ru, en: about.intro_en }),
      historyTitle: getLocalizedValue(locale, {
        uz: about.history_title_uz,
        ru: about.history_title_ru,
        en: about.history_title_en,
      }),
      historyText: getLocalizedValue(locale, {
        uz: about.history_text_uz,
        ru: about.history_text_ru,
        en: about.history_text_en,
      }),
      missionTitle: getLocalizedValue(locale, {
        uz: about.mission_title_uz,
        ru: about.mission_title_ru,
        en: about.mission_title_en,
      }),
      missionText: getLocalizedValue(locale, {
        uz: about.mission_text_uz,
        ru: about.mission_text_ru,
        en: about.mission_text_en,
      }),
      visionTitle: getLocalizedValue(locale, {
        uz: about.vision_title_uz,
        ru: about.vision_title_ru,
        en: about.vision_title_en,
      }),
      visionText: getLocalizedValue(locale, {
        uz: about.vision_text_uz,
        ru: about.vision_text_ru,
        en: about.vision_text_en,
      }),
      mainImageUrl: (about.main_image_url ?? "").trim(),
      secondaryImageUrl: (about.secondary_image_url ?? "").trim(),
      foundedYear: about.founded_year,
      studentsCount: about.students_count,
      teachersCount: about.teachers_count,
      classroomsCount: about.classrooms_count,
    };
  }, [about, locale]);

  const stats = useMemo(
    () => [
      { label: t("about.stats.foundedYear"), value: content?.foundedYear ?? null },
      { label: t("about.stats.studentsCount"), value: content?.studentsCount ?? null },
      { label: t("about.stats.teachersCount"), value: content?.teachersCount ?? null },
      { label: t("about.stats.classroomsCount"), value: content?.classroomsCount ?? null },
    ],
    [content, t],
  );

  const hasContent = Boolean(
    content &&
      (
        content.title ||
        content.intro ||
        content.historyTitle ||
        content.historyText ||
        content.missionTitle ||
        content.missionText ||
        content.visionTitle ||
        content.visionText ||
        content.mainImageUrl ||
        content.secondaryImageUrl ||
        content.foundedYear !== null ||
        content.studentsCount !== null ||
        content.teachersCount !== null ||
        content.classroomsCount !== null
      ),
  );

  if (loading) {
    return (
      <SiteLayout>
        <div className="container-page py-16 text-center text-muted-foreground">{t("about.loading")}</div>
      </SiteLayout>
    );
  }

  if (error) {
    return (
      <SiteLayout>
        <div className="container-page py-16 text-center text-rose-600">{error}</div>
      </SiteLayout>
    );
  }

  if (!hasContent) {
    return (
      <SiteLayout>
        <PageHeader
          title={t("about.pageTitle")}
          breadcrumbs={[{ label: t("about.breadcrumbHome"), to: "/" }, { label: t("about.breadcrumbCurrent") }]}
          description={t("about.pageDescription")}
        />
        <div className="container-page py-16 text-center text-muted-foreground">{t("about.empty")}</div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <PageHeader
        title={content?.title || t("about.pageTitle")}
        breadcrumbs={[{ label: t("about.breadcrumbHome"), to: "/" }, { label: t("about.breadcrumbCurrent") }]}
        description={content?.intro || t("about.pageDescription")}
      />

      <Section eyebrow={t("about.historyEyebrow")} title={content?.historyTitle || t("about.historyTitle")}>
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4 text-[15px] leading-relaxed text-foreground/85">
            {content?.historyText ? <p>{content.historyText}</p> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <AboutImage
                src={content?.mainImageUrl || heroSchool}
                alt={content?.title || t("about.pageTitle")}
              />
              <AboutImage
                src={content?.secondaryImageUrl || heroClassroom}
                alt={content?.historyTitle || t("about.historyTitle")}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-md border border-border bg-surface-muted p-4">
                <div className="font-display text-2xl font-bold text-primary-dark">
                  {typeof s.value === "number" ? <Counter value={s.value} /> : "—"}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      <Section muted>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { icon: Target, title: content?.missionTitle || t("about.missionTitle"), text: content?.missionText || "" },
            { icon: Eye, title: content?.visionTitle || t("about.visionTitle"), text: content?.visionText || "" },
            { icon: Building2, title: t("about.infrastructureTitle"), text: content?.intro || t("about.infrastructureDescription") },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-md border border-border bg-background p-6 shadow-card">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-primary-dark">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </Section>
    </SiteLayout>
  );
}

function AboutImage({ src, alt }: { src: string; alt: string }) {
  return <img src={src} alt={alt} className="h-44 w-full rounded-md border border-border object-cover" />;
}
