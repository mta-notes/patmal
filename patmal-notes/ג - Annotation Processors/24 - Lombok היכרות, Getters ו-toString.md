---
publish: true
url: annotations/24-lombok-basics
description: "מה זה Lombok ואיך מוסיפים אותו לפרויקט (ולמה provided), delombok, והאנוטציות @Getter, ‏@Setter ו-@ToString."
---
# חלק 24: Lombok: היכרות, Getters ו-toString

## 2.1 איך חיינו לפני זה?!

בואו נכתוב מחלקה פשוטה לחנות: לקוח, עם מזהה, שם, מייל וסימון אם הוא לקוח VIP. ארבעה שדות. ועכשיו כל מה ש-Java "מצפה" שיהיה במחלקה כזו: getter לכל שדה, setter לכל שדה שמשתנה, `toString` כדי שאפשר יהיה להדפיס אותה בלוג, ו-`equals` ו-`hashCode` כדי שאפשר יהיה לשים אותה ב-`HashSet`:

```java
public class Customer {
    private final long id;
    private String name;
    private String email;
    private boolean vip;

    public Customer(long id, String name, String email) { ... }

    public long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public boolean isVip() { return vip; }
    public void setVip(boolean vip) { this.vip = vip; }

    @Override
    public String toString() {
        return "Customer(id=" + id + ", name=" + name + ", email=" + email + ", vip=" + vip + ")";
    }

    @Override
    public boolean equals(Object o) { ... 10 more lines ... }

    @Override
    public int hashCode() { ... }
}
```

וגם כשכל מתודה דחוסה לשורה אחת, זה עדיין ארוך פי כמה מהמידע האמיתי שיש פה, ארבעה שדות. בכתיבה רגילה, עם שורות ריקות והערות, מחלקה כזו מגיעה בקלות ל-80 שורות. לקוד כזה קוראים **boilerplate** (קוד "תבנית"): קוד שחייב להיות שם, אבל לא אומר שום דבר חדש. ויש לו שלוש בעיות. צריך **לכתוב** אותו (נכון, ה-IDE עושה את זה בלחיצה). צריך **לקרוא** אותו: מי שפותח את הקובץ צריך לגלול על פני עשרות שורות כדי לראות אם יש בו משהו מעניין, נגיד getter אחד שעושה משהו מיוחד. והכי גרוע, צריך **לתחזק** אותו: מוסיפים שדה חדש ושוכחים לעדכן את `equals` ואת `toString`, וזה באג שאף קומפיילר לא יתפוס.

המרצה פתח את החלק הזה בשקף עם השאלה "How did we live before that?!", ואחרי שתראו את Lombok, תבינו את השאלה.

## 2.2 מה זה Project Lombok

**Lombok** היא ספרייה שמתחברת לתהליך הבנייה ו**מייצרת בצורה מכנית את קוד ה-boilerplate**: getters, ‏setters, ‏`toString`, ‏`equals`, ‏`hashCode`, בנאים ועוד. המטרה: להפחית את ה"מלל" (verbosity) של Java. במקום לכתוב את המתודות, כותבים **אנוטציה** שמבקשת אותן, ו-Lombok כותב אותן בשבילנו.

והדבר הכי חשוב להבין: **Lombok הוא לא reflection בזמן ריצה**. הוא לא "מיירט" קריאות ל-`getName()` בזמן ריצה ומחזיר ערך בקסם. הוא עובד **כולו בזמן קומפילציה**, כ-**annotation processor**: בזמן ש-`javac` מקמפל את `Customer`, ‏Lombok מוסיף לעץ של המחלקה את המתודות (כמו שראינו בסעיף 1.5), וה-`.class` שיוצא כולל אותן, כאילו כתבנו אותן ביד. מבחינת ה-JVM, אין שום הבדל.

את Lombok כתבו **Reinier Zwitserloot** ו-**Roel Spilker**, והגרסה הראשונה שלו יצאה בסביבות 2009. מאז הוא הפך לאחת הספריות הנפוצות בעולם של Java, ואפשר למצוא אותו כמעט בכל פרויקט Spring.

> [!הרחבה משעממת] הרחבה משעממת: למה "Lombok"
> ‏Java היא אי באינדונזיה, ומשם השם של השפה, דרך הקפה שמגיע מהאי. ‏Lombok הוא אי אחר באינדונזיה, קצת ממזרח ל-Java (באלי נמצא ביניהם). כלומר, ספרייה "שכנה" של Java.

## 2.3 להוסיף את Lombok לפרויקט

ב-Maven, ‏Lombok הוא תלות רגילה, עם scope אחד מיוחד:

```xml
<dependency>
    <groupId>org.projectlombok</groupId>
    <artifactId>lombok</artifactId>
    <version>1.18.48</version>
    <scope>provided</scope>
</dependency>
```

המצגת שואלת: **למה `provided`?** בואו ניזכר מה זה אומר. [[א - Maven/07 - התנגשויות, Exclusion ו־Scopes#6.9 Scopes — מתי תלות זמינה|בסעיף 6.9]] ראינו ש-`provided` הוא scope של תלות שזמינה **בזמן הקומפילציה**, אבל **לא נארזת** עם התוצר, כי מישהו אחר "יספק" אותה בזמן ריצה. וכאן? ‏Lombok נדרש בזמן הקומפילציה, כי הוא ה-processor שכותב את המתודות, וכי הקוד שלנו צריך לראות את האנוטציות שלו (`lombok.Getter` וחבריה) כדי להתקמפל. אבל אחרי הקומפילציה **הוא כבר לא נחוץ**. האנוטציות שאנחנו כותבים (`@Getter` וחבריה) הן `SOURCE`, כך שהן לא נשארות ב-`.class`, והמתודות שהוא כתב הן מתודות רגילות שלא קוראות לשום קוד של Lombok. אין שום סיבה לארוז את ה-jar שלו עם האפליקציה. כאן אף אחד לא "יספק" אותו בזמן ריצה, פשוט כי אף אחד לא צריך אותו.

ליתר דיוק, Lombok כן משאיר סימן אחד ב-`.class`: הוא מסמן כל מתודה שהוא כתב באנוטציה `@lombok.Generated`, שהיא `CLASS` (השורה האמצעית בטבלה של סעיף 1.1). כלים שמודדים כיסוי של בדיקות (code coverage), כמו JaCoCo, מזהים את הסימון הזה ומדלגים על המתודות האלה, כי אין טעם לבדוק getter שאף אחד לא כתב. ה-JVM עצמו מתעלם מאנוטציות `CLASS`, ולכן גם הסימון הזה לא דורש את Lombok בזמן ריצה.

אבל על JDK חדש, זה לא מספיק. כמו שראינו בסעיף 1.4, מ-JDK 23 ‏`javac` לא מריץ processors שנמצאים ב-classpath, ולכן צריך גם לומר ל-`maven-compiler-plugin` במפורש ש-Lombok הוא processor:

```xml
<properties>
    <maven.compiler.release>21</maven.compiler.release>
    <lombok.version>1.18.48</lombok.version>
</properties>

<dependencies>
    <dependency>
        <groupId>org.projectlombok</groupId>
        <artifactId>lombok</artifactId>
        <version>${lombok.version}</version>
        <scope>provided</scope>    <!-- so our code can see @Getter and friends -->
    </dependency>
</dependencies>

<build>
    <plugins>
        <plugin>
            <groupId>org.apache.maven.plugins</groupId>
            <artifactId>maven-compiler-plugin</artifactId>
            <version>3.15.0</version>
            <configuration>
                <annotationProcessorPaths>    <!-- so javac actually runs Lombok -->
                    <path>
                        <groupId>org.projectlombok</groupId>
                        <artifactId>lombok</artifactId>
                        <version>${lombok.version}</version>
                    </path>
                </annotationProcessorPaths>
            </configuration>
        </plugin>
    </plugins>
</build>
```

שימו לב ש-Lombok מופיע פעמיים, ולכל הופעה תפקיד אחר. ה-`<dependency>` שם את ה-jar ב-**classpath**, כדי שהשורה `import lombok.Getter;` תתקמפל. וה-`<path>` שבתוך `annotationProcessorPaths` שם אותו ב-**processor path**, כדי ש-`javac` יריץ אותו. כדי לא לכתוב את הגרסה פעמיים, היא ב-property (כמו שלמדנו [[א - Maven/08 - Properties|בנושא של Maven]]). את ההגדרה של plugin עם `<configuration>` הכרנו [[א - Maven/05 - Plugins#5.4 הגדרת Plugins בתוך pom.xml|בסעיף 5.4]].

> [!שימו לב] שימו לב
> בשקף מופיעה רק ה-`<dependency>`, וזה מספיק על JDK 21 ומטה. על JDK 23 ומעלה, בלי `annotationProcessorPaths`, הקומפילציה נכשלת עם `cannot find symbol` על כל מתודה ש-Lombok היה אמור לייצר. בדקנו את זה עם JDK 25: ההגדרה מהשקף נכשלת, וההגדרה שלמעלה עובדת. ההגדרה עם `annotationProcessorPaths` עובדת בכל גרסה, ולכן כדאי להשתמש בה תמיד.

## 2.4 איך עובדים עם Lombok

העבודה עם Lombok פשוטה: הוא מגיע עם **אוסף של אנוטציות**, ואותן שמים על מחלקה, על שדה או על מתודה. **כל אנוטציה עושה מניפולציה מסוימת** על הקוד: אחת מוסיפה getters, אחרת מוסיפה `toString`, שלישית מוסיפה בנאי.

ומה אם רוצים לראות **מה בדיוק** Lombok הוסיף? בשביל זה יש **delombok**: כלי שלוקח קוד עם אנוטציות של Lombok, ומוציא את הקוד ה"מלא", כמו שהוא נראה אחרי השינוי, בלי אף אנוטציה של Lombok. ב-IntelliJ זה בתפריט <kbd>Refactor</kbd> ← <kbd>Delombok</kbd>, ומהטרמינל זו פקודה של ה-jar של Lombok עצמו:

```bash
java -jar ~/.m2/repository/org/projectlombok/lombok/1.18.48/lombok-1.18.48.jar delombok src/main/java -d target/delombok
```

delombok שימושי בשני מצבים. כשרוצים **להבין** מה קורה (למשל, למה `equals` מחזיר `false`), ממש כמו שנעשה בפרק הזה. וכשרוצים **להיפרד** מ-Lombok: מריצים delombok על כל הפרויקט, מקבלים קוד Java רגיל, ומוחקים את התלות.

ולבסוף, **אינטגרציה עם ה-IDE**. זוכרים שהמתודות ש-Lombok מוסיף לא קיימות באף קובץ (סעיף 1.5)? ה-IDE לא מריץ קומפילציה מלאה כל הזמן, ולכן בלי עזרה הוא היה מסמן כל `customer.getName()` כשגיאה. ל-IntelliJ יש plugin של Lombok, והוא מגיע מותקן כבר כמה שנים: הוא "מבין" את האנוטציות ומציג את המתודות בהשלמה האוטומטית, בניווט ובחיפוש, כאילו הן כתובות בקובץ.

אלה האנוטציות העיקריות, ובהן נעסוק בפרק הזה ובשניים שאחריו:

| אנוטציה | מה היא עושה | איפה |
|---|---|---|
| `@Getter`, ‏`@Setter` | getters ו-setters | סעיף 2.5 |
| `@ToString` | `toString()` אוטומטי, שכברירת מחדל כולל את כל השדות | סעיף 2.6 |
| `@EqualsAndHashCode` | כן, ניחשתם: `equals()` ו-`hashCode()` | סעיף 3.2 |
| `@NoArgsConstructor` ושות' | כל מיני סוגים של בנאים | סעיף 3.1 |
| `@Data` | מחלקה "פתוחה" לגמרי (mutable) | סעיף 3.3 |
| `@Value` | מחלקה שאי אפשר לשנות (immutable) | סעיף 3.3 |
| `@Builder` | Builder מלא למחלקה. "That's a jaw dropper!" | סעיף 4.2 |
| `@SneakyThrows` | מתקן את "החטא הקדמון" של Java: checked exceptions | סעיף 4.4 |

## 2.5 @Getter ו-@Setter

**המטרה:** ליצור getter ו/או setter לשדות של המחלקה. **השימוש:** ‏`@Getter`, ‏`@Setter`. ו**איפה** שמים אותן? בשני מקומות, עם משמעות שונה:

```java
@Getter                        // on the class: a getter for every field
public class Customer {
    private final long id;
    @Setter private String name;   // on a field: a setter for this field only
    @Setter private String email;
    @Setter private boolean vip;
}
```

על **שדה**, האנוטציה חלה רק עליו. על **המחלקה**, היא חלה על כל השדות. ואפשר לשלב, כמו כאן: getter לכולם (כי את כל השדות מותר לקרוא), ו-setter רק לשדות שמותר לשנות. ל-`id` אין setter, כי מזהה של לקוח לא משתנה.

ועכשיו "האותיות הקטנות" מהשקף, כלומר הפרטים שכדאי להכיר:

**הן לא חלות על שדות `static`** (כשהן על המחלקה). המצגת שואלת למה, ובואו נחשוב: getter ו-setter מתארים **מצב של אובייקט**, "השם של **הלקוח הזה**". שדה `static` שייך למחלקה, לא לאף אובייקט. ובפועל, רוב השדות הסטטיים הם דברים כמו `private static final Logger log` או קבועים, ואף אחד לא רוצה `getLog()` ציבורי בכל מחלקה במערכת. אם באמת רוצים getter לשדה סטטי, אפשר לשים `@Getter` **ישירות עליו**, ו-Lombok ייצר getter סטטי (`public static int getCounter()`).

**`@Setter` לא עובד על שדות `final`.** וזה הגיוני: שדה `final` אי אפשר לשנות אחרי הבנייה. כשהאנוטציה על המחלקה, Lombok פשוט מדלג על השדות האלה. וכשמנסים לשים `@Setter` ישירות על שדה `final`, מקבלים אזהרת קומפילציה:

```text
Not generating setter for this field: Setters cannot be generated for final fields.
```

**המתודות `public` כברירת מחדל**, ואפשר לשנות: ‏`@Setter(AccessLevel.PROTECTED)` ייצר setter שרק מחלקות יורשות (ואותו package) יכולות לקרוא לו. ו-`AccessLevel.NONE` מבטל את המתודה לשדה מסוים, גם כשהאנוטציה על המחלקה.

**השמות הם בדיוק מה שמצפים** לפי מוסכמת ה-camelCase של JavaBeans: לשדה `email`, המתודות הן `getEmail()` ו-`setEmail(...)`.

**שדה `boolean` (פרימיטיבי) מקבל `is` במקום `get`**: לשדה `vip`, ה-getter הוא `isVip()`. אבל שימו לב, זה רק ל-`boolean` הפרימיטיבי. שדה מטיפוס `Boolean` (אובייקט) מקבל `getVip()`, כי הוא יכול להיות גם `null`, ואז "is" כבר לא שאלת כן/לא.

## 2.6 @ToString

**המטרה:** ליצור דריסה (override) של `toString()`. **השימוש:** ‏`@ToString`. **איפה:** רק על מחלקה.

```java
@ToString
public class Customer { ... }
```

```text
Customer(id=1, name=Dana, email=dana@mail.com, vip=false)
```

הפורמט הוא שם המחלקה, ובסוגריים כל שדה עם הערך שלו. ושוב, האותיות הקטנות:

**שדות `static` לא נכללים** (כברירת מחדל). מאותה סיבה: הם לא חלק מהמצב של האובייקט.

**כל השדות שאינם `static` נכללים**, וזו ברירת המחדל. אפשר להוציא שדה מסוים עם `@ToString.Exclude` מעליו. למשל, שדה של סיסמה, שאף אחד לא רוצה לראות מודפס בלוג, או רשימה ארוכה של הזמנות שתהפוך כל הדפסה של לקוח לפסקה שלמה.

**רק השדות של המחלקה הזו, לא של מחלקת האב.** אם `DigitalProduct` יורש מ-`Product`, ה-`toString` שלו יציג רק את השדות ש-`DigitalProduct` עצמו מגדיר. כדי לכלול גם את ה-`toString` של האב, כותבים `@ToString(callSuper = true)`.

**אם יש getter לשדה, `toString` קורא לו** במקום לגשת לשדה ישירות. זה חשוב כשה-getter עושה משהו: נגיד, getter שמחזיר את המייל עם כוכביות במקום חלק מהתווים. ה-`toString` יציג את הגרסה עם הכוכביות. נראה את זה בדוגמה הבאה, בתוצאה של delombok.

___

#### דוגמה 3.2 — @Getter, ‏@Setter, ‏@ToString ו-delombok

הלקוח מסעיף 2.1, הפעם עם Lombok: getters לכולם, setters רק למה שמשתנה, ו-`toString`. רואים איזה מתודות נוצרו בפועל (עם `javap`), ואז מריצים delombok כדי לראות את הקוד המלא שהן מייצגות.

___

> [!פלשבקים מגיא רונן] פלשבקים מגיא רונן
> ב-C# כל הסיפור של getters ו-setters נפתר בשפה עצמה, עם **properties**: ‏`public string Name { get; set; }` היא שורה אחת שמגדירה שדה, getter ו-setter, ו-`{ get; }` לבד היא property לקריאה בלבד. ‏C# 9 הוסיפה גם `record`, שמייצר לבד `ToString`, ‏`Equals` ו-`GetHashCode`. לכן ב-.NET אין באמת צורך ב-Lombok: מה ש-Lombok משיג ב-Java עם annotation processor, ‏C# קיבלה כחלק מהשפה.

> [!לסיכום] לסיכום
> **Lombok** הוא annotation processor שכותב בשבילנו את קוד ה-boilerplate בזמן הקומפילציה, בלי שום reflection בזמן ריצה. מוסיפים אותו כתלות עם scope של **`provided`**, כי הוא נדרש רק בקומפילציה ולא נארז עם התוצר, ומ-JDK 23 גם ב-**`annotationProcessorPaths`** של `maven-compiler-plugin`. כדי לראות מה הוא ייצר משתמשים ב-**delombok**, ו-IntelliJ מבין אותו דרך plugin. ‏**`@Getter`** ו-**`@Setter`** על שדה חלות עליו בלבד ועל המחלקה על כל השדות, חוץ מ-`static`. ‏`@Setter` לא עובד על `final`, המתודות `public` כברירת מחדל, ו-`boolean` פרימיטיבי מקבל `is`. ‏**`@ToString`** (רק על מחלקה) כולל את כל השדות שאינם `static`, בלי השדות של מחלקת האב, ומשתמש ב-getters כשיש.
