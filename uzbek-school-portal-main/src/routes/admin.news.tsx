import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getAdminSessionAndProfile } from "@/lib/admin-auth";
import { supabase } from "@/lib/supabase";

type NewsStatus = "draft" | "published" | "archived";

type NewsRow = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  featured_image: string | null;
  external_link: string | null;
  external_link_label: string | null;
  status: NewsStatus;
  published_at: string | null;
  created_at: string;
};

type NewsForm = {
  id: string | null;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featured_image: string;
  external_link: string;
  external_link_label: string;
  status: "draft" | "published";
};

const initialForm: NewsForm = {
  id: null,
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  featured_image: "",
  external_link: "",
  external_link_label: "",
  status: "draft",
};

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export const Route = createFileRoute("/admin/news")({
  beforeLoad: async () => {
    if (typeof window === "undefined") {
      return;
    }

    const result = await getAdminSessionAndProfile();

    if (result.status !== "authorized") {
      throw redirect({ to: "/admin/login" });
    }
  },
  component: AdminNewsPage,
});

function slugifyUzbek(input: string) {
  let normalized = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[ʻʼ’‘`´]/g, "'")
    .replace(/o'/g, "o")
    .replace(/g'/g, "g")
      .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!normalized) {
    normalized = "yangilik";
  }

  return normalized;
}

async function generateUniqueSlug(baseInput: string, excludeId?: string) {
  const base = slugifyUzbek(baseInput);
  const { data, error } = await supabase.from("news").select("id, slug").ilike("slug", `${base}%`);

  if (error) {
    return base;
  }

  const used = new Set((data ?? []).filter((row) => row.id !== excludeId).map((row) => row.slug));
  if (!used.has(base)) {
    return base;
  }

  let i = 2;
  while (used.has(`${base}-${i}`)) {
    i += 1;
  }

  return `${base}-${i}`;
}

function AdminNewsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [newsItems, setNewsItems] = useState<NewsRow[]>([]);
  const [form, setForm] = useState<NewsForm>(initialForm);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [selectedImageName, setSelectedImageName] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadNews = async () => {
    const { data, error: fetchError } = await supabase
      .from("news")
      .select("id, title, slug, excerpt, content, featured_image, external_link, external_link_label, status, published_at, created_at")
      .order("created_at", { ascending: false });

    if (fetchError) {
      setError("Yangiliklarni yuklab bo'lmadi.");
      return;
    }

    setNewsItems((data ?? []) as NewsRow[]);
  };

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

      setCurrentUserId(auth.profile.id);
      await loadNews();
      if (mounted) {
        setLoading(false);
      }
    }

    init();

    return () => {
      mounted = false;
    };
  }, [router]);

  const startEdit = (item: NewsRow) => {
    setForm({
      id: item.id,
      title: item.title,
      slug: item.slug,
      excerpt: item.excerpt ?? "",
      content: item.content,
      featured_image: item.featured_image ?? "",
      external_link: item.external_link ?? "",
      external_link_label: item.external_link_label ?? "",
      status: item.status === "published" ? "published" : "draft",
    });
    setSelectedImageFile(null);
    setSelectedImageName("");
    setError("");
    setSuccess("");
  };

  const resetForm = () => {
    setForm(initialForm);
    setSelectedImageFile(null);
    setSelectedImageName("");
  };

  const onFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setError("");

    if (!file) {
      setSelectedImageFile(null);
      setSelectedImageName("");
      return;
    }

    if (!ALLOWED_IMAGE_TYPES[file.type]) {
      setError("Faqat JPG, PNG, WEBP yoki GIF rasm yuklash mumkin.");
      setSelectedImageFile(null);
      setSelectedImageName("");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setError("Rasm hajmi 5MB dan oshmasligi kerak.");
      setSelectedImageFile(null);
      setSelectedImageName("");
      return;
    }

    setSelectedImageFile(file);
    setSelectedImageName(file.name);
  };

  const uploadImageIfSelected = async () => {
    if (!selectedImageFile) {
      return null;
    }

    setUploadingImage(true);
    const extension = ALLOWED_IMAGE_TYPES[selectedImageFile.type];
    const objectPath = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("news-images")
      .upload(objectPath, selectedImageFile, {
        cacheControl: "3600",
        upsert: false,
        contentType: selectedImageFile.type,
      });

    if (uploadError) {
      console.error("news:image upload failed", uploadError);
      setUploadingImage(false);
      setError("Rasmni yuklab bo'lmadi.");
      return null;
    }

    const { data } = supabase.storage.from("news-images").getPublicUrl(objectPath);
    setUploadingImage(false);
    setSelectedImageFile(null);
    setSelectedImageName("");
    return data.publicUrl;
  };

  const saveNews = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      setError("Sarlavha va matn majburiy.");
      return;
    }

    if (form.external_link.trim() && !/^https?:\/\//i.test(form.external_link.trim())) {
      setError("Qo'shimcha havola http:// yoki https:// bilan boshlanishi kerak.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const generatedSlug = await generateUniqueSlug(form.slug.trim() || form.title.trim(), form.id ?? undefined);
    const uploadedImageUrl = await uploadImageIfSelected();

    if (selectedImageFile && !uploadedImageUrl) {
      setSaving(false);
      return;
    }

    const publishNow = form.status === "published";
    const payload = {
      title: form.title.trim(),
      slug: generatedSlug,
      excerpt: form.excerpt.trim() || null,
      content: form.content.trim(),
        featured_image: uploadedImageUrl ?? (form.featured_image.trim() || null),
      external_link: form.external_link.trim() || null,
      external_link_label: form.external_link_label.trim() || null,
      status: form.status,
      published_at: publishNow ? new Date().toISOString() : null,
      ...(form.id ? {} : { created_by: currentUserId }),
    };

    if (form.id) {
      const { error: updateError } = await supabase.from("news").update(payload).eq("id", form.id);
      if (updateError) {
        console.error("news:update failed", updateError);
        setError("Yangilikni saqlab bo'lmadi.");
        setSaving(false);
        return;
      }
      setSuccess("Yangilik yangilandi.");
    } else {
      const { error: insertError } = await supabase.from("news").insert(payload);
      if (insertError) {
        console.error("news:insert failed", insertError);
        setError("Yangilik yaratib bo'lmadi.");
        setSaving(false);
        return;
      }
      setSuccess("Yangilik yaratildi.");
    }

    setForm((prev) => ({ ...prev, slug: generatedSlug, featured_image: uploadedImageUrl ?? prev.featured_image }));
    await loadNews();
    resetForm();
    setSaving(false);
  };

  const deleteNews = async (item: NewsRow) => {
    const confirmed = window.confirm(`"${item.title}" yangiligini o'chirmoqchimisiz?`);
    if (!confirmed) {
      return;
    }

    setDeletingId(item.id);
    setError("");
    setSuccess("");

    const { error: deleteError } = await supabase.from("news").delete().eq("id", item.id);
    if (deleteError) {
      console.error("news:delete failed", deleteError);
      setError("Yangilikni o'chirib bo'lmadi.");
      setDeletingId(null);
      return;
    }

    setSuccess("Yangilik o'chirildi.");
    await loadNews();
    setDeletingId(null);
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
          <h1 className="mt-2 text-3xl font-semibold">Yangiliklar boshqaruvi</h1>
          <p className="mt-2 text-sm text-slate-400">Yangiliklar yaratish, tahrirlash va o'chirish.</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-5">
            <h2 className="text-lg font-semibold">{form.id ? "Yangilikni tahrirlash" : "Yangi yangilik"}</h2>
            <div className="mt-4 space-y-3">
              <input
                value={form.title}
                onChange={(event) => {
                  const nextTitle = event.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title: nextTitle,
                    slug: prev.id ? prev.slug : slugifyUzbek(nextTitle),
                  }));
                }}
                placeholder="Sarlavha"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              />
              <input
                value={form.slug}
                onChange={(event) => setForm((prev) => ({ ...prev, slug: slugifyUzbek(event.target.value) }))}
                placeholder="slug"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              />
              <textarea
                value={form.excerpt}
                onChange={(event) => setForm((prev) => ({ ...prev, excerpt: event.target.value }))}
                placeholder="Qisqa izoh"
                className="min-h-20 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              />
              <textarea
                value={form.content}
                onChange={(event) => setForm((prev) => ({ ...prev, content: event.target.value }))}
                placeholder="Asosiy matn"
                className="min-h-36 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              />
              <input
                value={form.featured_image}
                onChange={(event) => setForm((prev) => ({ ...prev, featured_image: event.target.value }))}
                placeholder="Rasm URL"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={onFileSelect}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-700 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white"
              />
              {selectedImageName ? <p className="text-xs text-slate-400">Tanlangan rasm: {selectedImageName}</p> : null}
              {uploadingImage ? <p className="text-xs text-slate-400">Rasm yuklanmoqda...</p> : null}
              <input
                value={form.external_link}
                onChange={(event) => setForm((prev) => ({ ...prev, external_link: event.target.value }))}
                placeholder="Qo'shimcha havola (ixtiyoriy)"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              />
              <input
                value={form.external_link_label}
                onChange={(event) => setForm((prev) => ({ ...prev, external_link_label: event.target.value }))}
                placeholder="Havola tugmasi matni (ixtiyoriy)"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              />
              <select
                value={form.status}
                onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as "draft" | "published" }))}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="draft">draft</option>
                <option value="published">published</option>
              </select>

              {error ? <p className="text-sm text-rose-300">{error}</p> : null}
              {success ? <p className="text-sm text-emerald-300">{success}</p> : null}

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={saving || uploadingImage}
                  onClick={saveNews}
                  className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-70"
                >
                  {saving || uploadingImage ? "Saqlanmoqda..." : form.id ? "Yangilash" : "Yaratish"}
                </button>
                {form.id ? (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm"
                  >
                    Bekor qilish
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-5">
            <h2 className="text-lg font-semibold">Mavjud yangiliklar</h2>
            <div className="mt-4 space-y-3">
              {newsItems.length === 0 ? <p className="text-sm text-slate-400">Yangiliklar yo'q.</p> : null}
              {newsItems.map((item) => (
                <div key={item.id} className="rounded-md border border-slate-800 bg-slate-900/70 p-4">
                  <p className="font-medium text-slate-100">{item.title}</p>
                  <p className="mt-1 text-xs text-slate-400">/{item.slug}</p>
                  <p className="mt-2 text-xs text-slate-400">Holat: {item.status}</p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium"
                    >
                      Tahrirlash
                    </button>
                    <button
                      type="button"
                      disabled={deletingId === item.id}
                      onClick={() => deleteNews(item)}
                      className="rounded-md border border-rose-700/60 bg-rose-900/20 px-3 py-1.5 text-xs font-medium text-rose-200 disabled:opacity-70"
                    >
                      {deletingId === item.id ? "O'chirilmoqda..." : "O'chirish"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
