---
publish: true
url: annotations/26-lombok-builder-sneakythrows
description: "תבנית Builder ו-@Builder של Lombok (עם @Builder.Default ו-@Singular), ו-@SneakyThrows: לזרוק checked exceptions בלי try-catch ובלי throws."
---
# חלק 26: Lombok: @Builder ו-@SneakyThrows

## 4.1 הבעיה: בנאי עם הרבה פרמטרים

בחנות שלנו אפשר להרכיב מחשב נייד: בוחרים יצרן ודגם, מעבד, זיכרון, נפח אחסון, מערכת הפעלה, תוכנות מותקנות. נניח שיש מחלקה `Laptop` עם בנאי מלא, ומישהו כותב:

```java
Laptop laptop = new Laptop("Dell", "XPS 15", "Intel Core i7", 32, 1024, "Windows 11", List.of("Docker"));
```

מה זה 32? ומה 1024? כדי לדעת, צריך לפתוח את הבנאי ולספור פרמטרים. ומה אם הלקוח לא בחר מעבד, ורוצים את ברירת המחדל? כותבים `null`, ומקווים שהבנאי יודע מה לעשות איתו. ואם מחר נוסיף שדה, כל הקריאות לבנאי יישברו.

יש שתי דרכים "קלאסיות" לברוח מזה, ושתיהן לא טובות. אפשר לכתוב **הרבה בנאים**, כל אחד עם עוד פרמטר (telescoping constructors), וזה מתפוצץ מהר: מה עם לקוח שבחר זיכרון אבל לא מעבד? ואפשר לוותר על הבנאי, ליצור אובייקט ריק ולמלא אותו ב-**setters**. זה קריא, אבל עכשיו יש רגע שבו האובייקט "חצי בנוי", ואי אפשר יותר לעשות אותו immutable, כי יש לו setters.

הפתרון המוכר הוא תבנית העיצוב **Builder**: אובייקט עזר, שתפקידו היחיד הוא **לאסוף** את הערכים, אחד אחד ובאיזה סדר שרוצים, ובסוף **לבנות** את האובייקט האמיתי, בבת אחת:

```java
Laptop laptop = Laptop.builder()
        .brand("Dell")
        .model("XPS 15")
        .ramGb(32)
        .storageGb(1024)
        .build();
```

עכשיו ברור מה כל ערך, הסדר לא משנה, מה שלא ציינו מקבל ברירת מחדל, והאובייקט נוצר רק ב-`build()`, שלם. זה בדיוק כמו להרכיב מחשב באתר: בוחרים אפשרויות אחת אחרי השנייה, מה שלא נוגעים בו נשאר בהגדרה הבסיסית, ורק בלחיצה על "הזמן" המחשב באמת נבנה. הבעיה היחידה: מחלקת Builder כתובה ביד היא עוד עשרות שורות של boilerplate. ושם נכנס Lombok.

## 4.2 @Builder

**המטרה:** ליצור למחלקה Builder באופן אוטומטי, לפי תבנית העיצוב Builder. **השימוש:** ‏`@Builder`. **איפה:** על מחלקה, או על בנאי. המרצה קרא לה בשקף "a jaw dropper", ותיכף תבינו למה:

```java
@Builder
public class Coupon {
    private String code;
    private int percent;
}
```

```java
Coupon coupon = Coupon.builder().code("WELCOME10").percent(10).build();
```

זו כל המחלקה. וזה מה ש-Lombok כתב בשבילנו, לפי delombok:

> [!example]- הקוד ש-@Builder מייצר (delombok, בלי האנוטציות שעל כל מתודה)
> ```java
> public class Coupon {
>     private String code;
>     private int percent;
>
>     Coupon(final String code, final int percent) {   // package-private all-args constructor
>         this.code = code;
>         this.percent = percent;
>     }
>
>     public static class CouponBuilder {
>         private String code;
>         private int percent;
>
>         CouponBuilder() {
>         }
>
>         public Coupon.CouponBuilder code(final String code) {
>             this.code = code;
>             return this;                                   // fluent: allows chaining
>         }
>
>         public Coupon.CouponBuilder percent(final int percent) {
>             this.percent = percent;
>             return this;
>         }
>
>         public Coupon build() {
>             return new Coupon(this.code, this.percent);
>         }
>
>         @java.lang.Override
>         public java.lang.String toString() {
>             return "Coupon.CouponBuilder(code=" + this.code + ", percent=" + this.percent + ")";
>         }
>     }
>
>     public static Coupon.CouponBuilder builder() {
>         return new Coupon.CouponBuilder();
>     }
> }
> ```

והאותיות הקטנות, שכולן נראות בקוד הזה:

**ה-Builder הוא מחלקה פנימית סטטית** (`Coupon.CouponBuilder`), עם שדה לכל שדה של המחלקה ומתודה לכל שדה. כל מתודה מחזירה את ה-builder עצמו (`return this`), וזה מה שמאפשר לשרשר קריאות: **fluent API**.

**מתחילים ב-`.builder()` ומסיימים ב-`.build()`.** אלה ברירות המחדל, ואפשר לשנות אותן: ‏`@Builder(builderMethodName = "newCoupon", buildMethodName = "create")`.

**כשהאנוטציה על המחלקה, היא מוסיפה `@AllArgsConstructor`.** ה-`build()` צריך דרך ליצור את האובייקט מכל הערכים, ולכן Lombok מוסיף בנאי עם כל השדות. שימו לב שהוא **package-private** (בלי `public`), כדי שמחוץ ל-package יצרו אובייקטים רק דרך ה-builder.

**כל שדה שלא קיבל ערך מקבל את ערך ברירת המחדל שלו**: `null` לאובייקטים, `0` למספרים, `false` ל-`boolean`. ושימו לב, זה נכון **גם אם כתבנו לשדה ערך התחלתי**. אם כתבנו `private int ramGb = 8;` וה-builder לא קיבל `ramGb`, השדה יהיה `0`, לא `8`. למה? כי ה-`build()` קורא לבנאי המלא עם הערך שיש ב-builder, וה-builder לא יודע על ה-`8`. ‏Lombok מזהיר על זה בקומפילציה:

```text
@Builder will ignore the initializing expression entirely. If you want the initializing expression to serve as default, add @Builder.Default. If it is not supposed to be settable during building, make the field final.
```

**ערכי ברירת מחדל עם `@Builder.Default`.** זה הפתרון שהאזהרה מציעה: שמים `@Builder.Default` על השדה, ואז הערך ההתחלתי שלו הופך לברירת המחדל של ה-builder.

```java
@Builder.Default private int ramGb = 8;   // not set in the builder? 8
```

**אוספים "חכמים" עם `@Singular`.** לשדה שהוא אוסף (`List`, ‏`Set`, ‏`Map`), במקום מתודה אחת שמקבלת את האוסף כולו, ‏`@Singular` מייצר מתודה שמוסיפה **פריט אחד**, ואפשר לקרוא לה כמה פעמים שרוצים. השם שלה הוא שם השדה ביחיד: לשדה `ports` המתודה היא `port(...)`, ולמפה `specs` היא `spec(key, value)`. כש-Lombok לא מצליח לנחש את צורת היחיד (`installedSoftware`?), נותנים לו אותה: ‏`@Singular("software")`. ה-builder מייצר גם מתודה לכל האוסף בבת אחת (`ports(...)`) ומתודה לניקוי (`clearPorts()`). ושני בונוסים: אוסף שלא הוסיפו לו כלום יוצא **ריק ולא `null`**, והאוסף שנוצר **לא ניתן לשינוי**: ‏`laptop.getPorts().add("HDMI")` זורק `UnsupportedOperationException`.

**`@Builder` על בנאי.** כשהאנוטציה על בנאי ולא על המחלקה, ה-builder בונה **רק את הפרמטרים של הבנאי הזה**, ולא מוסיף שום בנאי משלו. זה שימושי כשלא כל השדות אמורים להגיע מבחוץ, למשל שדה שמחושב:

```java
public class Shipment {
    private final String address;
    private final String carrier;
    private final int fee;          // computed, so not part of the builder

    @Builder
    public Shipment(String address, String carrier) {
        this.address = address;
        this.carrier = carrier;
        this.fee = carrier.equals("express") ? 40 : 20;
    }
}
```

ל-`ShipmentBuilder` יש רק `address(...)` ו-`carrier(...)`. אין `fee(...)`, ואי אפשר "לשכנע" את המחלקה לגבות 0 ש"ח על משלוח אקספרס.

___

#### דוגמה 3.5 — @Builder

הרכבת מחשב נייד בחנות: יצרן ודגם בלי ברירת מחדל, מעבד, זיכרון, אחסון ומערכת הפעלה עם `@Builder.Default`, ותוכנות, חיבורים ומפרט עם `@Singular`. בונים מחשב בסיסי, מחשב מפתחים מלא, ומחשב "ריק", ורואים מה קורה כששוכחים `@Builder.Default`.

___

## 4.3 החטא הקדמון: checked exceptions

ב-Java יש שני סוגים של חריגות. **unchecked exceptions** (כל מה שיורש מ-`RuntimeException`, כמו `NullPointerException`) אפשר לזרוק מכל מקום, והקומפיילר לא מתערב. אבל **checked exceptions** (כמו `IOException`), הקומפיילר **מכריח** לטפל בהן: כל מתודה שעלולה לזרוק אותן חייבת לתפוס אותה ב-`try-catch`, או להצהיר עליה ב-`throws`. וכל מי שקורא למתודה עם `throws` עומד בפני אותה בחירה, וכן הלאה, לאורך כל שרשרת הקריאות.

הרעיון היה טוב: לא לתת למפתח "לשכוח" שקריאת קובץ יכולה להיכשל. בפועל, זה יצר הרבה קוד שלא עושה כלום. מתודות שתופסות `IOException` רק כדי לעטוף אותה ב-`RuntimeException` ולזרוק הלאה. שרשראות של `throws IOException, InterruptedException` על מתודות שאין להן מה לעשות עם החריגה. והבעיה הכי מעצבנת, **lambdas**: הממשקים של ה-streams (כמו `Function`) לא מצהירים על `throws`, ולכן lambda בתוך `map(...)` **לא יכולה** לזרוק checked exception. כל קריאה כזו דורשת `try-catch` שלם בתוך ה-lambda.

לכן המרצה קורא לזה "החטא הקדמון" של Java. וזו לא דעה של אדם אחד: שפות שבאו אחרי Java ושאבו ממנה השראה, כמו C# ו-Kotlin, החליטו בכוונה לא לאמץ checked exceptions בכלל.

## 4.4 @SneakyThrows

**המטרה:** להימנע מהצורך ב-`try-catch` או ב-`throws` לכל checked exception, ופשוט **לזרוק אותה הלאה** בשרשרת הקריאות, כאילו הייתה unchecked. **השימוש:** ‏`@SneakyThrows`. **איפה:** על מתודה (ולמעשה גם על בנאי).

```java
@SneakyThrows
public static List<String> read(Path file) {
    return Files.readAllLines(file);   // throws IOException, and we neither catch nor declare it
}
```

בלי האנוטציה, השורה הזו לא מתקמפלת. איתה, היא מתקמפלת, והמתודה לא מצהירה על שום `throws`. אפשר גם להגביל את האנוטציה לסוגים מסוימים: ‏`@SneakyThrows(IOException.class)`.

איך זה בכלל אפשרי? הסוד הוא ש-**checked exceptions קיימות רק בקומפיילר**. ה-JVM לא יודע מה זה "checked": בזמן ריצה, כל חריגה היא פשוט אובייקט שנזרק, והוראת ה-bytecode `athrow` זורקת כל `Throwable` בלי לשאול שאלות. את הבדיקה "תפסת או הצהרת?" עושה רק `javac`. ‏Lombok עוטף את גוף המתודה ב-`try-catch` שתופס הכול וזורק את אותה חריגה מחדש, בצורה שהקומפיילר לא בודק. כך זה נראה ב-delombok:

```java
public static List<String> read(Path file) {
    try {
        return Files.readAllLines(file);
    } catch (final java.lang.Throwable $ex) {
        throw lombok.Lombok.sneakyThrow($ex);
    }
}
```

(ב-`.class` עצמו אין שום קריאה ל-`lombok.Lombok`: זה רק הייצוג של delombok. ה-bytecode פשוט זורק את `$ex` מחדש, ולכן גם כאן Lombok לא נדרש בזמן ריצה.)

והאותיות הקטנות, שהשקף מדגיש בצדק: **בזמן ריצה נזרקת החריגה המקורית, ה-checked, ואפשר לפספס אותה!** ‏`@SneakyThrows` לא "מעלים" את החריגה ולא עוטף אותה: אם הקובץ לא קיים, יוצאת מהמתודה `NoSuchFileException` אמיתית. אבל הקומפיילר **לא יודע** שהיא עלולה לצאת, כי המתודה לא מצהירה עליה. התוצאה: מי שקורא למתודה לא מקבל שום תזכורת לטפל בה, ואם הוא בכל זאת ינסה לתפוס אותה בדרך הטבעית, `catch (IOException e)`, הקומפיילר יסרב. נראה את זה בדוגמה. לכן: **להשתמש בזהירות**. ‏`@SneakyThrows` מתאים במקומות שבהם החריגה באמת לא צפויה, או כשממילא אין מה לעשות איתה חוץ מלתת לה לעלות עד הטיפול הכללי בשגיאות של האפליקציה.

___

#### דוגמה 3.6 — @SneakyThrows

קריאת מחירונים מקבצים בשלוש דרכים: עם `throws`, עם עטיפה ב-`RuntimeException`, ועם `@SneakyThrows`. רואים איך `@SneakyThrows` מאפשר לקרוא קבצים בתוך stream, ואז את המלכודת: מה נזרק כשהקובץ חסר, ולמה `catch (IOException e)` לא מתקמפל.

___

> [!פלשבקים מגיא רונן] פלשבקים מגיא רונן
> ב-C# אין checked exceptions בכלל. כל חריגה היא כמו `RuntimeException` של Java: אפשר לזרוק אותה מכל מקום, והקומפיילר לא מכריח אף אחד לתפוס אותה או להצהיר עליה. כלומר, ב-C# כל מתודה מתנהגת כאילו יש עליה `@SneakyThrows`. התיעוד של מתודות ב-.NET מפרט אילו חריגות הן עלולות לזרוק, אבל זה תיעוד, לא חוזה שהקומפיילר אוכף.

> [!לסיכום] לסיכום
> מחלקה עם הרבה שדות קשה לבנות בבנאי אחד, ותבנית **Builder** פותרת את זה: אובייקט עזר שאוסף ערכים בשמות שלהם ובונה את האובייקט ב-`build()`. ‏**`@Builder`** (על מחלקה או על בנאי) מייצר מחלקה פנימית סטטית עם fluent API, ‏`builder()` ו-`build()`, ועל מחלקה הוא מוסיף בנאי package-private עם כל השדות. שדה שלא קיבל ערך מקבל את ברירת המחדל של הטיפוס, גם אם יש לו ערך התחלתי, אלא אם מסמנים אותו ב-**`@Builder.Default`**, ו-**`@Singular`** מוסיף לאוספים פריט אחרי פריט. **checked exceptions** מחייבות `try-catch` או `throws`, ו-**`@SneakyThrows`** (על מתודה) מבטל את החובה הזו, כי היא קיימת רק בקומפיילר. החריגה המקורית עדיין נזרקת בזמן ריצה, אבל הקומפיילר כבר לא מזכיר למי שקורא למתודה לטפל בה, ולכן משתמשים בו בזהירות.
