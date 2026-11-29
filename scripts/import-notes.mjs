// מייבא את הסיכומים מהכספת של Obsidian לתיקייה content/ של האתר.
//
//   node scripts/import-notes.mjs [תיקיית הכספת]
//
// ברירת המחדל היא NOTES_DIR, ואם הוא לא מוגדר, המיקום ב-OneDrive. הסקריפט מוחק
// ובונה מחדש את התיקיות של הנושאים ואת content/images, ולא נוגע ב-content/index.md.
// מריצים אותו שוב אחרי כל שינוי בסיכומים או בדוגמאות.
//
// כל סיכום בשורש הכספת ("1 - Maven.md") הוא נושא באתר. התיקייה "דוגמאות" שבכספת
// (ההוראות להרצה ב-IntelliJ) לא עולה לאתר. מה הסקריפט עושה לכל נושא:
//   - מחליף קטעים בטקסט לפי rewrites (למשל משפט שמפנה לקובץ שלא עולה לאתר), ובודק
//     שכל קטע נמצא בדיוק פעם אחת, כדי ששינוי בכספת לא יעבור בשקט;
//   - מדלג על מה שלפני הפרק הממוספר הראשון: עמוד השער, תוכן העניינים ואינדקס הדוגמאות;
//   - מפצל לעמוד לכל פרק (# 1. …), ובנוסף בכל סעיף שב-splits (פרק ארוך שמתחלק לשניים);
//   - מחליף כל דוגמה (#### דוגמה N.M — …) בגרסה שבתיקייה examples/ של הריפו: הסבר,
//     הקוד והפלט. הכותרת הופכת לעוגן #ex-N-M, והדוגמאות נרשמות ב-exercises שבראש
//     העמוד (הרשימה בעמודה הצדדית). דוגמה בלי קובץ ב-examples/ עולה עם הפסקה מהכספת,
//     בלי הקישור לקובץ ההרצה, ומופיעה ברשימת הדברים לבדוק;
//   - מתקן קישורים פנימיים ([[#כותרת]], וגם [[1 - Maven#כותרת]] לסיכום אחר) כך
//     שיצביעו לעמוד הנכון;
//   - הופך הפניות בטקסט לקישורים: "בפרק 3" (לעמוד הראשון של הפרק, עם המספר שלו
//     באתר), "בסעיף 2.7" (לכותרת; הבנייה מתקנת את המספר) ו"בדוגמה 1.5" (לדוגמה);
//   - מעתיק את התמונות שהעמודים מציגים ל-content/images.
//
// בסוף הוא מדפיס "דברים לבדוק": קישורים שבורים, תמונות חסרות, דוגמאות בלי גרסה
// לאתר, rewrites שלא נמצאו, וסיכומים בכספת שעוד לא ב-TOPICS.
//
// להוסיף נושא (הסדר לפי הסילבוס: Maven, Spring, JVM Advanced Features (אנוטציות),
// Lombok ו-mappers, Spring Boot, JPA): מוסיפים ל-TOPICS שורה עם dir ("02-spring"),
// title ו-file, ומריצים. בלי pages, כל עמוד מקבל כתובת לפי המספר שלו (01, 02...)
// ואת הכותרת של הפרק בסיכום. הדוגמאות של הנושא נכנסות ל-examples/<dir>/<N.M>.md.

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { basename, dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const here = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const vault = resolve(
  process.argv[2] ??
    process.env.NOTES_DIR ??
    join(process.env.HOME, "Library/CloudStorage/OneDrive-Personal/Computer Science/Courses/E2E Dev/E2E Dev BOOK"),
)
const content = join(here, "content")
const examplesDir = join(here, "examples")

// התיקיות בכספת שבהן מחפשים תמונות.
const IMAGE_DIRS = ["attachments"]

// הנושאים שבאתר, לפי הסדר. file: הסיכום בשורש הכספת. pages: כתובת, כותרת ותיאור לכל
// עמוד, לפי הסדר שבו הוא מופיע אחרי הפיצול. title שלא כתוב נלקח מכותרת הפרק בסיכום.
// splits: סעיפים (לפי המספר, "6.7") שפותחים עמוד חדש. rewrites: [מה שכתוב בכספת, מה
// שעולה לאתר]. אפשר לכתוב בהם קישורים בסגנון הכספת ([[#8.5 Aggregation|…]]).
const TOPICS = [
  {
    dir: "01-maven",
    title: "Maven",
    file: "1 - Maven.md",
    splits: [
      { at: "6.7", title: "התנגשויות, Exclusion ו־Scopes" },
      { at: "8.5", title: "Aggregation ו־Dependency Management" },
    ],
    pages: [
      { slug: "01-build-tools", description: "מה עובר על קוד בדרך לתוצר, Make מול Ant מול Maven, הארסנל של כלי הבנייה ותולדות Maven." },
      { slug: "02-basics", description: "התקנה, Convention over Configuration, מבנה התיקיות, POM, GAV, סוגי אריזה ו־Archetype." },
      { slug: "03-repositories", title: "מאגרים ו־settings.xml", description: "המאגר המקומי, הארגוני והמרכזי, איפה מגדירים מאגר, והקובץ settings.xml." },
      { slug: "04-lifecycle", title: "מחזור החיים", description: "שלבים, שלושת מחזורי החיים, ה־Default Lifecycle ואיך מריצים אותו." },
      { slug: "05-plugins", description: "Plugin ו־Goal, הרצה ישירה ודרך מחזור החיים, הגדרה ב־pom.xml ותרגול ראשון." },
      { slug: "06-dependencies", title: "תלויות", description: "הצהרה על תלות, Classifier, SNAPSHOT מול RELEASE, פתרון תלויות, תלויות טרנזיטיביות וה־Dependency Plugin." },
      { slug: "07-conflicts-and-scopes", description: "המסלול הקצר מנצח, חיתוך ענף עם Exclusion, ה־Scopes ותלויות Optional." },
      { slug: "08-properties", description: "הגדרה ושימוש, properties מובנים ודריסה משורת הפקודה." },
      { slug: "09-multi-module", description: "למה מפצלים למודולים, ירושה בין POM־ים, ה־Effective POM וה־Super POM, ואפליקציית ספר הטלפונים." },
      { slug: "10-aggregation", description: "Aggregator POM וה־Reactor, Uber JAR, ריכוז גרסאות בהורה, ו־BOM עם scope מסוג import." },
      { slug: "11-release-and-cli", title: "Release ושורת הפקודה", description: "maven-release-plugin, ואפשרויות שימושיות של mvn בשורת הפקודה." },
      { slug: "12-summary", description: "התמונה הגדולה, פקודות שכדאי להכיר, מילון מונחים וקישורים להרחבה." },
    ],
    rewrites: [
      // הקובץ "1.0 - הכנת סביבת העבודה ב-Mac" נמצא ב"דוגמאות", שלא עולות לאתר.
      [
        "אם רואים את גרסת Maven ואת גרסת ה-Java — הכול תקין. את כל התהליך, כולל התקנת JDK והורדת הקוד של הדוגמאות, פירטתי בקובץ [[1.0 - הכנת סביבת העבודה ב-Mac]].",
        "אם רואים את גרסת Maven ואת גרסת ה-Java — הכול תקין.",
      ],
      // "פרק 8" התפצל לשני עמודים: הפניות שמכוונות לחלק מסוים שלו מצביעות לסעיף.
      ["דומה מאוד ל-Aggregator POM שנלמד בפרק 8.", "דומה מאוד ל-Aggregator POM שנלמד בסעיף 8.5."],
      ["נחזור אליו בפרק 8, כשנדבר על ה-Super POM", "נחזור אליו בסעיף 8.3, כשנדבר על ה-Super POM"],
      ["שנחזור אליו בפרק 8 (ירושה ו-Aggregation)", "שנחזור אליו בסעיף 8.2 (ירושה) ובסעיף 8.5 (Aggregation)"],
      ["ונדבר עליו לעומק בפרק 8.", "ונדבר עליו לעומק בסעיף 8.3."],
      ["נלמד עליו בפרק 8)", "נלמד עליו בסעיף 8.2)"],
      ["(נראה את assembly בפרק 8)", "(נראה את assembly בדוגמה 1.14)"],
      ["(שנגיע אליו בפרק 8)", "(שנגיע אליו בסעיף 8.7)"],
      ["זוכרים שבפרק 6 אמרנו", "זוכרים שבסעיף 6.9 אמרנו"],
      ["ובעצם משחזרים את דוגמאות 1.1 עד 1.4.", "ובעצם משחזרים את מה שעשינו בדוגמה 1.1 עד דוגמה 1.4."],
      // מספר סעיף בתוך הערה בקוד לא מתעדכן בבנייה.
      ["<!-- more on scope in 6.9 -->", "<!-- more on scope later -->"],
      // הדוגמאות באתר כתובות עם record ועם JUnit 5 (examples/01-maven/1.11.md).
      [
        "System.out.println(kipi); // PhoneBookEntry{firstName='kipi', lastName='kipod', phone='777888999'}",
        "System.out.println(kipi); // PhoneBookEntry[firstName=kipi, lastName=kipod, phone=777888999]",
      ],
      ["מגיעים גם עם בדיקות JUnit 4.", "מגיעים גם עם בדיקות JUnit 5."],
      // הדוגמאות באתר מבוססות על הקוד מההרצאה, אבל לא זהות לו.
      [
        "הקוד של כל הדוגמאות נמצא בשני ריפוזיטוריז: [patmal-maven-course-part-I](https://github.com/the-shultz/patmal-maven-course-part-I) (דוגמאות 1.1–1.10) ו-[patmal-maven-course-part-II](https://github.com/the-shultz/patmal-maven-course-part-II) (דוגמאות 1.11–1.16).",
        "הקוד שהמרצה הראה בהרצאה נמצא בשני ריפוזיטוריז: [patmal-maven-course-part-I](https://github.com/the-shultz/patmal-maven-course-part-I) (פרויקט ה-Hello World) ו-[patmal-maven-course-part-II](https://github.com/the-shultz/patmal-maven-course-part-II) (ספר הטלפונים). הדוגמאות כאן מבוססות עליו, עם כמה שינויים.",
      ],
    ],
  },
  {
    dir: "02-spring",
    title: "Spring",
    file: "2 - Spring.md",
    pages: [
      { slug: "01-why-spring", description: "Spring כמטרייה של פרויקטים, שליטה מלאה מול היפוך שליטה (IoC), הזרקת תלויות וחיפוש תלויות." },
      { slug: "02-spring-core", description: "הקונטיינר וה-Beans, קצת היסטוריה, שלוש דרכים להגדיר את Spring, reflection, והוספת Spring לפרויקט." },
      { slug: "03-xml-beans", title: "הגדרת Beans ב-XML", description: "קובץ ההגדרות, getBean, Setter ו-Constructor Injection, ref, Bean אנונימי ואוספים." },
      { slug: "04-scope-and-autowire", description: "singleton מול prototype, ה-scopes של אפליקציות ווב, אתחול עצל ו-autowire ב-XML." },
      { slug: "05-lifecycle", title: "מחזור החיים של Bean", description: "ממשקי Aware, מתודות אתחול והשמדה, shutdown hook, Bean Post Processor ו-Bean Factory Post Processor." },
      { slug: "06-java-config", title: "הגדרות ב-Java עם @Configuration", description: "אנוטציות, @Configuration ו-@Bean, AnnotationConfigApplicationContext, @Import, @Scope, ו-XML מול Java." },
      { slug: "07-components", title: "Beans עצמאיים עם @Component", description: "@Component ו-@ComponentScan, @Autowired על שדות, setters, constructors ואוספים, stereotypes ו-@Resource." },
      { slug: "08-properties", description: "משתני סביבה ו-system properties, Environment ו-PropertySource, @PropertySource, @Value ו-PropertySourcesPlaceholderConfigurer." },
      { slug: "09-events", title: "אירועים", description: "Observer בין Beans: ApplicationEvent, publishEvent, @EventListener, שרשור אירועים ואירועים מובנים." },
      { slug: "10-summary", description: "התמונה הגדולה, מה כותבים בכל אחת משלוש הדרכים, מילון מונחים וקישורים להרחבה." },
    ],
  },
]

// "ראו גם" בסוף עמוד, לא חובה. כל קישור: [עמוד, כותרת בעמוד (או null), טקסט, למה כדאי לקרוא].
// הסקריפט בודק שכל עמוד וכל כותרת קיימים.
const RELATED = {}

const problems = []
const images = new Map() // שם → נתיב בכספת

// ---------------------------------------------------------------- קריאה ופיצול

const isFence = (line) => line.match(/^\s*(`{3,}|~{3,})/)
const isExampleHeading = (line) => line.match(/^#### דוגמה (\d+\.\d+) — (.+?)\s*$/)

// הפניות בטקסט רגיל הופכות לקישורים (linkReferences). האות שלפני המילה (ב, ו, ש…)
// נכנסת לקישור.
//   "בפרק 8"      → העמוד הראשון של פרק 8 בכספת, עם המספר שלו באתר ("בפרק 9").
//   "בסעיף 2.7"   → הכותרת של הסעיף. המספר נשאר כמו בכספת, והבנייה מתקנת אותו.
//   "בדוגמה 1.5"  → הדוגמה, בכל עמוד שהיא נמצאת.
const REFERENCE = new RegExp(
  String.raw`(?<![\p{L}\d])([ובלמשהכ]{0,3})(פרקים|פרק|סעיפים|סעיף|דוגמאות|דוגמה)\s+(\d+(?:\.\d+)?)(?!\d|\.\d)`,
  "gu",
)

function applyRewrites(text, topic) {
  for (const [from, to] of topic.rewrites ?? []) {
    const count = text.split(from).length - 1
    if (count !== 1) {
      problems.push(`${topic.file}: rewrite נמצא ${count} פעמים במקום פעם אחת, "${from.slice(0, 50)}…"`)
      continue
    }
    text = text.replace(from, () => to)
  }
  return text
}

function splitChapters(text, topic) {
  const splits = new Map((topic.splits ?? []).map((s) => [s.at, s.title]))
  const chapters = []
  let fence = null
  let current = null
  for (const line of text.split("\n")) {
    const marker = isFence(line)
    if (marker) {
      if (!fence) fence = marker[1]
      else if (line.trim().startsWith(fence)) fence = null
    }
    // רק פרק ממוספר פותח עמוד. "# תוכן עניינים" ו"# אינדקס…" שלפני הפרק הראשון נשמטים.
    const chapter = !fence && line.match(/^# (\d+)\.?\s+(.+?)\s*$/)
    const section = !fence && line.match(/^## (\d+\.\d+)\s+(.+?)\s*$/)
    if (chapter) {
      current = { number: chapter[1], heading: chapter[2], lines: [] }
      chapters.push(current)
    } else if (section && splits.has(section[1])) {
      current = { number: section[1].split(".")[0], heading: splits.get(section[1]), lines: [line] }
      chapters.push(current)
    } else if (/^# /.test(line) && !fence && current) {
      problems.push(`${topic.file}: כותרת # בלי מספר באמצע הסיכום, "${line}"`)
      current.lines.push(line)
    } else if (current) {
      current.lines.push(line)
    }
  }
  return chapters
}

const topics = TOPICS.map((topic) => {
  const path = join(vault, topic.file)
  const text = applyRewrites(readFileSync(path, "utf8").replace(/\r\n/g, "\n"), topic)
  const chapters = splitChapters(text, topic)
  if (topic.pages && chapters.length !== topic.pages.length) {
    throw new Error(`${topic.file}: ${chapters.length} עמודים, אבל ${topic.pages.length} ב-pages. עדכנו את TOPICS.`)
  }
  chapters.forEach((chapter, i) => {
    const page = topic.pages?.[i] ?? { slug: String(i + 1).padStart(2, "0") }
    Object.assign(chapter, { ...page, title: page.title ?? chapter.heading })
  })
  return { ...topic, chapters }
})

for (const topic of topics) for (const chapter of topic.chapters) chapter.slug = `${topic.dir}/${chapter.slug}`

// המספר של כל עמוד באתר: הבסיס ממספר ברצף על כל הקורס, לפי סדר הכתובות
// (theme/components/chapters.ts). כל העמודים כאן נוצרים בסקריפט, אז אפשר לחשב אותו.
const allChapters = topics.flatMap((t) => t.chapters)
const siteNumber = new Map(
  allChapters
    .map((c) => c.slug)
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true, sensitivity: "base" }))
    .map((slug, i) => [slug, i + 1]),
)

// שם הקובץ בלי .md → הנושא, בשביל קישורים בין סיכומים.
const topicByName = new Map(topics.map((t) => [t.file.replace(/\.md$/, ""), t]))

// סיכומים בשורש הכספת ("2 - Spring.md") שיש בהם תוכן, ועוד לא נכנסו לאתר.
const imported = new Set(TOPICS.map((t) => t.file))
for (const name of readdirSync(vault)) {
  if (/^\d+ - .+\.md$/.test(name) && !imported.has(name) && statSync(join(vault, name)).size > 0) {
    problems.push(`"${name}" יש בו תוכן, אבל הוא עוד לא ב-TOPICS`)
  }
}

// ---------------------------------------------------------------- עוגנים

// Obsidian משמיט מקישור לכותרת סימנים כמו ":" ו-"?", אז משווים בלעדיהם.
const normal = (s) => s.replace(/[:?!,"'׳״]/g, "").replace(/\s+/g, " ").trim()

const headingsBySlug = new Map() // slug → Set של כותרות בעמוד
const examplePages = new Map() // "1.5" → slug של העמוד שבו הדוגמה
for (const topic of topics) {
  topic.headings = new Map() // טקסט כותרת → { slug, text } או { slug, chapter: true }
  topic.sections = new Map() // "2.7" → { slug, text }
  topic.chapterPages = new Map() // "8" → slug של העמוד הראשון של הפרק
  for (const chapter of topic.chapters) {
    const own = new Set()
    if (!topic.chapterPages.has(chapter.number)) topic.chapterPages.set(chapter.number, chapter.slug)
    // הכותרת # המקורית של הפרק (כמו "# 2. התקנה ומושגי יסוד") מצביעה לעמוד כולו.
    topic.headings.set(normal(`${chapter.number}. ${chapter.heading}`), { slug: chapter.slug, chapter: true })
    topic.headings.set(normal(`${chapter.number} ${chapter.heading}`), { slug: chapter.slug, chapter: true })
    let fence = null
    for (const line of chapter.lines) {
      const marker = isFence(line)
      if (marker) {
        if (!fence) fence = marker[1]
        else if (line.trim().startsWith(fence)) fence = null
      }
      if (fence) continue
      const example = isExampleHeading(line)
      if (example) {
        examplePages.set(example[1], chapter.slug)
        continue
      }
      const h = line.match(/^#{2,6}\s+(.+?)\s*$/)
      if (!h) continue
      own.add(h[1])
      topic.headings.set(normal(h[1]), { slug: chapter.slug, text: h[1] })
      const number = h[1].match(/^(\d+\.\d+)\s/)
      if (number) topic.sections.set(number[1], { slug: chapter.slug, text: h[1] })
    }
    headingsBySlug.set(chapter.slug, own)
  }
}

// ---------------------------------------------------------------- כתיבת העמודים

for (const topic of topics) rmSync(join(content, topic.dir), { recursive: true, force: true })
rmSync(join(content, "images"), { recursive: true, force: true })

const yamlString = (s) => JSON.stringify(s)
const allSlugs = new Set(allChapters.map((c) => c.slug))

for (const topic of topics) {
  mkdirSync(join(content, topic.dir), { recursive: true })
  for (const chapter of topic.chapters) {
    const exercises = []
    let body = chapter.lines.join("\n")
    body = obsidianOnly(body)
    body = replaceExamples(body, topic, chapter, exercises)
    body = outsideCode(body, (text) => fixLinks(text, topic, chapter))
    body = outsideCode(body, (text, line) => linkReferences(text, topic, chapter, isTableRow(line)), { skipHeadings: true })
    body = collectImages(body, chapter)
    body = body.replace(/\n{3,}/g, "\n\n").trim()
    body += related(chapter.slug)

    const front = ["---", `title: ${yamlString(chapter.title)}`, `group: ${yamlString(topic.title)}`]
    if (chapter.description) front.push(`description: ${yamlString(chapter.description)}`)
    if (exercises.length) {
      front.push("exercises:")
      for (const n of exercises) front.push(`  - n: ${yamlString(n)}`, `    id: ${exampleId(n)}`)
    }
    front.push("---", "")
    writeFileSync(join(content, `${chapter.slug}.md`), front.join("\n") + "\n" + body + "\n")
  }
}

// דברים ש-Obsidian סולח עליהם והאתר לא:
//   - רווח קשיח (nbsp) אחרי סוג תיבת ההבלטה: Quartz לא מזהה את התיבה;
//   - <div class="page-break">, שנועד רק לייצוא ל-PDF.
function obsidianOnly(body) {
  return body
    .replace(/^((?:>\s*)+\[![^\]]+\][+-]?)[ \t ]+$/gm, "$1")
    .replace(/^((?:>\s*)+\[![^\]]+\][+-]?) +/gm, "$1 ")
    .replace(/^<div class="page-break"><\/div>\s*$/gm, "")
}

function exampleId(n) {
  return `ex-${n.replace(/\./g, "-")}`
}

// קובץ דוגמה: examples/<dir>/<N.M>.md. אופציונלי בראשו: ---\ntitle: …\n--- (כותרת אחרת
// מזו שבכספת). כל השאר נכנס לעמוד במקום הפסקה שבכספת.
function readExample(topic, n) {
  const path = join(examplesDir, topic.dir, `${n}.md`)
  if (!existsSync(path)) return null
  let text = readFileSync(path, "utf8").replace(/\r\n/g, "\n")
  let title
  const front = text.match(/^---\n([\s\S]*?)\n---\n/)
  if (front) {
    title = front[1].match(/^title:\s*(.+?)\s*$/m)?.[1]?.replace(/^"(.*)"$/, "$1")
    text = text.slice(front[0].length)
  }
  return { title, body: text.trim() }
}

// בכספת, דוגמה היא כותרת #### ואחריה פסקה או שתיים ושורת "הרצה צעד-אחר-צעד" עם קישור
// לקובץ שבתיקייה דוגמאות. הבלוק נגמר בשורה הזו, או לפני הכותרת, ה-___ או תיבת
// ההבלטה הבאה.
function replaceExamples(body, topic, chapter, exercises) {
  const lines = body.split("\n")
  const out = []
  let fence = null
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const marker = isFence(line)
    if (marker) {
      if (!fence) fence = marker[1]
      else if (line.trim().startsWith(fence)) fence = null
    }
    const example = !fence && isExampleHeading(line)
    if (!example) {
      out.push(line)
      continue
    }
    const [, n, vaultTitle] = example
    let end = i + 1
    let stepsLine = -1
    for (; end < lines.length; end++) {
      if (/^#{1,6} |^___\s*$|^> \[!/.test(lines[end])) break
      if (lines[end].includes("הרצה צעד-אחר-צעד")) {
        stepsLine = end
        end++
        break
      }
    }
    const replacement = readExample(topic, n)
    let inner
    if (replacement) {
      inner = replacement.body
    } else {
      problems.push(`${chapter.slug}: אין גרסה לאתר לדוגמה ${n} (examples/${topic.dir}/${n}.md), עלתה הפסקה מהכספת`)
      inner = lines
        .slice(i + 1, end)
        .filter((_, k) => i + 1 + k !== stepsLine)
        .join("\n")
        .trim()
    }
    const title = replacement?.title ?? vaultTitle
    exercises.push(n)
    out.push(`<h4 class="hd-exercise" id="${exampleId(n)}">דוגמה ${n} — ${escapeHtml(title)}</h4>`, "", inner, "")
    i = end - 1
  }
  return out.join("\n")
}

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

// מפעיל fn רק על הטקסט שמחוץ לבלוקי קוד ולקוד בתוך שורה, כדי ש-[[...]] בקוד יישאר כמו
// שהוא. עם skipHeadings, גם כותרות ושורות HTML נשארות כמו שהן.
function outsideCode(body, fn, { skipHeadings = false } = {}) {
  const out = []
  let fence = null
  for (const line of body.split("\n")) {
    const marker = isFence(line)
    if (marker) {
      if (!fence) fence = marker[1]
      else if (line.trim().startsWith(fence)) fence = null
      out.push(line)
      continue
    }
    if (fence || (skipHeadings && /^(#{1,6} |<)/.test(line))) out.push(line)
    else out.push(line.split(/(`[^`]*`)/).map((part, i) => (i % 2 ? part : fn(part, line))).join(""))
  }
  return out.join("\n")
}

// [[#כותרת|טקסט]] מצביע לסיכום כולו. אחרי הפיצול, כל קישור מקבל את הכתובת של העמוד
// שבו הכותרת נמצאת. גם קישור לסיכום אחר שכבר באתר עובד: [[1 - Maven#2.5 GAV — הזהות של מודול|טקסט]].
function fixLinks(text, topic, chapter) {
  return text.replace(/(!?)\[\[([^\]|#]*)(#[^\]|]+)?(\|[^\]]*)?\]\]/g, (all, embed, target, anchor, alias = "") => {
    if (embed) return all
    if (allSlugs.has(target.trim())) return all
    const other = target.trim() ? topicByName.get(target.trim()) : topic
    if (!other) {
      problems.push(`${chapter.slug}: קישור לקובץ שלא באתר, ${all}`)
      return alias ? alias.slice(1) : target
    }
    if (!anchor) return `[[${other.chapters[0].slug}${alias || `|${target}`}]]`
    const heading = anchor.slice(1)
    if (/^ex-\d/.test(heading)) return all
    const found = other.headings.get(normal(heading))
    if (!found) {
      problems.push(`${chapter.slug}: לא נמצאה הכותרת, ${all}`)
      return alias ? alias.slice(1) : heading
    }
    if (found.chapter) return `[[${found.slug}${alias || `|${heading}`}]]`
    const page = found.slug === chapter.slug ? "" : found.slug
    return `[[${page}#${found.text}${alias || `|${heading}`}]]`
  })
}

// שורה בטבלה: ה-| שבין הכתובת לטקסט של קישור נכתב \| , אחרת הוא מפצל את התא.
function isTableRow(line) {
  return /^\s*(>\s*)*\|/.test(line)
}

function linkReferences(text, topic, chapter, inTable) {
  // קישורים שכבר קיימים ([[…]] או [טקסט](כתובת)) לא נוגעים בהם.
  return text
    .split(/(\[\[[^\]]*\]\]|\[[^\]]*\]\([^)]*\))/)
    .map((part, i) =>
      i % 2 ? part : part.replace(REFERENCE, (all, lead, word, number) => linkOne(all, word, number, topic, chapter, inTable ? "\\|" : "|")),
    )
    .join("")
}

function linkOne(all, word, number, topic, chapter, bar) {
  const here = (slug) => (slug === chapter.slug ? "" : slug)
  if (word.startsWith("דוגמ")) {
    const slug = examplePages.get(number)
    if (!slug) {
      if (number.includes(".")) problems.push(`${chapter.slug}: הפניה לדוגמה שלא נמצאה, "${all}"`)
      return all
    }
    return `[[${here(slug)}#${exampleId(number)}${bar}${all}]]`
  }
  if (number.includes(".")) {
    const found = topic.sections.get(number)
    if (!found) {
      problems.push(`${chapter.slug}: הפניה לסעיף שלא נמצא, "${all}"`)
      return all
    }
    return `[[${here(found.slug)}#${found.text}${bar}${all}]]`
  }
  const slug = topic.chapterPages.get(number)
  if (!slug) {
    problems.push(`${chapter.slug}: הפניה לפרק שלא נמצא, "${all}"`)
    return all
  }
  if (slug === chapter.slug) return all
  return `[[${slug}${bar}${all.replace(new RegExp(`${number}$`), String(siteNumber.get(slug)))}]]`
}

function collectImages(body, chapter) {
  return body.replace(/!\[\[([^\]|#]+)(\|[^\]]*)?\]\]/g, (all, file) => {
    const name = basename(file.trim())
    const path = IMAGE_DIRS.map((dir) => join(vault, dir, name)).find(existsSync)
    if (!path) problems.push(`${chapter.slug}: תמונה חסרה, ${name}`)
    else images.set(name, path)
    return all
  })
}

function related(slug) {
  const links = RELATED[slug]
  if (!links) return ""
  const lines = links.map(([target, heading, text, why]) => {
    if (!allSlugs.has(target)) problems.push(`${slug}: ראו גם לעמוד שלא קיים, ${target}`)
    if (heading && !headingsBySlug.get(target)?.has(heading)) problems.push(`${slug}: ראו גם לכותרת שלא קיימת, ${target}#${heading}`)
    return `- [[${target}${heading ? `#${heading}` : ""}|${text}]]: ${why}`
  })
  return `\n\n## ראו גם\n\n${lines.join("\n")}`
}

if (images.size) mkdirSync(join(content, "images"), { recursive: true })
for (const [name, path] of images) copyFileSync(path, join(content, "images", name))

for (const slug of Object.keys(RELATED)) if (!allSlugs.has(slug)) problems.push(`RELATED: אין עמוד ${slug}`)

// קבצי דוגמה שאין להם דוגמה בכספת (מספר שהשתנה, או שגיאת הקלדה בשם הקובץ).
for (const topic of topics) {
  const dir = join(examplesDir, topic.dir)
  if (!existsSync(dir)) continue
  for (const name of readdirSync(dir)) {
    const n = name.replace(/\.md$/, "")
    if (name.endsWith(".md") && !examplePages.has(n)) problems.push(`examples/${topic.dir}/${name}: אין דוגמה ${n} בסיכום`)
  }
}

const pages = topics.reduce((sum, t) => sum + t.chapters.length, 0)
console.log(`יובאו ${topics.length} נושאים: ${pages} עמודים, ${examplePages.size} דוגמאות, ${images.size} תמונות.`)
if (problems.length) {
  console.log(`\n${problems.length} דברים לבדוק:`)
  for (const p of problems) console.log(`  - ${p}`)
}
