import { Link, createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getAdminSessionAndProfile, signOutAdmin } from "@/lib/admin-auth";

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

  useEffect(() => {
    async function loadProfile() {
      const result = await getAdminSessionAndProfile();
      if (result.status === "authorized" && result.profile) {
        setProfile({ full_name: result.profile.full_name, role: result.profile.role });
        setLoading(false);
      } else {
        // Covers SSR bypass: redirect unauthenticated/unauthorized users to login
        router.navigate({ to: "/admin/login", replace: true });
      }
    }

    loadProfile();
  }, []);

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
