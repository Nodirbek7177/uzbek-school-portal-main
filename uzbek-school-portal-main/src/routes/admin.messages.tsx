import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getAdminSessionAndProfile } from "@/lib/admin-auth";
import { supabase } from "@/lib/supabase";

type ContactMessageRow = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  subject: string | null;
  message: string;
  status: string;
  created_at: string;
};

export const Route = createFileRoute("/admin/messages")({
  beforeLoad: async () => {
    if (typeof window === "undefined") {
      return;
    }

    const result = await getAdminSessionAndProfile();

    if (result.status !== "authorized") {
      throw redirect({ to: "/admin/login" });
    }
  },
  component: AdminMessagesPage,
});

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("uz-UZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function AdminMessagesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<ContactMessageRow[]>([]);
  const [error, setError] = useState("");
  const [selectedMessage, setSelectedMessage] = useState<ContactMessageRow | null>(null);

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
        .from("contact_messages")
        .select("id, full_name, phone, email, subject, message, status, created_at")
        .order("created_at", { ascending: false });

      if (!mounted) {
        return;
      }

      if (fetchError) {
        setError("Murojaatlarni yuklab bo'lmadi.");
        setLoading(false);
        return;
      }

      setMessages((data ?? []) as ContactMessageRow[]);
      setLoading(false);
    }

    init();

    return () => {
      mounted = false;
    };
  }, [router]);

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
          <h1 className="mt-2 text-3xl font-semibold">Murojaatlar</h1>
          <p className="mt-2 text-sm text-slate-400">Saytdan yuborilgan aloqa murojaatlari ro'yxati.</p>
        </div>

        {error ? (
          <div className="rounded-md border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</div>
        ) : null}

        {!error && messages.length === 0 ? (
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-6 text-sm text-slate-400">
            Hozircha murojaatlar topilmadi.
          </div>
        ) : null}

        {!error && messages.length > 0 ? (
          <div className="overflow-hidden rounded-lg border border-slate-800">
            <table className="min-w-full divide-y divide-slate-800 text-sm">
              <thead className="bg-slate-950/80 text-slate-300">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Sana</th>
                  <th className="px-4 py-3 text-left font-medium">F.I.Sh.</th>
                  <th className="px-4 py-3 text-left font-medium">Aloqa</th>
                  <th className="px-4 py-3 text-left font-medium">Mavzu</th>
                  <th className="px-4 py-3 text-left font-medium">Holat</th>
                  <th className="px-4 py-3 text-left font-medium">Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-950/40">
                {messages.map((item) => (
                  <tr key={item.id} className="align-top">
                    <td className="px-4 py-4 text-slate-300">{formatDateTime(item.created_at)}</td>
                    <td className="px-4 py-4 font-medium text-slate-100">{item.full_name}</td>
                    <td className="px-4 py-4 text-slate-300">
                      <div>{item.phone || "-"}</div>
                      <div className="text-slate-400">{item.email || "-"}</div>
                    </td>
                    <td className="px-4 py-4 text-slate-300">{item.subject || "-"}</td>
                    <td className="px-4 py-4">
                      <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-200">
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => setSelectedMessage(item)}
                        className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
                      >
                        Ko'rish
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <p className="mt-4 text-xs text-slate-500">
          Eslatma: Joriy RLS sozlamalarida bu bo'lim faqat o'qish uchun mavjud; holatni yangilashga ruxsat berilmagan.
        </p>
      </div>

      <Dialog open={Boolean(selectedMessage)} onOpenChange={(open) => (!open ? setSelectedMessage(null) : null)}>
        <DialogContent className="border-slate-800 bg-slate-900 text-slate-100 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-slate-100">Murojaat tafsilotlari</DialogTitle>
            <DialogDescription className="text-slate-400">
              {selectedMessage ? `${selectedMessage.full_name} - ${formatDateTime(selectedMessage.created_at)}` : ""}
            </DialogDescription>
          </DialogHeader>

          {selectedMessage ? (
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">F.I.Sh.</p>
                <p className="mt-1 text-slate-100">{selectedMessage.full_name}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Telefon</p>
                <p className="mt-1 text-slate-100">{selectedMessage.phone || "-"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Email</p>
                <p className="mt-1 text-slate-100">{selectedMessage.email || "-"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Mavzu</p>
                <p className="mt-1 text-slate-100">{selectedMessage.subject || "-"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Holat</p>
                <p className="mt-1 text-slate-100">{selectedMessage.status}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Xabar</p>
                <p className="mt-1 whitespace-pre-wrap rounded-md border border-slate-800 bg-slate-950 px-3 py-3 text-slate-200">
                  {selectedMessage.message}
                </p>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}