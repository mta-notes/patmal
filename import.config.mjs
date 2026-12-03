// מה שמיוחד לקורס בייבוא מהכספת. כל השאר בסקריפט המשותף שבבסיס
// (quartz-hebrew, scripts/import-notes.mjs), שההסבר המלא בראשו.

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

export default {
  // איפה הכספת. אפשר לעקוף בארגומנט לסקריפט או ב-NOTES_DIR.
  vault: "~/Library/CloudStorage/OneDrive-Personal/Computer Science/Courses/E2E Dev/E2E Dev BOOK",
  // כל דוגמה (#### דוגמה N.M — …) מוחלפת בקובץ examples/<נושא ה-url>/<N.M>.md.
  examples: "files",
  // "בפרק 3", "בסעיף 2.7" ו"בדוגמה 1.5" בטקסט הופכים לקישורים.
  linkReferences: true,
  rewrites: REWRITES,
}
