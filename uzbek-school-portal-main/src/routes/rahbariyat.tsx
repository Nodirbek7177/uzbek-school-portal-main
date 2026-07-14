import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Phone, Mail, Clock } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site/SiteLayout";
import { Section } from "@/components/site/Section";
import { supabase } from "@/lib/supabase";
import { LEADERSHIP_SELECT, leadershipInitials, type LeadershipRow } from "@/lib/leadership";

export const Route = createFileRoute("/rahbariyat")({
  head: () => ({
    meta: [
      { title: "Rahbariyat | 215-sonli maktab" },
      { name: "description", content: "215-sonli maktab rahbariyati, direktor va direktor o‘rinbosarlari haqida ma’lumot." },
    ],
  }),
  component: Leadership,
});

function Leadership() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [leaders, setLeaders] = useState<LeadershipRow[]>([]);

  useEffect(() => {
    let mounted = true;

    async function loadLeadership() {
      const { data, error: fetchError } = await supabase
        .from("leadership")
        .select(LEADERSHIP_SELECT)
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (!mounted) {
        return;
      }

      if (fetchError) {
        setError("Rahbariyat ma'lumotlarini yuklab bo'lmadi.");
        setLeaders([]);
        setLoading(false);
        return;
      }

      setLeaders((data ?? []) as LeadershipRow[]);
      setLoading(false);
    }

    loadLeadership();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <SiteLayout>
      <PageHeader
        title="Rahbariyat"
        breadcrumbs={[{ label: "Bosh sahifa", to: "/" }, { label: "Rahbariyat" }]}
        description="Maktab rahbariyati bilan tanishing va ular bilan bevosita bog‘laning."
      />
      <Section>
        {loading ? (
          <div className="rounded-md border border-dashed border-border bg-surface-muted p-8 text-center text-sm text-muted-foreground">
            Yuklanmoqda...
          </div>
        ) : error ? (
          <div className="rounded-md border border-dashed border-border bg-surface-muted p-8 text-center text-sm text-muted-foreground">
            {error}
          </div>
        ) : leaders.length === 0 ? (
          <div className="rounded-md border border-dashed border-border bg-surface-muted p-8 text-center text-sm text-muted-foreground">
            Hozircha rahbariyat ma'lumotlari mavjud emas.
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {leaders.map((l) => (
              <article key={l.id} className="overflow-hidden rounded-md border border-border bg-background shadow-card">
                <div className="grid grid-cols-3">
                  <div className="col-span-1 flex items-center justify-center bg-gradient-to-br from-primary to-primary-dark p-6">
                    {l.photo_url ? (
                      <img src={l.photo_url} alt={l.full_name} className="h-full w-full rounded-md object-cover" loading="lazy" />
                    ) : (
                      <div className="text-4xl font-bold text-white/90">
                        {leadershipInitials(l.full_name)}
                      </div>
                    )}
                  </div>
                  <div className="col-span-2 p-5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                      {l.position}
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-foreground">{l.full_name}</h3>
                    {l.biography ? <p className="mt-2 text-sm text-muted-foreground">{l.biography}</p> : null}
                    <div className="mt-4 space-y-1.5 text-sm">
                      {l.phone ? (
                        <a href={`tel:${l.phone}`} className="flex items-center gap-2 text-foreground hover:text-primary">
                          <Phone className="h-4 w-4 text-primary" /> {l.phone}
                        </a>
                      ) : null}
                      {l.email ? (
                        <a href={`mailto:${l.email}`} className="flex items-center gap-2 text-foreground hover:text-primary">
                          <Mail className="h-4 w-4 text-primary" /> {l.email}
                        </a>
                      ) : null}
                      {l.reception_days ? (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Clock className="h-4 w-4 text-primary" /> Qabul: {l.reception_days}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </Section>
    </SiteLayout>
  );
}
