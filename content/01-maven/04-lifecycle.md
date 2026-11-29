---
title: "מחזור החיים"
group: "Maven"
description: "שלבים, שלושת מחזורי החיים, ה־Default Lifecycle ואיך מריצים אותו."
exercises:
  - n: "1.2"
    id: ex-1-2
---

## 4.1 מה זה Lifecycle

Maven מגדיר **מחזור חיים** (Lifecycle). מה זה אומר? מחזור חיים הוא **תהליך שדרכו פעילות מסוימת מתקדמת** — באופן כללי, רצף של שלבים. Maven ייקח את הפרויקט (זה שמתואר ב-`pom.xml`) ויעביר אותו דרך מחזור החיים (או מחזורי החיים) שנבקש ממנו.

בואו נבין את המבנה של מחזור חיים. מחזור חיים מחזיק **צעדים** שצריך לעבור, ולצעדים האלה קוראים **שלבים** (Phases). לגבי השלבים יש כמה כללים חשובים. הכלל הראשון: **השלבים מסודרים** — יש להם סדר קבוע. הכלל השני: **מחזור החיים לא מכריח אתכם לעבור את כולו** — אפשר לעצור באמצע. הכלל השלישי, והכי חשוב: **ההרצה של השלבים היא מצטברת** (accumulative). אם אתם מפעילים את מחזור החיים בשלב j, זה אומר ש**כל** השלבים עד j (כולל j) יבוצעו גם הם. והכלל הרביעי: **אם שלב אחד נכשל, כל ההרצה נעצרת**.

```mermaid
flowchart TB
    A["Step A"] --> B["Step B"] --> C["Step C"] --> D["..."] --> J["Step j"] --> E["..."] --> N["Step N"]
    ASK(["mvn j"]) -.->|"run up to here"| J
    style J fill:#ffd6d6,stroke:#d33,stroke-width:2px
    style N fill:#eeeeee,stroke:#999,stroke-dasharray: 5 5
    style E fill:#eeeeee,stroke:#999,stroke-dasharray: 5 5
```

אנלוגיה טובה היא מכונת כביסה. יש לה תוכנית קבועה: מילוי מים, כביסה, שטיפה, סחיטה. אם תבחרו "תעצור אחרי השטיפה", המכונה לא תדלג ישר לשטיפה — היא תמלא מים, תכבס ואז תשטוף. אי אפשר לשטוף בגדים שלא כובסו. ובאותו אופן, אי אפשר לארוז jar מקוד שלא קומפל. ואם הצינור נסתם באמצע הכביסה? המכונה עוצרת ולא ממשיכה לסחיטה — בדיוק כמו ש-Maven עוצר כשבדיקה נכשלת, ולא ייצר לכם jar שבור.

## 4.2 שלושת מחזורי החיים של Maven

Maven מחזיק **שלושה** מחזורי חיים פנימיים.

![[maven-clean-lifecycle-intellij.png|200]]

הראשון הוא **Clean** — משמש לניקוי כל תוצרי הקומפילציה שקיימים מקומית. בפועל, הוא **מוחק את תיקיית `target`**. זה מבטיח התחלה "נקייה" (fresh start), בלי שאריות מבנייה קודמת. יש לו שלושה שלבים: `pre-clean`, `clean` ו-`post-clean` (כמו שרואים בתמונה מחלון ה-Maven של IntelliJ).

השני הוא **Site** — משמש ליצירת **אתר אינטרנט שמתאר את הפרויקט**, עם תיעוד וחומרי תמיכה אחרים (דוחות, רשימת תלויות, מפתחים וכו'). השלבים שלו הם `pre-site`, `site`, `post-site` ו-`site-deploy`. בפועל משתמשים בו פחות.

והשלישי הוא **Default** — מחזור החיים **הראשי**, שאחראי על תהליך הבנייה העיקרי ש-Maven נועד לבצע. עליו נדבר עכשיו.

## 4.3 ה-Default Lifecycle

![[maven-default-lifecycle.png]]

תסתכלו על התמונה. יש בה הרבה שלבים — 23 בסך הכול — אבל רובם (התכלכלים הבהירים) הם **שלבים פנימיים** שקיימים כדי לתת "נקודות עגינה" לפעולות מתקדמות, כמו יצירת קוד אוטומטית. השלבים **הראשיים** (הכחולים הכהים) הם אלה שתשתמשו בהם כל יום, אז בואו נדבר על מה כל אחד מהם עושה:

```mermaid
flowchart LR
    V["validate"] --> C["compile"] --> TC["test-compile"] --> T["test"] --> P["package"] --> VE["verify"] --> I["install"] --> D["deploy"]
```

**`validate`** — בודק שהפרויקט תקין ושיש את כל המידע הדרוש. **`compile`** — מקמפל את קוד המקור. התוצאה נשמרת ב-`target/classes`. **`test-compile`** — מקמפל את קוד הבדיקות. התוצאה נשמרת ב-`target/test-classes` (רואים? מופרד מהקוד האמיתי). **`test`** — מריץ את בדיקות היחידה (unit tests). ברירת המחדל היא JUnit Jupiter — כלומר JUnit 5 (בעבר, JUnit 4). **`package`** — יוצר jar (בברירת מחדל) מהקלאסים המקומפלים, ושם אותו ב-`target`. **`verify`** — מריץ בדיקות נוספות על התוצר הארוז (למשל בדיקות אינטגרציה), כדי לוודא שהוא עומד בקריטריונים. **`install`** — **מעתיק את ה-jar למאגר המקומי** (`.m2`), כדי שפרויקטים אחרים על אותו מחשב יוכלו להשתמש בו. ו-**`deploy`** — **מעלה את ה-jar למאגר מרוחק** (ארגוני או מרכזי), כדי שאחרים יוכלו להשתמש בו.

שימו לב לקשר למה שדיברנו [[01-maven/01-build-tools|בפרק 1]]: `compile` עונה על "איפה הקבצים ולאן לשים אותם", `test` עונה על "איך מריצים בדיקות", `package` עונה על "איזה סוג תוצר ואיך קוראים לו", ו-`install` ו-`deploy` עונים על שאלת **הנראות** — בתוך המחשב שלי, בתוך החברה, או לכל העולם.

> [!tip] ההבדל שכדאי לזכור בין package ל-install
> אחרי `mvn package` יש לכם jar בתיקיית `target` של הפרויקט — וזהו. אף פרויקט אחר במחשב לא יודע עליו. אחרי `mvn install` אותו jar מועתק גם ל-`~/.m2/repository/<group>/<artifact>/<version>/`, ומעכשיו כל פרויקט אחר במחשב שלכם יכול להצהיר עליו כתלות. נראה [[01-maven/09-multi-module|בפרק 9]] למה זה קריטי בפרויקט עם כמה מודולים.

## 4.4 הרצת מחזור חיים

איך מפעילים את מחזור החיים של Maven? כלומר, איך מריצים שלב (או שלבים)? פשוט כותבים `mvn` ואחריו **שלב היעד** — השלב שאליו אתם רוצים להגיע:

```bash
mvn <life cycle destination phase>
```

למשל:

```bash
mvn clean package
```

הפקודה הזו תעביר את הפרויקט דרך השלבים הבאים:

```mermaid
flowchart LR
    subgraph CL["Clean lifecycle"]
        PC["pre-clean"] --> CLN["clean"]
    end
    subgraph DL["Default lifecycle"]
        VA["validate"] --> D1["..."] --> CO["compile"] --> D2["..."] --> TE["test"] --> D3["..."] --> PA["package"]
    end
    CLN --> VA
```

שימו לב למשהו מעניין — כתבנו **שני** שלבים, `clean` ו-`package`, והם שייכים ל**שני מחזורי חיים שונים**. אז איך Maven יודע מה לעשות? Maven מחפש את השם שנתתם בין כל מחזורי החיים שהוא מכיר. את `clean` הוא מוצא ב-Clean lifecycle, ומריץ את כל השלבים בו עד `clean` (כלומר `pre-clean` ואז `clean`). את `package` הוא מוצא ב-Default lifecycle, ומריץ את כל השלבים עד `package`. וההרצה היא לפי הסדר שכתבתם.

עוד כמה דברים שכדאי לדעת. אם תריצו `mvn install` בלי `clean`, Maven ישתמש במה שכבר יש ב-`target`, וזה מהיר יותר, אבל לפעמים נשארות שאריות (למשל, מחלקה שמחקתם מהקוד אבל ה-`.class` שלה עדיין שם). לכן `mvn clean install` הוא "הפקודה הבטוחה" שתשמעו הכי הרבה. ואם תכתבו שלב שלא קיים, למשל `mvn compil`, תקבלו שגיאה בסגנון `Unknown lifecycle phase "compil"` — ו-Maven יציג לכם את רשימת השלבים החוקיים.

___

<h4 class="hd-exercise" id="ex-1-2">דוגמה 1.2 — הרצת מחזור החיים</h4>

עכשיו נעביר את `hello-world` [[01-maven/02-basics#ex-1-1|מדוגמה 1.1]] דרך כל מחזור החיים, עד `install`, ונראה מה כל שלב משאיר אחריו:

```bash
cd ~/IdeaProjects/hello-world
mvn clean install
```

הפלט, בלי שורות הרווח ועם נתיבים מקוצרים:

```text
[INFO] --- clean:3.4.0:clean (default-clean) @ hello-world ---
[INFO] --- resources:3.3.1:resources (default-resources) @ hello-world ---
[INFO] skip non existing resourceDirectory .../hello-world/src/main/resources
[INFO] --- compiler:3.13.0:compile (default-compile) @ hello-world ---
[INFO] Compiling 1 source file with javac [debug release 17] to target/classes
[INFO] --- resources:3.3.1:testResources (default-testResources) @ hello-world ---
[INFO] skip non existing resourceDirectory .../hello-world/src/test/resources
[INFO] --- compiler:3.13.0:testCompile (default-testCompile) @ hello-world ---
[INFO] Compiling 1 source file with javac [debug release 17] to target/test-classes
[INFO] --- surefire:3.3.0:test (default-test) @ hello-world ---
[INFO] Running mta.patmal.maven.AppTest
[INFO] Tests run: 1, Failures: 0, Errors: 0, Skipped: 0
[INFO] --- jar:3.4.2:jar (default-jar) @ hello-world ---
[INFO] Building jar: .../hello-world/target/hello-world-1.0-SNAPSHOT.jar
[INFO] --- install:3.1.2:install (default-install) @ hello-world ---
[INFO] Installing .../hello-world/pom.xml to ~/.m2/repository/mta/patmal/maven/hello-world/1.0-SNAPSHOT/hello-world-1.0-SNAPSHOT.pom
[INFO] Installing .../hello-world/target/hello-world-1.0-SNAPSHOT.jar to ~/.m2/repository/mta/patmal/maven/hello-world/1.0-SNAPSHOT/hello-world-1.0-SNAPSHOT.jar
[INFO] BUILD SUCCESS
```

כל שורה שמתחילה ב-`---` היא goal אחד שרץ, בפורמט `plugin:version:goal (execution id)`. שימו לב שהשלבים עצמם לא מופיעים בפלט: מה שרץ בפועל הם ה-goals שמחוברים לשלבים, ועל זה בדיוק נדבר בפרק הבא. הסדר הוא סדר השלבים: `clean`, ואחריו `compile`, `test-compile`, `test`, `package` ו-`install`. שלבים שאין עליהם אף goal, כמו `validate` ו-`verify`, עברו בשקט. והגרסאות של ה-plugins (‏3.4.0, 3.13.0 וכו') הן אלה שה-archetype נעל ב-`pluginManagement`.

מה נשאר ב-`target`? בערך זה (השמטתי כמה תיקיות עזר):

```text
target/
├── classes/mta/patmal/maven/App.class               <- compile
├── test-classes/mta/patmal/maven/AppTest.class      <- test-compile
├── surefire-reports/                                <- test: a report per test class
├── maven-archiver/pom.properties                    <- package: the GAV, inside the jar too
└── hello-world-1.0-SNAPSHOT.jar                     <- package
```

והשלב `install` העתיק את ה-jar למאגר המקומי, לנתיב שבנוי מה-GAV ([[01-maven/03-repositories#3.1 מאגרים והיררכיה שלהם|סעיף 3.1]]):

```bash
ls ~/.m2/repository/mta/patmal/maven/hello-world/1.0-SNAPSHOT/
```

```text
_remote.repositories
hello-world-1.0-SNAPSHOT.jar
hello-world-1.0-SNAPSHOT.pom
maven-metadata-local.xml
```

ליד ה-jar יושב גם עותק של ה-POM. ככה, פרויקט אחר שיצהיר על `hello-world` כתלות ידע גם על התלויות **שלנו** ([[01-maven/06-dependencies#6.5 תלויות טרנזיטיביות|סעיף 6.5]]).

נשאר רק להריץ. ה-jar מחזיק את `App.class`, אז נותנים אותו כ-classpath ומציינים את המחלקה הראשית:

```bash
java -cp target/hello-world-1.0-SNAPSHOT.jar mta.patmal.maven.App
```

```text
Hello World!
```

ומה עם `java -jar`, בלי לציין מחלקה?

```text
$ java -jar target/hello-world-1.0-SNAPSHOT.jar
no main manifest attribute, in target/hello-world-1.0-SNAPSHOT.jar
```

ה-jar לא יודע איזו מחלקה היא הראשית, כי אף אחד לא כתב את זה בקובץ ה-manifest שלו. נתקן את זה [[01-maven/06-dependencies#ex-1-7|בדוגמה 1.7]].

> [!tip] טיפ: אותה פקודה מתוך IntelliJ
> בחלון של Maven (הלשונית עם ה-"m" בצד ימין), תחת **Lifecycle**, לחיצה כפולה על `install` מריצה `mvn install`. כדי להריץ `clean install` ביחד, מסמנים את שניהם עם <kbd>⌘</kbd> ולוחצים על כפתור ה-Run של החלון, או לוחצים <kbd>⌃</kbd><kbd>⌃</kbd> ומקלידים `mvn clean install`.

> [!לסיכום] לסיכום
> מחזור חיים הוא רצף **מסודר** של **שלבים** (phases). כשמבקשים שלב מסוים, Maven מריץ **את כל השלבים שלפניו** וגם אותו; אם שלב נכשל — הכול נעצר. יש שלושה מחזורי חיים: **Clean** (מוחק את `target`), **Site** (אתר תיעוד) ו-**Default** (הבנייה עצמה). השלבים הראשיים של Default הם `validate`, `compile`, `test-compile`, `test`, `package`, `verify`, `install`, `deploy`. מריצים עם `mvn <phase>`, ואפשר לשלב שלבים ממחזורים שונים, כמו `mvn clean install`.
