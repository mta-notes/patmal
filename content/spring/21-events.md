---
title: "אירועים"
group: "Spring"
topic: 2
description: "Observer בין Beans: ApplicationEvent, publishEvent, @EventListener, שרשור אירועים ואירועים מובנים."
exercises:
  - n: "2.21"
    id: ex-2-21
---

## 9.1 Observer בתוך הקונטיינר

נניח שבחנות שלנו, בכל פעם שמתבצעת הזמנה, צריך לשלוח ללקוח מייל אישור, לעדכן את המלאי, ולהוסיף ללקוח נקודות במועדון. הדרך הנאיבית היא ש-`OrderService` יכיר את שלושת הרכיבים האלה ויקרא לכל אחד מהם. אבל אז, בכל פעם שמישהו ירצה להגיב להזמנה (נגיד, מחלקת הסטטיסטיקה), נצטרך לפתוח את `OrderService` ולהוסיף לו עוד תלות ועוד קריאה. השירות שאמור רק "לבצע הזמנה" יהפוך למרכזייה שמכירה את כל המערכת.

Spring מציע יכולת לשלוח **"אירועים" (events)** בין ה-Beans הרשומים בו, לפי תבנית העיצוב **Observer** (או בשם אחר, Publisher-Subscriber): Bean אחד **מפרסם** אירוע ("בוצעה הזמנה"), וכל מי שמעוניין **מאזין** לו ומגיב. המפרסם לא יודע מי מאזין, וגם לא אכפת לו.

```mermaid
flowchart LR
    OS["OrderService<br/>(publisher)"] -->|"publishEvent(OrderPlacedEvent)"| CTX(["ApplicationContext"])
    CTX --> L1["EmailConfirmation"]
    CTX --> L2["Warehouse"]
    CTX --> L3["LoyaltyProgram"]
```

הצעד הראשון הוא להגדיר מחלקה שתהיה **האירוע עצמו**. היא צריכה רק להרחיב את המחלקה `ApplicationEvent`, וה-constructor של מחלקת האב מצפה לקבל אובייקט אחד: **מי שיזם את האירוע** (ה-source):

```java
public class OrderPlacedEvent extends ApplicationEvent {
    private final String customer;
    private final String product;

    public OrderPlacedEvent(Object source, String customer, String product) {
        super(source); // who fired the event
        this.customer = customer;
        this.product = product;
    }
    // getters...
}
```

## 9.2 מפרסם ומאזין

כדי לעבוד עם אירועים צריך שני צדדים: מפרסם ומאזין.

**המפרסם** מפרסם אירוע דרך `ApplicationContext.publishEvent(<event>)`. ואיך Bean משיג את ה-Application Context? אנחנו כבר מכירים שתי דרכים: לממש את `ApplicationContextAware` ([[spring/17-lifecycle#5.2 Aware: Bean שרוצה לדעת דברים על Spring|סעיף 5.2]]), או להשתמש ב-`@Autowired`. בפועל מקובל להזריק את הממשק המצומצם `ApplicationEventPublisher`, שה-Application Context מממש. זה אותו אובייקט בדיוק, אבל ה-Bean מקבל רק את מה שהוא צריך: את היכולת לפרסם.

```java
@Service
public class OrderService {
    private final ApplicationEventPublisher publisher; // this is the ApplicationContext itself

    public OrderService(ApplicationEventPublisher publisher) {
        this.publisher = publisher;
    }

    public void placeOrder(String customer, String product) {
        // ... save the order ...
        publisher.publishEvent(new OrderPlacedEvent(this, customer, product));
    }
}
```

**המאזין** הוא כל Bean שעושה אחד משני דברים. הוא יכול לממש את הממשק `ApplicationListener<סוג האירוע>`, שיש בו מתודה אחת, `onApplicationEvent(<event>)`. או, בדרך המודרנית והנפוצה יותר, לסמן מתודה כלשהי באנוטציה **`@EventListener`**. ‏Spring יודע לאיזה אירוע המתודה מאזינה לפי הטיפוס של הפרמטר שלה:

```java
@Component
public class EmailConfirmation {

    @EventListener
    public void onOrderPlaced(OrderPlacedEvent event) {
        // send the confirmation email
    }
}
```

## 9.3 כמה דברים שחשוב לדעת

הראשון, וכנראה החשוב ביותר: **אירועים נשלחים באופן סינכרוני, על אותו thread**. כשהמפרסם קורא ל-`publishEvent`, הקריאה לא חוזרת עד שכל המאזינים סיימו. זה אומר שמאזין איטי מאט את המפרסם, ושחריגה (exception) במאזין תגיע עד למפרסם. אם רוצים שמאזינים ירוצו ברקע, צריך להגדיר את זה במפורש (למשל עם `@Async`, שמחוץ להיקף של השיעור).

השני: אותו Bean יכול להאזין **ליותר מסוג אחד של אירועים**, פשוט עם כמה מתודות `@EventListener`.

השלישי: אם מתודת המאזין **מחזירה** מופע של אירוע (במקום `void`), ‏Spring יפרסם את האירוע הזה **אוטומטית** בשבילכם. ככה אפשר **לשרשר אירועים**: המחסן מאזין ל"הזמנה בוצעה", ואם המלאי ירד מתחת לסף, הוא מחזיר אירוע "מלאי נמוך", ש-Spring מפרסם הלאה למחלקת הרכש.

והרביעי: Spring בעצמו מפרסם **סט של אירועים מובנים** לאורך מחזור החיים של הקונטיינר. למשל `ContextRefreshedEvent` כשה-Application Context סיים לעלות, ו-`ContextClosedEvent` כשהוא נסגר. אפשר להאזין להם בדיוק כמו לאירועים שלנו. הרשימה המלאה נמצאת ב[תיעוד של Spring](https://docs.spring.io/spring-framework/reference/core/beans/context-introduction.html#context-functionality-events).

> [!שימו לב] שימו לב: אירוע לא חייב להיות ApplicationEvent
> המצגת אומרת שמחלקת האירוע **צריכה** להרחיב את `ApplicationEvent`. זה היה נכון עד Spring 4.2 (2015). מאז, **כל אובייקט** יכול להיות אירוע: אפשר לפרסם אפילו `record` פשוט, ו-Spring עוטף אותו מאחורי הקלעים באירוע מסוג `PayloadApplicationEvent`. [[#ex-2-21|בדוגמה 2.21]] אירוע "מלאי נמוך" הוא `record` רגיל, וזה עובד. ההבדל המעשי היחיד: מאזין שמממש את הממשק `ApplicationListener` עדיין מוגבל לאירועים שיורשים מ-`ApplicationEvent`, ו-`@EventListener` מקבל כל טיפוס.

___

<h4 class="hd-exercise" id="ex-2-21">דוגמה 2.21 — אירועים בחנות</h4>

כשמתבצעת הזמנה בחנות, הרבה גורמים רוצים לדעת על זה: הלקוח צריך מייל אישור, מועדון הלקוחות רוצה לתת נקודות, והמחסן צריך להוריד מהמלאי. במקום ש-`OrderService` יכיר את כולם, הוא רק יפרסם אירוע. הנה האירוע:

```java
public class OrderPlacedEvent extends ApplicationEvent {
    private final String customer;
    private final String product;

    public OrderPlacedEvent(Object source, String customer, String product) {
        super(source); // who fired the event
        this.customer = customer;
        this.product = product;
    }

    public String getCustomer() { return customer; }
    public String getProduct() { return product; }
}
```

והמפרסם. הוא מקבל `ApplicationEventPublisher` ב-constructor, ומדפיס את שם ה-thread שעליו הוא רץ:

```java
@Service
public class OrderService {
    private final ApplicationEventPublisher publisher; // this is the ApplicationContext itself

    public OrderService(ApplicationEventPublisher publisher) {
        this.publisher = publisher;
    }

    public void placeOrder(String customer, String product) {
        System.out.println("OrderService [" + Thread.currentThread().getName() + "]: order saved, " + product + " for " + customer);
        publisher.publishEvent(new OrderPlacedEvent(this, customer, product));
        System.out.println("OrderService: placeOrder() is done");
    }
}
```

שלושה מאזינים, שאף אחד מהם לא מכיר את `OrderService`, ו-`OrderService` לא מכיר אף אחד מהם. מייל האישור מאזין עם `@EventListener`, ומועדון הלקוחות בדרך הוותיקה, עם הממשק `ApplicationListener`:

```java
@Component
public class EmailConfirmation {

    @EventListener
    public void onOrderPlaced(OrderPlacedEvent event) {
        System.out.println("  EmailConfirmation [" + Thread.currentThread().getName() + "]: emailing "
                + event.getCustomer() + " about the " + event.getProduct());
    }
}
```

```java
// the older style: implement an interface instead of annotating a method
@Component
public class LoyaltyProgram implements ApplicationListener<OrderPlacedEvent> {

    @Override
    public void onApplicationEvent(OrderPlacedEvent event) {
        System.out.println("  LoyaltyProgram: +10 points for " + event.getCustomer());
    }
}
```

המחסן מעניין יותר: הוא לא מחזיר `void`, אלא **אירוע**, כשהמלאי יורד מתחת ל-2. ואם הוא מחזיר `null`, לא קורה כלום. האירוע שהוא מחזיר הוא `record` פשוט, שלא יורש מ-`ApplicationEvent`:

```java
// Since Spring 4.2 an event can be any object, not only an ApplicationEvent
public record LowStockEvent(String product, int left) {
}
```

```java
@Component
public class Warehouse {
    private final Map<String, Integer> stock = new HashMap<>(Map.of("Keyboard", 3, "Mouse", 40));

    // returning an event (instead of void) makes Spring publish it: events can be chained
    @EventListener
    public LowStockEvent onOrderPlaced(OrderPlacedEvent event) {
        int left = stock.merge(event.getProduct(), -1, Integer::sum);
        System.out.println("  Warehouse: " + left + " x " + event.getProduct() + " left");
        return left < 2 ? new LowStockEvent(event.getProduct(), left) : null;
    }
}
```

ומי מאזין ל"מלאי נמוך"? מחלקת הרכש:

```java
@Component
public class PurchasingDepartment {

    @EventListener
    public void onLowStock(LowStockEvent event) {
        System.out.println("    PurchasingDepartment: ordering more " + event.product() + " (only " + event.left() + " left)");
    }
}
```

ולסיום, Bean שמאזין לאירועים ש-Spring עצמו מפרסם, כשהקונטיינר עולה וכשהוא נסגר:

```java
// events that Spring itself fires
@Component
public class StoreLifecycle {

    @EventListener
    public void onStart(ContextRefreshedEvent event) {
        System.out.println("StoreLifecycle: the store is open");
    }

    @EventListener
    public void onStop(ContextClosedEvent event) {
        System.out.println("StoreLifecycle: the store is closing");
    }
}
```

ה-`main` סורק את ה-package, מבצע שתי הזמנות של מקלדת, וסוגר את הקונטיינר:

```java
AnnotationConfigApplicationContext ctx = new AnnotationConfigApplicationContext("mta.patmal.spring.events");

OrderService orders = ctx.getBean(OrderService.class);
orders.placeOrder("dana@mail.com", "Keyboard");
System.out.println();
orders.placeOrder("yossi@mail.com", "Keyboard");

ctx.close();
```

```text
StoreLifecycle: the store is open
OrderService [main]: order saved, Keyboard for dana@mail.com
  LoyaltyProgram: +10 points for dana@mail.com
  EmailConfirmation [main]: emailing dana@mail.com about the Keyboard
  Warehouse: 2 x Keyboard left
OrderService: placeOrder() is done

OrderService [main]: order saved, Keyboard for yossi@mail.com
  LoyaltyProgram: +10 points for yossi@mail.com
  EmailConfirmation [main]: emailing yossi@mail.com about the Keyboard
  Warehouse: 1 x Keyboard left
    PurchasingDepartment: ordering more Keyboard (only 1 left)
OrderService: placeOrder() is done
StoreLifecycle: the store is closing
```

יש בפלט הזה כמה דברים ששווה לעצור עליהם. קודם כול, **סינכרוניות**: השורה `placeOrder() is done` מודפסת רק אחרי שכל המאזינים סיימו, וכל ה-threads הם `main`. ‏`publishEvent` לא "שולח ושוכח". הוא קורא לכל המאזינים, אחד אחרי השני, ורק אז חוזר.

שנית, **שרשור**: בהזמנה השנייה המלאי ירד ל-1, המחסן החזיר `LowStockEvent`, ו-Spring פרסם אותו לבד. מחלקת הרכש קיבלה אותו, עוד לפני ש-`placeOrder` חזר. אף אחד לא קרא ל-`publishEvent` בשביל האירוע הזה, וגם ה-`record` הפשוט עבד בלי לרשת מ-`ApplicationEvent`.

ושלישית, **אירועים מובנים**: "the store is open" הודפס כשהקונטיינר סיים לעלות (`ContextRefreshedEvent`), ו-"the store is closing" כשקראנו ל-`ctx.close()` (`ContextClosedEvent`).

ומה עם הסדר בין המאזינים? כמו ברשימה של Beans [[spring/19-components#ex-2-16|בדוגמה 2.16]], הוא לא מובטח. אם צריך שהמחסן יעדכן את המלאי לפני שהמייל נשלח, שמים `@Order` על מתודות ה-`@EventListener`.

ועכשיו תחשבו מה צריך לעשות כדי שמחלקת הסטטיסטיקה תספור הזמנות: מחלקה חדשה עם `@Component` ומתודה עם `@EventListener`. `OrderService` לא משתנה בכלל, וגם אף אחד מהמאזינים האחרים.

___

> [!פלשבקים מגיא רונן] פלשבקים מגיא רונן
> ב-C# יש אירועים מובנים בשפה: ‏`public event EventHandler<OrderPlacedEventArgs> OrderPlaced;`, ומי שרוצה להאזין כותב `orderService.OrderPlaced += OnOrderPlaced;`. ההבדל המהותי הוא שב-C# המאזין **חייב להכיר את המפרסם** כדי להירשם אליו. ב-Spring אף צד לא מכיר את השני: שניהם מכירים רק את סוג האירוע, והקונטיינר מחבר ביניהם. ב-.NET, הדבר הכי קרוב לזה הוא ה-notifications של הספרייה MediatR.

> [!לסיכום] לסיכום
> Spring מממש **Observer** בין Beans: מחלקת אירוע (שמרחיבה `ApplicationEvent`, או מאז 4.2 כל אובייקט), **מפרסם** שקורא ל-`publishEvent` (דרך ה-Application Context או `ApplicationEventPublisher`), ו**מאזינים** שמממשים `ApplicationListener` או מסמנים מתודה ב-`@EventListener`. המפרסם והמאזינים לא מכירים זה את זה. האירועים **סינכרוניים**, על אותו thread. מאזין יכול להאזין לכמה סוגים, אירוע שמוחזר ממאזין מתפרסם אוטומטית (שרשור), ו-Spring מפרסם אירועים מובנים כמו `ContextRefreshedEvent` ו-`ContextClosedEvent`.
