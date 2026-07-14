import { createFileRoute, redirect, useRouter } from "@tanstack/react-router";
import { type ChangeEvent, useEffect, useMemo, useState } from "react";
import { getAdminSessionAndProfile } from "@/lib/admin-auth";
import { supabase } from "@/lib/supabase";

type AlbumRow = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  cover_image: string | null;
  event_date: string | null;
  created_at: string;
};

type ImageRow = {
  id: string;
  album_id: string;
  image_url: string;
  caption: string | null;
  sort_order: number;
  created_at: string;
};

type AlbumForm = {
  title: string;
  description: string;
  event_date: string;
};

type ImageForm = {
  id: string | null;
  album_id: string;
  caption: string;
  sort_order: string;
};

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const initialAlbumForm: AlbumForm = {
  title: "",
  description: "",
  event_date: "",
};

const initialImageForm: ImageForm = {
  id: null,
  album_id: "",
  caption: "",
  sort_order: "0",
};

export const Route = createFileRoute("/admin/gallery")({
  beforeLoad: async () => {
    if (typeof window === "undefined") {
      return;
    }

    const result = await getAdminSessionAndProfile();

    if (result.status !== "authorized") {
      throw redirect({ to: "/admin/login" });
    }
  },
  component: AdminGalleryPage,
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
    normalized = "albom";
  }

  return normalized;
}

async function generateUniqueAlbumSlug(baseInput: string) {
  const base = slugifyUzbek(baseInput);
  const { data, error } = await supabase.from("gallery_albums").select("slug").ilike("slug", `${base}%`);

  if (error) {
    return base;
  }

  const used = new Set((data ?? []).map((row) => row.slug));
  if (!used.has(base)) {
    return base;
  }

  let i = 2;
  while (used.has(`${base}-${i}`)) {
    i += 1;
  }

  return `${base}-${i}`;
}

function extractGalleryObjectPath(imageUrl: string) {
  try {
    const parsed = new URL(imageUrl);
    const marker = "/storage/v1/object/public/gallery-images/";
    const index = parsed.pathname.indexOf(marker);
    if (index === -1) {
      return null;
    }

    const rawPath = parsed.pathname.slice(index + marker.length);
    if (!rawPath) {
      return null;
    }

    return decodeURIComponent(rawPath);
  } catch {
    return null;
  }
}

function formatDateDDMMYYYY(value: string | null) {
  if (!value) {
    return "-";
  }

  const [datePart] = value.split("T");
  const [year = "", month = "", day = ""] = datePart.split("-");
  if (!year || !month || !day) {
    return value;
  }

  return `${day}.${month}.${year}`;
}

function AdminGalleryPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [savingAlbum, setSavingAlbum] = useState(false);
  const [savingImage, setSavingImage] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [albums, setAlbums] = useState<AlbumRow[]>([]);
  const [images, setImages] = useState<ImageRow[]>([]);
  const [albumForm, setAlbumForm] = useState<AlbumForm>(initialAlbumForm);
  const [imageForm, setImageForm] = useState<ImageForm>(initialImageForm);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileName, setSelectedFileName] = useState("");
  const [editingImage, setEditingImage] = useState<ImageRow | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const albumTitleById = useMemo(() => new Map(albums.map((album) => [album.id, album.title])), [albums]);

  const loadAll = async () => {
    const [albumsResult, imagesResult] = await Promise.all([
      supabase
        .from("gallery_albums")
        .select("id, title, slug, description, cover_image, event_date, created_at")
        .order("event_date", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("gallery_images")
        .select("id, album_id, image_url, caption, sort_order, created_at")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false }),
    ]);

    if (albumsResult.error || imagesResult.error) {
      setError("Galereya ma'lumotlarini yuklab bo'lmadi.");
      return;
    }

    setAlbums((albumsResult.data ?? []) as AlbumRow[]);
    setImages((imagesResult.data ?? []) as ImageRow[]);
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

      await loadAll();
      if (mounted) {
        setLoading(false);
      }
    }

    init();

    return () => {
      mounted = false;
    };
  }, [router]);

  useEffect(() => {
    if (!imageForm.album_id && albums.length > 0) {
      setImageForm((prev) => ({ ...prev, album_id: albums[0].id }));
    }
  }, [albums, imageForm.album_id]);

  const resetAlbumForm = () => {
    setAlbumForm(initialAlbumForm);
  };

  const resetImageForm = () => {
    setImageForm((prev) => ({ ...initialImageForm, album_id: albums[0]?.id ?? "" }));
    setEditingImage(null);
    setSelectedFile(null);
    setSelectedFileName("");
  };

  const onFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setError("");

    if (!file) {
      setSelectedFile(null);
      setSelectedFileName("");
      return;
    }

    if (!ALLOWED_IMAGE_TYPES[file.type]) {
      setError("Faqat JPG, PNG, WEBP yoki GIF rasm yuklash mumkin.");
      setSelectedFile(null);
      setSelectedFileName("");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setError("Rasm hajmi 5MB dan oshmasligi kerak.");
      setSelectedFile(null);
      setSelectedFileName("");
      return;
    }

    setSelectedFile(file);
    setSelectedFileName(file.name);
  };

  const createAlbum = async () => {
    if (!albumForm.title.trim()) {
      setError("Albom nomi majburiy.");
      return;
    }

    setSavingAlbum(true);
    setError("");
    setSuccess("");

    const slug = await generateUniqueAlbumSlug(albumForm.title.trim());
    const payload = {
      title: albumForm.title.trim(),
      slug,
      description: albumForm.description.trim() || null,
      event_date: albumForm.event_date || null,
    };

    const { error: insertError } = await supabase.from("gallery_albums").insert(payload).select("id").maybeSingle();

    if (insertError) {
      console.error("gallery:album insert failed", insertError);
      setError("Albom yaratib bo'lmadi.");
      setSavingAlbum(false);
      return;
    }

    setSuccess("Albom yaratildi.");
    resetAlbumForm();
    await loadAll();
    setSavingAlbum(false);
  };

  const uploadImageIfSelected = async () => {
    if (!selectedFile) {
      return { path: null as string | null, url: null as string | null, error: null as string | null };
    }

    const extension = ALLOWED_IMAGE_TYPES[selectedFile.type];
    if (!extension) {
      return { path: null, url: null, error: "Rasm turi noto'g'ri." };
    }

    const objectPath = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage
      .from("gallery-images")
      .upload(objectPath, selectedFile, {
        cacheControl: "3600",
        upsert: false,
        contentType: selectedFile.type,
      });

    if (uploadError) {
      console.error("gallery:image upload failed", uploadError);
      return { path: null, url: null, error: "Rasmni yuklab bo'lmadi." };
    }

    const { data } = supabase.storage.from("gallery-images").getPublicUrl(objectPath);
    return { path: objectPath, url: data.publicUrl, error: null };
  };

  const startEditImage = (item: ImageRow) => {
    setEditingImage(item);
    setImageForm({
      id: item.id,
      album_id: item.album_id,
      caption: item.caption ?? "",
      sort_order: String(item.sort_order),
    });
    setSelectedFile(null);
    setSelectedFileName("");
    setError("");
    setSuccess("");
  };

  const saveImage = async () => {
    if (!imageForm.album_id) {
      setError("Albomni tanlang.");
      return;
    }

    const sortOrder = Number.parseInt(imageForm.sort_order || "0", 10);
    if (Number.isNaN(sortOrder)) {
      setError("Tartib raqami noto'g'ri.");
      return;
    }

    const isCreate = !imageForm.id;
    if (isCreate && !selectedFile) {
      setError("Rasm yuklash majburiy.");
      return;
    }

    setSavingImage(true);
    setError("");
    setSuccess("");

    const uploadResult = await uploadImageIfSelected();
    if (uploadResult.error) {
      setError(uploadResult.error);
      setSavingImage(false);
      return;
    }

    const payload = {
      album_id: imageForm.album_id,
      image_url: uploadResult.url ?? editingImage?.image_url,
      caption: imageForm.caption.trim() || null,
      sort_order: sortOrder,
    };

    if (!payload.image_url) {
      setError("Rasm URL topilmadi.");
      setSavingImage(false);
      return;
    }

    if (isCreate) {
      const { error: insertError } = await supabase.from("gallery_images").insert(payload);
      if (insertError) {
        console.error("gallery:image insert failed", insertError);
        if (uploadResult.path) {
          await supabase.storage.from("gallery-images").remove([uploadResult.path]);
        }
        setError("Rasmni saqlab bo'lmadi.");
        setSavingImage(false);
        return;
      }
      setSuccess("Rasm qo'shildi.");
    } else {
      const { error: updateError } = await supabase.from("gallery_images").update(payload).eq("id", imageForm.id);
      if (updateError) {
        console.error("gallery:image update failed", updateError);
        if (uploadResult.path) {
          await supabase.storage.from("gallery-images").remove([uploadResult.path]);
        }
        setError("Rasmni yangilab bo'lmadi.");
        setSavingImage(false);
        return;
      }

      if (uploadResult.url && editingImage && editingImage.image_url !== uploadResult.url) {
        const oldPath = extractGalleryObjectPath(editingImage.image_url);
        if (oldPath) {
          await supabase.storage.from("gallery-images").remove([oldPath]);
        }
      }
      setSuccess("Rasm yangilandi.");
    }

    await loadAll();
    resetImageForm();
    setSavingImage(false);
  };

  const deleteImage = async (item: ImageRow) => {
    const confirmed = window.confirm("Ushbu rasmni o'chirmoqchimisiz?");
    if (!confirmed) {
      return;
    }

    setDeletingId(item.id);
    setError("");
    setSuccess("");

    const { error: deleteError } = await supabase.from("gallery_images").delete().eq("id", item.id);
    if (deleteError) {
      console.error("gallery:image delete failed", deleteError);
      setError("Rasmni o'chirib bo'lmadi.");
      setDeletingId(null);
      return;
    }

    const objectPath = extractGalleryObjectPath(item.image_url);
    if (objectPath) {
      await supabase.storage.from("gallery-images").remove([objectPath]);
    }

    setSuccess("Rasm o'chirildi.");
    await loadAll();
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
          <h1 className="mt-2 text-3xl font-semibold">Galereya boshqaruvi</h1>
          <p className="mt-2 text-sm text-slate-400">Albomlar yaratish va rasmlarni boshqarish.</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-5">
            <h2 className="text-lg font-semibold">Yangi albom</h2>
            <div className="mt-4 space-y-3">
              <input
                value={albumForm.title}
                onChange={(event) => setAlbumForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="Albom nomi"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              />
              <textarea
                value={albumForm.description}
                onChange={(event) => setAlbumForm((prev) => ({ ...prev, description: event.target.value }))}
                placeholder="Qisqa izoh"
                className="min-h-24 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              />
              <input
                type="date"
                value={albumForm.event_date}
                onChange={(event) => setAlbumForm((prev) => ({ ...prev, event_date: event.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={createAlbum}
                disabled={savingAlbum}
                className="rounded-md border border-blue-600 bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
              >
                {savingAlbum ? "Saqlanmoqda..." : "Albom yaratish"}
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-5">
            <h2 className="text-lg font-semibold">Rasm qo'shish / tahrirlash</h2>
            <div className="mt-4 space-y-3">
              <select
                value={imageForm.album_id}
                onChange={(event) => setImageForm((prev) => ({ ...prev, album_id: event.target.value }))}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="">Albomni tanlang</option>
                {albums.map((album) => (
                  <option key={album.id} value={album.id}>
                    {album.title}
                  </option>
                ))}
              </select>
              <textarea
                value={imageForm.caption}
                onChange={(event) => setImageForm((prev) => ({ ...prev, caption: event.target.value }))}
                placeholder="Rasm izohi"
                className="min-h-24 w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              />
              <input
                value={imageForm.sort_order}
                onChange={(event) => setImageForm((prev) => ({ ...prev, sort_order: event.target.value }))}
                placeholder="Tartib raqami"
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
              />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={onFileSelect}
                className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-700 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-white"
              />
              {selectedFileName ? <p className="text-xs text-slate-400">Tanlangan rasm: {selectedFileName}</p> : null}
              {editingImage?.image_url ? (
                <a
                  href={editingImage.image_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex text-xs text-blue-300 underline underline-offset-2"
                >
                  Joriy rasmni ochish
                </a>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={saveImage}
                  disabled={savingImage}
                  className="rounded-md border border-blue-600 bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
                >
                  {savingImage ? "Saqlanmoqda..." : imageForm.id ? "Yangilash" : "Rasm qo'shish"}
                </button>
                <button
                  type="button"
                  onClick={resetImageForm}
                  className="rounded-md border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium"
                >
                  Tozalash
                </button>
              </div>
            </div>
          </div>
        </div>

        {error ? <p className="mt-5 text-sm text-red-400">{error}</p> : null}
        {success ? <p className="mt-5 text-sm text-emerald-400">{success}</p> : null}

        <div className="mt-8 rounded-lg border border-slate-800 bg-slate-950/70 p-5">
          <h2 className="text-lg font-semibold">Mavjud rasmlar</h2>
          <div className="mt-4 space-y-3">
            {images.length === 0 ? (
              <div className="rounded-md border border-dashed border-slate-700 p-4 text-sm text-slate-400">
                Hozircha rasmlar yo'q.
              </div>
            ) : (
              images.map((item) => (
                <div key={item.id} className="rounded-md border border-slate-700 bg-slate-900/60 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold">{albumTitleById.get(item.album_id) ?? "Albom"}</p>
                      <p className="mt-1 text-xs text-slate-400">{formatDateDDMMYYYY(item.created_at)}</p>
                      <p className="mt-2 text-sm text-slate-300">{item.caption || "Izoh yo'q"}</p>
                      <p className="mt-1 text-xs text-slate-400">Tartib: {item.sort_order}</p>
                    </div>
                    <a
                      href={item.image_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium"
                    >
                      Rasmni ochish
                    </a>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEditImage(item)}
                      className="rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium"
                    >
                      Tahrirlash
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteImage(item)}
                      disabled={deletingId === item.id}
                      className="rounded-md border border-red-700 bg-red-900/30 px-3 py-1.5 text-xs font-medium text-red-200 disabled:opacity-60"
                    >
                      {deletingId === item.id ? "O'chirilmoqda..." : "O'chirish"}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
