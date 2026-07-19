import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { X, ImageIcon } from "lucide-react";
import { SiteLayout, PageHeader } from "@/components/site/SiteLayout";
import { Section } from "@/components/site/Section";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/galereya")({
  head: () => ({
    meta: [
      { title: "Galereya | 215-sonli maktab" },
      { name: "description", content: "Maktab hayoti, tadbirlar va bayramlardan rasmlar galereyasi." },
    ],
  }),
  component: Gallery,
});

type GalleryAlbum = {
  id: string;
  title: string;
  description: string | null;
  cover_image: string | null;
};

type GalleryImage = {
  id: string;
  album_id: string;
  image_url: string;
  caption: string | null;
  sort_order: number;
  created_at: string;
};

function Gallery() {
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [albums, setAlbums] = useState<GalleryAlbum[]>([]);
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);
  const imagesSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadGallery() {
      setLoading(true);
      setError("");

      const [albumsResult, imagesResult] = await Promise.all([
        supabase
          .from("gallery_albums")
          .select("id, title, description, cover_image")
          .order("event_date", { ascending: false, nullsFirst: false })
          .order("created_at", { ascending: false }),
        supabase
          .from("gallery_images")
          .select("id, album_id, image_url, caption, sort_order, created_at")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: false }),
      ]);

      if (!mounted) {
        return;
      }

      if (albumsResult.error || imagesResult.error) {
        setError("Galereyani yuklab bo'lmadi.");
        setAlbums([]);
        setImages([]);
        setLoading(false);
        return;
      }

      setAlbums((albumsResult.data ?? []) as GalleryAlbum[]);
      setImages((imagesResult.data ?? []) as GalleryImage[]);
      setLoading(false);
    }

    loadGallery();

    return () => {
      mounted = false;
    };
  }, []);

  const imagesByAlbum = useMemo(() => {
    const grouped = new Map<string, GalleryImage[]>();
    for (const image of images) {
      const list = grouped.get(image.album_id) ?? [];
      list.push(image);
      grouped.set(image.album_id, list);
    }
    return grouped;
  }, [images]);

  const albumDescriptionById = useMemo(
    () => new Map(albums.map((album) => [album.id, album.description ?? ""])),
    [albums],
  );

  const galleryAlbumCards = useMemo(
    () =>
      albums.map((album) => {
        const albumImages = imagesByAlbum.get(album.id) ?? [];
        return {
          id: album.id,
          title: album.title,
          description: album.description,
          count: albumImages.length,
          cover: album.cover_image || albumImages[0]?.image_url || "",
        };
      }),
    [albums, imagesByAlbum],
  );

  useEffect(() => {
    if (galleryAlbumCards.length === 0) {
      setSelectedAlbumId(null);
      return;
    }

    if (!selectedAlbumId || !galleryAlbumCards.some((album) => album.id === selectedAlbumId)) {
      setSelectedAlbumId(galleryAlbumCards[0].id);
    }
  }, [galleryAlbumCards, selectedAlbumId]);

  const selectedAlbumCard = useMemo(
    () => galleryAlbumCards.find((album) => album.id === selectedAlbumId) ?? null,
    [galleryAlbumCards, selectedAlbumId],
  );

  const selectedAlbumImages = useMemo(() => {
    if (!selectedAlbumId) {
      return [] as GalleryImage[];
    }

    return imagesByAlbum.get(selectedAlbumId) ?? [];
  }, [imagesByAlbum, selectedAlbumId]);

  const selectedImageItems = useMemo(
    () =>
      selectedAlbumImages.map((item) => ({
        src: item.image_url,
        description: item.caption?.trim() || albumDescriptionById.get(item.album_id) || "",
      })),
    [albumDescriptionById, selectedAlbumImages],
  );

  const recentImageItems = useMemo(
    () =>
      images.map((item) => ({
        src: item.image_url,
        description: item.caption?.trim() || albumDescriptionById.get(item.album_id) || "",
      })),
    [albumDescriptionById, images],
  );

  return (
    <SiteLayout>
      <PageHeader
        title="Galereya"
        breadcrumbs={[{ label: "Bosh sahifa", to: "/" }, { label: "Galereya" }]}
        description="Maktab hayotidan lavhalar."
      />
      {loading ? (
        <Section>
          <div className="rounded-md border border-dashed border-border bg-surface-muted p-10 text-center">
            <p className="text-sm text-muted-foreground">Yuklanmoqda...</p>
          </div>
        </Section>
      ) : error ? (
        <Section>
          <div className="rounded-md border border-dashed border-border bg-surface-muted p-10 text-center">
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        </Section>
      ) : recentImageItems.length === 0 ? (
        <Section>
          <div className="rounded-md border border-dashed border-border bg-surface-muted p-10 text-center">
            <p className="text-sm text-muted-foreground">Hozircha galereya rasmlari yo'q.</p>
          </div>
        </Section>
      ) : (
        <>
      <Section eyebrow="Albomlar" title="Fotoalbomlar">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {galleryAlbumCards.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                setSelectedAlbumId(a.id);
                imagesSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className={`group overflow-hidden rounded-md border bg-background text-left shadow-card transition ${
                selectedAlbumId === a.id
                  ? "border-primary ring-2 ring-primary/30"
                  : "border-border hover:border-primary/50"
              }`}
              aria-pressed={selectedAlbumId === a.id}
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                {a.cover ? (
                  <img src={a.cover} alt={a.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                ) : (
                  <div className="h-full w-full bg-slate-200" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-primary-dark/60 to-transparent" />
                <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-sm bg-white/95 px-2 py-1 text-[11px] font-semibold text-primary-dark">
                  <ImageIcon className="h-3 w-3" />
                  {a.count} rasm
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-foreground">{a.title}</h3>
                {a.description ? (
                  <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{a.description}</p>
                ) : null}
              </div>
            </button>
          ))}
        </div>
      </Section>

      <div ref={imagesSectionRef}>
        <Section
          muted
          eyebrow="Rasmlar"
          title={selectedAlbumCard ? `${selectedAlbumCard.title} albomi` : "So‘nggi rasmlar"}
        >
          {selectedAlbumCard && selectedImageItems.length === 0 ? (
            <div className="rounded-md border border-dashed border-border bg-surface-muted p-8 text-center text-sm text-muted-foreground">
              Tanlangan albomda hozircha rasm yo'q.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {(selectedAlbumCard ? selectedImageItems : recentImageItems).map((item, i) => (
                <div key={`${selectedAlbumCard?.id ?? "recent"}-${i}`}>
                  <button
                    onClick={() => setLightbox(item.src)}
                    className="group relative aspect-square w-full overflow-hidden rounded-md"
                  >
                    <img src={item.src} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-primary-dark/0 transition group-hover:bg-primary-dark/40" />
                  </button>
                  {item.description ? (
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{item.description}</p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Section>
      </div>
        </>
      )}

      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary-dark/90 p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            onClick={() => setLightbox(null)}
            className="absolute right-6 top-6 inline-flex h-10 w-10 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20"
            aria-label="Yopish"
          >
            <X className="h-5 w-5" />
          </button>
          <img src={lightbox} alt="" className="max-h-[85vh] max-w-full rounded-md object-contain" />
        </div>
      )}
    </SiteLayout>
  );
}
