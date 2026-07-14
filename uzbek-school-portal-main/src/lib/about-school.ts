export type AboutSchoolRow = {
  id: number;
  title_uz: string | null;
  intro_uz: string | null;
  history_title_uz: string | null;
  history_text_uz: string | null;
  mission_title_uz: string | null;
  mission_text_uz: string | null;
  vision_title_uz: string | null;
  vision_text_uz: string | null;
  title_ru: string | null;
  intro_ru: string | null;
  history_title_ru: string | null;
  history_text_ru: string | null;
  mission_title_ru: string | null;
  mission_text_ru: string | null;
  vision_title_ru: string | null;
  vision_text_ru: string | null;
  title_en: string | null;
  intro_en: string | null;
  history_title_en: string | null;
  history_text_en: string | null;
  mission_title_en: string | null;
  mission_text_en: string | null;
  vision_title_en: string | null;
  vision_text_en: string | null;
  founded_year: number | null;
  students_count: number | null;
  teachers_count: number | null;
  classrooms_count: number | null;
  main_image_url: string | null;
  secondary_image_url: string | null;
  updated_at: string;
};

export const ABOUT_SCHOOL_SELECT =
  "id, title_uz, intro_uz, history_title_uz, history_text_uz, mission_title_uz, mission_text_uz, vision_title_uz, vision_text_uz, title_ru, intro_ru, history_title_ru, history_text_ru, mission_title_ru, mission_text_ru, vision_title_ru, vision_text_ru, title_en, intro_en, history_title_en, history_text_en, mission_title_en, mission_text_en, vision_title_en, vision_text_en, founded_year, students_count, teachers_count, classrooms_count, main_image_url, secondary_image_url, updated_at";

function getObjectPathFromPublicUrl(publicUrl: string) {
  try {
    const parsed = new URL(publicUrl);
    const marker = "/storage/v1/object/public/news-images/";
    const index = parsed.pathname.indexOf(marker);

    if (index === -1) {
      return null;
    }

    const path = decodeURIComponent(parsed.pathname.slice(index + marker.length));
    return path || null;
  } catch {
    return null;
  }
}

export function getAboutImageObjectPath(publicUrl: string | null | undefined) {
  const path = getObjectPathFromPublicUrl((publicUrl ?? "").trim());
  if (!path) {
    return null;
  }

  if (!path.startsWith("about/")) {
    return null;
  }

  return path;
}
