// הגדרות הקורס: הקובץ היחיד שחובה לערוך בקורס חדש. כל השאר (עיצוב, רכיבים,
// פריסה) מגיע מריפו הבסיס, mta-notes/quartz-hebrew, שנמשך ל-.theme/ בכל בנייה.

import { createSite } from "./theme/site"

const repository = "mta-notes/patmal"

const site = await createSite({
  name: "פיתוח תוכנה מקצה לקצה",
  repository,
  baseUrl: "mta-notes.github.io/patmal",
  // אופציונלי: האייקון (בלשונית ובראש האתר) והצבע המרכזי. אייקון: שם מ-
  // https://lucide.dev/icons או קובץ בריפו ("icon.svg"); צבע כ-"#rrggbb".
  // icon: "book-open",
  // color: "#0f766e",

  hero: {
    eyebrow: "סיכומי הקורס",
    title: "פיתוח תוכנה מקצה לקצה,",
    titleAccent: "בעברית.",
    lead: "כל החומר של הקורס, מסודר לפי נושאים, עם חיפוש ומצב כהה.",
    primary: { text: "להתחיל לקרוא" },
    secondary: { text: "הקוד ב-GitHub", href: `https://github.com/${repository}`, icon: "github" },
  },
})

export default site.config
export const layout = site.layout
