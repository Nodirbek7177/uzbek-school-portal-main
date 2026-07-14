import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getAdminSessionAndProfile } from "@/lib/admin-auth";
import { supabase } from "@/lib/supabase";

type ReceptionRequestRow = {
  id: string;
  request_number: string;
  full_name: string;
  phone: string;
  email: string | null;
  request_type: string | null;
  subject: string;
  message: string;
  attachment_url: string | null;
  status: string;
  created_at: string;
};

const RECEPTION_ATTACHMENTS_BUCKET = "reception-attachments";

export const Route = createFileRoute("/admin/reception")({
  beforeLoad: async () => {
    if (typeof window === "undefined") {
      return;
    }

    const result = await getAdminSessionAndProfile();

    if (result.status !== "authorized") {
      throw redirect({ to: "/admin/login" });
    }
  },
  component: AdminReceptionPage,
});

function formatDateTimeTashkent(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function getAttachmentName(objectPath: string | null) {
  if (!objectPath) {
    return null;
  }

  const parts = objectPath.split("/");
  const last = parts[parts.length - 1] ?? "";
  return last || objectPath;
}

function AdminReceptionPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requests, setRequests] = useState<ReceptionRequestRow[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<ReceptionRequestRow | null>(null);
  const [attachmentBusy, setAttachmentBusy] = useState(false);
  const [attachmentError, setAttachmentError] = useState("");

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
        .from("reception_requests")
        .select("id, request_number, full_name, phone, email, request_type, subject, message, attachment_url, status, created_at")
        .order("created_at", { ascending: false });

      if (!mounted) {
        return;
      }

      if (fetchError) {
        setError("Virtual qabulxona murojaatlarini yuklab bo'lmadi.");
        setLoading(false);
        return;
      }

      setRequests((data ?? []) as ReceptionRequestRow[]);
      setLoading(false);
    }

    init();

    return () => {
      mounted = false;
    };
  }, [router]);

  const selectedAttachmentName = useMemo(() => getAttachmentName(selectedRequest?.attachment_url ?? null), [selectedRequest]);

  const openAttachment = async (objectPath: string) => {
    setAttachmentBusy(true);
    setAttachmentError("");

    const { data, error: signedUrlError } = await supabase.storage
      .from(RECEPTION_ATTACHMENTS_BUCKET)
      .createSignedUrl(objectPath, 120);

    if (signedUrlError || !data?.signedUrl) {
      setAttachmentError("Faylga xavfsiz havola yaratib bo'lmadi.");
      setAttachmentBusy(false);
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    setAttachmentBusy(false);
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
          <h1 className="mt-2 text-3xl font-semibold">Virtual qabulxona</h1>
          <p className="mt-2 text-sm text-slate-400">Virtual qabulxona orqali yuborilgan murojaatlar ro'yxati.</p>
        </div>

        {error ? (
          <div className="rounded-md border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{error}</div>
        ) : null}

        {!error && requests.length === 0 ? (
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-6 text-sm text-slate-400">
            Hozircha virtual qabulxona murojaatlari topilmadi.
          </div>
        ) : null}

        {!error && requests.length > 0 ? (
          <div className="overflow-hidden rounded-lg border border-slate-800">
            <table className="min-w-full divide-y divide-slate-800 text-sm">
              <thead className="bg-slate-950/80 text-slate-300">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">Raqam</th>
                  <th className="px-4 py-3 text-left font-medium">Sana (Toshkent)</th>
                  <th className="px-4 py-3 text-left font-medium">F.I.Sh.</th>
                  <th className="px-4 py-3 text-left font-medium">Telefon</th>
                  <th className="px-4 py-3 text-left font-medium">Turi</th>
                  <th className="px-4 py-3 text-left font-medium">Mavzu</th>
                  <th className="px-4 py-3 text-left font-medium">Holat</th>
                  <th className="px-4 py-3 text-left font-medium">Amal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-950/40">
                {requests.map((item) => (
                  <tr key={item.id} className="align-top">
                    <td className="px-4 py-4 font-mono text-slate-200">{item.request_number}</td>
                    <td className="px-4 py-4 text-slate-300">{formatDateTimeTashkent(item.created_at)}</td>
                    <td className="px-4 py-4 font-medium text-slate-100">{item.full_name}</td>
                    <td className="px-4 py-4 text-slate-300">{item.phone}</td>
                    <td className="px-4 py-4 text-slate-300">{item.request_type || "-"}</td>
                    <td className="px-4 py-4 text-slate-300">{item.subject}</td>
                    <td className="px-4 py-4">
                      <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-200">
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => {
                          setAttachmentError("");
                          setSelectedRequest(item);
                        }}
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

      <Dialog
        open={Boolean(selectedRequest)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedRequest(null);
            setAttachmentError("");
          }
        }}
      >
        <DialogContent className="border-slate-800 bg-slate-900 text-slate-100 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-slate-100">Virtual qabulxona tafsilotlari</DialogTitle>
            <DialogDescription className="text-slate-400">
              {selectedRequest
                ? `${selectedRequest.request_number} - ${formatDateTimeTashkent(selectedRequest.created_at)} (Asia/Tashkent)`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {selectedRequest ? (
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Murojaat raqami</p>
                <p className="mt-1 font-mono text-slate-100">{selectedRequest.request_number}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">F.I.Sh.</p>
                <p className="mt-1 text-slate-100">{selectedRequest.full_name}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Telefon</p>
                <p className="mt-1 text-slate-100">{selectedRequest.phone}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Email</p>
                <p className="mt-1 text-slate-100">{selectedRequest.email || "-"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Murojaat turi</p>
                <p className="mt-1 text-slate-100">{selectedRequest.request_type || "-"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Mavzu</p>
                <p className="mt-1 text-slate-100">{selectedRequest.subject}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Holat</p>
                <p className="mt-1 text-slate-100">{selectedRequest.status}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Yuborilgan vaqt (Asia/Tashkent)</p>
                <p className="mt-1 text-slate-100">{formatDateTimeTashkent(selectedRequest.created_at)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Biriktirma</p>
                {selectedRequest.attachment_url ? (
                  <div className="mt-1 space-y-2">
                    <p className="text-slate-200">{selectedAttachmentName || "Fayl"}</p>
                    <button
                      type="button"
                      disabled={attachmentBusy}
                      onClick={() => openAttachment(selectedRequest.attachment_url as string)}
                      className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {attachmentBusy ? "Havola yaratilmoqda..." : "Xavfsiz ochish"}
                    </button>
                    {attachmentError ? <p className="text-xs text-rose-300">{attachmentError}</p> : null}
                  </div>
                ) : (
                  <p className="mt-1 text-slate-100">Biriktirma yo'q</p>
                )}
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Xabar</p>
                <p className="mt-1 whitespace-pre-wrap rounded-md border border-slate-800 bg-slate-950 px-3 py-3 text-slate-200">
                  {selectedRequest.message}
                </p>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
