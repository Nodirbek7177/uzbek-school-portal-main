import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export const LOCALES = ["uz", "ru", "en"] as const;
export type Locale = (typeof LOCALES)[number];

const LANGUAGE_STORAGE_KEY = "school.locale";

type TranslationKey =
  | "lang.uz"
  | "lang.ru"
  | "lang.en"
  | "nav.home"
  | "nav.about"
  | "nav.leadership"
  | "nav.teachers"
  | "nav.news"
  | "nav.announcements"
  | "nav.students"
  | "nav.parents"
  | "nav.documents"
  | "nav.gallery"
  | "nav.contact"
  | "header.trustPhone"
  | "header.accessibility"
  | "header.search"
  | "header.menuOpen"
  | "header.menuClose"
  | "footer.officialSite"
  | "footer.quickLinks"
  | "footer.forUsers"
  | "footer.contact"
  | "footer.aboutSchool"
  | "footer.news"
  | "footer.teachers"
  | "footer.documents"
  | "footer.gallery"
  | "footer.forStudents"
  | "footer.forParents"
  | "footer.reception"
  | "footer.virtualReception"
  | "footer.announcements"
  | "footer.rights"
  | "footer.regulations"
  | "footer.contactLink"
  | "about.pageTitle"
  | "about.breadcrumbHome"
  | "about.breadcrumbCurrent"
  | "about.pageDescription"
  | "about.historyEyebrow"
  | "about.historyTitle"
  | "about.missionTitle"
  | "about.visionTitle"
  | "about.infrastructureEyebrow"
  | "about.infrastructureTitle"
  | "about.infrastructureDescription"
  | "about.stats.foundedYear"
  | "about.stats.studentsCount"
  | "about.stats.teachersCount"
  | "about.stats.classroomsCount"
  | "about.loading"
  | "about.error"
  | "about.empty";

type Dictionary = Record<TranslationKey, string>;

const DICTIONARIES: Record<Locale, Dictionary> = {
  uz: {
    "lang.uz": "O‘zb",
    "lang.ru": "Рус",
    "lang.en": "Eng",
    "nav.home": "Bosh sahifa",
    "nav.about": "Maktab haqida",
    "nav.leadership": "Rahbariyat",
    "nav.teachers": "O‘qituvchilar",
    "nav.news": "Yangiliklar",
    "nav.announcements": "E’lonlar",
    "nav.students": "O‘quvchilar",
    "nav.parents": "Ota-onalar",
    "nav.documents": "Hujjatlar",
    "nav.gallery": "Galereya",
    "nav.contact": "Bog‘lanish",
    "header.trustPhone": "Ishonch telefoni",
    "header.accessibility": "Maxsus imkoniyatlar",
    "header.search": "Qidirish",
    "header.menuOpen": "Menyuni ochish",
    "header.menuClose": "Menyuni yopish",
    "footer.officialSite": "Rasmiy sayt",
    "footer.quickLinks": "Tezkor havolalar",
    "footer.forUsers": "Foydalanuvchilar uchun",
    "footer.contact": "Aloqa",
    "footer.aboutSchool": "Maktab haqida",
    "footer.news": "Yangiliklar",
    "footer.teachers": "O‘qituvchilar",
    "footer.documents": "Hujjatlar",
    "footer.gallery": "Galereya",
    "footer.forStudents": "O‘quvchilar uchun",
    "footer.forParents": "Ota-onalar uchun",
    "footer.reception": "Qabul",
    "footer.virtualReception": "Virtual qabulxona",
    "footer.announcements": "E’lonlar",
    "footer.rights": "Barcha huquqlar himoyalangan.",
    "footer.regulations": "Nizom",
    "footer.contactLink": "Bog‘lanish",
    "about.pageTitle": "Maktab haqida",
    "about.breadcrumbHome": "Bosh sahifa",
    "about.breadcrumbCurrent": "Maktab haqida",
    "about.pageDescription": "Maktabimiz tarixi, missiyasi va rivojlanish yo‘nalishlari.",
    "about.historyEyebrow": "Tarix",
    "about.historyTitle": "Maktab tarixi",
    "about.missionTitle": "Missiya",
    "about.visionTitle": "Vizyon",
    "about.infrastructureEyebrow": "Ko‘rsatkichlar",
    "about.infrastructureTitle": "Maktab ko‘rsatkichlari",
    "about.infrastructureDescription": "Maktab faoliyati bo‘yicha asosiy raqamlar.",
    "about.stats.foundedYear": "Tashkil etilgan yil",
    "about.stats.studentsCount": "O‘quvchilar soni",
    "about.stats.teachersCount": "O‘qituvchilar soni",
    "about.stats.classroomsCount": "Sinfxonalar",
    "about.loading": "Yuklanmoqda...",
    "about.error": "Maktab haqida ma'lumotni yuklab bo'lmadi.",
    "about.empty": "Maktab haqida ma'lumot hali kiritilmagan.",
  },
  ru: {
    "lang.uz": "O‘zb",
    "lang.ru": "Рус",
    "lang.en": "Eng",
    "nav.home": "Главная",
    "nav.about": "О школе",
    "nav.leadership": "Руководство",
    "nav.teachers": "Учителя",
    "nav.news": "Новости",
    "nav.announcements": "Объявления",
    "nav.students": "Ученикам",
    "nav.parents": "Родителям",
    "nav.documents": "Документы",
    "nav.gallery": "Галерея",
    "nav.contact": "Контакты",
    "header.trustPhone": "Телефон доверия",
    "header.accessibility": "Специальные возможности",
    "header.search": "Поиск",
    "header.menuOpen": "Открыть меню",
    "header.menuClose": "Закрыть меню",
    "footer.officialSite": "Официальный сайт",
    "footer.quickLinks": "Быстрые ссылки",
    "footer.forUsers": "Для пользователей",
    "footer.contact": "Контакты",
    "footer.aboutSchool": "О школе",
    "footer.news": "Новости",
    "footer.teachers": "Учителя",
    "footer.documents": "Документы",
    "footer.gallery": "Галерея",
    "footer.forStudents": "Ученикам",
    "footer.forParents": "Родителям",
    "footer.reception": "Прием",
    "footer.virtualReception": "Виртуальная приемная",
    "footer.announcements": "Объявления",
    "footer.rights": "Все права защищены.",
    "footer.regulations": "Положение",
    "footer.contactLink": "Контакты",
    "about.pageTitle": "О школе",
    "about.breadcrumbHome": "Главная",
    "about.breadcrumbCurrent": "О школе",
    "about.pageDescription": "История школы, миссия и направления развития.",
    "about.historyEyebrow": "История",
    "about.historyTitle": "История школы",
    "about.missionTitle": "Миссия",
    "about.visionTitle": "Видение",
    "about.infrastructureEyebrow": "Показатели",
    "about.infrastructureTitle": "Показатели школы",
    "about.infrastructureDescription": "Ключевые цифры о работе школы.",
    "about.stats.foundedYear": "Год основания",
    "about.stats.studentsCount": "Количество учеников",
    "about.stats.teachersCount": "Количество учителей",
    "about.stats.classroomsCount": "Классы",
    "about.loading": "Загрузка...",
    "about.error": "Не удалось загрузить информацию о школе.",
    "about.empty": "Информация о школе пока не заполнена.",
  },
  en: {
    "lang.uz": "O‘zb",
    "lang.ru": "Рус",
    "lang.en": "Eng",
    "nav.home": "Home",
    "nav.about": "About School",
    "nav.leadership": "Leadership",
    "nav.teachers": "Teachers",
    "nav.news": "News",
    "nav.announcements": "Announcements",
    "nav.students": "Students",
    "nav.parents": "Parents",
    "nav.documents": "Documents",
    "nav.gallery": "Gallery",
    "nav.contact": "Contact",
    "header.trustPhone": "Trust phone",
    "header.accessibility": "Accessibility",
    "header.search": "Search",
    "header.menuOpen": "Open menu",
    "header.menuClose": "Close menu",
    "footer.officialSite": "Official website",
    "footer.quickLinks": "Quick links",
    "footer.forUsers": "For users",
    "footer.contact": "Contact",
    "footer.aboutSchool": "About School",
    "footer.news": "News",
    "footer.teachers": "Teachers",
    "footer.documents": "Documents",
    "footer.gallery": "Gallery",
    "footer.forStudents": "For students",
    "footer.forParents": "For parents",
    "footer.reception": "Reception",
    "footer.virtualReception": "Virtual reception",
    "footer.announcements": "Announcements",
    "footer.rights": "All rights reserved.",
    "footer.regulations": "Regulations",
    "footer.contactLink": "Contact",
    "about.pageTitle": "About School",
    "about.breadcrumbHome": "Home",
    "about.breadcrumbCurrent": "About School",
    "about.pageDescription": "School history, mission, and development directions.",
    "about.historyEyebrow": "History",
    "about.historyTitle": "School history",
    "about.missionTitle": "Mission",
    "about.visionTitle": "Vision",
    "about.infrastructureEyebrow": "Metrics",
    "about.infrastructureTitle": "School metrics",
    "about.infrastructureDescription": "Key figures about school operations.",
    "about.stats.foundedYear": "Founded year",
    "about.stats.studentsCount": "Students",
    "about.stats.teachersCount": "Teachers",
    "about.stats.classroomsCount": "Classrooms",
    "about.loading": "Loading...",
    "about.error": "Failed to load about-school content.",
    "about.empty": "About-school content is not available yet.",
  },
};

function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

function getStoredLocale(): Locale | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (!raw || !isLocale(raw)) {
    return null;
  }

  return raw;
}

type LanguageContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("uz");

  useEffect(() => {
    const storedLocale = getStoredLocale();
    if (storedLocale) {
      setLocaleState(storedLocale);
    }
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
    }

    if (typeof window !== "undefined") {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, locale);
    }
  }, [locale]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      setLocale: setLocaleState,
      t: (key) => DICTIONARIES[locale][key] ?? DICTIONARIES.uz[key] ?? key,
    }),
    [locale],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }

  return context;
}

export function getLocalizedValue(
  locale: Locale,
  values: { uz: string | null | undefined; ru: string | null | undefined; en: string | null | undefined },
) {
  const selected = locale === "ru" ? values.ru : locale === "en" ? values.en : values.uz;
  const selectedTrimmed = (selected ?? "").trim();

  if (selectedTrimmed) {
    return selectedTrimmed;
  }

  const uzTrimmed = (values.uz ?? "").trim();
  if (uzTrimmed) {
    return uzTrimmed;
  }

  return "";
}
