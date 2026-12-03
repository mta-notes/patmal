---
publish: true
url: spring/18-java-config
description: "אנוטציות, @Configuration ו-@Bean, AnnotationConfigApplicationContext, @Import, @Scope, ו-XML מול Java."
---
# חלק 18: הגדרות ב-Java עם @Configuration

## 6.1 למה לא XML

אחרי שלושה פרקים של XML, אפשר להודות: מפתחים לא אוהבים XML. הוא **ארוך מדי** (verbose), עם הרבה תגיות שחוזרות על עצמן, והוא **רחוק מהקוד**: ההגדרות יושבות בקובץ אחד, המחלקות בקובץ אחר, וכל שינוי של שם מחלקה או של setter דורש לזכור לעדכן גם את ה-XML. והקומפיילר לא יעזור לכם לזכור.

לכן Spring מציע דרך נוספת, מבוססת קוד, להגדיר את ה-Beans, בעזרת **אנוטציות** של Java. במפת הדרכים מסעיף 2.4, אנחנו עוברים עכשיו מ-XML לקוד Java עם `@Configuration`.

## 6.2 אנוטציות בקצרה

לפני שממשיכים, כמה מילים על אנוטציות, כי מכאן נשתמש בהן כל הזמן (ובהמשך הקורס יהיה עליהן נושא שלם). **אנוטציה** (annotation) היא "סימון" על חתיכת קוד Java. היא נועדה לעזור להבין את התפקיד של הקוד ולהעביר את המשמעות שלו. האנוטציה הנפוצה ביותר היא `@Override`:

```java
@Override
public void setBeanName(String beanName) {
    this.beanName = beanName;
}
```

`@Override` לא משנה שום דבר בהתנהגות של המתודה. הוא פשוט מצהיר, לכל מי שקורא את הקוד (הקומפיילר, בן אדם או פריימוורק), שהמתודה הזו דורסת מתודה דומה של מחלקת האב או של ממשק. והקומפיילר משתמש במידע הזה: אם תכתבו `@Override` על מתודה שלא דורסת כלום (נניח, טעות הקלדה בשם), תקבלו שגיאת קומפילציה.

אפשר לשים אנוטציה על **מחלקה, ממשק או enum**, על **מתודה**, על **שדה**, ועל **ארגומנט** של מתודה. ואת האנוטציות אפשר לקרוא בזמן ריצה, בעזרת reflection (למשל דרך המחלקה `Class`, עם `getAnnotation(...)`).

אנוטציות יכולות לשאת עליהן **מידע נוסף** (למשל `@Bean(name = "mailer")`), ואפילו אנוטציות אחרות. והכי חשוב לנו: אנוטציה מאפשרת לפריימוורקים, כמו Spring, **לבצע פעולות** כשהם נתקלים בה. Spring עובר על המחלקות שלנו ב-reflection, רואה `@Bean` ויודע שצריך ליצור Bean. כל אחד יכול גם לכתוב אנוטציות משלו, אבל זה כבר מחוץ לנושא של השיעור הזה.

> [!פלשבקים מגיא רונן] פלשבקים מגיא רונן
> אנוטציות של Java הן ה-**attributes** של C#: ‏`[Obsolete]`, `[Serializable]`, `[HttpGet]` ו-`[Required]`. אותו רעיון בדיוק: מטא-דאטה שמודבקת לקוד, שהקומפיילר או פריימוורק קוראים ב-reflection (‏`type.GetCustomAttributes()`). ההבדל התחבירי הוא סוגריים מרובעים ב-C# מול `@` ב-Java.

## 6.3 @Configuration ו-@Bean

המקבילה של קובץ XML היא **מחלקת Java רגילה, עם האנוטציה `@Configuration`**:

```java
@Configuration
public class StoreConfig {
}
```

Spring יקרא את המחלקה הזו וישתמש בה כמקור להגדרות של Beans. ושימו לב לפרט קטן ומעניין: **גם המחלקה הזו עצמה היא Bean**, וה-id שלה הוא שם המחלקה עם אות ראשונה קטנה (`storeConfig`).

ובדיוק כמו שקובץ XML מחזיק הגדרות של Beans, גם מחלקת ההגדרות מחזיקה הגדרות של Beans. ב-Java, הגדרה של Bean היא **מתודה ציבורית** (public) עם האנוטציה **`@Bean`**. **ערך ההחזרה** של המתודה הוא הטיפוס ("ה-class") של ה-Bean, ו**שם המתודה** הוא ה-id של ה-Bean (כברירת מחדל, ואפשר לשנות). הנה שני הצדדים זה ליד זה:

```xml
<bean id="emailSender" class="mta.patmal.spring.xml.EmailSender">
    <constructor-arg name="host" value="smtp.mystore.com"/>
    <constructor-arg name="port" value="587"/>
</bean>
```

```java
@Bean
public MessageSender emailSender() {
    return new EmailSender("smtp.mystore.com", 587);
}
```

ההבדל הגדול: עכשיו **אנחנו** כותבים את ה-`new`, בקוד Java רגיל, ו-Spring קורא למתודה ושומר את מה שהיא מחזירה כ-Bean. אין יותר reflection על שמות של setters: אם תטעו בשם של מתודה, הקומפיילר יגיד לכם מיד. וכשרוצים להזריק Bean אחד לאחר, פשוט קוראים למתודה שלו: `new OrderService(emailSender())`. מיד נראה שהקריאה הזו מסתירה קסם קטן.

## 6.4 AnnotationConfigApplicationContext

צריך להגיד ל-Spring באיזו מחלקת הגדרות להשתמש, ובשביל זה יש מימוש אחר של `ApplicationContext`: **`AnnotationConfigApplicationContext`**. הוא מקבל את המחלקה (או כמה מחלקות) שממנה צריך לקרוא את ההגדרות:

```java
ApplicationContext ctx = new AnnotationConfigApplicationContext(StoreConfig.class);
```

ומהנקודה הזו, **הקוד לא משתנה בכלל**. זה אותו ממשק `ApplicationContext`, עם אותו `getBean`. כל מי שמשתמש ב-Beans לא יודע ולא צריך לדעת אם הם הוגדרו ב-XML או ב-Java.

> [!שימו לב] שימו לב: שמות בשקפים
> בשקף כתוב `AnnotaionConfigApplicationContext`, עם שגיאת כתיב (חסרה ה-t השנייה). השם הנכון של המחלקה הוא `AnnotationConfigApplicationContext`, ומי שמעתיק מהשקף יקבל שגיאת קומפילציה. באותו אופן, לאורך כל המצגת כתוב `@Autowire`, ‏`@lazy` ו-`@scope`, והשמות הנכונים הם **`@Autowired`**, ‏**`@Lazy`** ו-**`@Scope`**, עם אות גדולה, כמו כל מחלקה ב-Java.

___

#### דוגמה 2.11 — מ-XML ל-@Configuration

ממירים את ההגדרות של דוגמה 2.5 למחלקת `@Configuration` עם שתי מתודות `@Bean`, ומריצים עם `AnnotationConfigApplicationContext`. רשימת ה-Beans שבקונטיינר מגלה שגם מחלקת ההגדרות היא Bean, שהיא בכלל תת-מחלקה ש-Spring יצר, ושיש כמה Bean Post Processors שנרשמו לבד.

## 6.5 עוד יכולות של @Configuration

כל מה שאפשר להצהיר עליו ולהשתמש בו ב-XML, אפשר לעשות גם בהגדרות מבוססות אנוטציות. הנה המיפוי:

| ב-XML | ב-`@Configuration` |
|---|---|
| `lazy-init="true"` | ‏`@Lazy` על מתודת ה-`@Bean` |
| `scope="prototype"` | ‏`@Scope("prototype")` על מתודת ה-`@Bean` |
| `id="mailer"` | ‏`@Bean(name = "mailer")` או בקיצור `@Bean("mailer")` |
| `init-method="open"` | ‏`@Bean(initMethod = "open")` |
| `destroy-method="close"` | ‏`@Bean(destroyMethod = "close")` |
| `<import resource="..."/>` | ‏`@Import(OtherConfig.class)` על המחלקה |
| `autowire` / `ref` | ‏`@Autowired` על שדה, או פרמטרים של מתודת ה-`@Bean` |
| `<bean class="...PostProcessor"/>` | מתודת `@Bean` רגילה שמחזירה את ה-post processor |

למשל, מאגר חיבורים עם מתודות אתחול והשמדה, ועגלת קניות מסוג prototype:

```java
@Bean(initMethod = "open", destroyMethod = "close")
public ConnectionPool connectionPool() {
    return new ConnectionPool();
}

@Bean
@Scope("prototype")
public ShoppingCart cart() {
    return new ShoppingCart();
}
```

ושלוש הערות על השורות האחרונות בטבלה. **ייבוא**: ‏`@Import(CartConfig.class)` מצרף את ה-Beans של מחלקת הגדרות אחרת, כך שאפשר לפצל הגדרות גדולות לכמה מחלקות לפי נושאים. **חיבור בין Beans**: מתודת `@Bean` יכולה לקבל **פרמטרים**, ו-Spring מזריק אותם בדיוק כמו ארגומנטים של constructor: ‏`public OrderService orderService(MessageSender sender)`. ו-**Post Processors**: Bean Post Processor נרשם כמו כל `@Bean` רגיל. וגם Bean Factory Post Processor נרשם כ-`@Bean`, אבל ההמלצה היא להגדיר את המתודה שלו כ-**`static`**.

למה `static`? המצגת שואלת, והתשובה בהערות הדובר: Bean Factory Post Processors צריכים להיות מוגדרים וקיימים **עוד לפני ש-Spring מתחיל את העבודה שלו**, כי הם רצים על ההגדרות לפני שנוצר Bean כלשהו. אם המתודה לא סטטית, כדי לקרוא לה Spring חייב קודם ליצור מופע של מחלקת ההגדרות, מוקדם מדי. בשלב הזה ה-`AutowiredAnnotationBeanPostProcessor` עוד לא קיים, ולכן כל ה-`@Autowired` שבתוך מחלקת ההגדרות הזו פשוט לא יוזרקו. מתודה סטטית אפשר להפעיל בלי ליצור מופע של המחלקה, וכך הבעיה נעלמת. בדוגמה 2.13 נראה את התקלה הזו קורית בפועל.

___

#### דוגמה 2.12 — שמות, Scope ו-@Import

נותנים ל-Bean שם משלו, מגדירים עגלה מסוג prototype במחלקת הגדרות נפרדת ומייבאים אותה, ומגלים שמתודה בלי `@Bean` היא לא Bean. וגם רואים את הקסם הקטן: מתודת `@Bean` שנקראת שלוש פעמים יוצרת אובייקט אחד בלבד.

___

#### דוגמה 2.13 — הזרקה ל-@Bean ו-Bean Factory Post Processor סטטי

שני שולחים מאותו טיפוס, ושירות שמקבל אחד מהם כפרמטר של מתודת `@Bean`, עם `@Qualifier` שמכריע ביניהם. ואז מוסיפים Bean Factory Post Processor שאינו סטטי, ורואים שדה `@Autowired` במחלקת ההגדרות נשאר `null`, עד שמוסיפים `static`.

## 6.6 XML מול Java

אז מה עדיף? לכל אחת מהדרכים יש יתרונות משלה.

| | XML | Java (`@Configuration`) |
|---|---|---|
| איפה ההגדרות | **מחוץ לקוד**: שינוי לא דורש קומפילציה מחדש | **בתוך הקוד**: כל שינוי דורש לקמפל מחדש |
| מה אפשר לכתוב | **אקספרסיבי**: תחביר ייעודי לכל יכולת של Spring | **כל לוגיקה** שצריך: תנאים, לולאות, חישובים |
| ניפוי באגים | קשה, ושגיאות מתגלות רק בזמן ריצה | **אפשר לדבג** את יצירת ה-Beans, והקומפיילר תופס טעויות |

היתרון הגדול של XML הוא שהוא **חיצוני לקוד**: אפשר לשנות חיבור בין Beans בשרת, בלי לקמפל ובלי לבנות מחדש. היתרון הגדול של Java הוא שזה **קוד**: אפשר לשים breakpoint בתוך מתודת `@Bean` ולראות בדיוק איך ה-Bean נבנה, אפשר להשתמש בכל לוגיקה שצריך, והקומפיילר וה-IDE עוזרים בכל צעד. בפועל, בפרויקטים חדשים כמעט כולם בוחרים ב-Java, ואת הגמישות של "לשנות בלי לקמפל" מקבלים מקבצי properties, שנלמד בפרק 8.

> [!לסיכום] לסיכום
> **אנוטציה** היא סימון על קוד, שפריימוורקים קוראים ב-reflection ופועלים לפיו. מחלקה עם **`@Configuration`** היא המקבילה של קובץ XML (והיא עצמה Bean), וכל מתודה ציבורית עם **`@Bean`** מגדירה Bean: הטיפוס הוא ערך ההחזרה, וה-id הוא שם המתודה. יוצרים את הקונטיינר עם **`AnnotationConfigApplicationContext`**, ומשם הכול זהה. כל יכולת של XML קיימת גם כאן: ‏`@Lazy`, ‏`@Scope`, ‏`@Bean(name, initMethod, destroyMethod)`, ‏`@Import`, ‏`@Autowired`, ופרמטרים של מתודות `@Bean`. Bean Factory Post Processor מגדירים במתודה **`static`**. XML חיצוני לקוד, Java ניתן לדיבוג ומאפשר כל לוגיקה.
