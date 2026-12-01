---
title: "מאגרים ו־settings.xml"
group: "Maven"
topic: 1
description: "המאגר המקומי, הארגוני והמרכזי, איפה מגדירים מאגר, והקובץ settings.xml."
---

## 3.1 מאגרים והיררכיה שלהם

עד עכשיו דיברנו על זה ש-Maven "מביא" ספריות. אבל מאיפה? התשובה היא **מאגרים** (Repositories). Maven עובד עם מאגרים שמחזיקים את **כל התוצרים של Maven** — ספריות, plugins, POM-ים, הכול.

ואיך מוצאים תוצר מסוים בתוך מאגר? בעזרת ה-**GAV**, כמובן. וכאן הקסם: **ה-GAV מתורגם לתיקיות במערכת הקבצים**. כל נקודה ב-groupId הופכת לתיקייה, אחריה תיקייה בשם ה-artifactId, ואחריה תיקייה בשם הגרסה:

```text
a.b.c:d-e:1.5   ->   a/b/c/d-e/1.5/

org.junit.jupiter:junit-jupiter-api:5.11.0
  ->  org/junit/jupiter/junit-jupiter-api/5.11.0/junit-jupiter-api-5.11.0.jar
```

שימו לב שהנקודות ב-groupId הופכות לתיקיות, אבל המקפים ב-artifactId נשארים חלק מהשם. זה בדיוק כמו הכתובת שדיברנו עליה — ה-GAV הוא ממש הנתיב לקובץ.

Maven מנהל **היררכיה של מאגרים**, בשלוש שכבות:

```mermaid
flowchart LR
    M["mvn<br/>(your build)"] --> L["Local repository<br/>~/.m2/repository"]
    L -- "not found? ask" --> O["Organizational repository<br/>(optional)<br/>Nexus / Artifactory / GitLab"]
    O -- "not found? ask" --> C["Central repository<br/>(the WWW)"]
```

השכבה הראשונה היא **המאגר המקומי** (Local repository). זו תיקייה נסתרת על המחשב שלכם, בברירת מחדל `<user home dir>/.m2/repository` — ב-Mac זה `~/.m2/repository`, כלומר `/Users/<השם שלכם>/.m2/repository`. התיקייה הזו מחזיקה (כמו מטמון, cache) את כל התוצרים ש**אתם מייצרים** ואת כל התוצרים ש**אתם צורכים**. ושוב, ה-GAV מייצג את מבנה התיקיות שבתוכה. המאגר המקומי משמש בעיקר ל-caching: אם עשרה פרויקטים שלכם משתמשים באותה ספרייה, היא תהיה שמורה פעם אחת בלבד, וכולם ישתמשו באותו קובץ.

השכבה השנייה היא **המאגר הארגוני** (Organizational repository), והיא **אופציונלית**. זה שרת (בדרך כלל מבוסס HTTP) שמחזיק תוצרים של הארגון. הוא נותן לארגון את היכולת **לשלוט במה שנכנס ובמה שיוצא** — למשל, לאשר רק ספריות שנבדקו מבחינת אבטחה, או לשתף בין צוותים ספריות פנימיות שאסור לפרסם החוצה. יש כמה ספקים מוכרים לשרתים כאלה:

![[maven-repository-vendors.png]]

השכבה השלישית היא **המאגר המרכזי** (Central repository) — אתרים ברשת שמארחים כמות עצומה של מודולי Maven, שכל אחד יכול להשתמש בהם בחופשיות. כל אחד יכול **לפרסם** למאגר המרכזי, וכל אחד יכול **לצרוך** ממנו. כדי לחפש ספריות במאגר המרכזי בעיניים, יש שני אתרים שימושיים: [Maven Central](https://central.sonatype.com) (האתר הרשמי) ו-[MVN Repository](https://mvnrepository.com) — האתר שהמרצה השאיר כקישור בהערות שבקוד הדוגמאות. בשניהם אפשר לחפש ספרייה, לבחור גרסה, ולהעתיק את ה-XML של התלות ישר ל-POM.

> [!tip] טיפ ל-Mac: איך רואים את `.m2`?
> תיקיות שמתחילות בנקודה הן נסתרות. ב-Finder לוחצים <kbd>⌘</kbd><kbd>⇧</kbd><kbd>.</kbd> כדי להציג/להסתיר קבצים נסתרים, או <kbd>⌘</kbd><kbd>⇧</kbd><kbd>G</kbd> ומקלידים `~/.m2/repository`. מהטרמינל: `open ~/.m2/repository`.

## 3.2 איפה מגדירים מאגר

מאגר אפשר להגדיר בשני מקומות: בתוך ה-**`pom.xml`**, או בקובץ **`settings.xml`** (שנדבר עליו בסעיף הבא). ברוב המקרים, מאגרים יוגדרו בתוך ה-POM עצמו. אפשר גם להגדיר אותם בתוך profile בקובץ `settings.xml`.

ככה נראית הגדרה של מאגרים נוספים ב-POM:

```xml
<project>
    ...
    <repositories>
        <repository>
            <id>my-repo1</id>
            <name>your custom repo</name>
            <url>https://repo.mycompany.com/maven2</url>
        </repository>
    </repositories>
</project>
```

ושאלה טובה: אם לא הגדרתי שום מאגר, איך Maven יודע להגיע למאגר המרכזי? התשובה: **המאגר המרכזי עובר בירושה מה-Super POM** — POM "סבא" שכל ה-POM-ים יורשים ממנו, ונדבר עליו לעומק [[maven/09-multi-module#8.3 ה-Super POM|בסעיף 8.3]]. שם מוגדר משהו כזה:

```xml
<repositories>
    <repository>
        <id>central</id>
        <name>Central Repository</name>
        <url>https://repo.maven.apache.org/maven2</url>
        <layout>default</layout>
        <snapshots>
            <!-- Central holds only RELEASE versions -->
            <enabled>false</enabled>
        </snapshots>
    </repository>
</repositories>
```

> [!הרחבה משעממת] הרחבה משעממת: למה `https` ולא `http`?
> בשקף המקורי ה-URL של המאגר המרכזי מופיע עם `http`. מאז Maven 3.8.1, Maven **חוסם** כברירת מחדל מאגרים חיצוניים שמוגדרים ב-`http` לא מוצפן, משיקולי אבטחה (מישהו באמצע הדרך יכול להחליף לכם jar בגרסה זדונית). לכן היום תמיד תראו `https`.

## 3.3 הקובץ settings.xml

**`settings.xml`** הוא קובץ XML שמחזיק הגדרות של Maven שמשמשות **באופן גלובלי, בכל הפרויקטים**. זה ההבדל המהותי מה-POM: ה-POM שייך לפרויקט אחד ונכנס ל-git, ו-`settings.xml` שייך למחשב או למשתמש, ולא נכנס ל-git של אף פרויקט.

מה אפשר להגדיר ב-`settings.xml`? את **מיקום המאגר המקומי** (ברירת המחדל היא `${user.home}/.m2/repository`). את **מצב offline** — `true` או `false`, וברירת המחדל היא `false`. **פרטי התחברות** (credentials) למאגר מרוחק פנימי — הרי לא נכניס סיסמה לתוך POM שיושב ב-git! **פרוקסי** (proxies) לרשת חיצונית — בארגונים רבים אין גישה ישירה לאינטרנט. **מידע על profiles** — נושא שלא נגיע אליו הפעם. ועוד דברים.

הנה דוגמה לקובץ `settings.xml` של משתמש:

```xml
<settings>
    <!-- Where the local repository lives (default: ~/.m2/repository) -->
    <localRepository>${user.home}/.m2/repository</localRepository>

    <!-- Work without network access? default: false -->
    <offline>false</offline>

    <!-- Credentials for the company's internal repository (id must match the repo id) -->
    <servers>
        <server>
            <id>company-nexus</id>
            <username>niv</username>
            <password>{encrypted-password}</password>
        </server>
    </servers>

    <!-- Proxy for networks without direct internet access -->
    <proxies>
        <proxy>
            <active>true</active>
            <protocol>https</protocol>
            <host>proxy.mycompany.com</host>
            <port>8080</port>
        </proxy>
    </proxies>
</settings>
```

ואיפה הקובץ הזה יושב? יש **שני מקומות**, ושני היקפים:

```text
Global:        <maven home>/conf/settings.xml
User defined:  <user.home>/.m2/settings.xml      (on Mac: ~/.m2/settings.xml)
```

הקובץ **הגלובלי** יושב בתוך תיקיית ההתקנה של Maven ומשפיע על כל המשתמשים במחשב. הקובץ **של המשתמש** יושב בתיקייה `.m2` שבתיקיית הבית שלכם. ההגדרות משני הקבצים **מתמזגות** (merge), ובמקרה של התנגשות — **ה-`settings.xml` של המשתמש גובר** והוא הדומיננטי. ההיגיון פשוט: ההגדרה הכי ספציפית מנצחת.

> [!tip] טיפ ל-Mac: איפה ה-`<maven home>` שלי?
> מריצים `mvn -v` ומחפשים את השורה `Maven home`. אם התקנתם עם Homebrew על מק עם שבב Apple, היא תיראה בערך כמו `/opt/homebrew/Cellar/maven/<version>/libexec`, והקובץ הגלובלי יהיה בתוכה ב-`conf/settings.xml`. שימו לב: בהתקנה רגילה הקובץ `~/.m2/settings.xml` **לא קיים** — יוצרים אותו רק כשצריך. ב-IntelliJ אפשר לראות ולשנות את שני הנתיבים ב-<kbd>⌘</kbd><kbd>,</kbd> ← Build, Execution, Deployment ← Build Tools ← Maven (השדות User settings file ו-Local repository).

לכל הפרטים על `settings.xml` אפשר להיכנס ל[מדריכים הרשמיים של Maven](https://maven.apache.org/guides/index.html).

> [!לסיכום] לסיכום
> Maven מוצא תוצרים לפי GAV, וה-GAV הופך לנתיב תיקיות. יש שלוש שכבות של מאגרים: **מקומי** (`~/.m2/repository`, מטמון של כל מה שהורדתם או בניתם), **ארגוני** (אופציונלי — Nexus, Artifactory, GitLab), ו**מרכזי** (Maven Central). מאגרים מגדירים ב-POM או ב-`settings.xml`, והמאגר המרכזי מגיע בירושה מה-Super POM. הקובץ `settings.xml` מחזיק הגדרות לכל הפרויקטים (מיקום המאגר המקומי, offline, סיסמאות, proxy), ויש שתי גרסאות שלו — גלובלית ושל המשתמש, כשזו של המשתמש מנצחת.
