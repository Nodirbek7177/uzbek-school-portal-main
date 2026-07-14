import { createFileRoute } from "@tanstack/react-router";
import { CalendarClock, Users, FileText, Trophy, BookOpen, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site/SiteLayout";
import { Section } from "@/components/site/Section";

export const Route = createFileRoute("/oquvchilar-uchun")({
  head: () => ({
    meta: [
        { title: "O‘quvchilar uchun | 215-sonli maktab" },
      { name: "description", content: "O‘quvchilar uchun dars jadvali, to‘garaklar, imtihonlar va foydali resurslar." },
    ],
  }),
  component: Students,
});

const items = [
  { icon: CalendarClock, title: "Dars jadvali", text: "Barcha sinflar uchun haftalik dars jadvali." },
  { icon: Users, title: "Fan to‘garaklari", text: "Matematika, IT, tillar va boshqa to‘garaklar." },
  { icon: FileText, title: "Imtihonlar", text: "Yakuniy nazorat ishlari va DTM imtihonlari." },
  { icon: Trophy, title: "Olimpiadalar", text: "Fan olimpiadalari va tanlovlar to‘g‘risida ma’lumot." },
  { icon: BookOpen, title: "Kutubxona", text: "Elektron va bosma kitoblar katalogi." },
  { icon: Sparkles, title: "Foydali resurslar", text: "Onlayn ta’lim platformalari va materiallar." },
  { icon: ShieldCheck, title: "Maktab qoidalari", text: "Ichki tartib qoidalari va o‘quvchi majburiyatlari." },
  { icon: HeartHandshake, title: "Psixolog maslahati", text: "Maktab psixologi bilan bepul uchrashuvlar." },
];

function Students() {
  return (
    <SiteLayout>
      <PageHeader
        title="O‘quvchilar uchun"
        breadcrumbs={[{ label: "Bosh sahifa", to: "/" }, { label: "O‘quvchilar uchun" }]}
        description="Ta’lim jarayonida sizga yordam beradigan barcha foydali ma’lumotlar bir joyda."
      />
      <Section>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-md border border-border bg-background p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-elevated">
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-md bg-primary/10 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold text-foreground">{title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </Section>
    </SiteLayout>
  );
}
