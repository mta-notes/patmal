// מייבא את הסיכומים מהכספת של Obsidian לתיקייה content/ של האתר.
//
//   node scripts/import-notes.mjs [תיקיית הכספת]
//
// ברירת המחדל לכספת היא NOTES_DIR, ואם הוא לא מוגדר, המיקום ב-OneDrive. הסקריפט מוחק
// ובונה מחדש את כל התיקיות שב-content/ (העמודים ו-images), ולא נוגע ב-content/index.md.
// מריצים אותו שוב אחרי כל שינוי בסיכומים או בדוגמאות. את content/ לא עורכים ביד.
//
// מה מתפרסם: כל נושא בכספת הוא תיקייה "א - שם הנושא" (האות היא מקום הנושא בקורס, א = 1),
// וכל עמוד באתר הוא קובץ בתיקייה שלו, "NN - שם העמוד.md". NN הוא המספר של העמוד בכל הקורס,
// ברצף מ-01 ולא מחדש בכל נושא: האתר מסדר את העמודים לפי שם העמוד, החלק שאחרי ה-/ ב-url.
// כל קובץ נפתח במאפיינים ואחריהם הכותרת:
//
//   ---
//   publish: true
//   url: maven/05-plugins
//   description: "משפט אחד למנועי חיפוש ולקישור משותף."   (לא חובה)
//   ---
//   # חלק 5: Plugins
//
// publish: true הופך את הקובץ לעמוד בכתובת url: שם הנושא באנגלית (בלי מספר), ואחריו NN-שם
// העמוד. הכותרת "# חלק N: שם" הופכת ל-title, ושם התיקייה (בלי האות) ל-group. הסקריפט
// בודק שהסדר של ה-url הוא הסדר בקורס, ומזהיר כשהמספר שהאתר יציג לעמוד לא יוצא ה-NN של
// הקובץ (כשעמוד שלפניו עוד לא פורסם).
//
// מה הוא עושה לכל עמוד שמתפרסם:
//   - מחליף קטעים בטקסט לפי REWRITES (למשל משפט שמפנה לקובץ שלא עולה לאתר), ובודק
//     שכל קטע נמצא בדיוק פעם אחת בנושא, כדי ששינוי בכספת לא יעבור בשקט;
//   - מחליף כל דוגמה (#### דוגמה N.M — …) בגרסה שבתיקייה examples/ של הריפו: הסבר,
//     הקוד והפלט. הכותרת הופכת לעוגן #ex-N-M, והדוגמאות נרשמות ב-exercises שבראש
//     העמוד (הרשימה בעמודה הצדדית). הקובץ נמצא ב-examples/<נושא ה-url>/<N.M>.md, למשל
//     examples/maven/1.5.md. דוגמה בלי קובץ ב-examples/ עולה עם הפסקה מהכספת, בלי הקישור
//     לקובץ ההרצה, ומופיעה ברשימת "לידיעה";
//   - מתקן קישורים (Obsidian) בין העמודים: [[#כותרת]] באותו עמוד, [[NN - שם#כותרת]] לעמוד
//     אחר באותו נושא ו-[[ב - נושא/NN - שם#כותרת]] לנושא אחר, כך שיצביעו לעמוד הנכון באתר.
//     קישור לעמוד שעוד לא באתר נשאר טקסט, ויהפוך לקישור כשהעמוד יתפרסם;
//   - הופך הפניות בטקסט לקישורים: "בפרק 3" (לעמוד הראשון של הפרק, עם המספר שלו באתר),
//     "בסעיף 2.7" (לכותרת; הבנייה מתקנת את המספר) ו"בדוגמה 1.5" (לדוגמה). מספר הפרק הוא
//     המספר שבכותרות ה-## של העמוד ("## 3.1 …"), לא המספר של הקובץ;
//   - מעתיק את התמונות שהעמודים מציגים ל-content/images.
//
// "ראו גם" כותבים ישר בעמוד שבכספת, כסעיף "## ראו גם" עם קישורים. הקישורים הולכים
// אחרי העמוד, כמו כל קישור אחר.
//
// בסוף הוא מדפיס "דברים לבדוק" (הסקריפט יוצא עם קוד 1): קישורים, הפניות ותמונות שבורים,
// rewrites שלא נמצאו, מאפיינים שגויים וסדר url לא נכון. "לידיעה" לא מכשיל: דוגמאות בלי
// גרסה לאתר, וקבצים ב-examples/ בלי דוגמה בסיכום.
//
// להוסיף נושא (הסדר לפי הסילבוס: Maven, Spring, JVM Advanced Features (אנוטציות),
// Lombok ו-mappers, Spring Boot, JPA): תיקייה חדשה בכספת עם האות הבאה ("ג - שם הנושא"),
// ובה קובץ לכל עמוד, עם publish: true ו-url. הדוגמאות של הנושא נכנסות ל-examples/<נושא ה-url>/<N.M>.md.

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

// rewrites: [מה שכתוב בכספת, מה שעולה לאתר], לפי נושא ה-url (maven, spring…). אפשר לכתוב בהם
// קישורים בסגנון הכספת ([[#8.5 Aggregation|…]]).
const REWRITES = {
  maven: [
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
}

const problems = [] // מונעים פרסום: הסקריפט יוצא עם קוד 1
const notes = [] // לידיעה
const warnings = [] // לידיעה: סדר ומספור
const pending = new Set() // עמודים שיש אליהם קישורים, אבל הם עוד לא באתר
const images = new Map() // שם → נתיב בכספת
let vaultFiles // כל הקבצים בכספת, נטענים כשצריך תמונה

// ---------------------------------------------------------------- הקורס בכספת

const isFence = (line) => line.match(/^\s*(`{3,}|~{3,})/)
const isExampleHeading = (line) => line.match(/^#### דוגמה (\d+\.\d+) — (.+?)\s*$/)
// הפניות בטקסט רגיל הופכות לקישורים (linkReferences). האות שלפני המילה (ב, ו, ש…)
// נכנסת לקישור.
//   "בפרק 8"      → העמוד הראשון של פרק 8, עם המספר שלו באתר ("בפרק 9").
//   "בסעיף 2.7"   → הכותרת של הסעיף. המספר נשאר כמו בכספת, והבנייה מתקנת אותו.
//   "בדוגמה 1.5"  → הדוגמה, בכל עמוד שהיא נמצאת.
const REFERENCE = new RegExp(
  String.raw`(?<![\p{L}\d])([ובלמשהכ]{0,3})(פרקים|פרק|סעיפים|סעיף|דוגמאות|דוגמה)\s+(\d+(?:\.\d+)?)(?!\d|\.\d)`,
  "gu",
)

const URL_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*\/[a-z0-9]+(-[a-z0-9]+)*$/
// הנושאים בכספת הם תיקיות "א - שם", "ב - שם" וכן הלאה: האות היא מקום הנושא בקורס (א = 1).
const LETTERS = "אבגדהוזחטיכלמנסעפצקרשת"

// כל הנושאים וכל העמודים שבכספת, לפי הסדר בקורס, גם אלה שלא מתפרסמים: קישור לעמוד שלא
// מתפרסם צריך לדעת שהעמוד קיים.
const book = readdirSync(vault, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name.match(/^([א-ת]) - (.+)$/))
  .filter(Boolean)
  .map((m) => ({ folder: m[0], letter: m[1], n: LETTERS.indexOf(m[1]) + 1, title: m[2].trim() }))
  .sort((a, b) => a.n - b.n)
  .map((topic) => ({
    ...topic,
    parts: readdirSync(join(vault, topic.folder))
      .map((name) => name.match(/^(\d+) - (.+)\.md$/))
      .filter(Boolean)
      .sort((a, b) => Number(a[1]) - Number(b[1]))
      .map((m) => readPart(topic, m)),
  }))

for (let i = 1; i < book.length; i++) {
  if (book[i].n === book[i - 1].n) problems.push(`שתי תיקיות נושא עם אותה אות: "${book[i - 1].folder}" ו-"${book[i].folder}"`)
}

function readPart(topic, m) {
  const file = m[0]
  const where = `${topic.folder}/${file}`
  let lines = readFileSync(join(vault, topic.folder, file), "utf8").replace(/\r\n/g, "\n").split("\n")

  // המאפיינים: "key: value" בכל שורה, בין שתי שורות "---".
  const props = {}
  if (lines[0].trim() === "---") {
    const end = lines.findIndex((line, i) => i > 0 && line.trim() === "---")
    if (end === -1) {
      problems.push(`${where}: בלוק המאפיינים (---) לא נסגר`)
    } else {
      for (const line of lines.slice(1, end)) {
        const p = line.match(/^([\w-]+):\s*(.*?)\s*$/)
        if (p) props[p[1]] = unquote(p[2])
      }
      lines = lines.slice(end + 1)
    }
  }
  if (props.publish !== undefined && props.publish !== "true" && props.publish !== "false") {
    problems.push(`${where}: publish צריך להיות true או false, ולא "${props.publish}"`)
  }
  const publish = props.publish === "true"
  if (publish && !URL_PATTERN.test(props.url ?? "")) {
    problems.push(`${where}: publish: true, אבל url ${props.url ? `"${props.url}" לא תקין` : "חסר"} (צריך <נושא>/<עמוד>, באנגלית ובאותיות קטנות)`)
  }

  const first = lines.findIndex((line) => line.trim() !== "")
  const heading = lines[first]?.match(/^# חלק (\d+):\s*(.+?)\s*$/)
  let title = m[2]
  if (heading) {
    title = heading[2]
    lines = lines.slice(first + 1)
    if (Number(heading[1]) !== Number(m[1])) problems.push(`${where}: הכותרת היא "חלק ${heading[1]}", אבל מספר הקובץ הוא ${m[1]}`)
  } else {
    problems.push(`${where}: השורה הראשונה אחרי המאפיינים היא לא "# חלק ${Number(m[1])}: ..."`)
  }
  return {
    part: Number(m[1]),
    folder: topic.folder,
    file: file.replace(/\.md$/, ""),
    heading: heading?.[0].slice(2),
    title,
    description: props.description || undefined,
    published: publish && URL_PATTERN.test(props.url ?? ""),
    slug: props.url,
    lines,
  }
}

// ערך מאפיין: "…" (כמו ש-JSON כותב), '…' או טקסט חשוף.
function unquote(value) {
  if (value.startsWith('"')) {
    try {
      return JSON.parse(value)
    } catch {
      return value.replace(/^"(.*)"$/, "$1")
    }
  }
  return value.replace(/^'(.*)'$/, (all, inner) => inner.replace(/''/g, "'"))
}

// נושא ה-url (maven, spring…): הראשון בכל ה-url-ים של התיקייה. הוא קובע את תיקיית הדוגמאות
// ואת ה-REWRITES.
for (const topic of book) {
  const slugs = new Set(topic.parts.filter((p) => p.slug && URL_PATTERN.test(p.slug)).map((p) => p.slug.split("/")[0]))
  if (slugs.size > 1) problems.push(`${topic.folder}: נושאים שונים ב-url של העמודים (${[...slugs].join(", ")}), צריך אחד`)
  topic.slug = [...slugs][0]
}

// rewrites: כל אחד חייב להימצא בדיוק פעם אחת בנושא (בכל עמודיו, גם אלה שלא מתפרסמים).
for (const topic of book) {
  for (const [from, to] of REWRITES[topic.slug] ?? []) {
    const hits = topic.parts.filter((part) => part.lines.join("\n").includes(from))
    const count = topic.parts.reduce((sum, part) => sum + part.lines.join("\n").split(from).length - 1, 0)
    if (count !== 1) {
      problems.push(`${topic.folder}: rewrite נמצא ${count} פעמים במקום פעם אחת, "${from.slice(0, 50)}…"`)
      continue
    }
    hits[0].lines = hits[0].lines.join("\n").replace(from, () => to).split("\n")
  }
}
for (const slug of Object.keys(REWRITES)) {
  if (!book.some((topic) => topic.slug === slug)) notes.push(`REWRITES: אין נושא ${slug} בכספת`)
}

// מה שמתפרסם: העמודים עם publish: true, בנושאים שיש בהם לפחות עמוד אחד כזה. אלה אותם
// אובייקטים כמו ב-book, כך שהקישורים והמספור יכולים להשוות ביניהם.
for (const topic of book) topic.chapters = topic.parts.filter((part) => part.published)
const topics = book.filter((topic) => topic.chapters.length)

// הכספת לא מניבה שום נושא: לא מוחקים את האתר, אלא עוצרים. (למשל כספת שנטענה ריקה, או שנתיב
// שגוי הוביל לתיקייה אחרת.)
if (topics.length === 0) {
  console.log(`לא נמצא אף עמוד עם publish: true ב-${vault}. לא נגעתי ב-content/.`)
  for (const p of problems) console.log(`  - ${p}`)
  process.exit(1)
}

// האתר מסדר את העמודים לפי שם העמוד, החלק שאחרי ה-/ ב-url (כמו localeCompare עם numeric,
// ב-theme/components/chapters.ts), וממספר אותם 01, 02, 03... לפי הסדר.
const compareNames = (a, b) => a.split("/").pop().localeCompare(b.split("/").pop(), "en", { numeric: true, sensitivity: "base" })
const allChapters = topics.flatMap((t) => t.chapters)
{
  for (let i = 1; i < allChapters.length; i++) {
    const [before, after] = [allChapters[i - 1], allChapters[i]]
    if (compareNames(before.slug, after.slug) === 0) problems.push(`שני עמודים עם אותו url, ${after.slug}: חלק ${before.part} וחלק ${after.part}`)
    else if (compareNames(before.slug, after.slug) > 0) {
      problems.push(`האתר יציג את חלק ${after.part} (${after.slug}) לפני חלק ${before.part} (${before.slug}): המספר ב-url צריך לבוא אחרי זה של החלק שלפניו`)
    }
  }
  allChapters.forEach((page, i) => {
    if (i + 1 !== page.part) warnings.push(`חלק ${page.part} (${page.slug}) יוצג באתר כעמוד ${String(i + 1).padStart(2, "0")}, כי לא כל החלקים שלפניו פורסמו`)
  })
  const numbers = book.flatMap((t) => t.parts.map((p) => p.part)).sort((a, b) => a - b)
  numbers.forEach((n, i) => {
    if (i > 0 && n === numbers[i - 1]) problems.push(`שני קבצים עם המספר ${String(n).padStart(2, "0")} בכספת`)
  })
}

// המספר של כל עמוד באתר: הבסיס ממספר ברצף על כל הקורס, לפי שם העמוד (theme/components/chapters.ts).
const siteNumber = new Map([...allChapters].sort((a, b) => compareNames(a.slug, b.slug)).map((c, i) => [c.slug, i + 1]))

// קבצים בשורש הכספת בפורמט הישן ("2 - Spring.md"): סיכום שלם בקובץ אחד לא מיובא יותר.
for (const name of readdirSync(vault)) {
  if (/^\d+ - .+\.md$/.test(name) && statSync(join(vault, name)).size > 0) {
    notes.push(`"${name}" בשורש הכספת לא מיובא: סיכום נכנס לאתר כתיקיית נושא ("ג - שם") עם קובץ לכל עמוד`)
  }
}

// ---------------------------------------------------------------- עוגנים

// Obsidian משמיט מקישור לכותרת סימנים כמו ":" ו-"?", אז משווים בלעדיהם.
const normal = (s) => s.replace(/[:?!,"'׳״]/g, "").replace(/\s+/g, " ").trim()

const examplePages = new Map() // "1.5" → העמוד שבו הדוגמה
for (const topic of book) {
  topic.sections = new Map() // "2.7" → { part, text }
  topic.chapterPages = new Map() // "8" → העמוד הראשון של הפרק
  for (const part of topic.parts) {
    part.headings = new Map() // טקסט כותרת → הכותרת כמו שהיא
    let fence = null
    for (const line of part.lines) {
      const marker = isFence(line)
      if (marker) {
        if (!fence) fence = marker[1]
        else if (line.trim().startsWith(fence)) fence = null
      }
      if (fence) continue
      const example = isExampleHeading(line)
      if (example) {
        examplePages.set(example[1], part)
        continue
      }
      const h = line.match(/^#{2,6}\s+(.+?)\s*$/)
      if (!h) continue
      part.headings.set(normal(h[1]), h[1])
      const number = h[1].match(/^(\d+)\.(\d+)\s/)
      if (number) {
        topic.sections.set(`${number[1]}.${number[2]}`, { part, text: h[1] })
        // מספר הפרק של העמוד הוא המספר של הסעיף הממוספר הראשון שבו.
        part.chapterNumber ??= number[1]
      }
    }
    if (part.chapterNumber && !topic.chapterPages.has(part.chapterNumber)) topic.chapterPages.set(part.chapterNumber, part)
  }
}

// ---------------------------------------------------------------- כתיבת העמודים

// כל תיקייה ב-content/ נוצרת כאן (עמודים ו-images), כך שעמוד שהפסיק להתפרסם נמחק מהאתר.
for (const entry of readdirSync(content, { withFileTypes: true })) {
  if (entry.isDirectory()) rmSync(join(content, entry.name), { recursive: true, force: true })
}

const yamlString = (s) => JSON.stringify(s)

for (const topic of topics) {
  for (const chapter of topic.chapters) {
    mkdirSync(dirname(join(content, `${chapter.slug}.md`)), { recursive: true })
    const exercises = []
    let body = chapter.lines.join("\n")
    body = obsidianOnly(body)
    body = replaceExamples(body, topic, chapter, exercises)
    body = outsideCode(body, (text) => fixLinks(text, topic, chapter))
    body = outsideCode(body, (text, line) => linkReferences(text, topic, chapter, isTableRow(line)), { skipHeadings: true })
    body = collectImages(body, chapter)
    body = body.replace(/\n{3,}/g, "\n\n").trim()

    const front = ["---", `title: ${yamlString(chapter.title)}`, `group: ${yamlString(topic.title)}`, `topic: ${topic.n}`]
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

// קובץ דוגמה: examples/<נושא ה-url>/<N.M>.md. אופציונלי בראשו: ---\ntitle: …\n--- (כותרת אחרת
// מזו שבכספת). כל השאר נכנס לעמוד במקום הפסקה שבכספת.
function readExample(topic, n) {
  const path = join(examplesDir, topic.slug, `${n}.md`)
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
      notes.push(`${chapter.slug}: אין גרסה לאתר לדוגמה ${n} (examples/${topic.slug}/${n}.md), עלתה הפסקה מהכספת`)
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

// קישורים בסגנון Obsidian בין עמודים: [[#כותרת|טקסט]] באותו עמוד, [[05 - Plugins#כותרת|טקסט]]
// לעמוד אחר באותו נושא, [[ב - Spring/13 - למה צריך את Spring#כותרת|טקסט]] לנושא אחר.
// כל קישור מקבל את הכתובת של העמוד באתר ואת הכותרת כמו שהיא כתובה בו.
function fixLinks(text, topic, chapter) {
  return text.replace(/(!?)\[\[([^\]|#]*)(#[^\]|]+)?((?:\\?\|)[^\]]*)?\]\]/g, (all, embed, target, anchor, alias) => {
    if (embed) return all
    // בתוך טבלה כותבים [[...\|...]]: ה-\ נשאר צמוד לטקסט שלפני ה-|.
    const bar = alias?.startsWith("\\|") ? "\\|" : "|"
    const shown = alias ? alias.slice(bar.length) : undefined
    target = target.trim().replace(/\\$/, "")
    anchor = anchor?.slice(1).replace(/\\$/, "").trim()
    // כתובת של עמוד באתר ([[maven/05-plugins#…]]), כמו שכותבים בקבצי הדוגמאות: נשארת.
    if (target && allChapters.some((c) => c.slug === target)) return all
    // עוגן של דוגמה (#ex-1-5): ה-id שהייבוא נותן לכותרת הדוגמה.
    if (!target && anchor && /^ex-\d/.test(anchor)) return all

    let page = chapter
    if (target) {
      page = findPart(topic, target)
      if (!page) {
        problems.push(`${chapter.slug}: קישור לעמוד שלא קיים בכספת, ${all}`)
        return shown ?? anchor ?? target
      }
      if (!page.published) {
        pending.add(`${page.folder}/${page.file}`)
        return shown ?? anchor ?? target
      }
    }
    if (!anchor || (page.heading && normal(anchor) === normal(page.heading))) {
      if (page === chapter && !target) problems.push(`${chapter.slug}: קישור ריק, ${all}`)
      return `[[${page.slug}${bar}${shown ?? page.title}]]`
    }
    if (/^ex-\d/.test(anchor)) return `[[${page === chapter ? "" : page.slug}#${anchor}${bar}${shown ?? anchor}]]`
    const heading = page.headings.get(normal(anchor))
    if (!heading) {
      // קישור שבור גם ב-Obsidian: נשאר רק הטקסט.
      problems.push(`${chapter.slug}: לא נמצאה הכותרת, ${all}`)
      return shown ?? anchor
    }
    const where = page === chapter ? "" : page.slug
    return `[[${where}#${heading}${bar}${shown ?? anchor}]]`
  })
}

// "05 - Plugins" או "א - Maven/05 - Plugins": בלי תיקייה, קודם באותו נושא ואחר כך בכל הכספת
// (כמו ש-Obsidian מחפש קובץ לפי שמו).
function findPart(topic, target) {
  const [folder, file] = target.includes("/") ? target.split("/").map((s) => s.trim()) : [undefined, target]
  const inFolder = (t) => t.parts.find((p) => p.file === file)
  if (folder) return book.find((t) => t.folder === folder)?.parts.find((p) => p.file === file)
  const matches = [inFolder(topic), ...book.filter((t) => t !== topic).map(inFolder)].filter(Boolean)
  return matches[0]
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
  const here = (page) => (page === chapter ? "" : page.slug)
  // עמוד שעוד לא באתר: ההפניה נשארת טקסט, ותהפוך לקישור כשהעמוד יתפרסם.
  const live = (page) => {
    if (page.published) return true
    pending.add(`${page.folder}/${page.file}`)
    return false
  }
  if (word.startsWith("דוגמ")) {
    const page = examplePages.get(number)
    if (!page) {
      if (number.includes(".")) problems.push(`${chapter.slug}: הפניה לדוגמה שלא נמצאה, "${all}"`)
      return all
    }
    if (!live(page)) return all
    return `[[${here(page)}#${exampleId(number)}${bar}${all}]]`
  }
  if (number.includes(".")) {
    const found = topic.sections.get(number)
    if (!found) {
      problems.push(`${chapter.slug}: הפניה לסעיף שלא נמצא, "${all}"`)
      return all
    }
    if (!live(found.part)) return all
    return `[[${here(found.part)}#${found.text}${bar}${all}]]`
  }
  const page = topic.chapterPages.get(number)
  if (!page) {
    problems.push(`${chapter.slug}: הפניה לפרק שלא נמצא, "${all}"`)
    return all
  }
  if (page === chapter) return all
  if (!live(page)) return all
  return `[[${page.slug}${bar}${all.replace(new RegExp(`${number}$`), String(siteNumber.get(page.slug)))}]]`
}

// תמונות: ![[שם]] או ![[שם|רוחב]]. מחפשים את הקובץ בכל הכספת לפי השם שלו (בפועל, ב-attachments).
function findInVault(name) {
  vaultFiles ??= readdirSync(vault, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !/(^|\/)\.(obsidian|git|claude)(\/|$)/.test(entry.parentPath.slice(vault.length)))
    .map((entry) => join(entry.parentPath, entry.name))
  return vaultFiles.filter((path) => basename(path) === name)
}

function collectImages(body, chapter) {
  return body.replace(/!\[\[([^\]|#]+)(\|[^\]]*)?\]\]/g, (all, file) => {
    const name = basename(file.trim())
    const found = findInVault(name)
    if (found.length === 0) problems.push(`${chapter.slug}: תמונה חסרה, ${name}`)
    else if (found.length > 1) problems.push(`${chapter.slug}: כמה קבצים בשם ${name} בכספת`)
    else images.set(name, found[0])
    return all
  })
}

if (images.size) mkdirSync(join(content, "images"), { recursive: true })
for (const [name, path] of images) copyFileSync(path, join(content, "images", name))

// ההגדרות של Callout Studio (צבעים, אייקונים), אם יש בכספת: התוסף שלו ל-Quartz קורא אותן בבנייה.
const studio = join(vault, "callout-studio-quartz.md")
if (existsSync(studio)) copyFileSync(studio, join(content, "callout-studio-quartz.md"))

// קבצי דוגמה שאין להם דוגמה בכספת (מספר שהשתנה, או שגיאת הקלדה בשם הקובץ).
for (const topic of book) {
  const dir = join(examplesDir, topic.slug ?? "")
  if (!topic.slug || !existsSync(dir)) continue
  for (const name of readdirSync(dir)) {
    const n = name.replace(/\.md$/, "")
    if (name.endsWith(".md") && !examplePages.has(n)) notes.push(`examples/${topic.slug}/${name}: אין דוגמה ${n} בסיכום`)
  }
}

const pages = allChapters.length
console.log(`יובאו ${topics.length} נושאים: ${pages} עמודים, ${examplePages.size} דוגמאות, ${images.size} תמונות.`)
if (pending.size) {
  console.log(`\nעמודים שיש אליהם הפניות, אבל הם עוד לא באתר (ההפניות נשארו טקסט):`)
  for (const name of [...pending].sort((a, b) => a.localeCompare(b, "he", { numeric: true }))) console.log(`  - ${name}`)
}
if (warnings.length || notes.length) {
  console.log(`\nלידיעה:`)
  for (const w of [...warnings, ...notes]) console.log(`  - ${w}`)
}
if (problems.length) {
  console.log(`\n${problems.length} דברים לבדוק:`)
  for (const p of problems) console.log(`  - ${p}`)
  process.exitCode = 1
}
