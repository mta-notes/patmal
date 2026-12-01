---
title: "התנגשויות, Exclusion ו־Scopes"
group: "Maven"
topic: 1
description: "המסלול הקצר מנצח, חיתוך ענף עם Exclusion, ה־Scopes ותלויות Optional."
exercises:
  - n: "1.9"
    id: ex-1-9
---

## 6.7 התנגשות תלויות (Collision)

ועכשיו לבעיה. תסתכלו על העץ הבא: Junit מביא את def, ו-def מביא את **ghi 3.7**. במקביל, Log4j מביא את **ghi 4.2**. יש לנו שתי גרסאות של אותה ספרייה בעץ!

```mermaid
flowchart LR
    MY["My-module"] --> J["Junit 1.5"]
    MY --> L["Log4j 3.2"]
    MY --> S["Sha1 2.3"]
    J --> ABC["abc 1.2"]
    J --> DEF["def 1.3"]
    DEF --> G37["ghi 3.7<br/>(depth 3)"]
    L --> G42["ghi 4.2<br/>(depth 2)"]
    S --> JKL["jkl 3.4"]
    S --> MNO["mno 65.3"]
    style G42 fill:#d6f5d6,stroke:#2a2,stroke-width:2px
    style G37 fill:#f5d6d6,stroke:#c22,stroke-dasharray: 5 5
```

הבעיה: **בזמן ריצה אפשר להשתמש רק בגרסה אחת של ghi.** ה-JVM לא יכול לטעון שתי מחלקות עם אותו שם מלא. אז איזו גרסה תהיה?

התשובה של Maven: **המסלול הקצר ביותר מנצח!** (Shortest path wins). מ-My-module ל-ghi 4.2 יש מסלול באורך 2 (My-module ← Log4j ← ghi). ל-ghi 3.7 יש מסלול באורך 3 (My-module ← Junit ← def ← ghi). לכן **ghi 4.2** ייכנס ל-classpath, ו-ghi 3.7 יידחה. בתיעוד הרשמי קוראים לעיקרון הזה **"nearest definition"** — ההגדרה הקרובה ביותר לפרויקט שלכם בעץ.

ומה אם **אנחנו** רוצים לכפות שימוש ב-ghi 3.7? הפתרון הוא להצהיר עליו **ישירות** ב-POM שלנו. ככה הוא נמצא במרחק 1 — הכי קצר שיש — ומנצח את כולם:

```xml
<dependency>
    <groupId>x</groupId>
    <artifactId>ghi</artifactId>
    <version>3.7</version>  <!-- depth 1 beats everything -->
</dependency>
```

והשאלה שנשארה פתוחה במצגת: **מה קורה אם לשתי הגרסאות יש מסלול באותו אורך?** לפי התיעוד הרשמי של Maven — **ההצהרה הראשונה מנצחת** (first declaration wins). כלומר, הסדר שבו כתבתם את התלויות ב-POM קובע. מי שמופיע ראשון ב-`<dependencies>`, הגרסה שהוא מביא תיבחר.

> [!שימו לב] שימו לב
> "המסלול הקצר מנצח" זה כלל **מכני**, לא כלל **חכם**. Maven לא בודק איזו גרסה חדשה יותר או תואמת יותר — הוא רק סופר צעדים. לכן יכול לקרות שספרייה שתוכננה לעבוד עם ghi 3.7 תקבל בפועל ghi 4.2, ותקרוס בזמן ריצה עם `NoSuchMethodError` או `ClassNotFoundException`. בגלל זה חשוב לדעת להסתכל על העץ (`mvn dependency:tree`, או ה-Dependency Analyzer של IntelliJ שמסמן התנגשויות באדום).

## 6.8 Exclusion — לחתוך ענף

לפעמים אנחנו לא רוצים לבחור בין גרסאות — אנחנו רוצים **להיפטר** מתלות טרנזיטיבית לגמרי. הדוגמה הקלאסית לפי הערות הדובר היא **לוגים**: כמעט כל תוצר ישתמש בספריית לוגים כלשהי, ורוב הזמן בעל הפרויקט רוצה להחליט בעצמו באיזו ספריית לוגים להשתמש.

```mermaid
flowchart LR
    MY["My-module"] --> J["Junit 1.5"]
    MY --> L["Log4j 3.2"]
    MY --> S["Sha1 2.3"]
    J --> L12["Log4j 1.2"]
    J --> DEF["def 1.3"]
    L12 --> G22["ghi 2.2"]
    DEF --> PQR["pqr 5.3"]
    S --> JKL["jkl 3.4"]
    S --> L46["Log4j 4.6"]
    L46 --> G72["ghi 7.2"]
    style L12 fill:#f5d6d6,stroke:#c22,stroke-dasharray: 5 5
    style G22 fill:#f5d6d6,stroke:#c22,stroke-dasharray: 5 5
    style L46 fill:#f5d6d6,stroke:#c22,stroke-dasharray: 5 5
    style G72 fill:#f5d6d6,stroke:#c22,stroke-dasharray: 5 5
```

השאלה במצגת: **האם אפשר להגיד ל-Maven להתעלם לגמרי מה-log4j של junit ושל sha1?** כן! Maven מאפשר לבעל הפרויקט **להחריג** (exclude) תלות טרנזיטיבית מסוימת:

```xml
<dependencies>
    <dependency>
        <groupId>junit</groupId>
        <artifactId>junit</artifactId>
        <version>3.8.1</version>
        <exclusions>
            <exclusion>
                <!-- no <version> here: we exclude the artifact, whatever its version -->
                <groupId>log4j</groupId>
                <artifactId>log4j</artifactId>
            </exclusion>
        </exclusions>
    </dependency>
</dependencies>
```

(וכמובן, צריך לעשות אותו דבר גם על התלות ב-sha1.)

כמה הערות חשובות על exclusion. **אין ציון גרסה** — כשמחריגים, לא כותבים version, כי אין צורך: מחריגים את התוצר בכל גרסה שהיא. **Exclusion חותך ענף שלם** — שימו לב בציור: כשמחריגים את Log4j 1.2 מתחת ל-Junit, נעלם איתו גם ghi 2.2 שהוא הביא. כל מה ש"תלוי" מתחת לנקודת החיתוך — נעלם. ו**Maven לא יזהיר אתכם** — אפשר להחריג תלות, ולא להכניס אותה בשום מקום אחר. Maven לא יאתר את זה ולא יתריע. אם הספרייה באמת הייתה נחוצה, תגלו את זה רק בזמן ריצה, כשהתוכנה תקרוס.

___

<h4 class="hd-exercise" id="ex-1-9">דוגמה 1.9 — התנגשות תלויות ו-Exclusion</h4>

נראה התנגשות אמיתית, בין שתי ספריות מוכרות. ניצור פרויקט קטן, `conflicts`, שתלוי רק בשתי ספריות: הלקוח של Amazon S3 ו-`spring-core`.

```xml
<dependencies>
    <!-- Amazon S3 client -->
    <dependency>
        <groupId>com.amazonaws</groupId>
        <artifactId>aws-java-sdk-s3</artifactId>
        <version>1.11.288</version>
    </dependency>

    <!-- Spring core utilities -->
    <dependency>
        <groupId>org.springframework</groupId>
        <artifactId>spring-core</artifactId>
        <version>4.3.8.RELEASE</version>
    </dependency>
</dependencies>
```

שתיהן משתמשות בספריית הלוגים `commons-logging` של Apache, אבל כל אחת בגרסה אחרת. כדי לראות את זה צריך את הדגל `-Dverbose`, שמציג בעץ גם את מה ש-Maven **דחה**, ו-`-Dincludes` מסנן את העץ לענפים שמובילים לספרייה אחת:

```bash
mvn dependency:tree -Dverbose -Dincludes=commons-logging
```

```text
mta.patmal.maven:conflicts:jar:1.0-SNAPSHOT
+- com.amazonaws:aws-java-sdk-s3:jar:1.11.288:compile
|  \- com.amazonaws:aws-java-sdk-core:jar:1.11.288:compile
|     +- (commons-logging:commons-logging:jar:1.1.3:compile - omitted for conflict with 1.2)
|     \- org.apache.httpcomponents:httpclient:jar:4.5.2:compile
|        \- (commons-logging:commons-logging:jar:1.2:compile - omitted for duplicate)
\- org.springframework:spring-core:jar:4.3.8.RELEASE:compile
   \- commons-logging:commons-logging:jar:1.2:compile
```

יש כאן שלוש הופעות של `commons-logging`. דרך AWS מגיעה **1.1.3**, בעומק 3 (הפרויקט שלנו ← `aws-java-sdk-s3` ← `aws-java-sdk-core` ← `commons-logging`). דרך `httpclient` של AWS מגיעה **1.2**, בעומק 4. ודרך Spring מגיעה **1.2**, בעומק 2. המסלול הקצר ביותר הוא של Spring, ולכן 1.2 נבחרת. השורות בסוגריים הן ההופעות שנדחו: 1.1.3 "בגלל התנגשות עם 1.2", וה-1.2 של `httpclient` "בגלל כפילות", כי אותה גרסה כבר נבחרה.

> [!example]- העץ המלא עם `-Dverbose`
> ```text
> mta.patmal.maven:conflicts:jar:1.0-SNAPSHOT
> +- com.amazonaws:aws-java-sdk-s3:jar:1.11.288:compile
> |  +- com.amazonaws:aws-java-sdk-kms:jar:1.11.288:compile
> |  |  +- (com.amazonaws:aws-java-sdk-core:jar:1.11.288:compile - omitted for duplicate)
> |  |  \- (com.amazonaws:jmespath-java:jar:1.11.288:compile - omitted for duplicate)
> |  +- com.amazonaws:aws-java-sdk-core:jar:1.11.288:compile
> |  |  +- (commons-logging:commons-logging:jar:1.1.3:compile - omitted for conflict with 1.2)
> |  |  +- org.apache.httpcomponents:httpclient:jar:4.5.2:compile
> |  |  |  +- org.apache.httpcomponents:httpcore:jar:4.4.4:compile
> |  |  |  +- (commons-logging:commons-logging:jar:1.2:compile - omitted for duplicate)
> |  |  |  \- commons-codec:commons-codec:jar:1.9:compile
> |  |  +- software.amazon.ion:ion-java:jar:1.0.2:compile
> |  |  +- com.fasterxml.jackson.core:jackson-databind:jar:2.6.7.1:compile
> |  |  |  +- com.fasterxml.jackson.core:jackson-annotations:jar:2.6.0:compile
> |  |  |  \- com.fasterxml.jackson.core:jackson-core:jar:2.6.7:compile
> |  |  +- com.fasterxml.jackson.dataformat:jackson-dataformat-cbor:jar:2.6.7:compile
> |  |  |  \- (com.fasterxml.jackson.core:jackson-core:jar:2.6.7:compile - omitted for duplicate)
> |  |  \- joda-time:joda-time:jar:2.8.1:compile
> |  \- com.amazonaws:jmespath-java:jar:1.11.288:compile
> |     \- (com.fasterxml.jackson.core:jackson-databind:jar:2.6.7.1:compile - omitted for duplicate)
> \- org.springframework:spring-core:jar:4.3.8.RELEASE:compile
>    \- commons-logging:commons-logging:jar:1.2:compile
> ```
>
> שתי תלויות ישירות, ו-15 ספריות ב-classpath. `aws-java-sdk-core` לבדו מביא HTTP client, ‏Jackson ו-Joda-Time.

עכשיו כמה ניסויים, כל אחד מה-POM המקורי.

**ניסוי 1: להחליף את הסדר.** נעביר את `spring-core` לפני `aws-java-sdk-s3` ב-`<dependencies>`. העץ משתנה בסדר השורות, אבל הנבחרת נשארת 1.2. הסדר קובע רק כשיש שוויון בעומק ([[#6.7 התנגשות תלויות (Collision)|סעיף 6.7]]), ופה אין שוויון: 2 מול 3.

**ניסוי 2: הצהרה ישירה.** נכפה את 1.1.3 בעומק 1:

```xml
<!-- declared directly: depth 1 beats every transitive version -->
<dependency>
    <groupId>commons-logging</groupId>
    <artifactId>commons-logging</artifactId>
    <version>1.1.3</version>
</dependency>
```

```text
mta.patmal.maven:conflicts:jar:1.0-SNAPSHOT
+- com.amazonaws:aws-java-sdk-s3:jar:1.11.288:compile
|  \- com.amazonaws:aws-java-sdk-core:jar:1.11.288:compile
|     +- (commons-logging:commons-logging:jar:1.1.3:compile - omitted for duplicate)
|     \- org.apache.httpcomponents:httpclient:jar:4.5.2:compile
|        \- (commons-logging:commons-logging:jar:1.2:compile - omitted for conflict with 1.1.3)
+- org.springframework:spring-core:jar:4.3.8.RELEASE:compile
|  \- (commons-logging:commons-logging:jar:1.2:compile - omitted for conflict with 1.1.3)
\- commons-logging:commons-logging:jar:1.1.3:compile
```

**ניסוי 3: Exclusion.** במקום להצהיר ישירות, נחתוך את `commons-logging` מתחת ל-Spring:

```xml
<dependency>
    <groupId>org.springframework</groupId>
    <artifactId>spring-core</artifactId>
    <version>4.3.8.RELEASE</version>
    <exclusions>
        <exclusion>
            <groupId>commons-logging</groupId>
            <artifactId>commons-logging</artifactId>
        </exclusion>
    </exclusions>
</dependency>
```

```text
mta.patmal.maven:conflicts:jar:1.0-SNAPSHOT
\- com.amazonaws:aws-java-sdk-s3:jar:1.11.288:compile
   \- com.amazonaws:aws-java-sdk-core:jar:1.11.288:compile
      +- commons-logging:commons-logging:jar:1.1.3:compile
      \- org.apache.httpcomponents:httpclient:jar:4.5.2:compile
         \- (commons-logging:commons-logging:jar:1.2:compile - omitted for conflict with 1.1.3)
```

ה-1.2 של Spring נעלמה, ועכשיו המסלול הקצר ביותר הוא של `aws-java-sdk-core`, בעומק 3. כלומר, חיתוך של ענף אחד **הוריד** את הגרסה בכל הפרויקט, מ-1.2 ל-1.1.3, בלי ש-Maven יזהיר. זה בדיוק ה"כלל מכני, לא חכם" [[#6.7 התנגשות תלויות (Collision)|מסעיף 6.7]]: Maven סופר צעדים, הוא לא משווה גרסאות.

ועוד דבר ששווה לראות בעץ, שקשור [[#6.10 Optional (שקף מוסתר)|לסעיף 6.10]]: ל-`spring-core` יש רק ילד אחד, `commons-logging`. אבל ב-POM שלו יש חמש תלויות. ארבע מהן, `commons-codec`, `log4j`, `jopt-simple` ו-`aspectjweaver`, מסומנות `<optional>true</optional>`, ולכן הן לא עוברות אלינו.

## 6.9 Scopes — מתי תלות זמינה

שתי שאלות מהמצגת שמובילות אותנו לנושא הבא. ראשונה: **האם אנחנו צריכים את היכולות של JUnit בזמן ריצה?** אחרי שלב ה-`test`? הרי JUnit משמש רק להרצת בדיקות. אין שום סיבה שהוא ייכנס לתוך התוכנה שנשלח ללקוח. שנייה: **אם אנחנו משתמשים בלוגים, אבל התוכנה תותקן על מערכת שכבר יש בה ספריית לוגים** — האם לא נוכל להשתמש בספרייה של המערכת, במקום לארוז עותק משלנו? **כן, אפשר!** Maven מנהל **scope** (היקף) לכל תלות.

Maven מציע כמה scopes לתלויות: `compile` (ברירת המחדל), `provided`, `runtime`, `test`, `system` (שהוצא משימוש — deprecated) ו-`import` (שנגיע אליו [[maven/10-aggregation#8.7 סגירת מעגל: scope מסוג import ו-BOM|בסעיף 8.7]]). מגדירים אותו בתגית `<scope>`:

```xml
<dependency>
    <groupId>log4j</groupId>
    <artifactId>log4j</artifactId>
    <version>1.2.17</version>
    <scope>compile</scope>
</dependency>
```

בואו נעבור על ארבעת החשובים.

**Compile** — התלות זמינה (כלומר נמצאת ב-classpath) **לאורך כל השלבים** של מחזור החיים: compile, test-compile, test, package. היא **נכללת בפתרון הטרנזיטיבי**: אם B תלוי ב-C עם scope של compile, ו-A תלוי ב-B, אז C זמין גם ל-A. היא **נארזת יחד** עם התוצר (ב-war, ב-uber jar וכו'). וזו **ברירת המחדל** אם לא כתבתם כלום.

```mermaid
flowchart TB
    A["A"] -->|"compile scope"| B["B"]
    B -->|"compile scope"| C["C"]
    A -.->|"C is available to A too"| C
```

**Test** — התלות זמינה **רק בשלב הבדיקות** (קומפילציה והרצה של קוד הבדיקות). היא **לא תיארז** בתוצר. זה השימוש הקלאסי של JUnit:

```xml
<dependency>
    <groupId>junit</groupId>
    <artifactId>junit</artifactId>
    <version>3.8.1</version>
    <scope>test</scope>
</dependency>
```

**Provided** — משמש כשסביבת הריצה **אמורה לספק** את התלות בעצמה. התלות זמינה רק בשלבי ה-compile וה-test, והיא **לא תיארז** בתוצר הסופי. השימוש הקלאסי, לפי הערות הדובר, הוא באפליקציות ווב שמותקנות על שרתי ווב (Tomcat, JBoss וכו'): ה-`servlet-api`. הקוד שלכם צריך אותו כדי להתקמפל, אבל ה-Tomcat כבר מגיע איתו, ואם תארזו עותק משלכם עלולה להיות התנגשות.

**Runtime** — זמינה **רק להרצה** (כלומר בבדיקות ובזמן ריצה), **לא** בזמן קומפילציה. משתמשים בזה כשיש הפרדה בין **API** לבין **מימוש** — למשל SLF4J (API של לוגים) מול Logback או Log4J (מימושים), או JAXB API מול JAXB Impl. לפי הערות הדובר, בדרך כלל זה קורה כשיש API (למשל JPA), ויש לו כמה מימושים (כמו Hibernate ואחרים). בזמן ריצה (או בבדיקות) מישהו יספק את המימוש בפועל. אבל בזמן קומפילציה אנחנו עובדים רק דרך ה-API, בלי לדעת בכלל איזה מימוש ישמש. אז בזמן קומפילציה צריך רק את ה-API, אבל המודול שלנו מצהיר בפני Maven שבזמן ריצה הוא יהיה תלוי במימוש מסוים. עוד דוגמה קלאסית מהעולם האמיתי: **דרייבר JDBC** של מסד נתונים. הקוד מדבר רק עם הממשקים של `java.sql`, והדרייבר נטען בזמן ריצה. המרצה מוסיף שזה **ללא ספק הכי מסובך והכי פחות בשימוש** מבין ה-scopes.

> [!שימו לב] שימו לב: סתירה בין המצגת לתיעוד הרשמי
> בשקפים של `provided` ו-`runtime` יש שני פרטים שלא מתאימים ל[תיעוד הרשמי של Maven](https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html). הראשון — **טרנזיטיביות**: לפי השקפים, provided "משתתף בפתרון הטרנזיטיבי" ו-runtime "לא משתתף". בתיעוד זה **הפוך**: על `provided` כתוב במפורש שהוא **לא טרנזיטיבי** (וכך גם `test`), ואילו תלות `runtime` כן עוברת הלאה לפרויקטים שמשתמשים בכם (כ-runtime). השני — **אריזה**: לפי השקף, runtime "לא ייארז". בפועל, תלות runtime **נדרשת** בזמן ריצה, ולכן בתוצרים שאורזים תלויות (כמו `war` או uber jar) היא **כן** נכנסת — בדיוק כמו compile. מי שלא נארזים הם `provided` ו-`test`. כדאי לבדוק את זה מול המרצה, ובמבחן — ללכת לפי מה שהוא אומר.

הנה טבלת סיכום שבנויה לפי התיעוד הרשמי:

| Scope | זמין בקומפילציה | זמין בבדיקות | זמין בזמן ריצה / נארז | טרנזיטיבי? | דוגמה קלאסית |
|---|---|---|---|---|---|
| `compile` (default) | ✅ | ✅ | ✅ | ✅ | רוב הספריות |
| `provided` | ✅ | ✅ | ❌ (הסביבה מספקת) | ❌ | `servlet-api` |
| `runtime` | ❌ | ✅ | ✅ | ✅ (כ-runtime) | דרייבר JDBC, Logback |
| `test` | ❌ (רק קוד בדיקות) | ✅ | ❌ | ❌ | JUnit, Mockito |

ובשקף הסיכום של המרצה, במילים שלו: **Compile** — נראה בכל מקום וטרנזיטיבי. ברירת המחדל. **Test** — זמין רק בקוד הבדיקות. **Provided** — זמין בזמן קומפילציה, ומוסר באריזה כי מישהו אחר מספק אותו. **Runtime** — לא נחוץ בזמן קומפילציה, רק כשהקוד מגיע לרוץ.

> [!הרחבה משעממת] הרחבה משעממת: מה קורה ל-scope של תלות טרנזיטיבית?
> התיעוד הרשמי מביא טבלה קטנה ומעניינת. נגיד שאתם תלויים ב-A, ו-A תלוי ב-B. מה יהיה ה-scope של B **אצלכם**? אם A הוא `compile` אצלכם: B שהוא `compile` אצל A יהיה `compile` אצלכם, ו-B שהוא `runtime` יהיה `runtime`. אם A הוא `test` אצלכם — כל מה שהוא מביא יהיה `test` אצלכם. ואם B הוא `provided` או `test` אצל A — הוא פשוט **לא יגיע** אליכם בכלל. ההיגיון: הדבר "החלש" מבין השניים קובע.

## 6.10 Optional (שקף מוסתר)

במצגת יש שקף **מוסתר** על **תלויות אופציונליות**, וכנראה שהוא מוסתר כי המרצה עצמו אומר שמשתמשים בהן **במקרים נדירים** (ושאין באמת סיבה טובה להשתמש בהן). בכל זאת, כדאי להכיר.

תלות אופציונלית **מתנהגת כמו תלות רגילה לשימוש ישיר** — אתם, שהצהרתם עליה, מקבלים אותה רגיל. אבל היא **לא נכללת בפתרון הטרנזיטיבי** — מי שתלוי **בכם** לא יקבל אותה. זה סוג של "תמיד מוחרג" (always-excluded). ברירת המחדל היא `false`.

```mermaid
flowchart LR
    A["A"] --> B["B"]
    B -->|"optional"| C["C"]
    A -.->|"A does NOT get C"| C
    linkStyle 2 stroke:#c22,stroke-dasharray: 5 5
```

```xml
<dependency>
    <groupId>junit</groupId>
    <artifactId>junit</artifactId>
    <version>3.8.1</version>
    <optional>true</optional>
</dependency>
```

מתי משתמשים בזה? לפי הערות הדובר — כשאי אפשר לפצל פרויקט לתת-מודולים (כמו שהיה צריך), אבל מי שישתמש בכם כתלות כנראה לא יצטרך את התלות הזו, ולכן לא תרצו שהוא יקבל אותה טרנזיטיבית. דוגמה אמיתית שתפגשו [[#ex-1-9|בדוגמה 1.9]]: ב-POM של `spring-core` (בגרסה 4.3.8 שבריפו), התלות ב-`log4j:log4j:1.2.17` מוגדרת `optional`, וגם כמה ספריות נוספות — ולכן הן לא מגיעות לפרויקט שלכם, למרות ש-Spring "תלוי" בהן. רק `commons-logging` לא מסומנת optional, ולכן רק היא מגיעה. להרחבה: [התיעוד הרשמי על optional ו-excludes](https://maven.apache.org/guides/introduction/introduction-to-optional-and-excludes-dependencies.html) ו[המדריך של Baeldung](https://www.baeldung.com/maven-optional-dependency).

> [!לסיכום] לסיכום
> מצהירים על תלויות ב-`<dependencies>` לפי GAV, ו-Maven מוריד אותן — וגם את **התלויות הטרנזיטיביות** שלהן — אל `.m2`, ומגיש הכול **רק משם**. **Classifier** מבדיל בין קבצים עם אותו GAV. **SNAPSHOT** = בפיתוח, נבדק מחדש (ברירת מחדל: כל יום); **RELEASE** = חתום לנצח, אחרי שהורד לא נבדק שוב. כשיש **התנגשות** — המסלול הקצר מנצח, ובשוויון — ההצהרה הראשונה. אפשר לכפות גרסה על ידי הצהרה ישירה, ולהיפטר מענף שלם עם **exclusion** (בלי version). **Scope** קובע מתי תלות זמינה: `compile` (הכול), `test` (רק בדיקות), `provided` (הסביבה תספק), `runtime` (רק בהרצה). ה-**dependency plugin** (`tree`, `build-classpath`, `analyze`, `copy-dependencies`) הוא הכלי להבין מה קורה.
