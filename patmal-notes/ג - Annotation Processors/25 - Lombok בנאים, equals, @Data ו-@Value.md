---
publish: true
url: annotations/25-lombok-objects
description: "הבנאים של Lombok (@NoArgsConstructor, ‏@AllArgsConstructor, ‏@RequiredArgsConstructor), ‏@EqualsAndHashCode, ומחלקה שלמה באנוטציה אחת: ‏@Data מול @Value."
---
# חלק 25: Lombok: בנאים, equals, @Data ו-@Value

## 3.1 בנאים

**המטרה:** ליצור בנאים (constructors) מסוגים שונים למחלקה. **איפה:** על המחלקה. יש שלוש אנוטציות, ולכל אחת "רשימת פרמטרים" אחרת:

| אנוטציה | הבנאי שנוצר |
|---|---|
| `@NoArgsConstructor` | בנאי ריק, בלי פרמטרים (default constructor) |
| `@AllArgsConstructor` | בנאי "מלא", עם פרמטר לכל שדה |
| `@RequiredArgsConstructor` | בנאי עם השדות **ההכרחיים בלבד**: השדות שהם `final` |

ה"הכרחיים" ב-`@RequiredArgsConstructor` הם השדות שחייבים לקבל ערך בבנאי, אחרת הקוד בכלל לא יתקמפל: שדות `final` שלא אותחלו בהצהרה. (Lombok מוסיף לרשימה גם שדות שמסומנים ב-`@NonNull` שלו, ואז הבנאי גם בודק שהם לא `null`, וזורק `NullPointerException` עם הודעה כמו `code is marked non-null but is null`.)

```java
@NoArgsConstructor(force = true)
@AllArgsConstructor
@RequiredArgsConstructor
public class Product {
    private final String sku;              // final, no initializer: required
    private final String name;             // final, no initializer: required
    private final String currency = "ILS"; // final, but already initialized: never a parameter
    private double price;
    private int stock;
}
```

```java
new Product();                                  // @NoArgsConstructor
new Product("KB-100", "Keyboard", 199.90, 12);  // @AllArgsConstructor
new Product("MS-200", "Mouse");                 // @RequiredArgsConstructor
```

כן, אפשר לשים את שלושתן על אותה מחלקה, ולקבל שלושה בנאים. ומה זה ה-`force = true`? בנאי ריק לא נותן ערך לשום שדה, אבל שדה `final` **חייב** לקבל ערך בבנאי. בלי `force`, ‏Lombok מייצר בנאי ריק, ו-`javac` נכשל עליו:

```text
error: variable sku might not have been initialized
```

עם `force = true`, ‏Lombok מאתחל בבנאי הריק כל שדה `final` לערך ברירת המחדל שלו (`null`, ‏`0`, ‏`false`). זה עובד, אבל שימו לב שיצרנו אובייקט שה-`sku` שלו `null` **לתמיד**. למה שמישהו ירצה דבר כזה? בעיקר בשביל ספריות שיוצרות אובייקטים לבד (למשל ספריות JSON, או JPA), שדורשות בנאי ריק ואז ממלאות את השדות ב-reflection.

והאותיות הקטנות:

**סדר הפרמטרים הוא סדר השדות בקוד.** ב-`@AllArgsConstructor` שלמעלה, הסדר הוא `sku, name, price, stock`, כי בסדר הזה השדות כתובים. וזו מלכודת: אם מחר מישהו יחליף את הסדר של `sku` ו-`name` במחלקה (כי "ככה יותר יפה"), הבנאי ישתנה ל-`(name, sku, ...)`. ‏שניהם `String`, ולכן כל קריאה קיימת לבנאי **תמשיך להתקמפל**, רק עם הערכים הפוכים. זו אחת הסיבות שבמחלקות עם הרבה שדות מעדיפים את `@Builder`, שנראה בפרק 4.

**אפשר לשלב עם בנאים שכתבנו ביד.** ‏Lombok מוסיף בנאים, לא מחליף. (אם כתבנו בנאי עם בדיוק אותה חתימה, נקבל שגיאת קומפילציה על בנאי כפול.)

**שדות `static` לא נכללים**, כמו תמיד.

**`@RequiredArgsConstructor` לא כולל שדות `final` שאותחלו בהצהרה**, כמו `currency` אצלנו. וזה הגיוני: הם כבר קיבלו ערך, ושדה `final` אי אפשר לאתחל פעמיים. מאותה סיבה, הם לא נכנסים גם ל-`@AllArgsConstructor`: הבנאי ה"מלא" של `Product` מקבל ארבעה פרמטרים, לא חמישה.

> [!tip] טיפ: ‏@RequiredArgsConstructor ו-Spring
> זוכרים [[ב - Spring/19 - Beans עצמאיים עם @Component#7.5 @Autowired|מ-Spring]] שאם למחלקה יש בנאי אחד בלבד, ‏Spring משתמש בו להזרקה, גם בלי `@Autowired`? השילוב הזה הוא אחד השימושים הנפוצים ביותר ב-Lombok. מגדירים את התלויות כשדות `final`, שמים `@RequiredArgsConstructor` על המחלקה, ומקבלים constructor injection בלי לכתוב שורה:
>
> ```java
> @Service
> @RequiredArgsConstructor
> public class OrderService {
>     private final OrderRepository repository;   // injected through the generated constructor
>     private final MessageSender sender;
> }
> ```

## 3.2 @EqualsAndHashCode

**המטרה:** ליצור את **שתי** המתודות `equals()` ו-`hashCode()`. **השימוש:** ‏`@EqualsAndHashCode`. **איפה:** רק על מחלקה.

למה שתיהן יחד? כי יש ביניהן חוזה: **שני אובייקטים ש-`equals` אומר שהם שווים, חייבים להחזיר את אותו `hashCode`**. ‏`HashSet` ו-`HashMap` מסתמכים על החוזה הזה. הם קודם מחשבים `hashCode` כדי לדעת באיזה "תא" לחפש, ורק בתוך התא משווים עם `equals`. מי שדורס רק אחת מהשתיים שובר את החוזה, ו-`HashSet` מתחיל להתנהג מוזר. Lombok תמיד מייצר את שתיהן, מאותה רשימת שדות, ולכן החוזה נשמר.

האותיות הקטנות:

**כברירת מחדל, ההשוואה היא לפי כל השדות שאינם `static`** (וגם לא `transient`, שדות שמסומנים כ"לא חלק מהמצב הקבוע של האובייקט").

**אפשר להוציא שדות מההשוואה.** יש שתי דרכים: לסמן את השדות שלא רוצים ב-`@EqualsAndHashCode.Exclude`, או להפוך את הכיוון. ‏`@EqualsAndHashCode(onlyExplicitlyIncluded = true)` על המחלקה אומר "רק השדות שאסמן", ואז מסמנים ב-`@EqualsAndHashCode.Include` את השדות שקובעים זהות:

```java
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
public class Product {
    @EqualsAndHashCode.Include
    private final String sku;    // two products with the same SKU are the same product
    private final String name;
    private double price;
    ...
}
```

מתי זה נכון? כשלאובייקט יש **מזהה טבעי** (natural key). מוצר מזוהה לפי המק"ט שלו, ספר לפי ה-ISBN, אזרח לפי תעודת הזהות. אם המחיר של מקלדת ירד, זו עדיין אותה מקלדת.

**ההשוואה לא כוללת את מחלקת האב.** כמו ב-`@ToString`, השדות של מחלקת האב לא נכנסים, ו-`equals` לא קורא ל-`super.equals()`. אפשר לשנות עם `@EqualsAndHashCode(callSuper = true)`. ובמקרה הזה Lombok גם מזהיר אותנו: אם המחלקה יורשת ממשהו שאינו `Object` ולא ציינו `callSuper`, מקבלים בקומפילציה:

```text
Generating equals/hashCode implementation but without a call to superclass, even though this class does not extend java.lang.Object. If this is intentional, add '@EqualsAndHashCode(callSuper=false)' to your type.
```

___

#### דוגמה 3.3 — בנאים ו-@EqualsAndHashCode

מוצר בחנות עם שלושת הבנאים, והשוואה בין שתי "גרסאות" של אותה מקלדת, לפני ואחרי הנחה. קודם עם ההשוואה של ברירת המחדל (כל השדות), ואז רק לפי המק"ט, ורואים מה קורה ב-`HashSet` וב-`HashMap`. ובסוף, מלכודת: אובייקט שמשנה את עצמו אחרי שנכנס ל-`HashSet`.

___

## 3.3 @Data ו-@Value

אחרי שראינו את כל האנוטציות האלה, קל לשים לב שבהרבה מחלקות שמים כמעט את כולן ביחד. לכן ל-Lombok יש שתי אנוטציות "מקצרות", **אנוטציה אחת לשלוט בכולן**, לפי הגישה שרוצים לתת למחלקה: גישה מלאה (קריאה וכתיבה), או קריאה בלבד.

**`@Data`** היא קיצור של חמש אנוטציות:

```text
@Data  =  @ToString + @EqualsAndHashCode + @Getter + @Setter + @RequiredArgsConstructor
```

כלומר, מחלקה **mutable** לגמרי: getter לכל שדה, setter לכל שדה שאינו `final`, ובנאי עם השדות ה-`final`.

**`@Value`** היא קיצור של ארבע אנוטציות, ועוד שני שינויים:

```text
@Value  =  @ToString + @EqualsAndHashCode + @AllArgsConstructor + @Getter
           + every field becomes private final
           + the class becomes final
```

כלומר, מחלקה **immutable**: אין setters, כל השדות הופכים ל-`private final` לבד (אפילו בלי שכתבנו את זה), והמחלקה עצמה הופכת ל-`final`, כך שאי אפשר לרשת ממנה. למה גם את זה? כי אחרת מישהו היה יכול לכתוב מחלקה יורשת עם setters, ולהעביר אותה לכל מקום שמצפה למחלקה שלנו "שאי אפשר לשנות".

```java
@Data
public class CustomerAccount {
    private final long id;
    private String name;
    private String email;
    private int loyaltyPoints;
}

@Value
public class Money {
    double amount;      // no 'private final': @Value adds both
    String currency;
}
```

| | `@Data` | `@Value` |
|---|---|---|
| getters | לכל השדות | לכל השדות |
| setters | לכל שדה שאינו `final` | אין |
| השדות | כמו שכתבנו | הופכים ל-`private final` |
| בנאי | השדות ה-`final` (`@RequiredArgsConstructor`) | כל השדות (`@AllArgsConstructor`) |
| `toString`, ‏`equals`, ‏`hashCode` | כן | כן |
| ירושה מהמחלקה | אפשר | אי אפשר: המחלקה `final` |
| מתאים ל... | ישויות שמשתנות לאורך החיים שלהן: חשבון לקוח, עגלת קניות | ערכים: סכום כסף, כתובת, טווח תאריכים |

**איפה:** רק על מחלקה. והאות הקטנה החשובה: **הן עובדות עם ברירות המחדל** של כל האנוטציות שבתוכן. אם צריך משהו אחר, מוסיפים את האנוטציה הספציפית במפורש, והיא גוברת. למשל, `@Data` יחד עם `@EqualsAndHashCode(onlyExplicitlyIncluded = true)` נותן את כל מה ש-`@Data` נותן, רק עם השוואה לפי השדות שנסמן. ובאותה דרך `@ToString(callSuper = true)` או `@Setter(AccessLevel.PROTECTED)` על שדה מסוים.

> [!שימו לב] שימו לב
> שימו לב לצירוף ש-`@Data` יוצר: setters לכל השדות, **ו**-`equals` ו-`hashCode` לפי כל השדות. זה בדיוק המתכון למלכודת שנראה בסוף דוגמה 3.3: אובייקט שנכנס ל-`HashSet` (או שמשמש כמפתח ב-`HashMap`), ואז משנים לו שדה, "נעלם" מהאוסף. מחלקת `@Data` שעומדת להיות מפתח באוסף כזה צריכה השוואה לפי שדות שלא משתנים, כמו מזהה.

___

#### דוגמה 3.4 — @Data מול @Value

חשבון לקוח עם `@Data`, שצובר נקודות ומשתנה במקום, וסכום כסף עם `@Value`, שבו כל "שינוי" יוצר אובייקט חדש. רואים מה Lombok ייצר לכל אחת מהן, ומה הקומפיילר אומר כשמנסים לשנות או לרשת מחלקת `@Value`.

___

> [!הרחבה משעממת] הרחבה משעממת: ‏@Value מול record
> מ-Java 16 יש ב-Java עצמה דבר שעושה כמעט בדיוק את מה ש-`@Value` עושה: **`record`**. השורה `public record Money(double amount, String currency) {}` מייצרת מחלקה `final`, עם שדות `private final`, בנאי מלא, ‏`equals`, ‏`hashCode` ו-`toString`, בלי שום ספרייה. ההבדל הבולט הוא שמות ה-getters: ב-record הם `amount()` ו-`currency()`, בלי `get`, ולכן ספריות ישנות שמחפשות `getAmount()` לא תמיד מסתדרות איתם. ‏Lombok עדיין שימושי כשצריך את מוסכמת ה-`get`, כשרוצים `@Builder`, או בפרויקטים שנכתבו לפני Java 16. אבל במחלקת ערך חדשה, כדאי לשקול קודם record.

> [!לסיכום] לסיכום
> ‏**`@NoArgsConstructor`** יוצר בנאי ריק (עם `force = true` כשיש שדות `final`), ‏**`@AllArgsConstructor`** בנאי עם כל השדות, ו-**`@RequiredArgsConstructor`** בנאי עם השדות ה-`final` שלא אותחלו (ו-`@NonNull`). הפרמטרים בסדר של השדות בקוד, שדות `static` לא נכללים, ואפשר לשלב עם בנאים שכתבנו. ‏**`@EqualsAndHashCode`** יוצר את שתי המתודות יחד, לפי כל השדות שאינם `static` כברירת מחדל, בלי מחלקת האב, ואפשר לבחור שדות עם `Include`/`Exclude`. ‏**`@Data`** הוא קיצור למחלקה mutable (getters, ‏setters, ‏`toString`, ‏`equals`/`hashCode` ובנאי לשדות ה-`final`), ו-**`@Value`** הוא קיצור למחלקה immutable: בלי setters, כל השדות `private final`, בנאי מלא, והמחלקה עצמה `final`.
