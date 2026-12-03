---
publish: true
url: maven/08-properties
description: "הגדרה ושימוש, properties מובנים ודריסה משורת הפקודה."
---
# חלק 8: Properties

## 7.1 הגדרה ושימוש

כשה-POM מתחיל לגדול, מגלים שחוזרים על אותם ערכים שוב ושוב. אותה גרסת JUnit בשני מקומות, אותה גרסת Java ב-plugin ובמקום אחר, אותו שם של מחלקה ראשית ב-exec plugin וב-jar plugin. מה קורה כשצריך לשנות? צריך לזכור לשנות בכל המקומות — ואם שוכחים אחד, מקבלים באגים מוזרים.

הפתרון: **ה-`pom.xml` יכול להחזיק הגדרות של Properties** (מאפיינים). אתם קובעים מפתח וערך:

```xml
<properties>
    <junit-version>3.8.1</junit-version>
    <source-jdk-version>1.8</source-jdk-version>
    <target-jdk-version>1.8</target-jdk-version>
</properties>
```

שם התגית הוא המפתח, והתוכן שלה הוא הערך. אפשר לבחור כל שם שרוצים.

ואיך משתמשים בערך? בתחביר:

```text
${<property key>}
```

ואפשר להשתמש ב-properties כמעט בכל מקום — בתלויות, בהגדרות של plugins, ועוד:

```xml
<dependency>
    <groupId>junit</groupId>
    <artifactId>junit</artifactId>
    <version>${junit-version}</version>
</dependency>

<plugin>
    <groupId>org.apache.maven.plugins</groupId>
    <artifactId>maven-compiler-plugin</artifactId>
    <version>3.7.0</version>
    <configuration>
        <source>${source-jdk-version}</source>
        <target>${target-jdk-version}</target>
    </configuration>
</plugin>
```

עכשיו, כדי לעבור לגרסת JUnit אחרת, משנים מקום **אחד**. זה כמו קבועים (`final static`) בקוד Java — רק ל-POM.

ועוד משהו מעניין: ראינו בפרק 5 את ה-properties `maven.compiler.source`, `maven.compiler.target` ו-`maven.compiler.release`. אלה properties "מיוחדים" — לא ה-POM שלכם משתמש בהם, אלא ה-compiler plugin קורא אותם ישירות כברירת מחדל לפרמטרים שלו. הרבה plugins עובדים ככה, וזה מה שמאפשר לשנות התנהגות של plugin בלי לגעת בבלוק שלו.

## 7.2 Properties מובנים

חוץ מה-properties שאתם מגדירים, יש **כמה properties מובנים** שמוכנים לשימוש:

| Property | מה הוא מחזיק |
|---|---|
| `${project.basedir}` | התיקייה הנוכחית — איפה שנמצא ה-`pom.xml` |
| `${project.build.directory}` | המיקום של תיקיית `target` |
| `${project.build.sourceDirectory}` | המיקום של תיקיית `src/main/java` |
| `${project.version}`, `${project.artifactId}` | ה-version וה-artifactId של המודול (כל אלמנט ב-POM נגיש דרך `project.`) |
| `${settings.*}` | הגדרות מקומיות של המשתמש (מתוך `settings.xml`) |
| `${env.*}` | גישה למשתני סביבה, למשל `${env.HOME}` |

ויש עוד הרבה — ה-IDE משלים אותם אוטומטית: ב-IntelliJ, תקלידו `${` בתוך ה-POM ותקבלו רשימה. (בשקף יש קישור למדריך הרשמי עם הרשימה המלאה של properties שאפשר להשתמש בהם.)

> [!tip] שני טריקים עם properties משורת הפקודה
> אפשר **לדרוס** property בזמן הרצה, בלי לגעת ב-POM, עם `-D`. למשל `mvn package -Djunit-version=4.13.2`. ואפשר **להדפיס** ערך של property, כדי לראות למה הוא מתורגם בפועל:
> ```bash
> mvn help:evaluate -Dexpression=project.build.directory -q -DforceStdout
> ```

___

#### דוגמה 1.10 — שימוש ב-Properties

בדמו 9 (ה-commit האחרון בריפו של חלק I) מכניסים properties לפרויקט ה-Hello World בארבעה מקומות, לפי הערות הדובר. הראשון — **ה-compiler plugin**: מוחקים את בלוק ה-`<configuration>` עם `<release>21</release>` ומחליפים אותו ב-property בשם `maven.compiler.release`. השני — **גרסה של תלות**: `junit-version` (המרצה מציין שזו לא הדרך הנכונה לנהל גרסאות — את הדרך הנכונה, dependency management, נלמד בפרק 8). השלישי — **שם המחלקה הראשית** ב-exec plugin: `main-class-to-execute`. והרביעי — **שרשור תיקיות**: `dependencies-outer-library` שמוגדר כ-`${project.build.directory}/libs` — property שבנוי מ-property מובנה — ומשמש את ה-copy-dependencies.

**הרצה צעד-אחר-צעד ב-IntelliJ:** [[דוגמה 1.10 - שימוש ב-Properties]]

> [!לסיכום] לסיכום
> מגדירים properties ב-`<properties>` (מפתח = שם התגית, ערך = התוכן), ומשתמשים בהם עם `${key}` כמעט בכל מקום ב-POM. זה חוסך שכפול ומבטיח שינוי במקום אחד. יש גם properties מובנים: `${project.basedir}`, `${project.build.directory}`, `${project.build.sourceDirectory}`, `${settings.*}`, `${env.*}` ועוד. חלק מה-properties (כמו `maven.compiler.release`) נקראים ישירות על ידי plugins. אפשר לדרוס property משורת הפקודה עם `-Dkey=value`.
