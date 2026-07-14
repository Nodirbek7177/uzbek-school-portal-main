import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getAdminSessionAndProfile } from "@/lib/admin-auth";
import { supabase } from "@/lib/supabase";

type AdminRole = "super_admin" | "admin" | "editor";
type StaffRow = {
  id: string;
  full_name: string;
  email: string | null;
  role: AdminRole;
  is_active: boolean;
  is_suspended: boolean;
  created_at: string;
};

type EditableStaffRow = StaffRow & {
  pendingRole: "admin" | "editor";
  pendingIsActive: boolean;
  pendingIsSuspended: boolean;
};

type CreateForm = {
  full_name: string;
  email: string;
  temporary_password: string;
  role: "admin" | "editor";
};

type AdminUsersListResponse =
  | { ok: true; users: StaffRow[] }
  | { ok: false; error: string; message: string };

type AdminUsersSingleResponse =
  | { ok: true; user: StaffRow }
  | { ok: false; error: string; message: string };

const initialCreateForm: CreateForm = {
  full_name: "",
  email: "",
  temporary_password: "",
  role: "admin",
};

export const Route = createFileRoute("/admin/users")({
  beforeLoad: async () => {
    if (typeof window === "undefined") {
      return;
    }

    const result = await getAdminSessionAndProfile();
    if (result.status !== "authorized") {
      throw redirect({ to: "/admin/login" });
    }
  },
  component: SuperAdminUsersPage,
});

function formatDateTashkent(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("uz-UZ", {
    timeZone: "Asia/Tashkent",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

async function invokeAdminUsers(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("admin-users", { body });
  return { data, error };
}

function isProtectedUser(row: EditableStaffRow, currentUserId: string | null) {
  return row.role === "super_admin" || row.id === currentUserId;
}

function SuperAdminUsersPage() {
  const router = useRouter();
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingError, setLoadingError] = useState("");
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [users, setUsers] = useState<EditableStaffRow[]>([]);
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [savingStatusId, setSavingStatusId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateForm>(initialCreateForm);

  useEffect(() => {
    let isMounted = true;

    async function loadPage() {
      const sessionResult = await getAdminSessionAndProfile();

      if (!isMounted) {
        return;
      }

      if (sessionResult.status !== "authorized") {
        router.navigate({ to: "/admin/login", replace: true });
        return;
      }

      if (sessionResult.profile.role !== "super_admin") {
        router.navigate({ to: "/admin", replace: true });
        return;
      }

      setCurrentUserId(sessionResult.profile.id);
      setCheckingAccess(false);
      setLoadingUsers(true);
      setLoadingError("");

      const { data, error } = await invokeAdminUsers({ action: "list" });

      if (!isMounted) {
        return;
      }

      if (error || !data || typeof data !== "object" || (data as AdminUsersListResponse).ok !== true) {
        const message =
          (data && typeof data === "object" && "message" in data && typeof (data as any).message === "string"
            ? (data as any).message
            : null) ?? "Foydalanuvchilar ro'yxatini yuklab bo'lmadi.";
        setLoadingError(message);
        setLoadingUsers(false);
        return;
      }

      const result = data as { ok: true; users: StaffRow[] };
      setUsers(
        (result.users ?? []).map((user) => ({
          ...user,
          pendingRole: user.role === "admin" ? "admin" : "editor",
          pendingIsActive: user.is_active,
          pendingIsSuspended: user.is_suspended,
        })),
      );
      setLoadingUsers(false);
    }

    loadPage();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const loadUsers = async () => {
    setLoadingUsers(true);
    setLoadingError("");

    const { data, error } = await invokeAdminUsers({ action: "list" });

    if (error || !data || typeof data !== "object" || (data as AdminUsersListResponse).ok !== true) {
      const message =
        (data && typeof data === "object" && "message" in data && typeof (data as any).message === "string"
          ? (data as any).message
          : null) ?? "Foydalanuvchilar ro'yxatini yuklab bo'lmadi.";
      setLoadingError(message);
      setLoadingUsers(false);
      return false;
    }

    const result = data as { ok: true; users: StaffRow[] };
    setUsers(
      (result.users ?? []).map((user) => ({
        ...user,
        pendingRole: user.role === "admin" ? "admin" : "editor",
        pendingIsActive: user.is_active,
        pendingIsSuspended: user.is_suspended,
      })),
    );
    setLoadingUsers(false);
    return true;
  };

  const showMessage = (kind: "success" | "error", message: string) => {
    setFeedback({ kind, message });
  };

  const createUser = async () => {
    const fullName = createForm.full_name.trim();
    const email = createForm.email.trim().toLowerCase();
    const temporaryPassword = createForm.temporary_password;

    if (!window.confirm("Yangi foydalanuvchi yaratilsinmi?")) {
      return;
    }

    if (creating) {
      return;
    }

    if (fullName.length < 2) {
      showMessage("error", "F.I.Sh. noto'g'ri.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showMessage("error", "Email noto'g'ri.");
      return;
    }

    if (temporaryPassword.length < 8) {
      showMessage("error", "Vaqtinchalik parol kamida 8 belgidan iborat bo'lishi kerak.");
      return;
    }

    setCreating(true);
    setFeedback(null);

    const { data, error } = await invokeAdminUsers({
      action: "create",
      full_name: fullName,
      email,
      temporary_password: temporaryPassword,
      role: createForm.role,
    });

    if (error || !data || typeof data !== "object" || (data as AdminUsersSingleResponse).ok !== true) {
      const message =
        (data && typeof data === "object" && "message" in data && typeof (data as any).message === "string"
          ? (data as any).message
          : null) ?? "Foydalanuvchi yaratilmadi.";
      showMessage("error", message);
      setCreating(false);
      return;
    }

    setCreateForm(initialCreateForm);
    setCreateOpen(false);
    showMessage("success", "Yangi foydalanuvchi yaratildi.");
    setCreating(false);
    await loadUsers();
  };

  const updateRole = async (user: EditableStaffRow) => {
    if (isProtectedUser(user, currentUserId)) {
      return;
    }

    if (!window.confirm(`${user.full_name} uchun rolni saqlaysizmi?`)) {
      return;
    }

    setSavingRoleId(user.id);
    setFeedback(null);

    const { data, error } = await invokeAdminUsers({
      action: "update_role",
      user_id: user.id,
      role: user.pendingRole,
    });

    if (error || !data || typeof data !== "object" || (data as AdminUsersSingleResponse).ok !== true) {
      const message =
        (data && typeof data === "object" && "message" in data && typeof (data as any).message === "string"
          ? (data as any).message
          : null) ?? "Rol saqlanmadi.";
      showMessage("error", message);
      setSavingRoleId(null);
      return;
    }

    showMessage("success", "Rol yangilandi.");
    setSavingRoleId(null);
    await loadUsers();
  };

  const updateStatus = async (user: EditableStaffRow) => {
    if (isProtectedUser(user, currentUserId)) {
      return;
    }

    if (!window.confirm(`${user.full_name} uchun holatni saqlaysizmi?`)) {
      return;
    }

    setSavingStatusId(user.id);
    setFeedback(null);

    const { data, error } = await invokeAdminUsers({
      action: "update_status",
      user_id: user.id,
      is_active: user.pendingIsActive,
      is_suspended: user.pendingIsSuspended,
    });

    if (error || !data || typeof data !== "object" || (data as AdminUsersSingleResponse).ok !== true) {
      const message =
        (data && typeof data === "object" && "message" in data && typeof (data as any).message === "string"
          ? (data as any).message
          : null) ?? "Holat saqlanmadi.";
      showMessage("error", message);
      setSavingStatusId(null);
      return;
    }

    showMessage("success", "Holat yangilandi.");
    setSavingStatusId(null);
    await loadUsers();
  };

  const protectedCount = useMemo(() => users.filter((user) => user.role === "super_admin").length, [users]);

  if (checkingAccess || loadingUsers) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-white">
        <div className="text-center">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-blue-500" />
          <p className="text-sm text-slate-400">Yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  if (loadingError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12 text-white">
        <div className="max-w-md rounded-xl border border-slate-800 bg-slate-900/90 p-8 text-center shadow-2xl">
          <h1 className="text-xl font-semibold">Xatolik</h1>
          <p className="mt-3 text-sm text-slate-400">{loadingError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-7xl rounded-xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Super Admin</p>
            <h1 className="mt-2 text-3xl font-semibold">Foydalanuvchilar boshqaruvi</h1>
            <p className="mt-2 text-sm text-slate-400">
              Xodimlar ro'yxati, rollar va holatlarni boshqaring. Maxsus huquqlar faqat server orqali tekshiriladi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            Yangi foydalanuvchi
          </button>
        </div>

        {feedback ? (
          <div
            className={`mt-6 rounded-md px-4 py-3 text-sm ${
              feedback.kind === "success"
                ? "border border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                : "border border-rose-500/40 bg-rose-500/10 text-rose-300"
            }`}
          >
            {feedback.message}
          </div>
        ) : null}

        <div className="mt-8 overflow-hidden rounded-lg border border-slate-800">
          <table className="min-w-full divide-y divide-slate-800 text-sm">
            <thead className="bg-slate-950/80 text-slate-300">
              <tr>
                <th className="px-4 py-3 text-left font-medium">F.I.Sh.</th>
                <th className="px-4 py-3 text-left font-medium">Email</th>
                <th className="px-4 py-3 text-left font-medium">Rol</th>
                <th className="px-4 py-3 text-left font-medium">Faol</th>
                <th className="px-4 py-3 text-left font-medium">SUSP</th>
                <th className="px-4 py-3 text-left font-medium">Sana (Asia/Tashkent)</th>
                <th className="px-4 py-3 text-left font-medium">Holat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 bg-slate-950/40">
              {users.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-slate-400" colSpan={7}>
                    Hozircha foydalanuvchilar topilmadi.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const protectedUser = isProtectedUser(user, currentUserId);
                  const statusLabel = !user.is_active ? "Faol emas" : user.is_suspended ? "SUSP" : "Faol";

                  return (
                    <tr key={user.id} className="align-top">
                      <td className="px-4 py-4 font-medium text-slate-100">{user.full_name}</td>
                      <td className="px-4 py-4 text-slate-300">{user.email ?? "-"}</td>
                      <td className="px-4 py-4">
                        {protectedUser ? (
                          <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-200">
                            super_admin
                          </span>
                        ) : (
                          <div className="flex flex-col gap-3">
                            <select
                              value={user.pendingRole}
                              onChange={(event) =>
                                setUsers((current) =>
                                  current.map((item) =>
                                    item.id === user.id
                                      ? { ...item, pendingRole: event.target.value as "admin" | "editor" }
                                      : item,
                                  ),
                                )
                              }
                              className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
                            >
                              <option value="admin">admin</option>
                              <option value="editor">editor</option>
                            </select>
                            <button
                              type="button"
                              disabled={savingRoleId === user.id}
                              onClick={() => updateRole(user)}
                              className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {savingRoleId === user.id ? "Saqlanmoqda..." : "Rolni saqlash"}
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        {protectedUser ? (
                          <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-200">
                            Himoyalangan
                          </span>
                        ) : (
                          <label className="inline-flex items-center gap-2 text-slate-200">
                            <input
                              type="checkbox"
                              checked={user.pendingIsActive}
                              onChange={(event) =>
                                setUsers((current) =>
                                  current.map((item) =>
                                    item.id === user.id ? { ...item, pendingIsActive: event.target.checked } : item,
                                  ),
                                )
                              }
                            />
                            {user.pendingIsActive ? "Ha" : "Yo'q"}
                          </label>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        {protectedUser ? (
                          <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-200">
                            Himoyalangan
                          </span>
                        ) : (
                          <div className="flex flex-col gap-3">
                            <label className="inline-flex items-center gap-2 text-slate-200">
                              <input
                                type="checkbox"
                                checked={user.pendingIsSuspended}
                                onChange={(event) =>
                                  setUsers((current) =>
                                    current.map((item) =>
                                      item.id === user.id ? { ...item, pendingIsSuspended: event.target.checked } : item,
                                    ),
                                  )
                                }
                              />
                              {user.pendingIsSuspended ? "Ha" : "Yo'q"}
                            </label>
                            <button
                              type="button"
                              disabled={savingStatusId === user.id}
                              onClick={() => updateStatus(user)}
                              className="rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-100 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {savingStatusId === user.id ? "Saqlanmoqda..." : "Holatni saqlash"}
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 text-slate-300">{formatDateTashkent(user.created_at)}</td>
                      <td className="px-4 py-4 text-slate-300">{statusLabel}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          {protectedCount > 0 ? `Himoyalangan super admin yozuvlari: ${protectedCount}` : "Super admin yozuvlari yo'q."}
        </p>
      </div>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          if (!creating) {
            setCreateOpen(open);
          }
          if (!open) {
            setCreateForm(initialCreateForm);
          }
        }}
      >
        <DialogContent className="border-slate-800 bg-slate-900 text-slate-100 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-slate-100">Yangi foydalanuvchi</DialogTitle>
            <DialogDescription className="text-slate-400">
              Yangi xodim hisobini yarating. Vaqtinchalik parol ko'rsatilmaydi.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-200">F.I.Sh.</label>
              <input
                value={createForm.full_name}
                onChange={(event) => setCreateForm((current) => ({ ...current, full_name: event.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-200">Email</label>
              <input
                type="email"
                value={createForm.email}
                onChange={(event) => setCreateForm((current) => ({ ...current, email: event.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-200">Vaqtinchalik parol</label>
              <input
                type="password"
                value={createForm.temporary_password}
                onChange={(event) => setCreateForm((current) => ({ ...current, temporary_password: event.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-200">Rol</label>
              <select
                value={createForm.role}
                onChange={(event) => setCreateForm((current) => ({ ...current, role: event.target.value as "admin" | "editor" }))}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none"
              >
                <option value="admin">admin</option>
                <option value="editor">editor</option>
              </select>
            </div>
            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={createUser}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {creating ? "Yaratilmoqda..." : "Yaratish"}
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
