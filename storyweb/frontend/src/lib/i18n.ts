// Texts around a story, in the language of the story. The menu, footer and accounts stay in English.
const en = {
  fiction: "This is a work of fiction.",
  readNext: "Read next:",
  alsoLike: "You May Also Like",
  exploreSection: "Explore section",
  trending: "Trending Now",
  updated: "Updated",
  by: "By",
  share: "Share",
  copyLink: "Copy Link",
  copied: "Copied!",
  save: "Save",
  saved: "Saved",
  topics: "Topics:",
  allStoriesBy: "All stories by {name}",
  allStoriesIn: "All Stories in {name}",
  viewMore: "View more",
  readPart: "Read Part {part}",
  readPreviousPart: "This is Part {part}. Read Part {previous} first:",
};

export type Labels = typeof en;

const labels: Record<string, Labels> = {
  en,
  de: {
    fiction: "Diese Geschichte ist frei erfunden.",
    readNext: "Weiterlesen:",
    alsoLike: "Das könnte Ihnen auch gefallen",
    exploreSection: "Zur Rubrik",
    trending: "Meistgelesen",
    updated: "Aktualisiert",
    by: "Von",
    share: "Teilen",
    copyLink: "Link kopieren",
    copied: "Kopiert!",
    save: "Merken",
    saved: "Gemerkt",
    topics: "Themen:",
    allStoriesBy: "Alle Geschichten von {name}",
    allStoriesIn: "Alle Geschichten: {name}",
    viewMore: "Mehr anzeigen",
    readPart: "Teil {part} lesen",
    readPreviousPart: "Dies ist Teil {part}. Lesen Sie zuerst Teil {previous}:",
  },
  "zh-Hant": {
    fiction: "本故事純屬虛構。",
    readNext: "接著看：",
    alsoLike: "你可能也喜歡",
    exploreSection: "瀏覽此分類",
    trending: "熱門故事",
    updated: "更新於",
    by: "作者：",
    share: "分享",
    copyLink: "複製連結",
    copied: "已複製！",
    save: "收藏",
    saved: "已收藏",
    topics: "主題：",
    allStoriesBy: "{name} 的所有故事",
    allStoriesIn: "{name}：全部故事",
    viewMore: "查看更多",
    readPart: "閱讀第 {part} 部",
    readPreviousPart: "這是第 {part} 部。請先閱讀第 {previous} 部：",
  },
  es: {
    fiction: "Esta es una obra de ficción.",
    readNext: "Sigue leyendo:",
    alsoLike: "También te puede gustar",
    exploreSection: "Ver la sección",
    trending: "Lo más leído",
    updated: "Actualizado",
    by: "Por",
    share: "Compartir",
    copyLink: "Copiar enlace",
    copied: "¡Copiado!",
    save: "Guardar",
    saved: "Guardado",
    topics: "Temas:",
    allStoriesBy: "Todas las historias de {name}",
    allStoriesIn: "Todas las historias: {name}",
    viewMore: "Ver más",
    readPart: "Leer la parte {part}",
    readPreviousPart: "Esta es la parte {part}. Lee primero la parte {previous}:",
  },
  fr: {
    fiction: "Ceci est une œuvre de fiction.",
    readNext: "À lire ensuite :",
    alsoLike: "Vous aimerez aussi",
    exploreSection: "Voir la rubrique",
    trending: "Les plus lues",
    updated: "Mis à jour le",
    by: "Par",
    share: "Partager",
    copyLink: "Copier le lien",
    copied: "Copié !",
    save: "Enregistrer",
    saved: "Enregistré",
    topics: "Thèmes :",
    allStoriesBy: "Toutes les histoires de {name}",
    allStoriesIn: "Toutes les histoires : {name}",
    viewMore: "Voir plus",
    readPart: "Lire la partie {part}",
    readPreviousPart: "Ceci est la partie {part}. Lisez d’abord la partie {previous} :",
  },
  ja: {
    fiction: "この物語はフィクションです。",
    readNext: "次に読む：",
    alsoLike: "おすすめの物語",
    exploreSection: "カテゴリーを見る",
    trending: "人気の物語",
    updated: "更新日",
    by: "文：",
    share: "シェア",
    copyLink: "リンクをコピー",
    copied: "コピーしました",
    save: "保存",
    saved: "保存済み",
    topics: "テーマ：",
    allStoriesBy: "{name}の物語一覧",
    allStoriesIn: "{name}：すべての物語",
    viewMore: "もっと見る",
    readPart: "第{part}話を読む",
    readPreviousPart: "これは第{part}話です。先に第{previous}話をお読みください：",
  },
  sv: {
    fiction: "Det här är en påhittad berättelse.",
    readNext: "Läs härnäst:",
    alsoLike: "Du kanske också gillar",
    exploreSection: "Visa kategorin",
    trending: "Mest läst",
    updated: "Uppdaterad",
    by: "Av",
    share: "Dela",
    copyLink: "Kopiera länk",
    copied: "Kopierad!",
    save: "Spara",
    saved: "Sparad",
    topics: "Ämnen:",
    allStoriesBy: "Alla berättelser av {name}",
    allStoriesIn: "Alla berättelser: {name}",
    viewMore: "Visa fler",
    readPart: "Läs del {part}",
    readPreviousPart: "Det här är del {part}. Läs del {previous} först:",
  },
};

// Offered in the category form. Other valid codes work too, with English labels.
export const LANGUAGES = [
  { code: "en", name: "English", locale: "en_US" },
  { code: "de", name: "German (Deutsch)", locale: "de_DE" },
  { code: "zh-Hant", name: "Traditional Chinese (繁體中文)", locale: "zh_TW" },
  { code: "es", name: "Spanish (Español)", locale: "es_ES" },
  { code: "fr", name: "French (Français)", locale: "fr_FR" },
  { code: "ja", name: "Japanese (日本語)", locale: "ja_JP" },
  { code: "sv", name: "Swedish (Svenska)", locale: "sv_SE" },
];

export function labelsFor(language?: string): Labels {
  return labels[language ?? "en"] ?? en;
}

export function openGraphLocale(language?: string): string | undefined {
  return LANGUAGES.find(({ code }) => code === (language ?? "en"))?.locale;
}

export function fill(label: string, values: Record<string, string | number>): string {
  return label.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match));
}

export function byline(language: string | undefined, name: string): string {
  const { by } = labelsFor(language);
  return by.endsWith("：") ? by + name : `${by} ${name}`;
}
