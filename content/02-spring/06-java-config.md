---
title: "הגדרות ב-Java עם @Configuration"
group: "Spring"
description: "אנוטציות, @Configuration ו-@Bean, AnnotationConfigApplicationContext, @Import, @Scope, ו-XML מול Java."
exercises:
  - n: "2.11"
    id: ex-2-11
  - n: "2.12"
    id: ex-2-12
  - n: "2.13"
    id: ex-2-13
---

## 6.1 למה לא XML

אחרי שלושה פרקים של XML, אפשר להודות: מפתחים לא אוהבים XML. הוא **ארוך מדי** (verbose), עם הרבה תגיות שחוזרות על עצמן, והוא **רחוק מהקוד**: ההגדרות יושבות בקובץ אחד, המחלקות בקובץ אחר, וכל שינוי של שם מחלקה או של setter דורש לזכור לעדכן גם את ה-XML. והקומפיילר לא יעזור לכם לזכור.

לכן Spring מציע דרך נוספת, מבוססת קוד, להגדיר את ה-Beans, בעזרת **אנוטציות** של Java. במפת הדרכים [[02-spring/02-spring-core#2.4 שלוש דרכים להגדיר את Spring|מסעיף 2.4]], אנחנו עוברים עכשיו מ-XML לקוד Java עם `@Configuration`.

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

<h4 class="hd-exercise" id="ex-2-11">דוגמה 2.11 — מ-XML ל-@Configuration</h4>

ניקח את `EmailSender` ואת `OrderService` [[02-spring/03-xml-beans#ex-2-5|מדוגמה 2.5]], בלי לשנות בהם כלום, ונגדיר אותם הפעם בקוד Java. זה היה ה-XML:

```xml
<bean id="emailSender" class="mta.patmal.spring.xml.EmailSender">
    <constructor-arg name="host" value="smtp.mystore.com"/>
    <constructor-arg name="port" value="587"/>
    <property name="from" value="orders@mystore.com"/>
</bean>

<bean id="orderService" class="mta.patmal.spring.xml.OrderService">
    <constructor-arg ref="emailSender"/>
    <property name="shippingFee" value="25"/>
</bean>
```

וזו מחלקת ההגדרות שמחליפה אותו:

```java
@Configuration
public class StoreConfig {

    @Bean
    public MessageSender emailSender() {
        EmailSender sender = new EmailSender("smtp.mystore.com", 587);
        sender.setFrom("orders@mystore.com");
        return sender;
    }

    @Bean
    public OrderService orderService() {
        OrderService service = new OrderService(emailSender());
        service.setShippingFee(25);
        return service;
    }
}
```

אחד לאחד: `constructor-arg` הפך לארגומנטים של `new`, ‏`property` הפך לקריאה ל-setter, ו-`ref="emailSender"` הפך לקריאה למתודה `emailSender()`. ה-`main` יוצר `AnnotationConfigApplicationContext`, משתמש בשירות כרגיל, ובנוסף מדפיס את כל ה-Beans שבקונטיינר ואת המחלקה של כל אחד:

```java
ApplicationContext ctx = new AnnotationConfigApplicationContext(StoreConfig.class);

ctx.getBean("orderService", OrderService.class).placeOrder("dana@mail.com", "Keyboard", 250);

System.out.println("--- all the beans in the context ---");
for (String name : ctx.getBeanDefinitionNames()) {
    System.out.println(name + " : " + ctx.getBean(name).getClass().getSimpleName());
}
```

```text
Order placed: Keyboard for dana@mail.com, total 275
  [email smtp.mystore.com:587, from orders@mystore.com] to dana@mail.com: Your Keyboard is on its way. Total: 275 NIS
--- all the beans in the context ---
org.springframework.context.annotation.internalConfigurationAnnotationProcessor : ConfigurationClassPostProcessor
org.springframework.context.annotation.internalAutowiredAnnotationProcessor : AutowiredAnnotationBeanPostProcessor
org.springframework.context.annotation.internalCommonAnnotationProcessor : CommonAnnotationBeanPostProcessor
org.springframework.context.event.internalEventListenerProcessor : EventListenerMethodProcessor
org.springframework.context.event.internalEventListenerFactory : DefaultEventListenerFactory
storeConfig : StoreConfig$$SpringCGLIB$$0
emailSender : EmailSender
orderService : OrderService
```

ההזמנה יצאה בדיוק כמו [[02-spring/03-xml-beans#ex-2-5|בדוגמה 2.5]]. אבל רשימת ה-Beans מלמדת שלושה דברים.

הראשון: יש בקונטיינר חמישה Beans שלא הגדרנו, כולם של Spring עצמו. אחד מהם הוא ה-`CommonAnnotationBeanPostProcessor` [[02-spring/05-lifecycle#5.5 להפעיל את @PostConstruct ו-@PreDestroy|מסעיף 5.5]]. כשעובדים עם `AnnotationConfigApplicationContext` הוא נרשם לבד, ולכן `@PostConstruct` עובד בלי שום הגדרה. לידו יושב `AutowiredAnnotationBeanPostProcessor`, שיטפל ב-`@Autowired`, ו-`ConfigurationClassPostProcessor`, שהוא Bean Factory Post Processor: הוא זה שקורא את מחלקות ה-`@Configuration` והופך כל מתודת `@Bean` להגדרה של Bean. ראו כמה מהיכולות של Spring הן בעצם post processors.

השני: `storeConfig` הוא Bean בעצמו, כמו שאמרנו [[#6.3 @Configuration ו-@Bean|בסעיף 6.3]]. ה-id שלו הוא שם המחלקה באות קטנה.

והשלישי, המוזר: המחלקה שלו היא לא `StoreConfig`, אלא `StoreConfig$$SpringCGLIB$$0`. ‏Spring יצר בזמן ריצה **תת-מחלקה** של מחלקת ההגדרות שלנו, ובה הוא דורס את מתודות ה-`@Bean`. למה הוא צריך את זה? נראה [[#ex-2-12|בדוגמה 2.12]].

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

למה `static`? המצגת שואלת, והתשובה בהערות הדובר: Bean Factory Post Processors צריכים להיות מוגדרים וקיימים **עוד לפני ש-Spring מתחיל את העבודה שלו**, כי הם רצים על ההגדרות לפני שנוצר Bean כלשהו. אם המתודה לא סטטית, כדי לקרוא לה Spring חייב קודם ליצור מופע של מחלקת ההגדרות, מוקדם מדי. בשלב הזה ה-`AutowiredAnnotationBeanPostProcessor` עוד לא קיים, ולכן כל ה-`@Autowired` שבתוך מחלקת ההגדרות הזו פשוט לא יוזרקו. מתודה סטטית אפשר להפעיל בלי ליצור מופע של המחלקה, וכך הבעיה נעלמת. [[#ex-2-13|בדוגמה 2.13]] נראה את התקלה הזו קורית בפועל.

___

<h4 class="hd-exercise" id="ex-2-12">דוגמה 2.12 — שמות, Scope ו-@Import</h4>

חוזרים לשירותים של [[02-spring/01-why-spring#ex-2-2|דוגמה 2.2]]: `OrderService` ו-`InvoiceService`, ששניהם מקבלים `MessageSender`, ו-`EmailSender` שמדפיס `connected` כשהוא נוצר. מחלקת ההגדרות משתמשת כמעט בכל מה שבטבלה של [[#6.5 עוד יכולות של @Configuration|סעיף 6.5]]:

```java
@Configuration
@Import(CartConfig.class)
public class StoreConfig {

    @Bean("mailer")
    public MessageSender emailSender() {
        return new EmailSender("smtp.mystore.com");
    }

    @Bean
    public OrderService orderService() {
        return new OrderService(emailSender());
    }

    @Bean
    public InvoiceService invoiceService() {
        return new InvoiceService(emailSender());
    }

    // no @Bean: just a regular method, Spring does not know about it
    public MessageSender backupSender() {
        return new EmailSender("smtp.backup.com");
    }
}
```

ה-Bean של השולח נקרא עכשיו `mailer`, ולא בשם של המתודה. ‏`@Import` מצרף מחלקת הגדרות שנייה, שמגדירה את עגלת הקניות [[02-spring/04-scope-and-autowire#ex-2-7|מדוגמה 2.7]] כ-prototype:

```java
@Configuration
public class CartConfig {

    @Bean
    @Scope("prototype")
    public ShoppingCart cart() {
        return new ShoppingCart();
    }
}
```

ה-`main` יוצר את הקונטיינר רק מ-`StoreConfig` (את `CartConfig` הוא מקבל דרך ה-`@Import`), שולף את השולח בשם החדש, מבקש שתי עגלות, ובסוף מנסה לשלוף את `backupSender`:

```java
ApplicationContext ctx = new AnnotationConfigApplicationContext(StoreConfig.class);
System.out.println("--- context is ready ---");

MessageSender mailer = ctx.getBean("mailer", MessageSender.class);
mailer.send("dana@mail.com", "Hello");

ShoppingCart first = ctx.getBean("cart", ShoppingCart.class);
ShoppingCart second = ctx.getBean("cart", ShoppingCart.class);
System.out.println("Same cart? " + (first == second));

ctx.getBean("backupSender");
```

```text
EmailSender: connected to smtp.mystore.com
--- context is ready ---
  [email via smtp.mystore.com] to dana@mail.com: Hello
ShoppingCart #1 created
ShoppingCart #2 created
Same cart? false
Exception in thread "main" org.springframework.beans.factory.NoSuchBeanDefinitionException: No bean named 'backupSender' available
```

השם `mailer` עובד, העגלות מה-`CartConfig` המיובא הן prototype (שתיים, שונות, ונוצרות רק כשמבקשים), ו-`backupSender` הוא סתם מתודה. בלי `@Bean`, ‏Spring לא יודע עליה בכלל. זה בדיוק מה שהערות הדובר שואלות: "האם זה Bean?". לא.

אבל תסתכלו שוב על השורה הראשונה בפלט, כי היא הדבר הכי מעניין כאן. המתודה `emailSender()` נקראה **שלוש** פעמים: פעם אחת על ידי Spring, כדי ליצור את ה-Bean ‏`mailer`, ופעם בכל אחת מהמתודות `orderService()` ו-`invoiceService()`. כל קריאה כזו עושה `new EmailSender(...)`. ובכל זאת, `connected` הודפס **פעם אחת**. איך?

כאן נכנסת התת-מחלקה [[#ex-2-11|מדוגמה 2.11]], ‏`StoreConfig$$SpringCGLIB$$0`. ‏Spring דורס בה כל מתודת `@Bean`, כך שקריאה למתודה בודקת קודם אם ה-Bean כבר קיים בקונטיינר. אם הוא singleton וכבר נוצר, היא מחזירה את הקיים, ולא מגיעה בכלל ל-`new` שכתבנו. ככה שני השירותים מקבלים את אותו שולח, בדיוק כמו `ref` ב-XML. ובמתודה של prototype, כמו `cart()`, כל קריאה באמת יוצרת עגלה חדשה.

כדי לראות שזה באמת הקסם של התת-מחלקה, נכבה אותו. ל-`@Configuration` יש מאפיין בשם `proxyBeanMethods`, שכברירת מחדל הוא `true`:

```java
@Configuration(proxyBeanMethods = false)
@Import(CartConfig.class)
public class StoreConfig {
```

```text
EmailSender: connected to smtp.mystore.com
EmailSender: connected to smtp.mystore.com
EmailSender: connected to smtp.mystore.com
--- context is ready ---
```

שלושה חיבורים: עכשיו `emailSender()` היא מתודת Java רגילה, וכל קריאה אליה יוצרת שולח חדש. ‏`orderService` ו-`invoiceService` מקבלים כל אחד שולח פרטי, שאינו ה-Bean ‏`mailer`. יש מקרים שבהם רוצים את זה (זה חוסך את יצירת התת-מחלקה), אבל אז לא קוראים למתודות `@Bean` אחת מתוך השנייה. במקום זה מקבלים את התלויות כפרמטרים, כמו [[#ex-2-13|בדוגמה 2.13]].

___

<h4 class="hd-exercise" id="ex-2-13">דוגמה 2.13 — הזרקה ל-@Bean ו-Bean Factory Post Processor סטטי</h4>

הפעם יש בקונטיינר **שני** שולחים מאותו ממשק, מייל ו-SMS, ושני שירותים שכל אחד צריך שולח אחר. ‏`OrderService` מקבל את השולח שלו כ**פרמטר** של מתודת ה-`@Bean`, ו-`InvoiceService` משתמש בשדה `@Autowired` של מחלקת ההגדרות עצמה. ויש גם Bean Factory Post Processor קטן, `BeanCounter`, שרק מדפיס כמה הגדרות יש:

```java
@Configuration
public class StoreConfig {

    // field injection into the configuration class itself
    @Autowired
    @Qualifier("emailSender")
    private MessageSender mainSender;

    @Bean
    public MessageSender emailSender() {
        return new EmailSender("smtp.mystore.com");
    }

    @Bean
    public MessageSender smsSender() {
        return new SmsSender();
    }

    // a parameter of a @Bean method is injected by Spring, like a constructor argument
    @Bean
    public OrderService orderService(@Qualifier("smsSender") MessageSender sender) {
        return new OrderService(sender);
    }

    @Bean
    public InvoiceService invoiceService() {
        System.out.println("invoiceService(): mainSender is " + mainSender);
        return new InvoiceService(mainSender);
    }

    @Bean
    public BeanCounter beanCounter() {
        return new BeanCounter();
    }
}
```

נתחיל מה-`@Qualifier`. מה היה קורה בלעדיו, אילו `orderService` היה מקבל סתם `MessageSender sender`? ‏Spring מחפש Bean לפי הטיפוס, ומוצא שניים:

```text
Exception in thread "main" org.springframework.beans.factory.UnsatisfiedDependencyException: Error creating bean with name 'orderService' defined in mta.patmal.spring.configfeatures2.StoreConfig: Unsatisfied dependency expressed through method 'orderService' parameter 0: No qualifying bean of type 'mta.patmal.spring.di.MessageSender' available: expected single matching bean but found 2: emailSender,smsSender
```

אותה עמימות [[02-spring/03-xml-beans#ex-2-4|מדוגמה 2.4]], ו-`@Qualifier("smsSender")` על הפרמטר פותר אותה: מבין שני המועמדים, קח את זה ששמו `smsSender`. אותו דבר על השדה `mainSender`, שמבקש את `emailSender`.

עכשיו נריץ את המחלקה בדיוק כמו שהיא כתובה למעלה:

```java
ApplicationContext ctx = new AnnotationConfigApplicationContext(StoreConfig.class);
System.out.println("--- context is ready ---");

ctx.getBean(OrderService.class).placeOrder("054-1234567", "Keyboard");
ctx.getBean(InvoiceService.class).sendInvoice("dana@mail.com", 250);
```

```text
BeanCounter: 11 bean definitions
EmailSender: connected to smtp.mystore.com
SmsSender: ready
invoiceService(): mainSender is null
--- context is ready ---
Order placed: Keyboard for 054-1234567
  [sms] to 054-1234567: Thanks for ordering Keyboard!
Invoice issued: 250 NIS for dana@mail.com
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "mta.patmal.spring.di.MessageSender.send(String, String)" because "this.sender" is null
```

ההזמנה יצאה ב-SMS, כמו שביקשנו. אבל `mainSender` הוא `null`, למרות שיש עליו `@Autowired` ויש Bean בשם `emailSender`, והחשבונית קרסה. וזה ה-`BeanCounter` אשם, למרות שהוא בכלל לא נוגע בשדה הזה.

מה קרה? `BeanCounter` הוא Bean Factory Post Processor, ולכן Spring צריך אותו **לפני** כל השאר, עוד לפני שה-Bean Post Processors נרשמו. כדי לקרוא למתודה `beanCounter()`, שאינה סטטית, הוא חייב קודם מופע של `StoreConfig`, אז הוא יוצר אותו מוקדם מדי. ה-`AutowiredAnnotationBeanPostProcessor`, זה שממלא שדות `@Autowired`, עוד לא קיים ברגע הזה, ולכן `StoreConfig` נשאר עם `mainSender` ריק לתמיד. ‏Spring אפילו מזהיר על זה, אבל ברמת `INFO`, שבדוגמאות שלנו מוסתרת. כשמעלים את הלוג של `org.springframework` לרמה הזו, רואים:

```text
INFO  ConfigurationClassEnhancer - @Bean method StoreConfig.beanCounter is non-static and returns an object assignable to Spring's BeanFactoryPostProcessor interface. This will result in a failure to process annotations such as @Autowired, @Resource, and @PostConstruct within the method's declaring @Configuration class. Add the 'static' modifier to this method to avoid these container lifecycle issues; see @Bean javadoc for complete details.
```

ההודעה אומרת בדיוק מה הבעיה ומה הפתרון. מוסיפים `static`:

```java
@Bean
public static BeanCounter beanCounter() {
    return new BeanCounter();
}
```

```text
BeanCounter: 11 bean definitions
EmailSender: connected to smtp.mystore.com
SmsSender: ready
invoiceService(): mainSender is mta.patmal.spring.di.EmailSender@4b213651
--- context is ready ---
Order placed: Keyboard for 054-1234567
  [sms] to 054-1234567: Thanks for ordering Keyboard!
Invoice issued: 250 NIS for dana@mail.com
  [email via smtp.mystore.com] to dana@mail.com: Your invoice: 250 NIS
```

עכשיו Spring יכול לקרוא ל-`beanCounter()` בלי ליצור את `StoreConfig`, ומחלקת ההגדרות נוצרת בזמן הרגיל, כשכל ה-post processors כבר במקום. ושימו לב גם להבדל בין שתי דרכי ההזרקה: הפרמטר של `orderService(...)` עבד גם בגרסה השבורה, כי Spring פותר פרמטרים של מתודת `@Bean` ברגע שהוא קורא לה, ולא תלוי בשדות של המחלקה. זו עוד סיבה להעדיף פרמטרים על פני שדות `@Autowired` במחלקות הגדרות.

## 6.6 XML מול Java

אז מה עדיף? לכל אחת מהדרכים יש יתרונות משלה.

| | XML | Java (`@Configuration`) |
|---|---|---|
| איפה ההגדרות | **מחוץ לקוד**: שינוי לא דורש קומפילציה מחדש | **בתוך הקוד**: כל שינוי דורש לקמפל מחדש |
| מה אפשר לכתוב | **אקספרסיבי**: תחביר ייעודי לכל יכולת של Spring | **כל לוגיקה** שצריך: תנאים, לולאות, חישובים |
| ניפוי באגים | קשה, ושגיאות מתגלות רק בזמן ריצה | **אפשר לדבג** את יצירת ה-Beans, והקומפיילר תופס טעויות |

היתרון הגדול של XML הוא שהוא **חיצוני לקוד**: אפשר לשנות חיבור בין Beans בשרת, בלי לקמפל ובלי לבנות מחדש. היתרון הגדול של Java הוא שזה **קוד**: אפשר לשים breakpoint בתוך מתודת `@Bean` ולראות בדיוק איך ה-Bean נבנה, אפשר להשתמש בכל לוגיקה שצריך, והקומפיילר וה-IDE עוזרים בכל צעד. בפועל, בפרויקטים חדשים כמעט כולם בוחרים ב-Java, ואת הגמישות של "לשנות בלי לקמפל" מקבלים מקבצי properties, שנלמד [[02-spring/08-properties|בפרק 20]].

> [!לסיכום] לסיכום
> **אנוטציה** היא סימון על קוד, שפריימוורקים קוראים ב-reflection ופועלים לפיו. מחלקה עם **`@Configuration`** היא המקבילה של קובץ XML (והיא עצמה Bean), וכל מתודה ציבורית עם **`@Bean`** מגדירה Bean: הטיפוס הוא ערך ההחזרה, וה-id הוא שם המתודה. יוצרים את הקונטיינר עם **`AnnotationConfigApplicationContext`**, ומשם הכול זהה. כל יכולת של XML קיימת גם כאן: ‏`@Lazy`, ‏`@Scope`, ‏`@Bean(name, initMethod, destroyMethod)`, ‏`@Import`, ‏`@Autowired`, ופרמטרים של מתודות `@Bean`. Bean Factory Post Processor מגדירים במתודה **`static`**. XML חיצוני לקוד, Java ניתן לדיבוג ומאפשר כל לוגיקה.
