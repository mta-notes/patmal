// הגדרות הקורס: הקובץ היחיד שחובה לערוך בקורס חדש. כל השאר (עיצוב, רכיבים,
// פריסה) מגיע מריפו הבסיס, mta-notes/quartz-hebrew, שנמשך ל-.theme/ בכל בנייה.

import { createSite } from "./theme/site"

const repository = "mta-notes/patmal"

const site = await createSite({
  name: "פיתוח תוכנה מקצה לקצה",
  repository,
  baseUrl: "mta-notes.github.io/patmal",
  // שכבות (כלי בנייה, פריימוורק, אפליקציה), על כחול.
  icon: "layers",
  color: "#0369a1",

  hero: {
    eyebrow: "סיכומי הקורס, סמסטר א' תשפ\"ז",
    title: "פיתוח תוכנה,",
    titleAccent: "מקצה לקצה.",
    lead: "צד השרת של ג'אווה, מכלי הבנייה ועד אפליקציה שלמה: Maven, Spring ו־Spring Boot. כל החומר של הקורס, מסודר לפי נושאים, עם דוגמאות קוד מלאות.",
    primary: { text: "להתחיל לקרוא" },
    secondary: { text: "הקוד ב-GitHub", href: `https://github.com/${repository}`, icon: "github" },
  },
})

export default site.config
export const layout = site.layout
