import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  GraduationCap,
  CalendarClock,
  FileText,
  Users,
  Mails,
  Phone,
  AlertCircle,
  ArrowRight,
  MapPin,
  Mail,
  Clock,
  Trophy,
  ExternalLink,
  ImageIcon,
  Calendar,
} from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Hero } from "@/components/site/Hero";
import { Section } from "@/components/site/Section";
import { Counter } from "@/components/site/Counter";
import {
  quickAccess,
  stats,
  news,
  announcements,
  events,
  achievements,
  usefulLinks,
} from "@/lib/demo-data";
import { siteConfig } from "@/lib/site-config";
import { useSiteSettings } from "@/hooks/use-site-settings";
import { supabase } from "@/lib/supabase";
import { TEACHERS_SELECT, teacherInitials, type TeacherRow } from "@/lib/teachers";
import principalImg from "@/assets/principal.jpg";

const ICONS = { GraduationCap, CalendarClock, FileText, Users, Mails, Phone };

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("uz-UZ", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "215-sonli umumiy o‘rta ta’lim maktabi | Rasmiy sayt" },
      {
        name: "description",
        content:
          "215-sonli umumiy o‘rta ta’lim maktabining rasmiy sayti. Toshkent shahri. Yangiliklar, e’lonlar, o‘qituvchilar va qabul jarayoni haqida ma’lumot.",
      },
      { property: "og:title", content: "215-sonli umumiy o‘rta ta’lim maktabi" },
      {
        property: "og:description",
        content: "Toshkent shahridagi 215-sonli maktabning rasmiy sayti.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { settings } = useSiteSettings();
  const [homeTeachers, setHomeTeachers] = useState<TeacherRow[]>([]);

  useEffect(() => {
    let mounted = true;

    async function loadTeachers() {
      const { data, error } = await supabase
        .from("teachers")
        .select(TEACHERS_SELECT)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (!mounted || error) {
        return;
      }

      const rows = (data ?? []) as TeacherRow[];
      const featured = rows.filter((item) => item.is_featured);
      const featuredIds = new Set(featured.map((item) => item.id));
      const others = rows.filter((item) => !featuredIds.has(item.id));
      setHomeTeachers([...featured, ...others].slice(0, 4));
    }

    loadTeachers();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <SiteLayout>
      <Hero />

      {/* Announcement bar */}
      <div className="border-y border-gold/40 bg-gold/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-3 sm:flex-row">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-sm bg-gold px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-gold-foreground">
              <AlertCircle className="h-3 w-3" />
              Muhim e’lon
            </span>
            <span className="text-sm text-foreground">
              2026–2027 o‘quv yili uchun 1-sinfga qabul jarayonlari boshlandi.
            </span>
          </div>
          <Link
            to="/elonlar"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-dark"
          >
            Batafsil <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Quick access */}
      <Section eyebrow="Tezkor kirish" title="Foydali xizmatlar" muted>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {quickAccess.map((q) => {
            const Icon = ICONS[q.icon as keyof typeof ICONS];
            return (
              <Link
                key={q.title}
                to={q.href}
                className="group flex flex-col items-start gap-3 rounded-md border border-border bg-background p-4 shadow-card transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elevated"
              >
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-foreground">{q.title}</div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{q.desc}</div>
                </div>
              </Link>
            );
          })}
        </div>
      </Section>

      {/* Stats */}
      <section className="relative bg-primary-dark py-14 text-white md:py-16">
        <div className="container-page grid grid-cols-2 gap-6 md:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="border-l-2 border-gold/70 pl-4">
              <div className="font-display text-4xl font-bold md:text-5xl">
                <Counter value={s.value} suffix={s.suffix} />
              </div>
              <div className="mt-1.5 text-sm text-white/70">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* News */}
      <Section
        eyebrow="Yangiliklar"
        title="So‘nggi yangiliklar"
        action={
          <Link
            to="/yangiliklar"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-dark"
          >
            Barcha yangiliklar <ArrowRight className="h-4 w-4" />
          </Link>
        }
      >
        <div className="grid gap-6 lg:grid-cols-2">
          {(() => {
            const featured = news[0];
            return (
              <Link
                to="/yangiliklar/$slug"
                params={{ slug: featured.slug }}
                className="group overflow-hidden rounded-md border border-border bg-background shadow-card transition hover:shadow-elevated"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src={featured.image}
                    alt={featured.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="rounded-sm bg-primary/10 px-2 py-0.5 font-semibold text-primary">
                      {featured.category}
                    </span>
                    <span className="text-muted-foreground">{formatDate(featured.date)}</span>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-bold leading-snug text-foreground group-hover:text-primary md:text-2xl">
                    {featured.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {featured.excerpt}
                  </p>
                </div>
              </Link>
            );
          })()}

          <div className="grid gap-4 sm:grid-cols-2">
            {news.slice(1).map((n) => (
              <Link
                key={n.slug}
                to="/yangiliklar/$slug"
                params={{ slug: n.slug }}
                className="group flex flex-col overflow-hidden rounded-md border border-border bg-background shadow-card transition hover:shadow-elevated"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src={n.image}
                    alt={n.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="rounded-sm bg-primary/10 px-1.5 py-0.5 font-semibold text-primary">
                      {n.category}
                    </span>
                    <span className="text-muted-foreground">{formatDate(n.date)}</span>
                  </div>
                  <h3 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-snug text-foreground group-hover:text-primary">
                    {n.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </Section>

      {/* Principal message */}
      <section className="bg-surface-muted py-14 md:py-20">
        <div className="container-page grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <div className="relative">
              <img
                src={principalImg}
                alt={settings.directorName}
                className="w-full rounded-md object-cover shadow-elevated"
                loading="lazy"
              />
              <div className="absolute -bottom-4 -right-4 hidden h-24 w-24 border-[3px] border-gold sm:block" />
            </div>
          </div>
          <div className="lg:col-span-7">
            <div className="section-eyebrow">Direktor murojaati</div>
            <h2 className="section-title mt-2 relative pb-3">
              Ta’lim — kelajakning poydevori
              <span className="absolute left-0 bottom-0 h-0.5 w-12 bg-gold" />
            </h2>
            <blockquote className="mt-6 border-l-2 border-gold pl-5 text-[15px] leading-relaxed text-foreground/85">
              «Aziz o‘quvchilar, hurmatli ota-onalar va qadrli ustozlar! Maktabimizning asosiy
              maqsadi — har bir o‘quvchiga sifatli ta’lim berish, uning iste’dodini yuzaga
              chiqarish va kelajak uchun mustahkam bilim poydevorini yaratishdir.»
            </blockquote>
            <div className="mt-5">
              <div className="font-semibold text-foreground">{settings.directorName}</div>
              <div className="text-sm text-muted-foreground">{siteConfig.principal.title}</div>
            </div>
            <Link
              to="/rahbariyat"
              className="mt-6 inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-dark"
            >
              Direktor haqida <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Announcements + Events */}
      <Section>
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <div className="section-eyebrow">E’lonlar</div>
            <h2 className="section-title mt-2 relative pb-3">
              Rasmiy e’lonlar
              <span className="absolute left-0 bottom-0 h-0.5 w-12 bg-gold" />
            </h2>
            <ul className="mt-6 divide-y divide-border rounded-md border border-border bg-background shadow-card">
              {announcements.map((a) => {
                const d = new Date(a.date);
                return (
                  <li key={a.id} className="flex gap-4 p-4">
                    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-md bg-primary text-primary-foreground">
                      <div className="text-xl font-bold leading-none">
                        {d.getDate().toString().padStart(2, "0")}
                      </div>
                      <div className="mt-0.5 text-[10px] uppercase tracking-wider text-white/80">
                        {d.toLocaleDateString("uz-UZ", { month: "short" })}
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          className={`rounded-sm px-1.5 py-0.5 font-semibold uppercase tracking-wider ${
                            a.importance === "Juda muhim"
                              ? "bg-destructive/10 text-destructive"
                              : a.importance === "Muhim"
                                ? "bg-gold/20 text-gold-foreground"
                                : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {a.importance}
                        </span>
                        <span className="text-muted-foreground">{a.category}</span>
                      </div>
                      <h3 className="mt-1 font-semibold text-foreground">{a.title}</h3>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{a.text}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <div className="section-eyebrow">Kalendar</div>
            <h2 className="section-title mt-2 relative pb-3">
              Yaqinlashayotgan tadbirlar
              <span className="absolute left-0 bottom-0 h-0.5 w-12 bg-gold" />
            </h2>
            <ul className="mt-6 space-y-3">
              {events.map((e, i) => (
                <li
                  key={i}
                  className="flex items-center gap-4 rounded-md border border-border bg-background p-4 shadow-card transition hover:border-primary/40"
                >
                  <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-md border-2 border-primary bg-primary/5 text-primary">
                    <div className="text-xl font-bold leading-none">{e.day}</div>
                    <div className="mt-0.5 text-[10px] uppercase tracking-wider">{e.month}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-foreground">{e.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {e.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {e.time}
                      </span>
                    </div>
                  </div>
                  <Calendar className="h-5 w-5 text-muted-foreground/40" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* Teachers preview */}
      <Section
        eyebrow="Jamoamiz"
        title="Bizning ustozlar"
        description="Yuqori malakali, tajribali va o‘z ishiga fidoyi pedagoglarimiz bilan tanishing."
        muted
        action={
          <Link
            to="/oqituvchilar"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-dark"
          >
            Barcha o‘qituvchilar <ArrowRight className="h-4 w-4" />
          </Link>
        }
      >
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {homeTeachers.map((t) => (
            <div
              key={t.id}
              className="overflow-hidden rounded-md border border-border bg-background shadow-card transition hover:-translate-y-0.5 hover:shadow-elevated"
            >
              <div className="aspect-[4/5] bg-gradient-to-br from-primary/10 to-primary/5">
                {t.photo_url ? (
                  <img src={t.photo_url} alt={t.full_name} className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex h-full items-center justify-center text-4xl font-bold text-primary/30">
                    {teacherInitials(t.full_name)}
                  </div>
                )}
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-foreground">{t.full_name}</h3>
                <p className="mt-1 text-sm text-primary">{t.subject ?? "Fan ko'rsatilmagan"}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span>{t.experience_years ?? 0} yil tajriba</span>
                  <span className="text-border">•</span>
                  <span className="rounded-sm bg-gold/15 px-1.5 py-0.5 font-medium text-gold-foreground">
                    {t.qualification ?? "Toifa ko'rsatilmagan"}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Achievements */}
      <Section eyebrow="Yutuqlar" title="Bizning yutuqlarimiz">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {achievements.map((a, i) => (
            <div
              key={i}
              className="relative overflow-hidden rounded-md border border-border bg-background p-5 shadow-card"
            >
              <div className="absolute right-3 top-3 text-[11px] font-semibold text-muted-foreground">
                {a.year}
              </div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-gold/15 text-gold">
                <Trophy className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold text-foreground">{a.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{a.desc}</p>
              <div className="mt-3 border-t border-border pt-3 text-xs text-foreground/70">
                {a.who}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* Gallery preview */}
      <Section
        eyebrow="Galereya"
        title="Maktab hayoti"
        muted
        action={
          <Link
            to="/galereya"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-dark"
          >
            Barcha rasmlar <ArrowRight className="h-4 w-4" />
          </Link>
        }
      >
        <div className="grid gap-3 md:grid-cols-4 md:grid-rows-2 md:h-[420px]">
          {[0, 1, 2, 3, 4, 5].map((idx) => {
            const patterns = [
              "md:col-span-2 md:row-span-2",
              "md:col-span-1 md:row-span-1",
              "md:col-span-1 md:row-span-1",
              "md:col-span-1 md:row-span-1",
              "md:col-span-1 md:row-span-1",
              "md:col-span-2 md:row-span-1",
            ];
            const img = news[idx % news.length].image;
            const labels = ["Tadbirlar", "Ochiq darslar", "Sport", "Bayramlar", "Ekskursiyalar", "1-sentabr"];
            return (
              <div
                key={idx}
                className={`group relative overflow-hidden rounded-md ${patterns[idx]} aspect-[4/3] md:aspect-auto`}
              >
                <img
                  src={img}
                  alt={labels[idx]}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/70 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 flex items-center gap-2 text-white">
                  <ImageIcon className="h-4 w-4" />
                  <span className="text-sm font-semibold">{labels[idx]}</span>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      {/* Useful links */}
      <Section eyebrow="Rasmiy" title="Foydali havolalar">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {usefulLinks.map((l) => (
            <a
              key={l.title}
              href={l.href}
              target="_blank"
              rel="noreferrer noopener"
              className="group flex items-start justify-between gap-3 rounded-md border border-border bg-background p-5 shadow-card transition hover:border-primary/50 hover:shadow-elevated"
            >
              <div>
                <div className="font-semibold text-foreground group-hover:text-primary">
                  {l.title}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">{l.desc}</div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
            </a>
          ))}
        </div>
      </Section>

      {/* Contact + Map */}
      <Section muted>
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <div className="section-eyebrow">Aloqa</div>
            <h2 className="section-title mt-2 relative pb-3">
              Biz bilan bog‘laning
              <span className="absolute left-0 bottom-0 h-0.5 w-12 bg-gold" />
            </h2>
            <ul className="mt-6 space-y-4">
              {[
                { icon: MapPin, label: "Manzil", value: settings.address },
                { icon: Phone, label: "Telefon", value: settings.phone },
                { icon: Mail, label: "Elektron pochta", value: settings.email },
                { icon: Clock, label: "Ish vaqti", value: settings.workingHours },
              ].map(({ icon: Icon, label, value }) => (
                <li key={label} className="flex gap-4 rounded-md border border-border bg-background p-4">
                  <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">
                      {label}
                    </div>
                    <div className="mt-0.5 font-semibold text-foreground">{value}</div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`tel:${settings.phone}`}
                className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-dark"
              >
                <Phone className="h-4 w-4" /> Qo‘ng‘iroq qilish
              </a>
              {settings.mapDirectionsUrl ? (
                <a
                  href={settings.mapDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-5 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary/50"
                >
                  <MapPin className="h-4 w-4" /> Yo‘nalish olish
                </a>
              ) : null}
            </div>
          </div>
          <div className="min-h-[360px] overflow-hidden rounded-md border border-border shadow-card">
            <iframe
              title="Xarita"
              src={settings.mapEmbedUrl}
              className="h-full min-h-[360px] w-full"
              loading="lazy"
            />
          </div>
        </div>
      </Section>
    </SiteLayout>
  );
}
