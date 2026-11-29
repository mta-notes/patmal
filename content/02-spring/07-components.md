---
title: "Beans עצמאיים עם @Component"
group: "Spring"
description: "@Component ו-@ComponentScan, @Autowired על שדות, setters, constructors ואוספים, stereotypes ו-@Resource."
exercises:
  - n: "2.14"
    id: ex-2-14
  - n: "2.15"
    id: ex-2-15
  - n: "2.16"
    id: ex-2-16
  - n: "2.17"
    id: ex-2-17
---

## 7.1 למה עוד דרך

`@Configuration` פתר את הבעיות של XML, אבל יש לו כמה "מחירים" משלו. קודם כול, **צריך לעשות `new` לכל אובייקט בעצמנו**: כל Bean הוא מתודה שבונה אותו ידנית ומחברת לו את התלויות. ושנית, **כל האובייקטים מרוכזים במקום אחד**: מחלקת ההגדרות יודעת על כל מחלקה במערכת, וכל מחלקה חדשה דורשת לפתוח אותה ולהוסיף מתודה.

לכן Spring מציע דרך שלישית, גם היא מבוססת קוד: **לסמן את המחלקות עצמן** כ-Beans, ולוותר (או לפחות לצמצם מאוד) על המקום המרכזי שבו מצהירים על Beans. במפה [[02-spring/02-spring-core#2.4 שלוש דרכים להגדיר את Spring|מסעיף 2.4]], זה השלב האחרון: Java עם `@Component`.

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

<h4 class="hd-exercise" id="ex-2-14">דוגמה 2.14 — @Component ו-@ComponentScan</h4>

הפעם אין XML ואין מתודות `@Bean`. המחלקות עצמן מסומנות. שולח המיילים:

```java
@Component
public class EmailSender implements MessageSender {
    @Override
    public void send(String to, String text) {
        System.out.println("  [email] to " + to + ": " + text);
    }
}
```

ושירות ההזמנות, שמקבל `MessageSender` ב-constructor עם `@Autowired`:

```java
@Component
public class OrderService {
    private final MessageSender sender;

    @Autowired
    public OrderService(MessageSender sender) {
        this.sender = sender;
    }

    public void placeOrder(String customer, String product) {
        System.out.println("Order placed: " + product + " for " + customer);
        sender.send(customer, "Thanks for ordering " + product + "!");
    }
}
```

ומחלקת ההגדרות ריקה לגמרי. כל מה שיש בה הוא ההוראה איפה לחפש:

```java
@Configuration
@ComponentScan("mta.patmal.spring.component")
public class StoreConfig {
    // no @Bean methods at all
}
```

ה-`main` מדפיס את כל ה-Beans שהם לא של Spring עצמו, ומבצע הזמנה:

```java
ApplicationContext ctx = new AnnotationConfigApplicationContext(StoreConfig.class);

for (String name : ctx.getBeanDefinitionNames()) {
    if (!name.startsWith("org.springframework")) {
        System.out.println("bean: " + name);
    }
}
ctx.getBean("orderService", OrderService.class).placeOrder("dana@mail.com", "Keyboard");
```

```text
bean: storeConfig
bean: emailSender
bean: orderService
Order placed: Keyboard for dana@mail.com
  [email] to dana@mail.com: Thanks for ordering Keyboard!
```

Spring סרק את ה-package, מצא שתי מחלקות עם `@Component` ויצר מהן Beans, עם שמות שנגזרו משמות המחלקות: `emailSender` ו-`orderService`. כש-`OrderService` ביקש `MessageSender`, היה בדיוק Bean אחד שמממש אותו, אז Spring חיבר ביניהם. אף אחד לא כתב `new`, ואף אחד לא כתב איפה להזריק מה.

הערות הדובר מציעות לראות מה קורה כשמוחקים את ה-`@ComponentScan`:

```java
@Configuration
// @ComponentScan("mta.patmal.spring.component")
public class StoreConfig {
}
```

```text
bean: storeConfig
Exception in thread "main" org.springframework.beans.factory.NoSuchBeanDefinitionException: No bean named 'orderService' available
```

עכשיו יש בקונטיינר רק את `storeConfig`. ה-`@Component` על המחלקות הוא רק סימון, ובלי סריקה אף אחד לא מסתכל עליו. ‏Spring לא מחפש מחלקות לבד, צריך להגיד לו איפה.

## 7.4 @Scope, @PostConstruct ו-@PreDestroy על מחלקה

כל מה שהגדרנו על Bean ב-XML או ב-`@Bean`, אפשר להגדיר גם ישירות על המחלקה. **`@Scope`** יחד עם `@Component` קובע את ה-scope של ה-Bean:

```java
@Component
@Scope("prototype")
public class ShoppingCart {
    ...
}
```

ומתודות האתחול וההשמדה? כאן אין XML ואין `@Bean` שאפשר לכתוב בו `initMethod`, ולכן משתמשים ב-**`@PostConstruct`** וב-**`@PreDestroy`** ישירות על המתודות. ושימו לב לבונוס: עם `AnnotationConfigApplicationContext` לא צריך להוסיף שום `<context:annotation-config/>`. ה-`CommonAnnotationBeanPostProcessor` נרשם אוטומטית (ראינו אותו ברשימת ה-Beans [[02-spring/06-java-config#ex-2-11|בדוגמה 2.11]]).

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

על **שדה**, ההתאמה היא לפי הטיפוס של השדה. על **setter**, לפי הטיפוס של הארגומנט. ועל **constructor**, כל הארגומנטים מותאמים לפי הטיפוסים שלהם. `@Autowired` על constructor גם מסמן ל-Spring **שזה ה-constructor שבו צריך להשתמש** כדי ליצור את ה-Bean, ולכן אפשר לשים אותו על constructor אחד בלבד. ויש קיצור חשוב: אם למחלקה יש **constructor אחד בלבד**, Spring משתמש בו אוטומטית, וה-`@Autowired` עליו לא חובה (נראה את זה [[#ex-2-17|בדוגמה 2.17]]).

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

<h4 class="hd-exercise" id="ex-2-15">דוגמה 2.15 — @Scope ו-@Autowired בזמן הבנייה</h4>

העגלה חוזרת, הפעם כ-`@Component` עם `@Scope`, ב-package משלה, `checkout.cart`:

```java
@Component
@Scope("prototype")
public class ShoppingCart {
    // same body as in example 2.7: a running number, a list of items, toString
}
```

שירות הקופה, ב-package ‏`checkout.service`, מקבל עגלה בהזרקה לשדה, ומדפיס את השדה פעמיים: ב-constructor וב-`@PostConstruct`. וב-`@PostConstruct` הוא גם מוודא שההזרקה באמת קרתה:

```java
@Component
public class CheckoutService {

    @Autowired
    private ShoppingCart cart;

    public CheckoutService() {
        System.out.println("CheckoutService constructor: cart = " + cart);
    }

    @PostConstruct
    public void verify() {
        System.out.println("CheckoutService @PostConstruct: cart = " + cart);
        if (cart == null) {
            throw new IllegalStateException("CheckoutService has no cart");
        }
    }
}
```

מחלקת ההגדרות סורקת את ה-package שמעל שניהם, `checkout`:

```java
@Configuration
@ComponentScan("mta.patmal.spring.checkout")
public class StoreConfig {
}
```

וה-`main` מבקש שתי עגלות:

```java
ApplicationContext ctx = new AnnotationConfigApplicationContext(StoreConfig.class);
System.out.println("--- context is ready ---");

ShoppingCart danaCart = ctx.getBean(ShoppingCart.class);
ShoppingCart yossiCart = ctx.getBean(ShoppingCart.class);
System.out.println("Same cart? " + (danaCart == yossiCart));
```

```text
CheckoutService constructor: cart = null
ShoppingCart #1 created
CheckoutService @PostConstruct: cart = cart #1 []
--- context is ready ---
ShoppingCart #2 created
ShoppingCart #3 created
Same cart? false
```

השורה הראשונה היא העיקר. בתוך ה-constructor, `cart` הוא `null`. וזה לא באג, זה הסדר שבו הדברים חייבים לקרות: Spring יכול למלא שדה רק של אובייקט שכבר קיים, אז קודם הוא קורא ל-constructor, ורק אחר כך יוצר עגלה (`#1`) ומכניס אותה לשדה. כשמגיעים ל-`@PostConstruct`, העגלה כבר שם. לכן כל מה שתלוי בשדות `@Autowired` שייך ל-`@PostConstruct`, ולא ל-constructor. ו-`@Scope("prototype")` עובד בדיוק כמו `scope="prototype"` ב-XML: כל `getBean` יוצר עגלה חדשה.

עכשיו נצמצם את הסריקה רק ל-package של השירות, כאילו מישהו העביר את `ShoppingCart` ל-package אחר ושכח לעדכן את הסריקה:

```java
@ComponentScan("mta.patmal.spring.checkout.service")
```

```text
Exception in thread "main" org.springframework.beans.factory.UnsatisfiedDependencyException: Error creating bean with name 'checkoutService': Unsatisfied dependency expressed through field 'cart': No qualifying bean of type 'mta.patmal.spring.checkout.cart.ShoppingCart' available: expected at least 1 bean which qualifies as autowire candidate. Dependency annotations: {@org.springframework.beans.factory.annotation.Autowired(required=true)}
```

ל-`ShoppingCart` יש `@Component`, אבל Spring לא סרק את ה-package שלה, ולכן מבחינתו היא לא קיימת. ובגלל ש-`@Autowired` הוא חובה כברירת מחדל (`required=true`, כמו שכתוב בסוף ההודעה), Spring נכשל מיד בעלייה. זה שינוי גדול לטובה לעומת `byType` ב-XML, [[02-spring/04-scope-and-autowire#ex-2-8|שבדוגמה 2.8]] פשוט שתק.

ומה אם נסמן את התלות כאופציונלית, עם אותה סריקה מצומצמת?

```java
@Autowired(required = false)
private ShoppingCart cart;
```

```text
CheckoutService constructor: cart = null
CheckoutService @PostConstruct: cart = null
Exception in thread "main" org.springframework.beans.factory.BeanCreationException: Error creating bean with name 'checkoutService': Invocation of init method failed
```

הפעם ההזרקה לא נכשלה. ‏Spring פשוט דילג על השדה, כי אמרנו לו שהוא לא חובה. מה שתפס את הבעיה הוא הבדיקה שכתבנו ב-`@PostConstruct`, וזו בדיוק ההמלצה [[#7.5 @Autowired|מסעיף 7.5]]: לא לסמוך בעיניים עצומות על autowiring, ולוודא ב-`@PostConstruct` שקיבלנו את מה שאנחנו צריכים.

___

<h4 class="hd-exercise" id="ex-2-16">דוגמה 2.16 — @Autowired על אוסף</h4>

שני שולחים, כל אחד `@Component` שמממש את `MessageSender`:

```java
@Component
public class EmailSender implements MessageSender {
    @Override
    public void send(String to, String text) {
        System.out.println("  [email] to " + to + ": " + text);
    }
}
```

`SmsSender` זהה, רק עם `[sms]`. וה-`Notifier` לא מכיר אף אחד מהם בשם. הוא מבקש את **כולם**, פעם כרשימה ופעם כמפה לפי שם:

```java
@Component
public class Notifier {

    @Autowired
    private List<MessageSender> allChannels;          // every MessageSender bean

    @Autowired
    private Map<String, MessageSender> channelsByName; // bean name -> bean

    public void broadcast(String to, String text) {
        System.out.println("Broadcasting through " + allChannels.size() + " channels:");
        allChannels.forEach(channel -> channel.send(to, text));
    }

    public void sendVia(String channelName, String to, String text) {
        System.out.println("Sending via '" + channelName + "', known channels: " + channelsByName.keySet());
        channelsByName.get(channelName).send(to, text);
    }
}
```

אין כאן אפילו מחלקת הגדרות: את ה-package נותנים ישירות ל-`AnnotationConfigApplicationContext`, והוא סורק אותו.

```java
ApplicationContext ctx = new AnnotationConfigApplicationContext("mta.patmal.spring.channels");

Notifier notifier = ctx.getBean(Notifier.class);
notifier.broadcast("dana", "Big sale starts tomorrow!");
notifier.sendVia("smsSender", "dana", "Your code is 4821");
```

```text
Broadcasting through 2 channels:
  [email] to dana: Big sale starts tomorrow!
  [sms] to dana: Big sale starts tomorrow!
Sending via 'smsSender', known channels: [emailSender, smsSender]
  [sms] to dana: Your code is 4821
```

ברשימה יש את שני השולחים, ובמפה המפתחות הם שמות ה-Beans. שימו לב שהקוד של `sendVia` לא צריך `if` או `switch` כדי לבחור ערוץ: השם מגיע מבחוץ (נגיד, מההעדפות של הלקוח), והמפה עושה את השאר.

ועכשיו, הבקשה: "בואו נשלח גם התראות push לאפליקציה". כותבים מחלקה **אחת** חדשה:

```java
@Component
public class PushSender implements MessageSender {
    @Override
    public void send(String to, String text) {
        System.out.println("  [push] to " + to + "'s phone: " + text);
    }
}
```

לא נוגעים ב-`Notifier`, לא באף קובץ הגדרות, ולא ב-`main`. מריצים שוב:

```text
Broadcasting through 3 channels:
  [email] to dana: Big sale starts tomorrow!
  [push] to dana's phone: Big sale starts tomorrow!
  [sms] to dana: Big sale starts tomorrow!
Sending via 'smsSender', known channels: [emailSender, pushSender, smsSender]
  [sms] to dana: Your code is 4821
```

`PushSender` נכנס לשני האוספים לבד. זה ה"וואו" מהערות הדובר: ה-Bean החדש לא נרשם בשום מקום, ובכל זאת כל מי שמבקש "את כל השולחים" מקבל גם אותו.

אבל שימו לב לסדר: push הופיע באמצע, בין email ל-sms. אף אחד לא ביקש את הסדר הזה. זה פשוט הסדר שבו Spring יצר את ה-Beans, ואסור לסמוך עליו. אם הסדר חשוב, למשל "קודם push, כי הוא הכי מהיר, ומייל בסוף", מוסיפים `@Order` על כל שולח:

```java
@Component
@Order(1)
public class PushSender implements MessageSender { ... }
```

עם `@Order(2)` על `SmsSender` ו-`@Order(3)` על `EmailSender`:

```text
Broadcasting through 3 channels:
  [push] to dana's phone: Big sale starts tomorrow!
  [sms] to dana: Big sale starts tomorrow!
  [email] to dana: Big sale starts tomorrow!
Sending via 'smsSender', known channels: [emailSender, pushSender, smsSender]
```

המספר הקטן קודם. ‏`@Order` משפיע על הרשימה, ולא על המפה, שבה ניגשים לפי שם ממילא.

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

ועוד הערה: גם **`@Configuration` נחשב ל-`@Component`**. לכן כל מחלקת הגדרות נוצרת כ-Bean בעצמה (כמו שראינו [[02-spring/06-java-config#ex-2-11|בדוגמה 2.11]]), וגם נמצאת ב-component scan.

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

<h4 class="hd-exercise" id="ex-2-17">דוגמה 2.17 — אפליקציה שלמה ב-@Component</h4>

בואו נבנה חנות שלמה, בשלוש שכבות, רק עם stereotypes. כל שכבה ב-package משלה, תחת `mta.patmal.spring.shop`:

```text
shop/
├── web/OrderController.java          @Controller
├── service/OrderService.java         @Service
├── repository/OrderRepository.java   @Repository
└── notify/EmailSender.java, SmsSender.java, MessageSender.java   @Component
```

המאגר שומר הזמנות ומחזיר מספר הזמנה:

```java
@Repository
public class OrderRepository {
    private final List<String> orders = new ArrayList<>();

    public int save(String product) {
        orders.add(product);
        return orders.size(); // the new order number
    }
}
```

השירות מקבל את המאגר ב-constructor, **בלי `@Autowired`**: יש לו constructor אחד, אז Spring משתמש בו לבד. ואת השולח הוא מקבל עם `@Resource`, לפי שם, כי יש שני `MessageSender`-ים:

```java
@Service
public class OrderService {
    private final OrderRepository repository;

    @Resource(name = "smsSender")  // two MessageSender beans: pick one by name
    private MessageSender sender;

    public OrderService(OrderRepository repository) {
        this.repository = repository;
    }

    public void placeOrder(String customer, String product) {
        int orderNumber = repository.save(product);
        sender.send(customer, "Order #" + orderNumber + " (" + product + ") received");
    }
}
```

וה-Controller, שמקבל "בקשה" ומעביר אותה לשירות:

```java
@Controller
public class OrderController {
    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    public void onOrderRequest(String customer, String product) {
        System.out.println("OrderController: request from " + customer);
        orderService.placeOrder(customer, product);
    }
}
```

ה-`main`, כמו שהערות הדובר מבקשות: בלי XML, בלי `@Configuration`, רק package לסריקה:

```java
// no XML, no @Configuration: just a package to scan
ApplicationContext ctx = new AnnotationConfigApplicationContext("mta.patmal.spring.shop");

OrderController controller = ctx.getBean(OrderController.class);
controller.onOrderRequest("054-1234567", "Keyboard");
controller.onOrderRequest("054-1234567", "Mouse");
```

```text
OrderController: request from 054-1234567
  [sms] to 054-1234567: Order #1 (Keyboard) received
OrderController: request from 054-1234567
  [sms] to 054-1234567: Order #2 (Mouse) received
```

שלוש שכבות, שבע מחלקות, ואף שורה של חיווט. ה-`@Resource` בחר את `smsSender` לפי השם. ואם נחליף אותו ב-`@Autowired`, בלי `@Qualifier`?

```text
Exception in thread "main" org.springframework.beans.factory.UnsatisfiedDependencyException: Error creating bean with name 'orderService': Unsatisfied dependency expressed through field 'sender': No qualifying bean of type 'mta.patmal.spring.shop.notify.MessageSender' available: expected single matching bean but found 2: emailSender,smsSender
```

`@Autowired` מתחיל מהטיפוס, ומוצא שניים. (הוא היה מצליח אילו השדה היה נקרא `smsSender`: כשיש כמה מועמדים, Spring מנסה גם את שם השדה. אבל לבנות על שם של שדה זה שביר, ו-`@Qualifier` או `@Resource` מפורשים יותר.)

ועכשיו החלק השני, מלכודת שהמרצה מדגים, וקל מאוד ליפול בה. לחנות יש שתי חזיתות (storefronts), ישראלית ואמריקאית, ושתיהן מציגות מחירים בעזרת `PriceFormatter`:

```java
@Component
public class PriceFormatter {
    private String currency = "?";

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public String format(int amount) {
        return amount + " " + currency;
    }
}
```

כל חזית "מגדירה לעצמה" את המטבע ב-`@PostConstruct`:

```java
@Service
public class IsraelStorefront {
    private final PriceFormatter formatter;

    public IsraelStorefront(PriceFormatter formatter) {
        this.formatter = formatter;
    }

    @PostConstruct
    void init() {
        formatter.setCurrency("ILS");
    }

    public void showPrice(int amount) {
        System.out.println("Israel storefront: " + formatter.format(amount));
    }
}
```

ו-`UsStorefront` זהה, עם `"USD"`. נראה הגיוני, לא? כל אחת קיבלה formatter והגדירה אותו. בואו נבדוק:

```java
ApplicationContext ctx = new AnnotationConfigApplicationContext("mta.patmal.spring.shop");

ctx.getBean(IsraelStorefront.class).showPrice(250);
ctx.getBean(UsStorefront.class).showPrice(70);
```

```text
Israel storefront: 250 USD
US storefront:     70 USD
```

החזית הישראלית מציגה דולרים. מה קרה? `PriceFormatter` הוא singleton, ברירת המחדל. שתי החזיתות לא קיבלו "formatter", הן קיבלו **את אותו** formatter. הישראלית נוצרה ראשונה וקבעה ILS, אחריה נוצרה האמריקאית ודרסה ל-USD, ומאז שתיהן מציגות את מה שהגדיר מי שנוצר אחרון. ובאפליקציה גדולה, מי נוצר אחרון תלוי בסדר הסריקה, כך שהבאג יכול להופיע ולהיעלם בלי שנגעו בקוד.

הכלל: Bean מסוג singleton צריך להיות **בלי מצב שמשתנה מבחוץ**, או לפחות כזה שכל המשתמשים בו מסכימים עליו. ברגע שכל משתמש רוצה "גרסה משלו", צריך prototype:

```java
@Component
@Scope("prototype")
public class PriceFormatter { ... }
```

```text
Israel storefront: 250 ILS
US storefront:     70 USD
```

עכשיו כל חזית קיבלה formatter משלה בהזרקה. ושימו לב שזה עובד כאן כי כל חזית שומרת את ה-formatter שלה ומגדירה אותו פעם אחת. זה בדיוק המקרה ההפוך לעגלה [[02-spring/04-scope-and-autowire#ex-2-7|בדוגמה 2.7]]: שם רצינו עגלה חדשה **בכל שימוש**, וכאן מספיק לנו מופע אחד **לכל משתמש**.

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
