---
title: "Release ושורת הפקודה"
group: "Maven"
topic: 1
description: "maven-release-plugin, ואפשרויות שימושיות של mvn בשורת הפקודה."
exercises:
  - n: "1.16"
    id: ex-1-16
  - n: "1.17"
    id: ex-1-17
---

"מודול 3" של המצגת נקרא **Miscellaneous** — שונות. שני נושאים קצרים ומעשיים מאוד: תהליך ה-release, ואפשרויות שורת הפקודה של `mvn`.

## 9.1 תהליך Release

בואו נדמיין את החיים בצוות פיתוח. אנחנו **באמצע עבודה** — בונים את התוכן של גרסה **2.3.4**. כל המודולים של הפרויקט עובדים עם **`2.3.4-SNAPSHOT`** ב-POM-ים שלהם, כדי להשיג מהירות מקסימלית וגילוי מהיר של באגים (זוכרים? SNAPSHOT מתעדכן כל הזמן, אז כולם רואים את השינויים של כולם).

**מה קורה כשהפיתוח נגמר?** בואו ניצור release. הצעדים הם:

1. מוודאים שכל הפרויקט מתקמפל, שהבדיקות עוברות ושכל האימותים תקינים.
2. יוצרים את ה-release!
    1. עוברים על **כל** ה-POM-ים ומסירים את ה-`-SNAPSHOT` מהגרסה. בפועל, זה יוצר POM-ים עם הגרסה `2.3.4`.
    2. עושים commit ל-VCS (כלומר ל-git) של עדכון ה-POM-ים.
    3. שמים **tag** על ה-commit — זהו release 2.3.4.
3. מתקדמים לגרסה הבאה: מעדכנים את כל ה-POM-ים ל-`2.3.5-SNAPSHOT`.

```mermaid
gitGraph
    commit id: "work on 2.3.4-SNAPSHOT"
    commit id: "more work"
    commit id: "set version 2.3.4" tag: "v2.3.4"
    commit id: "set version 2.3.5-SNAPSHOT"
    commit id: "work on 2.3.5-SNAPSHOT"
```

עכשיו תדמיינו לעשות את זה ידנית על פרויקט עם 40 מודולים. לעבור על 40 קבצים, לא לפספס אף אחד, לא לטעות במספר, לזכור לעשות tag... זה בדיוק סוג המשימה שבני אדם עושים בה טעויות.

ולכן יש **maven-release-plugin!** יש לו שני goals עיקריים.

**Goal: `prepare`** — הוא בערך... עושה את **כל** הצעדים שתיארנו למעלה (!!!). הוא בודק שאין שינויים שלא נשמרו ב-git, מריץ את הבנייה והבדיקות, מסיר את ה-`-SNAPSHOT` מכל ה-POM-ים, עושה commit, שם tag, מקדם את כל ה-POM-ים ל-SNAPSHOT הבא ועושה עוד commit. בשביל זה הוא **דורש להוסיף פרטי scm** (מערכת ניהול הגרסאות — git) ל-POM:

```xml
<scm>
    <!-- where the code lives, so the plugin can commit and tag -->
    <connection>scm:git:https://github.com/my-org/my-project.git</connection>
    <developerConnection>scm:git:https://github.com/my-org/my-project.git</developerConnection>
    <tag>HEAD</tag>
</scm>
```

**Goal: `perform`** — מריץ `mvn clean deploy` על גרסת ה-release (למשל 2.3.4, מתוך ה-tag), כדי באמת לדחוף את תוצרי ה-release למאגר הבא בתור (ארגוני או מרכזי).

```bash
mvn release:prepare   # versions, commit, tag, next SNAPSHOT, commit
mvn release:perform   # check out the tag and run "clean deploy" on it
```

___

<h4 class="hd-exercise" id="ex-1-16">דוגמה 1.16 — Release Plugin</h4>

נשחרר את גרסה 1.0 של ספר הטלפונים. כל המודולים עכשיו ב-`1.0-SNAPSHOT`, והתוכן של 1.0 מוכן. ה-`maven-release-plugin` צריך שני דברים ב-POM ההורה. הראשון הוא בלוק `<scm>`, שאומר לו איפה ריפו ה-git. כאן זה הריפו המקומי עצמו, כדי שאפשר יהיה לנסות בלי שרת. השני הוא ה-plugin, עם שלוש הגדרות:

```xml
<!-- phone-book/pom.xml -->
<scm>
    <connection>scm:git:file://${project.basedir}</connection>
    <developerConnection>scm:git:file://${project.basedir}</developerConnection>
    <tag>HEAD</tag>
</scm>

<build>
    <plugins>
        <plugin>
            <groupId>org.apache.maven.plugins</groupId>
            <artifactId>maven-release-plugin</artifactId>
            <version>3.1.1</version>
            <configuration>
                <!-- the tag will be v1.0, not phone-book-1.0 -->
                <tagNameFormat>v@{project.version}</tagNameFormat>
                <!-- don't ask for each module's version: they all follow the parent -->
                <autoVersionSubmodules>true</autoVersionSubmodules>
                <!-- commit and tag locally; there is no remote to push to -->
                <pushChanges>false</pushChanges>
            </configuration>
        </plugin>
    </plugins>
</build>
```

שימו לב ל-`@{project.version}` עם `@` ולא `$`: את הביטוי הזה מתרגם ה-plugin עצמו, ברגע שהוא כבר יודע את גרסת ה-release, ולא Maven כשהוא קורא את ה-POM. ה-plugin דורש שכל הקבצים יהיו ב-git ושלא יהיו שינויים שלא נשמרו:

```bash
cd phone-book
git init -b main
printf 'target/\n' > .gitignore
git add -A
git commit -m "Phone book 1.0 content"
```

ועכשיו:

```bash
mvn release:prepare -B
```

הדגל `-B` (batch mode) אומר ל-plugin לא לשאול שאלות: גרסת ה-release תהיה 1.0 (בלי `-SNAPSHOT`), שם ה-tag `v1.0`, והגרסה הבאה 1.1-SNAPSHOT. בלי `-B` הוא שואל על כל אחד מאלה ומציע את אותן תשובות. הפלט, בקיצור (בלי שורות ה-`Executing: ... git ...`):

```text
[INFO] Checking dependencies and plugins for snapshots ...
[INFO] Transforming pom.xml phone-book 'phone-book'...
[INFO] Transforming phone-book-common/pom.xml phone-book-common 'phone-book-common'...
[INFO] Transforming phone-book-storage/pom.xml phone-book-storage 'phone-book-storage'...
[INFO] Transforming phone-book-service/pom.xml phone-book-service 'phone-book-service'...
[INFO] Transforming phone-book-usage/pom.xml phone-book-usage 'phone-book-usage'...
[INFO] Executing goals 'clean verify'...
[INFO] [INFO] BUILD SUCCESS
[INFO] Checking in modified POMs...
[INFO] Tagging release with the label v1.0...
[INFO] Transforming pom.xml phone-book 'phone-book'...
...
[INFO] Checking in modified POMs...
[INFO] Release preparation complete.
[INFO] BUILD SUCCESS
```

אפשר לזהות בפלט את כל הצעדים [[#9.1 תהליך Release|מסעיף 9.1]]. הוא בדק שאין תלויות ב-SNAPSHOT של מישהו אחר (גרסה סופית לא יכולה להיות תלויה במשהו שעוד ישתנה). הוא שינה את כל חמשת ה-POM-ים ל-1.0, הריץ עליהם `clean verify` כדי לוודא שהגרסה הזו נבנית והבדיקות עוברות, עשה commit ושם tag. ואז שינה שוב את כל ה-POM-ים, ל-1.1-SNAPSHOT, ועשה עוד commit. ההיסטוריה מראה את זה:

```bash
git log --oneline --decorate
```

```text
311dc06 (HEAD -> main) [maven-release-plugin] prepare for next development iteration
d3f75ce (tag: v1.0) [maven-release-plugin] prepare release v1.0
d1c10fa Phone book 1.0 content
```

(ה-hashes אצלכם יהיו אחרים.) ב-commit המתויג, הגרסה בכל ה-POM-ים היא `1.0`, וגם ה-`<tag>` שבתוך `<scm>` הפך ל-`v1.0`. בקבצים עצמם, אחרי ה-commit האחרון, כתוב כבר `1.1-SNAPSHOT`, וה-`<tag>` חזר להיות `HEAD`.

ה-plugin השאיר בשורש שני קבצי עבודה, `release.properties` ו-`pom.xml.releaseBackup`. את הראשון קורא `release:perform`. אצלנו `perform` לא ירוץ, כי הוא מריץ `deploy` ואין לנו מאגר מרוחק להעלות אליו (בפרויקט אמיתי מגדירים אותו ב-`<distributionManagement>`), אז מנקים:

```bash
mvn release:clean
```

> [!שימו לב] שימו לב: `prepare` מסרב לעבוד עם שינויים שלא נשמרו
> אם שיניתם קובץ ולא עשיתם לו commit, תקבלו:
> ```text
> [ERROR] Failed to execute goal org.apache.maven.plugins:maven-release-plugin:3.1.1:prepare (default-cli) on project phone-book: Cannot prepare the release because you have local modifications :
> [ERROR] [phone-book-common/src/main/java/mta/patmal/maven/phonebook/common/PhoneBookEntry.java:modified]
> ```
> וזה בכוונה: גרסה שיוצאת ל-release צריכה להיות בדיוק מה שנמצא ב-git תחת ה-tag. בגלל זה גם כדאי ש-`target/` יהיה ב-`.gitignore` לפני הניסיון הראשון.

> [!הרחבה משעממת] הרחבה משעממת: מה עשתה ההגדרה `pushChanges`
> בברירת מחדל, `prepare` גם דוחף (`git push`) את שני ה-commits ואת ה-tag לשרת. בריפו מקומי בלי remote אין לאן לדחוף, ולכן כיבינו את זה. בפרויקט אמיתי, ה-`<scm>` מצביע על הריפו ב-GitHub, ו-`pushChanges` נשאר בברירת המחדל.

## 9.2 אפשרויות שורת פקודה (CLI)

Maven מגיע עם הרבה אפשרויות לשורת הפקודה. המוכרות והשימושיות ביותר, לפי המצגת:

**`-DskipTests=true`** ← **מדלג על הרצת הבדיקות** (בשלב `test`). הבדיקות עדיין **מתקמפלות**, אבל לא רצות. משתמשים בזה כשרק רוצים ליצור את התוצרים, ואין זמן לבדיקות... (בזהירות...). אפשר גם לכתוב בקיצור `-DskipTests`.

**`-Dmaven.test.skip=true`** ← **מדלג על כל שלב הבדיקות**, כולל **אי-קימפול** של מחלקות הבדיקה בכלל! משתמשים בזה כשממש ממהרים! ויש לזה גם יתרון אמיתי: אם קוד הבדיקות **לא מתקמפל** כרגע (נגיד, באמצע refactoring), רק האפשרות הזו תאפשר לכם לבנות.

**`-s <path>`** ← מפעיל את Maven עם קובץ `settings.xml` **חלופי**. שימושי למשל כשעובדים מול שני ארגונים עם מאגרים שונים.

**`-o`** ← **עבודה offline**. במצב הזה כל התלויות יחופשו **אך ורק במאגר המקומי** (`.m2`). אם תלות לא נמצאת שם — הבנייה תיכשל. משתמשים בזה בעיקר כשרוצים לכפות על Maven לעבוד עם ה-snapshots הנוכחיים, ולמנוע ממנו לחפש עדכונים בחוץ (וגם — בטיסה, או כשהרשת איטית).

**`-U`** ← **מכריח את Maven לנסות להביא עדכונים ל-SNAPSHOTs מהמאגר המרוחק**, בלי קשר לחותמת הזמן שלהם ולמדיניות העדכון. משתמשים בזה בעיקר כשרוצים לכפות על Maven לקבל עדכונים מבחוץ, ולא לקחת סיכון של תוצר לא-מעודכן (שהחבר שלכם אולי בדיוק עדכן...).

שימו לב ש-`-o` ו-`-U` הם בדיוק הפכים: אחד אומר "אל תלך לרשת בכלל", והשני אומר "לך לרשת גם אם אתה חושב שאין צורך".

ועוד כמה אפשרויות שימושיות שלא הופיעו במצגת, אבל תפגשו בעבודה:

| אפשרות | מה היא עושה |
|---|---|
| `-B` | Batch mode — בלי שאלות אינטראקטיביות ובלי צבעים. מתאים ל-CI (ראינו [[#ex-1-16\|בדוגמה 1.16]]) |
| `-q` / `-X` | Quiet (רק שגיאות) / Debug (המון פרטים, לאבחון בעיות) |
| `-e` | מציג את ה-stack trace המלא כשיש שגיאה |
| `-T 4` | בנייה מקבילית עם 4 threads (מודולים שלא תלויים זה בזה נבנים במקביל) |
| `-pl <module>` / `-am` | לבנות רק מודול מסוים / וגם את מה שהוא צריך |
| `-rf :<module>` | להמשיך בנייה שנכשלה מהמודול הזה (Resume From) |
| `-P <profile>` | להפעיל profile |
| `-D<key>=<value>` | להגדיר / לדרוס property |
| `-v` / `-h` | גרסה / עזרה עם רשימת כל האפשרויות |

לרשימה המלאה יש [עמוד רשמי של אפשרויות שורת הפקודה](https://maven.apache.org/ref/current/maven-embedder/cli.html), או פשוט `mvn -h`.

___

<h4 class="hd-exercise" id="ex-1-17">דוגמה 1.17 — אפשרויות שורת פקודה</h4>

ננסה את שני הזוגות החשובים מהסעיף על `hello-world` [[maven/08-properties#ex-1-10|מדוגמה 1.10]]: שתי הדרכים לדלג על בדיקות, ו-offline.

**`-DskipTests` מול `-Dmaven.test.skip=true`.** קודם הראשון:

```bash
mvn clean install -DskipTests
```

```text
[INFO] --- compiler:3.14.1:testCompile (default-testCompile) @ hello-world ---
[INFO] Compiling 1 source file with javac [debug release 21] to target/test-classes
[INFO] --- surefire:3.5.4:test (default-test) @ hello-world ---
[INFO] Tests are skipped.
[INFO] BUILD SUCCESS
```

הבדיקות **קומפלו**, אבל לא רצו. ועכשיו השני:

```bash
mvn clean install -Dmaven.test.skip=true
```

```text
[INFO] --- compiler:3.14.1:testCompile (default-testCompile) @ hello-world ---
[INFO] Not compiling test sources
[INFO] --- surefire:3.5.4:test (default-test) @ hello-world ---
[INFO] Tests are skipped.
[INFO] BUILD SUCCESS
```

הפעם ה-compiler plugin אומר `Not compiling test sources`, ובסוף הבנייה אין בכלל `target/test-classes`. בשני המקרים ה-goals עצמם עדיין רצים, כפי שרואים בשורות ה-`---`, אבל כל אחד מהם קורא את ה-property ומחליט לא לעשות כלום: `skipTests` נקרא רק על ידי surefire, ו-`maven.test.skip` נקרא גם על ידי ה-compiler (בשלב `test-compile`). לכן רק השני יעזור כשקוד הבדיקות לא מתקמפל כרגע.

**`-o` (offline).** כל התלויות של `hello-world` כבר ב-`.m2`, אז offline לא משנה כלום:

```bash
mvn -o clean install
```

```text
[INFO] BUILD SUCCESS
```

עכשיו נבקש גרסה של Kafka שעוד לא הורדנו, עם ה-property [[maven/08-properties#ex-1-10|מדוגמה 1.10]]:

```bash
mvn -o clean install -Dkafka.version=3.9.1
```

```text
[INFO] BUILD FAILURE
[ERROR] Failed to execute goal on project hello-world: Could not resolve dependencies for project mta.patmal.maven:hello-world:jar:1.0-SNAPSHOT
[ERROR] dependency: org.apache.kafka:kafka-clients:jar:3.9.1 (compile)
[ERROR] 	Cannot access central (https://repo.maven.apache.org/maven2) in offline mode and the artifact org.apache.kafka:kafka-clients:jar:3.9.1 has not been downloaded from it before.
```

ההודעה אומרת בדיוק מה קרה: Maven יודע שהקובץ נמצא ב-central, אבל אסור לו לצאת לרשת, וב-`.m2` הוא לא נמצא. אותה פקודה בלי `-o` תוריד את 3.9.1 ותצליח.

ומה עם `-U`? הוא משפיע רק על תלויות SNAPSHOT שמגיעות ממאגר מרוחק, ול-`hello-world` אין כאלה (כל התלויות שלו הן RELEASE), אז כאן לא נראה הבדל. בפרויקט שתלוי ב-SNAPSHOT של צוות אחר, `mvn -U install` בודק מיד אם יש גרסה חדשה, גם אם לא עבר יום מאז הבדיקה הקודמת ([[maven/06-dependencies#6.4 תהליך פתרון התלויות (Resolution)|סעיף 6.4]]).

> [!tip] טיפ: הכפתורים בחלון של Maven ב-IntelliJ
> בסרגל של חלון ה-Maven יש כפתור **Toggle Offline Mode** (שקול ל-`-o`) וכפתור **Toggle 'Skip Tests' Mode** (שקול ל-`-DskipTests`). כשהם דולקים, הם חלים על כל הרצה מהחלון, אז כדאי לזכור לכבות אותם.

> [!לסיכום] לסיכום
> **Release** ידני = להסיר `-SNAPSHOT` מכל ה-POM-ים, commit, tag, לעבור ל-SNAPSHOT הבא ו-commit — מועד לטעויות. **maven-release-plugin** עושה את כל זה ב-`release:prepare` (צריך בלוק `<scm>`), ו-`release:perform` עושה `clean deploy` לגרסה המתויגת. **אפשרויות CLI** חשובות: `-DskipTests` (מקמפל בדיקות, לא מריץ), `-Dmaven.test.skip=true` (לא מקמפל ולא מריץ), `-s` (settings חלופי), `-o` (offline — רק `.m2`), `-U` (לכפות עדכון SNAPSHOTs).
