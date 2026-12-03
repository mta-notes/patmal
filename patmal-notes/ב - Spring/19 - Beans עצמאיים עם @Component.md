---
publish: true
url: spring/19-components
description: "@Component ו-@ComponentScan, @Autowired על שדות, setters, constructors ואוספים, stereotypes ו-@Resource."
---
# חלק 19: Beans עצמאיים עם @Component

## 7.1 למה עוד דרך

`@Configuration` פתר את הבעיות של XML, אבל יש לו כמה "מחירים" משלו. קודם כול, **צריך לעשות `new` לכל אובייקט בעצמנו**: כל Bean הוא מתודה שבונה אותו ידנית ומחברת לו את התלויות. ושנית, **כל האובייקטים מרוכזים במקום אחד**: מחלקת ההגדרות יודעת על כל מחלקה במערכת, וכל מחלקה חדשה דורשת לפתוח אותה ולהוסיף מתודה.

לכן Spring מציע דרך שלישית, גם היא מבוססת קוד: **לסמן את המחלקות עצמן** כ-Beans, ולוותר (או לפחות לצמצם מאוד) על המקום המרכזי שבו מצהירים על Beans. במפה מסעיף 2.4, זה השלב האחרון: Java עם `@Component`.

## 7.2 @Component

שמים את `@Component` **מעל מחלקה**, והיא מאותתת ל-Spring שמחלקת Java רגילה אמורה להיות Bean. Spring ייצור ממנה מופע, ינהל אותו ויזריק אותו לכל מי שצריך:

```java
@Component
public class EmailSender implements MessageSender {
    ...
}
```

ה-id של ה-Bean הוא **שם המחלקה עם אות ראשונה קטנה**: ‏`EmailSender` הופך ל-`emailSender`. ואפשר לקבוע שם במפורש: ‏`@Component("mailer")`.

שימו לב למה **שמים** `@Component`: על מחלקות שהן **תפקיד** במערכת, שצריך מהן מופע אחד (או מופע לכל מי שמבקש, אם הן prototype). שולח מיילים, שירות הזמנות, מאגר הזמנות. לא שמים `@Component` על מחלקה שמייצגת נתונים, כמו לקוח או הזמנה. אם יש באפליקציה אלף לקוחות, הם לא אלף מחלקות ולא אלף Beans. הם אלף אובייקטים של מחלקה אחת, שנוצרים בזמן ריצה, כשהם נרשמים לאתר.

## 7.3 @ComponentScan

אבל איך Spring יודע איפה לחפש את המחלקות האלה? הוא לא יכול לסרוק את כל ה-classpath (שכולל גם את כל הספריות, וגם את Spring עצמו). צריך לתת לו **כיוון**: באילו packages לחפש מועמדים להיות Beans. בשביל זה יש את **`@ComponentScan`**, שמקבל package (או כמה), ו-Spring סורק אותו, ואת כל תתי-ה-packages שלו, כחלק מיצירת ה-Application Context:

```java
@Configuration
@ComponentScan("mta.patmal.spring.component")
public class StoreConfig {
}
```

וזהו. אין כאן אף מתודת `@Bean`. ואם לא נותנים ל-`@ComponentScan` שום package, הוא סורק את ה-package של המחלקה שעליה הוא יושב. אפשר גם לוותר לגמרי על מחלקת ההגדרות, ולתת את ה-package ישירות ל-`AnnotationConfigApplicationContext`: ‏`new AnnotationConfigApplicationContext("mta.patmal.spring.shop")`.

___

#### דוגמה 2.14 — @Component ו-@ComponentScan

שולח מיילים ושירות הזמנות מסומנים ב-`@Component`, ומחלקת הגדרות ריקה עם `@ComponentScan`. Spring מוצא את שניהם ומחבר אותם לבד. ואז מוחקים את ה-`@ComponentScan` ורואים מה קורה כש-Spring לא יודע איפה לחפש.

## 7.4 @Scope, @PostConstruct ו-@PreDestroy על מחלקה

כל מה שהגדרנו על Bean ב-XML או ב-`@Bean`, אפשר להגדיר גם ישירות על המחלקה. **`@Scope`** יחד עם `@Component` קובע את ה-scope של ה-Bean:

```java
@Component
@Scope("prototype")
public class ShoppingCart {
    ...
}
```

ומתודות האתחול וההשמדה? כאן אין XML ואין `@Bean` שאפשר לכתוב בו `initMethod`, ולכן משתמשים ב-**`@PostConstruct`** וב-**`@PreDestroy`** ישירות על המתודות. ושימו לב לבונוס: עם `AnnotationConfigApplicationContext` לא צריך להוסיף שום `<context:annotation-config/>`. ה-`CommonAnnotationBeanPostProcessor` נרשם אוטומטית (ראינו אותו ברשימת ה-Beans בדוגמה 2.11).

## 7.5 @Autowired

`@Component` יוצר Bean. אבל מה אם ה-Bean הזה צריך Beans אחרים כדי לעבוד? כאן נכנס **`@Autowired`**: הוא אומר ל-Spring להזריק את ה-Bean ה"מתאים" באופן "אוטו-מגי".

```java
@Component
public class CheckoutService {

    @Autowired
    private ShoppingCart cart;   // field injection

    ...
}
```

`@Autowired` מנסה להתאים לפי **הטיפוס** של היעד שהוא יושב עליו. ואם יש כמה Beans מאותו טיפוס, משתמשים ב-**`@Qualifier("שם")`** כדי לקבוע איזה מהם. אפשר לשים `@Autowired` בשלושה מקומות:

```java
@Component
public class OrderService {

    @Autowired                                 // 1. on a field: matched by the field's type
    private OrderRepository repository;

    @Autowired                                 // 2. on a setter: matched by the argument's type
    public void setPriceFormatter(PriceFormatter formatter) { ... }

    @Autowired                                 // 3. on a constructor: all the arguments, by type
    public OrderService(@Qualifier("smsSender") MessageSender sender) { ... }
}
```

על **שדה**, ההתאמה היא לפי הטיפוס של השדה. על **setter**, לפי הטיפוס של הארגומנט. ועל **constructor**, כל הארגומנטים מותאמים לפי הטיפוסים שלהם. `@Autowired` על constructor גם מסמן ל-Spring **שזה ה-constructor שבו צריך להשתמש** כדי ליצור את ה-Bean, ולכן אפשר לשים אותו על constructor אחד בלבד. ויש קיצור חשוב: אם למחלקה יש **constructor אחד בלבד**, Spring משתמש בו אוטומטית, וה-`@Autowired` עליו לא חובה (נראה את זה בדוגמה 2.17).

עוד כמה דברים חשובים על `@Autowired`. **הזרקה לשדות קורית אחרי ה-constructor.** Spring צריך קודם ליצור את האובייקט, ורק אז הוא יכול למלא לו שדות. לכן בתוך ה-constructor, שדה עם `@Autowired` עדיין `null`. **`@Autowired` הוא חובה כברירת מחדל**: אם Spring לא מוצא Bean מתאים, הוא נכשל, וזה שינוי מבורך לעומת ה-`byType` של XML, ששתק. אם התלות באמת אופציונלית, אפשר לכתוב `@Autowired(required = false)`. ו**כדאי לוודא שהתוצאה מתאימה לכם ב-`@PostConstruct`**. ההערות של המצגת מסבירות למה: כשמשתמשים ב-autowire, נותנים ל-Spring לטפל בהזרקה לפי ההבנה שלו. ברוב המקרים זה עובד מצוין, אבל לפעמים לא, וזה לא תמיד נגמר בשגיאה, כך שמגלים את זה רק בזמן ריצה. מתודת `@PostConstruct` רצה אחרי ההזרקה ל-constructor, לשדות ול-setters, ולכן היא המקום המושלם לבדוק שהכול הגיע.

## 7.6 @Autowired על אוסף

ועכשיו משהו שבאמת מרשים. אפשר לשים `@Autowired` על **אוסף** של טיפוס מסוים, ו-Spring יאסוף לתוכו **את כל ה-Beans מהטיפוס הזה**:

```java
@Component
public class Notifier {

    @Autowired
    private List<MessageSender> allChannels;           // every MessageSender bean

    @Autowired
    private Map<String, MessageSender> channelsByName;  // bean name -> bean
}
```

כשזה `Map`, המפתח הוא תמיד `String`, ומחזיק את **השם** של ה-Bean. מה המשמעות? מעכשיו אפשר להוסיף Bean חדש מאותו טיפוס, ו**אין צורך לרשום אותו בשום מקום**: הוא פשוט יתווסף לאוסף לבד. כותבים מחלקה חדשה `PushSender` עם `@Component`, ומהרגע הזה `Notifier` שולח גם התראות push, בלי שנגענו בו. וואו!

הסדר באוסף, כברירת מחדל, **לא מובטח**, ואי אפשר לסמוך עליו: זה הסדר שבו ה-Beans נוצרו בקונטיינר. כשהסדר חשוב, שמים על ה-Beans עצמם את האנוטציה `@Order(1)`, ‏`@Order(2)` וכן הלאה (או מממשים בהם את הממשק `Ordered`).

> [!tip] טיפ: Strategy בלי if
> השילוב של ממשק, כמה מימושים שכל אחד מהם `@Component`, ו-`List` או `Map` עם `@Autowired`, הוא דרך מאוד נפוצה לממש את תבנית ה-**Strategy** ב-Spring. במקום `switch` ענק שבוחר ערוץ לפי שם, מקבלים `Map<String, MessageSender>` וכותבים `channelsByName.get(name)`. ערוץ חדש הוא קובץ חדש, וה-`switch` לא קיים בכלל.

___

#### דוגמה 2.15 — @Scope ו-@Autowired בזמן הבנייה

עגלה מסוג prototype מוזרקת לשדה של שירות קופה: בתוך ה-constructor השדה עוד `null`, וב-`@PostConstruct` הוא כבר מלא. ואז מצמצמים את ה-`@ComponentScan` כך שלא יכלול את ה-package של העגלה, ורואים את השגיאה, ומה קורה עם `required = false`.

___

#### דוגמה 2.16 — @Autowired על אוסף

`Notifier` שמקבל `List` ו-`Map` של כל שולחי ההודעות. מוסיפים מחלקה חדשה עם `@Component`, ובלי לגעת באף שורה אחרת היא נכנסת לשני האוספים. בסוף קובעים את הסדר עם `@Order`.

## 7.7 Stereotypes

בפיתוח של אפליקציות מקובל לבנות את הקוד לפי **תבנית השכבות** (Layers pattern). שכבת התצוגה (Presentation) מדברת עם שכבת ה-Controller, שמדברת עם שכבת השירותים (Service), שמדברת עם שכבת השמירה (Persistence). כל שכבה מדברת רק עם השכבות שמתחתיה.

```mermaid
flowchart TB
    P["Presentation<br/>(UI, browser)"] --> C["Controller layer<br/>@Controller"]
    C --> S["Service layer<br/>@Service"]
    S --> D["Persistence layer<br/>@Repository"]
```

ל-Spring יש **Stereotypes**: אנוטציות שמבטאות **תפקיד מיוחד** של Bean באפליקציה. **`@Controller`** משמש בדרך כלל באפליקציות ווב, ל-Bean בתפקיד של בקר: מי ששכבת התצוגה פונה אליו, והוא מתווך בינה לבין הלוגיקה העסקית. **`@Service`** הוא ל-Bean בשכבת השירותים, שכבת הלוגיקה העסקית. בדרך כלל השירות מדבר עם שכבת השמירה ובונה מעליה יכולות ברמה גבוהה יותר ("לבצע הזמנה" במקום "לשמור שורה"). ו-**`@Repository`** הוא ל-Bean שתפקידו להיות מאגר של נתונים, ובדרך כלל הוא עובד מול שכבת השמירה (מסד נתונים, קבצים).

```mermaid
flowchart BT
    S["@Service"] --> COMP["@Component"]
    R["@Repository"] --> COMP
    CT["@Controller"] --> COMP
    CF["@Configuration"] --> COMP
```

ומבחינת Spring? כל ה-stereotypes **הם גם `@Component`**, ו-Spring מתייחס אליהם בדיוק כמו ל-`@Component`. הם נמצאים ב-component scan, ויוצרים מהם Bean. אז למה לטרוח? כי מומלץ מאוד, ונחשב ל-best practice, להשתמש ב-stereotype הנכון בכל מקום שאפשר. קודם כול, זה **מבטא את הכוונה**: מי שקורא את הקוד מבין מיד מה התפקיד של ה-Bean. ושנית, זה מניח **יסודות לעתיד**: Spring יכול לתת יכולות מיוחדות לסוגים מסוימים של Beans. וזה כבר קורה: Beans עם `@Repository` נהנים היום מ-**exception translation**, כלומר Spring יכול לתרגם שגיאות ספציפיות של מסד הנתונים לשגיאות אחידות משלו.

ועוד הערה: גם **`@Configuration` נחשב ל-`@Component`**. לכן כל מחלקת הגדרות נוצרת כ-Bean בעצמה (כמו שראינו בדוגמה 2.11), וגם נמצאת ב-component scan.

## 7.8 @Resource (JSR 250)

ל-DI יש היום הרבה ספקים בעולם של Java: Spring, ‏Guice, ‏Jakarta CDI ועוד. כדי ליצור מכנה משותף בין קוד שנכתב לכל אחד מהם, יש ב-Java אנוטציה סטנדרטית בשם **`@Resource`**, שמסמנת מקום שבו צריך הזרקת תלות. היא מגיעה מאותו תקן JSR-250 של `@PostConstruct`, ‏Spring מכבד אותה, ואפשר להשתמש בה במקום `@Autowired` כדי שהקוד יהיה פחות תלוי ב-Spring.

אבל יש בין השתיים כמה הבדלים. `@Resource` **אי אפשר לשים על constructor**, ו-`@Autowired` כן. ו-`@Resource` מאפשרת **התאמה לפי שם**: היא מחפשת קודם Bean לפי השם (‏`@Resource(name = "smsSender")`, או לפי שם השדה כשלא נותנים שם), ורק אם אין כזה היא עוברת להתאמה לפי טיפוס. ‏`@Autowired`, לעומת זאת, מתחיל מהטיפוס, ושם מקבלים בחירה לפי שם רק עם `@Qualifier`.

```java
@Service
public class OrderService {

    @Resource(name = "smsSender")   // two MessageSender beans: pick one by name
    private MessageSender sender;
}
```

> [!הרחבה משעממת] הרחבה משעממת: ‏@Inject
> יש תקן נוסף, JSR-330, שהגדיר את `@Inject` (ואת `@Named`) כאנוטציות סטנדרטיות להזרקה. גם אותן Spring מכבד, ו-`@Inject` עובד כמעט בדיוק כמו `@Autowired`. כמו ב-`@Resource`, גם כאן השמות הישנים (`javax.inject`) לא נתמכים יותר ב-Spring 7, וצריך את `jakarta.inject`. בפועל, ברוב הפרויקטים של Spring משתמשים ב-`@Autowired` או בהזרקה דרך constructor בלי אנוטציה בכלל.

___

#### דוגמה 2.17 — אפליקציה שלמה ב-@Component

חנות שלמה בשלוש שכבות, עם `@Controller`, ‏`@Service` ו-`@Repository`, בלי XML ובלי `@Configuration`, ושירות שבוחר שולח לפי שם עם `@Resource`. ובחלק השני, מלכודת מוכרת: שני שירותים שמגדירים כל אחד "לעצמו" את אותו Bean מסוג singleton, ורק אחד מהם מנצח, עד שהופכים אותו ל-prototype.

## 7.9 השוואה בין שלוש הדרכים

בואו נסגור את שלוש הדרכים להגדיר את קונטיינר ה-IoC של Spring:

| | XML | ‏`@Configuration` | ‏`@Component` |
|---|---|---|---|
| איפה ההגדרות | מקום מרכזי אחד | מקום מרכזי אחד | **מפוזרות**: כל מחלקה מגדירה את עצמה |
| סוג | משאב חיצוני, לא מקומפל | קוד, דורש קומפילציה | קוד, דורש קומפילציה |
| מי עושה `new` | Spring, ב-reflection | אנחנו, במתודת `@Bean` | Spring, ב-reflection |
| מתאים ל... | הגדרות שמשתנות בלי קומפילציה, קוד ישן | מחלקות שאינן שלנו (ספריות), בנייה מורכבת | המחלקות של האפליקציה שלנו |

ובפועל, כמעט כל אפליקציה מודרנית משלבת: **`@Component`** (ו-stereotypes) על המחלקות שכתבנו בעצמנו, ו-**`@Configuration`** עם `@Bean` בשביל אובייקטים של ספריות חיצוניות, שאי אפשר לשים עליהן `@Component` כי אין לנו גישה לקוד שלהן. XML נשאר בעיקר בפרויקטים ותיקים.

> [!פלשבקים מגיא רונן] פלשבקים מגיא רונן
> ב-.NET אין מקבילה מובנית ל-component scan: את כל השירותים רושמים במפורש ב-`Program.cs` (‏`builder.Services.AddScoped<OrderService>()`), וזה דומה יותר ל-`@Configuration` מאשר ל-`@Component`. מי שרוצה סריקה אוטומטית משתמש בספרייה חיצונית כמו Scrutor. והמוסכמה של .NET היא הזרקה דרך constructor בלבד, בלי הזרקה לשדות, ומעניין שזו בדיוק גם ההמלצה של Spring היום.

> [!לסיכום] לסיכום
> **`@Component`** על מחלקה הופך אותה ל-Bean (השם: שם המחלקה באות קטנה), ו-**`@ComponentScan`** אומר ל-Spring באילו packages לחפש. על המחלקה אפשר לשים גם `@Scope`, ועל מתודות `@PostConstruct` ו-`@PreDestroy`. **`@Autowired`** מזריק לפי טיפוס, על שדה, setter או constructor (constructor יחיד לא צריך אותו), ועם `@Qualifier` בוחרים בין כמה מועמדים. הוא חובה כברירת מחדל, ושדות מוזרקים רק אחרי ה-constructor, ולכן בודקים אותם ב-`@PostConstruct`. ‏`@Autowired` על `List` או `Map` אוסף את כל ה-Beans מאותו טיפוס. ה-**stereotypes** ‏`@Controller`, ‏`@Service` ו-`@Repository` הם `@Component` עם תפקיד מוצהר, ו-**`@Resource`** הוא החלופה הסטנדרטית שמתאימה קודם לפי שם.
