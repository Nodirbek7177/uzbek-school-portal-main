import { Link, createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useState, type ChangeEvent } from "react";
import { getAdminSessionAndProfile, signOutAdmin } from "@/lib/admin-auth";
import { supabase } from "@/lib/supabase";

type StudentPageItem = {
  id: string;
  title: string;
  text: string;
  icon_name: string;
  file_url: string | null;
  file_name: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type ParentPageItem = StudentPageItem;

function normalizeParentTitle(value: string | null | undefined) {
  return (value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc`]/g, "'");
}

const DEFAULT_STUDENT_CARDS = [
  { key: "dars-jadvali", title: "Dars jadvali", text: "Barcha sinflar uchun haftalik dars jadvali.", icon_name: "CalendarClock" },
  { key: "fan-togaraklari", title: "Fan to‘garaklari", text: "Matematika, IT, tillar va boshqa to‘garaklar.", icon_name: "Users" },
  { key: "imtihonlar", title: "Imtihonlar", text: "Yakuniy nazorat ishlari va DTM imtihonlari.", icon_name: "FileText" },
  { key: "olimpiadalar", title: "Olimpiadalar", text: "Fan olimpiadalari va tanlovlar to‘g‘risida ma’lumot.", icon_name: "Trophy" },
  { key: "kutubxona", title: "Kutubxona", text: "Elektron va bosma kitoblar katalogi.", icon_name: "BookOpen" },
  { key: "foydali-resurslar", title: "Foydali resurslar", text: "Onlayn ta’lim platformalari va materiallar.", icon_name: "Sparkles" },
  { key: "maktab-qoidalari", title: "Maktab qoidalari", text: "Ichki tartib qoidalari va o‘quvchi majburiyatlari.", icon_name: "ShieldCheck" },
  { key: "psixolog-maslahati", title: "Psixolog maslahati", text: "Maktab psixologi bilan bepul uchrashuvlar.", icon_name: "HeartHandshake" },
] as const;

const DEFAULT_PARENT_CARDS = [
  { key: "ota-onalar-qollanma", title: "Ota-onalar uchun qo‘llanma", text: "Ta’lim jarayonida ota-ona sifatida siz bilishingiz kerak bo‘lgan ma’lumotlar.", icon_name: "UserCheck" },
  { key: "qabul-tartibi", title: "Qabul tartibi", text: "1-sinfga qabul jarayoni va bosqichlari haqida to‘liq ma’lumot.", icon_name: "ClipboardList" },
  { key: "kerakli-hujjatlar", title: "Kerakli hujjatlar", text: "Qabul uchun taqdim etilishi zarur bo‘lgan hujjatlar ro‘yxati.", icon_name: "FileText" },
  { key: "ota-onalar-yigilisi", title: "Ota-onalar yig‘ilishi", text: "Yig‘ilishlar jadvali va kun tartibi.", icon_name: "Users" },
  { key: "maktab-formasi", title: "Maktab formasi", text: "Rasmiy maktab formasi talablari va tavsiyalar.", icon_name: "Shirt" },
  { key: "bolalar-xavfsizligi", title: "Bolalar xavfsizligi", text: "Bola xavfsizligi bo‘yicha maslahatlar va qoidalar.", icon_name: "ShieldCheck" },
] as const;

export const Route = createFileRoute("/admin/")({
  beforeLoad: async () => {
    // During SSR, localStorage is unavailable so getSession() always returns null.
    // Skipping the check server-side prevents incorrectly redirecting authenticated users
    // on every hard refresh. Client-side useEffect below handles the redirect instead.
    if (typeof window === "undefined") {
      return;
    }

    const result = await getAdminSessionAndProfile();

    if (result.status !== "authorized") {
      throw redirect({ to: "/admin/login" });
    }
  },
  component: AdminDashboardPage,
});

function AdminDashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<{ full_name: string; role: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [studentsItems, setStudentsItems] = useState<StudentPageItem[]>([]);
  const [parentsItems, setParentsItems] = useState<ParentPageItem[]>([]);
  const [savingStudents, setSavingStudents] = useState(false);
  const [uploadingStudentFile, setUploadingStudentFile] = useState(false);
  const [, setUploadingParentFile] = useState(false);
  const [studentError, setStudentError] = useState("");
  const [studentSuccess, setStudentSuccess] = useState("");
  const [parentError, setParentError] = useState("");
  const [parentSuccess, setParentSuccess] = useState("");

  async function loadStudentsItems() {
    const { data, error } = await supabase
      .from("students_page_content")
      .select("id, title, text, icon_name, file_url, file_name, sort_order, created_at, updated_at")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      setStudentError(error.message || "Students ma’lumotlarini yuklab bo‘lmadi.");
      setStudentsItems([]);
      return;
    }

    const rows = (data ?? []) as StudentPageItem[];
    const byKey = new Map(rows.map((row) => [row.title?.trim().toLowerCase(), row]));
    const merged = DEFAULT_STUDENT_CARDS.map((card, index) => {
      const match = byKey.get(card.title.trim().toLowerCase());
      return {
        id: match?.id ?? `default-${index}`,
        title: card.title,
        text: card.text,
        icon_name: card.icon_name,
        file_url: match?.file_url ?? null,
        file_name: match?.file_name ?? null,
        sort_order: index,
        created_at: match?.created_at ?? new Date().toISOString(),
        updated_at: match?.updated_at ?? new Date().toISOString(),
      } as StudentPageItem;
    });

    setStudentsItems(merged);
  }

  async function loadParentsItems() {
    const { data, error } = await supabase
      .from("parents_page_content")
      .select("id, title, text, icon_name, file_url, file_name, sort_order, created_at, updated_at")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) {
      setParentError(error.message || "Parents ma’lumotlarini yuklab bo‘lmadi.");
      setParentsItems([]);
      return;
    }

    let rows = (data ?? []) as ParentPageItem[];
    let byKey = new Map(rows.map((row) => [normalizeParentTitle(row.title), row]));

    const merged = DEFAULT_PARENT_CARDS
      .map((card) => byKey.get(normalizeParentTitle(card.title)))
      .filter((row): row is ParentPageItem => Boolean(row));

    setParentsItems(merged);
  }

  useEffect(() => {
    async function loadProfile() {
      const result = await getAdminSessionAndProfile();
      if (result.status === "authorized" && result.profile) {
        setProfile({ full_name: result.profile.full_name, role: result.profile.role });
        await loadStudentsItems();
        await loadParentsItems();
        setLoading(false);
      } else {
        // Covers SSR bypass: redirect unauthenticated/unauthorized users to login
        router.navigate({ to: "/admin/login", replace: true });
      }
    }

    loadProfile();
  }, []);

  const handleUploadStudentFile = async (event: ChangeEvent<HTMLInputElement>, card: StudentPageItem) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const allowedTypes = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    if (!allowedTypes.includes(file.type)) {
      setStudentError("Faqat PDF, DOC yoki DOCX fayllarini yuklash mumkin.");
      return;
    }

    setUploadingStudentFile(true);
    setStudentError("");
    setStudentSuccess("");

    const extension = file.name.includes(".") ? file.name.split(".").pop() : "bin";
    const objectPath = `students/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension ?? "bin"}`;
    const { error: uploadError } = await supabase.storage.from("documents").upload(objectPath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || "application/octet-stream",
    });

    if (uploadError) {
      setStudentError(uploadError.message || "Fayl yuklanmadi.");
      setUploadingStudentFile(false);
      return;
    }

    const { data } = supabase.storage.from("documents").getPublicUrl(objectPath);
    const { error: dbError } = await supabase
      .from("students_page_content")
      .update({ file_url: data.publicUrl, file_name: file.name })
      .eq("title", card.title)
      .select("id")
      .single();

    if (dbError) {
      setStudentError(dbError.message || "Yozuvni yangilab bo‘lmadi.");
      setUploadingStudentFile(false);
      return;
    }

    setUploadingStudentFile(false);
    setStudentSuccess(`Fayl yuklandi: ${file.name}`);
    await loadStudentsItems();
  };

  const handleRemoveStudentFile = async (card: StudentPageItem) => {
    if (!card.file_url) {
      return;
    }

    const path = card.file_url.split("/storage/v1/object/public/documents/")[1];
    if (path) {
      const { error: removeError } = await supabase.storage.from("documents").remove([decodeURIComponent(path)]);
      if (removeError) {
        setStudentError(removeError.message || "Faylni o‘chirib bo‘lmadi.");
        return;
      }
    }

    const { error: dbError } = await supabase
      .from("students_page_content")
      .update({ file_url: null, file_name: null })
      .eq("title", card.title)
      .select("id")
      .single();

    if (dbError) {
      setStudentError(dbError.message || "Yozuvni yangilab bo‘lmadi.");
      return;
    }

    setStudentSuccess("Fayl o‘chirildi.");
    await loadStudentsItems();
  };

  const handleUploadParentFile = async (event: ChangeEvent<HTMLInputElement>, card: ParentPageItem) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const allowedTypes = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
    if (!allowedTypes.includes(file.type)) {
      setParentError("Faqat PDF, DOC yoki DOCX fayllarini yuklash mumkin.");
      return;
    }

    setUploadingParentFile(true);
    setParentError("");
    setParentSuccess("");

    const extension = file.name.includes(".") ? file.name.split(".").pop() : "bin";
    const objectPath = `parents/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension ?? "bin"}`;
    const { error: uploadError } = await supabase.storage.from("documents").upload(objectPath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || "application/octet-stream",
    });

    if (uploadError) {
      setParentError(uploadError.message || "Fayl yuklanmadi.");
      setUploadingParentFile(false);
      return;
    }

    const { data } = supabase.storage.from("documents").getPublicUrl(objectPath);
    const { error: dbError } = await supabase
      .from("parents_page_content")
      .update({ file_url: data.publicUrl, file_name: file.name })
      .eq("id", card.id)
      .select("id")
      .single();

    if (dbError) {
      setParentError(dbError.message || "Yozuvni yangilab bo‘lmadi.");
      setUploadingParentFile(false);
      return;
    }

    setUploadingParentFile(false);
    setParentSuccess(`Fayl yuklandi: ${file.name}`);
    await loadParentsItems();
  };

  const handleRemoveParentFile = async (card: ParentPageItem) => {
    if (!card.file_url) {
      return;
    }

    const path = card.file_url.split("/storage/v1/object/public/documents/")[1];
    if (path) {
      const { error: removeError } = await supabase.storage.from("documents").remove([decodeURIComponent(path)]);
      if (removeError) {
        setParentError(removeError.message || "Faylni o‘chirib bo‘lmadi.");
        return;
      }
    }

    const { error: dbError } = await supabase
      .from("parents_page_content")
      .update({ file_url: null, file_name: null })
      .eq("id", card.id)
      .select("id")
      .single();

    if (dbError) {
      setParentError(dbError.message || "Yozuvni yangilab bo‘lmadi.");
      return;
    }

    setParentSuccess("Fayl o‘chirildi.");
    await loadParentsItems();
  };

  const handleLogout = async () => {
    await signOutAdmin();
    router.navigate({ to: "/admin/login", replace: true });
  };

  if (loading || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-blue-500" />
          <p className="text-sm text-slate-400">Tekshirilmoqda...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-5xl rounded-xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Admin</p>
            <h1 className="mt-2 text-3xl font-semibold">Boshqaruv paneli</h1>
            <p className="mt-2 text-sm text-slate-400">Kirish qilgan foydalanuvchi: {profile.full_name}</p>
            <div className="mt-4">
              <Link
                to="/admin/news"
                className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
              >
                Yangiliklar boshqaruvi
              </Link>
            </div>
            <div className="mt-4">
              <Link
                to="/admin/announcements"
                className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
              >
                E'lonlar boshqaruvi
              </Link>
            </div>
            <div className="mt-4">
              <Link
                to="/admin/documents"
                className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
              >
                Hujjatlar
              </Link>
            </div>
            <div className="mt-4">
              <Link
                to="/admin/gallery"
                className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
              >
                Galereya boshqaruvi
              </Link>
            </div>
            <div className="mt-4">
              <Link
                to="/admin/teachers"
                className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
              >
                O‘qituvchilar
              </Link>
            </div>
            <div className="mt-4">
              <Link
                to="/admin/leadership"
                className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
              >
                Rahbariyat boshqaruvi
              </Link>
            </div>
            <div className="mt-4">
              <Link
                to="/admin/about"
                className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
              >
                Maktab haqida boshqaruvi
              </Link>
            </div>
            <div className="mt-4">
              <Link
                to="/admin/messages"
                className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
              >
                Murojaatlar
              </Link>
            </div>
            <div className="mt-4">
              <Link
                to="/admin/reception"
                className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
              >
                Virtual qabulxona
              </Link>
            </div>
            <div className="mt-4">
              <Link
                to="/admin/settings"
                className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
              >
                Tashkilot sozlamalari
              </Link>
            </div>
            <div className="mt-6 rounded-lg border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">O‘quvchilar uchun sahifasi</h2>
                  <p className="mt-2 text-sm text-slate-400">Har bir mavjud blok uchun faqat fayl yuklash, ko‘rish va o‘chirish mumkin.</p>
                </div>
              </div>

              {studentError ? <p className="mt-4 text-sm text-red-400">{studentError}</p> : null}
              {studentSuccess ? <p className="mt-4 text-sm text-emerald-400">{studentSuccess}</p> : null}

              <div className="mt-4 overflow-hidden rounded-lg border border-slate-800">
                {studentsItems.length === 0 ? (
                  <div className="p-4 text-sm text-slate-400">Hozircha yozuvlar yo‘q.</div>
                ) : (
                  <table className="min-w-full divide-y divide-slate-800 text-sm">
                    <thead className="bg-slate-950/80 text-slate-300">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium">Sarlavha</th>
                        <th className="px-4 py-3 text-left font-medium">Fayl</th>
                        <th className="px-4 py-3 text-left font-medium">Amal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-slate-950/40">
                      {studentsItems.map((item) => (
                        <tr key={item.id} className="align-top">
                          <td className="px-4 py-4 font-medium text-slate-100">{item.title}</td>
                          <td className="px-4 py-4">
                            {item.file_name ? (
                              <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-200">{item.file_name}</span>
                            ) : (
                              <span className="text-slate-500">-</span>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-2">
                              <label className="cursor-pointer rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700">
                                <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(event) => void handleUploadStudentFile(event, item)} />
                                {item.file_name ? "Almashtirish" : "Yuklash"}
                              </label>
                              <button
                                type="button"
                                onClick={() => item.file_url && window.open(item.file_url, "_blank", "noopener,noreferrer")}
                                disabled={!item.file_url}
                                className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                Ko‘rish
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleRemoveStudentFile(item)}
                                disabled={!item.file_url}
                                className="rounded-md border border-red-700 bg-red-950/60 px-3 py-2 text-sm font-medium text-red-300 transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                O‘chirish
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
            <div className="mt-6 rounded-lg border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Ota-onalar uchun sahifasi</h2>
                  <p className="mt-2 text-sm text-slate-400">Har bir mavjud blok uchun faqat fayl yuklash, ko‘rish va o‘chirish mumkin.</p>
                </div>
              </div>

              {parentError ? <p className="mt-4 text-sm text-red-400">{parentError}</p> : null}
              {parentSuccess ? <p className="mt-4 text-sm text-emerald-400">{parentSuccess}</p> : null}

              <div className="mt-4 overflow-hidden rounded-lg border border-slate-800">
                {parentsItems.length === 0 ? (
                  <div className="p-4 text-sm text-slate-400">Hozircha yozuvlar yo‘q.</div>
                ) : (
                  <table className="min-w-full divide-y divide-slate-800 text-sm">
                    <thead className="bg-slate-950/80 text-slate-300">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium">Sarlavha</th>
                        <th className="px-4 py-3 text-left font-medium">Fayl</th>
                        <th className="px-4 py-3 text-left font-medium">Amal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-slate-950/40">
                      {parentsItems.map((item) => (
                        <tr key={item.id} className="align-top">
                          <td className="px-4 py-4 font-medium text-slate-100">{item.title}</td>
                          <td className="px-4 py-4">
                            {item.file_name ? (
                              <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs text-slate-200">{item.file_name}</span>
                            ) : (
                              <span className="text-slate-500">-</span>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-2">
                              <label className="cursor-pointer rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700">
                                <input type="file" accept=".pdf,.doc,.docx" className="hidden" onChange={(event) => void handleUploadParentFile(event, item)} />
                                {item.file_name ? "Almashtirish" : "Yuklash"}
                              </label>
                              <button
                                type="button"
                                onClick={() => item.file_url && window.open(item.file_url, "_blank", "noopener,noreferrer")}
                                disabled={!item.file_url}
                                className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                Ko‘rish
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleRemoveParentFile(item)}
                                disabled={!item.file_url}
                                className="rounded-md border border-red-700 bg-red-950/60 px-3 py-2 text-sm font-medium text-red-300 transition hover:bg-red-900 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                O‘chirish
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {profile.role === "super_admin" ? (
              <div className="mt-4">
                <Link
                  to="/admin/users"
                  className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
                >
                  Super Admin foydalanuvchilar
                </Link>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
          >
            Chiqish
          </button>
        </div>

        <div className="mt-8 rounded-lg border border-slate-800 bg-slate-950/70 p-6">
          <p className="text-sm text-slate-400">Rol</p>
          <p className="mt-2 text-lg font-semibold">{profile.role}</p>
          <p className="mt-4 text-sm text-slate-500">Admin paneli yanada kengaytirilishi mumkin. Bu bosqichda faqat himoyalangan shell ko'rsatilmoqda.</p>
        </div>
      </div>

    </div>
  );
}
