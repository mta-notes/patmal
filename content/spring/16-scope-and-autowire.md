---
title: "Scope, אתחול עצל ו-Autowire"
group: "Spring"
topic: 2
description: "singleton מול prototype, ה-scopes של אפליקציות ווב, אתחול עצל ו-autowire ב-XML."
exercises:
  - n: "2.7"
    id: ex-2-7
  - n: "2.8"
    id: ex-2-8
---

## 4.1 Scope: כמה מופעים יש ל-Bean

נניח שיש ב-Application Context ‏Bean בשם `xyz`, ושלושה מקומות שונים בקוד, A, ‏B ו-C, מבקשים אותו:

```java
Xyz xyz = ctx.getBean("xyz", Xyz.class);
```

השאלה המתבקשת: האם שלושתם מקבלים **את אותו אובייקט**, או שכל אחד מקבל אובייקט משלו? את זה קובע ה-**scope** של ה-Bean. ה-scope מתאר **כמה מופעים** של ה-Bean הקונטיינר מחזיק ומנהל.

יש ב-Spring שישה סוגים של scope, ורק שניים מהם מעניינים אותנו עכשיו. הראשון הוא **singleton**, שהוא גם **ברירת המחדל**: ל-Bean יש מופע **אחד בדיוק**, ואותו מופע מוזרק ומוחזר בכל פעם שמישהו מבקש אותו. A, ‏B ו-C מקבלים את אותו אובייקט בדיוק. השני הוא **prototype**: בכל פעם שמבקשים את ה-Bean, **נוצר מופע חדש**. A, ‏B ו-C מקבלים שלושה אובייקטים נפרדים.

```mermaid
flowchart LR
    subgraph S["singleton (default)"]
        A1["A"] --> X1["Bean xyz"]
        B1["B"] --> X1
        C1["C"] --> X1
    end
    subgraph P["prototype"]
        A2["A"] --> X2["Bean xyz #1"]
        B2["B"] --> X3["Bean xyz #2"]
        C2["C"] --> X4["Bean xyz #3"]
    end
```

איך מגדירים? עם המאפיין `scope` על ה-`<bean>`, ושני הערכים האפשריים הם `singleton` או `prototype`. ואם לא כותבים `scope` בכלל, ה-Bean הוא singleton:

```xml
<bean id="cart" class="mta.patmal.spring.scope.ShoppingCart" scope="prototype"/>
```

וחשוב להבין מתי בדיוק נוצר מופע חדש של prototype: **בכל פעם שה-Bean מתבקש**, בין אם זה ישירות מהקוד עם `getBean`, ובין אם זה כחלק מהזרקה ל-Bean אחר. כל `ref` ל-Bean מסוג prototype מקבל מופע משלו.

אז מתי מה? רוב ה-Beans באפליקציה הם **singletons**, וזה הגיוני: שירות הזמנות, שולח מיילים או מאגר נתונים לא צריכים להיות יותר מאחד. הם לא מחזיקים מידע של לקוח מסוים, הם פשוט עושים את העבודה. **prototype** מתאים ל-Bean שמחזיק **מצב** (state) של מישהו מסוים. הדוגמה הכי טבעית היא עגלת קניות: לכל לקוח צריכה להיות עגלה משלו. עגלה אחת משותפת לכל הלקוחות היא באג, ודי מביך.

## 4.2 Singleton של Spring מול Singleton של GoF

רגע, אם למדתם Design Patterns, המילה **singleton** כבר מוכרת לכם. האם ה-singleton של Spring הוא אותו singleton מהספר של GoF (Gang of Four)? לא בדיוק.

תבנית העיצוב של GoF מתארת singleton **ברמת השפה**: מחלקה עם constructor פרטי ושדה `static`, כך שאי אפשר ליצור ממנה יותר ממופע אחד ב-JVM (ליתר דיוק, לכל ClassLoader). זה מובטח על ידי הקוד של המחלקה עצמה. ה-singleton של Spring הוא singleton **לכל קונטיינר**: Spring מתחייב ליצור מופע אחד של ה-**Bean** בתוך ה-Application Context שלו. המחלקה עצמה רגילה לגמרי, ואין שום מניעה ליצור ממנה עוד מופעים עם `new`. ואם תיצרו באותה תוכנית שני Application Contexts מאותו XML, תקבלו שני מופעים של כל singleton, אחד בכל קונטיינר.

עוד הבדל: ב-singleton של Spring אפשר להגדיר כמה Beans שונים **מאותה מחלקה**. למשל, `emailSender` ו-`backupSender` הם שני Beans מהמחלקה `EmailSender`, כל אחד עם שרת אחר, וכל אחד מהם הוא singleton בפני עצמו. ב-singleton של GoF זה פשוט בלתי אפשרי.

___

<h4 class="hd-exercise" id="ex-2-7">דוגמה 2.7 — Singleton מול Prototype</h4>

עגלת הקניות היא המקרה הקלאסי של Bean שמחזיק **מצב**: יש בה מוצרים של לקוח מסוים. כדי לראות כמה עגלות נוצרות, כל עגלה מקבלת מספר ומדפיסה אותו כשהיא נוצרת:

```java
public class ShoppingCart {
    private static int created = 0;
    private final int number;
    private final List<String> items = new ArrayList<>();

    public ShoppingCart() {
        number = ++created;
        System.out.println("ShoppingCart #" + number + " created");
    }

    public void add(String product) {
        items.add(product);
    }

    @Override
    public String toString() {
        return "cart #" + number + " " + items;
    }
}
```

ב-XML, `scope-beans.xml`, יש Bean אחד, בלי `scope`:

```xml
<!-- no scope attribute: a singleton -->
<bean id="cart" class="mta.patmal.spring.scope.ShoppingCart"/>
```

שני לקוחות, דנה ויוסי, נכנסים לחנות, וכל אחד מבקש מה-Application Context "עגלה":

```java
ApplicationContext ctx = new ClassPathXmlApplicationContext("scope-beans.xml");
System.out.println("--- context is ready ---");

// two customers, each asks the container for "a cart"
ShoppingCart danaCart = ctx.getBean("cart", ShoppingCart.class);
ShoppingCart yossiCart = ctx.getBean("cart", ShoppingCart.class);

danaCart.add("Keyboard");
yossiCart.add("Mouse");

System.out.println("Dana sees:  " + danaCart);
System.out.println("Yossi sees: " + yossiCart);
```

```text
ShoppingCart #1 created
--- context is ready ---
Dana sees:  cart #1 [Keyboard, Mouse]
Yossi sees: cart #1 [Keyboard, Mouse]
```

אופס. נוצרה עגלה **אחת**, עוד לפני שמישהו ביקש אותה, ושני הלקוחות מקבלים אותה. דנה רואה בעגלה שלה עכבר שהיא לא הזמינה. זה singleton, ברירת המחדל: מופע אחד לכל הקונטיינר.

מוסיפים מאפיין אחד:

```xml
<!-- a new cart every time someone asks for one -->
<bean id="cart" class="mta.patmal.spring.scope.ShoppingCart" scope="prototype"/>
```

ומריצים בדיוק את אותו `main`:

```text
--- context is ready ---
ShoppingCart #1 created
ShoppingCart #2 created
Dana sees:  cart #1 [Keyboard]
Yossi sees: cart #2 [Mouse]
```

עכשיו לכל לקוח יש עגלה משלו. ושימו לב גם **מתי** העגלות נוצרות: לא כשה-Application Context עולה, אלא רק כשמבקשים אותן, אחרי `context is ready`. כל `getBean` יוצר עגלה חדשה.

ועכשיו המקרה המעניין. בחנות אמיתית הלקוח לא מבקש עגלה מה-Application Context ישירות, אלא עובר דרך שירות קופה. נוסיף שירות כזה, שמקבל עגלה ב-setter:

```java
public class CheckoutService {
    private ShoppingCart cart;

    public void setCart(ShoppingCart cart) {
        this.cart = cart;
    }

    public ShoppingCart getCart() {
        return cart;
    }
}
```

```xml
<bean id="cart" class="mta.patmal.spring.scope.ShoppingCart" scope="prototype"/>

<bean id="checkout" class="mta.patmal.spring.scope.CheckoutService">
    <property name="cart" ref="cart"/>
</bean>
```

העגלה עדיין prototype, אבל `checkout` הוא singleton (אין לו `scope`). שני לקוחות עוברים בקופה:

```java
ApplicationContext ctx = new ClassPathXmlApplicationContext("scope-beans.xml");
System.out.println("--- context is ready ---");

// cart is a prototype, but checkout is a singleton that got one cart when it was built
ctx.getBean("checkout", CheckoutService.class).getCart().add("Keyboard");
ctx.getBean("checkout", CheckoutService.class).getCart().add("Mouse");

System.out.println("Checkout cart: " + ctx.getBean("checkout", CheckoutService.class).getCart());
```

```text
ShoppingCart #1 created
--- context is ready ---
Checkout cart: cart #1 [Keyboard, Mouse]
```

שוב עגלה אחת משותפת, למרות שהיא prototype. העגלה נוצרה פעם אחת, בעלייה, כשבנו את `checkout` והזריקו לו אותה. מאז אף אחד לא ביקש עגלה מה-Application Context, וה-prototype לא קיבל הזדמנות ליצור עגלה חדשה. זה בדיוק המקרה הראשון [[#4.3 ערבוב Singleton ו-Prototype|מסעיף 4.3]].

## 4.3 ערבוב Singleton ו-Prototype

הסוף של [[#ex-2-7|דוגמה 2.7]] מוביל לשאלה חשובה: מה קורה כש-Bean מסוג אחד מוזרק ל-Bean מהסוג השני?

```mermaid
flowchart LR
    subgraph L["A singleton, B prototype"]
        A1["A (singleton)"] --> B1["B (prototype)"]
    end
    subgraph R["A prototype, B singleton"]
        A2["A (prototype)"] --> B2["B (singleton)"]
        A3["A (prototype)"] --> B2
        A4["A (prototype)"] --> B2
    end
```

במקרה הראשון, A הוא singleton ו-B הוא prototype. גם ש-B מוגדר כ-prototype, הוא מוזרק לתוך A, ו-A נוצר רק פעם אחת. ההזרקה קורה **פעם אחת**, כשבונים את A. לכן בפועל B נוצר רק פעם אחת, וכל מי שעובד דרך A עובד עם אותו B. זה בדיוק מה שראינו בדוגמה: `CheckoutService` (singleton) קיבל עגלה אחת כשנבנה, ומאז כל הלקוחות שעוברים דרכו חולקים אותה.

במקרה השני, A הוא prototype ו-B הוא singleton. A ייווצר כמה פעמים, לפי הצורך, וכל אחד מהמופעים של A יקבל הזרקה של B. אבל B הוא singleton, ולכן **כל המופעים של A מצביעים על אותו מופע של B**. וכמה מופעים של B ייווצרו? אחד.

הכלל לזכור: ה-scope קובע מה קורה **כשמבקשים** את ה-Bean. Bean שמוזרק ל-singleton מתבקש רק פעם אחת, אז ה-prototype שלו "מתנהג" כמו singleton. כשבאמת צריך מופע חדש בכל שימוש מתוך singleton, הפתרון הוא לבקש אותו מחדש בכל פעם. למשל, להזריק `ObjectProvider<ShoppingCart>` ולקרוא ל-`getObject()` כשצריך עגלה. זה כבר מעבר למה שהמצגת מכסה, אבל טוב לדעת שהמלכודת הזו מוכרת ויש לה פתרון.

## 4.4 Scopes של אפליקציות ווב

אמרנו שיש שישה scopes. ארבעת הנותרים רלוונטיים רק כשבונים **אפליקציית ווב**, והם מבוססים על ה"שיחה" עם המשתמש. **request** יוצר מופע אחד לכל קריאת HTTP. **session** יוצר מופע אחד לכל session של משתמש, כך שכל עוד המשתמש מחובר, הוא עובד עם אותו מופע (המקום הטבעי באמת לעגלת קניות באתר אמיתי). **application** יוצר מופע אחד לכל אפליקציית ווב (ServletContext). ו-**websocket** יוצר מופע אחד לכל חיבור WebSocket. נפגוש אותם כשנגיע לאפליקציות ווב עם Spring Boot.

> [!פלשבקים מגיא רונן] פלשבקים מגיא רונן
> ב-ASP.NET Core יש שלושה "lifetimes" שמקבילים בדיוק לזה: `AddSingleton` הוא ה-singleton של Spring, `AddTransient` (מופע חדש בכל בקשה מהקונטיינר) הוא ה-prototype, ו-`AddScoped` (מופע אחד לכל בקשת HTTP) הוא ה-request scope. וגם המלכודת [[#4.3 ערבוב Singleton ו-Prototype|מסעיף 4.3]] קיימת שם, בשם "captive dependency": שירות Scoped שמוזרק ל-Singleton נתקע בתוכו לנצח. ב-.NET הקונטיינר אפילו זורק שגיאה על זה בסביבת פיתוח.

## 4.5 אתחול עצל (Lazy Initialization)

שמתם לב [[spring/14-spring-core#ex-2-3|שבדוגמה 2.3]] ה-`SmsSender` נוצר כשהאפליקציה עלתה, למרות שאף אחד לא השתמש בו? זה לא מקרה. **כברירת מחדל, Spring יוצר את ה-Beans בצורה "להוטה" (eagerly)**: ברגע שה-Application Context נוצר, הוא מיד יוצר את כל ה-Beans (ה-singletons) ואת כל הקשרים ביניהם.

למה זה טוב? יש לזה שני יתרונות. הראשון הוא **Fail fast**: אם יש בעיה בחיבורים, למשל `ref` ל-Bean שלא קיים, setter עם שם שגוי או מחלקה שלא נמצאת, מגלים אותה **מיד** כשהאפליקציה עולה, ולא אחרי שלושה ימים בייצור, כשמישהו סוף סוף מגיע לקוד שמשתמש ב-Bean הבעייתי. השני הוא **ביצועים**: כל ה-Beans מוכנים לשימוש לאורך כל חיי האפליקציה, ולא מבזבזים זמן על יצירת Bean באמצע טיפול בבקשה של משתמש.

והמצגת שואלת: היתרון השני הוא גם חיסרון, למה? כי את הזמן הזה משלמים **בעלייה**: אפליקציה עם הרבה Beans כבדים עולה לאט, ותופסת זיכרון גם בשביל Beans שאולי אף פעם לא ישמשו אותה.

ובשביל זה יש **אתחול עצל** (lazy initialization). ל-Beans **שכבדים ליצירה**, ו/או ל-Beans שלא בטוח שבכלל ישתמשו בהם במהלך חיי האפליקציה, אפשר להגיד ל-Spring לדחות את היצירה עד הרגע שבו מישהו באמת צריך אותם. למשל, מחולל דוחות שטוען לזיכרון את כל היסטוריית ההזמנות, וצריך אותו רק פעם בחודש. עושים את זה עם המאפיין הבוליאני `lazy-init`:

```xml
<bean id="monthlyReport" class="mta.patmal.spring.reports.MonthlyReportGenerator"
      lazy-init="true"/>
```

כמה הערות חשובות. ברירת המחדל היא `lazy-init="false"`. אם Bean עצל נדרש על ידי Bean אחר שהוא **לא** עצל, הוא עדיין ייווצר מיד, כי ה-Bean הלא-עצל צריך אותו כבר בעלייה. ו-Beans מסוג prototype הם **עצלים מעצם הגדרתם**: הם תמיד נוצרים רק כשמבקשים אותם.

בואו נוודא שהבנו בעזרת שאלה שהמצגת מציגה. יש שלושה Beans:

| מחלקה | singleton / prototype | עצל? | תלוי ב- |
|---|---|---|---|
| X | singleton | כן | Y |
| Y | prototype | כן | — |
| Z | singleton | לא | — |

אם מבקשים את X שלוש פעמים, כמה מופעים ייווצרו מכל Bean? Z הוא singleton שאינו עצל, אז הוא נוצר פעם אחת בעלייה, בלי קשר לשום דבר. X הוא singleton עצל, אז הוא נוצר בבקשה הראשונה, ובבקשה השנייה והשלישית מקבלים את אותו מופע. ו-Y? הוא prototype, אבל מבקשים אותו רק פעם אחת, כשיוצרים את X ומזריקים לו את Y. התשובה: **X=1, ‏Y=1, ‏Z=1**.

אם מבקשים את Y שלוש פעמים: Z שוב נוצר פעם אחת בעלייה, Y הוא prototype ולכן כל בקשה יוצרת מופע חדש, ו-X לא נוצר בכלל, כי הוא עצל ואף אחד לא ביקש אותו. **X=0, ‏Y=3, ‏Z=1**.

ואם מבקשים את Z שלוש פעמים: Z נוצר פעם אחת בעלייה ומוחזר שלוש פעמים, ו-X ו-Y לא נוצרים בכלל. **X=0, ‏Y=0, ‏Z=1**.

## 4.6 Autowire ב-XML

תסתכלו על ההגדרה הזו:

```java
public class A {
    public A(B b) { ... }
}
```

```xml
<bean id="b" class="B"/>

<bean id="a" class="A">
    <constructor-arg name="b" ref="b"/>
</bean>
```

ה-constructor של A מקבל B, ויש בדיוק Bean אחד מסוג B. אז למה בכלל צריך לכתוב את ה-`constructor-arg`? Spring יכול לראות את זה לבד, לא? **כן, הוא יכול.** בשביל זה יש את המאפיין `autowire`, שמבקש מ-Spring **להסיק בעצמו** את הקשרים בין ה-Beans ולספק אותם. כשההסקה לא חד-משמעית (יש כמה מועמדים), Spring נכשל עם שגיאה, ולא מנחש.

ל-`autowire` יש כמה מצבים:

| מצב | מה Spring עושה | כשאין התאמה | כשיש כמה התאמות |
|---|---|---|---|
| `no` | ברירת המחדל: שום חיבור אוטומטי, הכול כותבים במפורש | — | — |
| `byName` | לכל setter, מחפש Bean שה-id שלו הוא שם ה-property. ל-`setXyz` הוא מחפש Bean בשם `xyz` | ה-setter לא נקרא | — (id הוא ייחודי) |
| `byType` | לכל setter, מחפש Bean מהטיפוס של הפרמטר | ה-setter לא נקרא | שגיאה |
| `constructor` | מחפש Beans לפי הטיפוסים של הארגומנטים של ה-constructor | שגיאה | שגיאה |

שימו לב לעמודה האמצעית, שהיא המלכודת הגדולה: ב-`byName` וב-`byType`, אם Spring לא מוצא Bean מתאים, הוא **לא נכשל**. הוא פשוט לא קורא ל-setter, וה-property נשאר `null`. האפליקציה עולה כאילו הכול בסדר, והבעיה מתגלה רק כשמישהו מנסה להשתמש בתלות החסרה.

> [!שימו לב] שימו לב: אין יותר `autodetect`
> בשקף מופיע מצב חמישי, `autodetect`, שבו Spring מחליט לבד אם להשתמש ב-`constructor` או ב-`byType`. המצב הזה סומן כמיושן כבר ב-Spring 3.0, והיום הוא בכלל לא קיים. ניסיתי להגדיר `autowire="autodetect"` עם Spring 7.1, והקובץ לא עבר את בדיקת ה-XSD: `Value 'autodetect' is not facet-valid with respect to enumeration '[default, no, byName, byType, constructor]'`.

___

<h4 class="hd-exercise" id="ex-2-8">דוגמה 2.8 — Autowire</h4>

שלוש מחלקות, בשלוש שכבות שנכיר היטב [[spring/19-components|בפרק 19]]: Controller שמקבל בקשה, Service שמבצע את ההזמנה, ו-Repository ששומר אותה. ה-Controller מקבל את ה-Service ב-constructor, וה-Service מקבל את ה-Repository ב-setter:

```java
public class OrderController {
    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    public void handleRequest(String product) {
        System.out.println("OrderController: got a request for " + product);
        orderService.placeOrder(product);
    }
}
```

```java
public class OrderService {
    private OrderRepository orderRepository;

    public void setOrderRepository(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    public void placeOrder(String product) {
        System.out.println(" OrderService: placing order for " + product);
        orderRepository.save(product);
    }
}
```

```java
public class OrderRepository {
    public void save(String product) {
        System.out.println("  OrderRepository: saved order for " + product);
    }
}
```

וב-XML, `autowire-beans.xml`, אין אף `constructor-arg` ואף `property`:

```xml
<!-- no constructor-arg and no property: Spring finds the dependencies on its own -->
<bean id="orderController" class="mta.patmal.spring.autowire.OrderController" autowire="constructor"/>
<bean id="orderService" class="mta.patmal.spring.autowire.OrderService" autowire="byType"/>
<bean id="orderRepository" class="mta.patmal.spring.autowire.OrderRepository"/>
```

```java
ApplicationContext ctx = new ClassPathXmlApplicationContext("autowire-beans.xml");
ctx.getBean("orderController", OrderController.class).handleRequest("Keyboard");
```

```text
OrderController: got a request for Keyboard
 OrderService: placing order for Keyboard
  OrderRepository: saved order for Keyboard
```

הבקשה עברה את שלוש השכבות. ל-`orderController`, ‏Spring מצא את ה-constructor שמקבל `OrderService`, ומצא Bean אחד מהטיפוס הזה. ל-`orderService` הוא מצא את ה-setter ‏`setOrderRepository`, שמקבל `OrderRepository`, ומצא Bean אחד מהטיפוס הזה.

נחליף את ה-Service ל-`autowire="byName"`. עכשיו Spring לא מחפש לפי טיפוס, אלא לפי שם: ל-setter ‏`setOrderRepository` הוא מחפש Bean בשם `orderRepository`. במקרה שלנו יש כזה, אז הפלט זהה לגמרי. אבל מה אם מישהו ישנה את ה-id של ה-Repository, נגיד ל-`repository`, שנשמע לו יותר נקי?

```xml
<bean id="orderService" class="mta.patmal.spring.autowire.OrderService" autowire="byName"/>
<bean id="repository" class="mta.patmal.spring.autowire.OrderRepository"/>
```

```text
OrderController: got a request for Keyboard
 OrderService: placing order for Keyboard
Exception in thread "main" java.lang.NullPointerException: Cannot invoke "mta.patmal.spring.autowire.OrderRepository.save(String)" because "this.orderRepository" is null
```

שימו לב **איפה** זה נכשל. האפליקציה עלתה בלי שום שגיאה ובלי אזהרה, וה-Controller אפילו קיבל את הבקשה. רק כשה-Service ניסה לשמור, התברר ש-`orderRepository` הוא `null`. ‏Spring לא מצא Bean בשם `orderRepository`, ולכן פשוט לא קרא ל-setter. באפליקציה אמיתית, הקריסה הזו יכולה לקרות ימים אחרי ההעלאה.

נחזיר את השם ואת `byType`, ונוסיף Bean שני מאותו טיפוס, נגיד מאגר ארכיון:

```xml
<bean id="orderService" class="mta.patmal.spring.autowire.OrderService" autowire="byType"/>
<bean id="orderRepository" class="mta.patmal.spring.autowire.OrderRepository"/>
<bean id="archiveRepository" class="mta.patmal.spring.autowire.OrderRepository"/>
```

```text
Exception in thread "main" org.springframework.beans.factory.UnsatisfiedDependencyException: Error creating bean with name 'orderController' defined in class path resource [autowire-beans.xml]: Unsatisfied dependency expressed through constructor parameter 0: Error creating bean with name 'orderService' defined in class path resource [autowire-beans.xml]: Unsatisfied dependency expressed through bean property 'orderRepository': No qualifying bean of type 'mta.patmal.spring.autowire.OrderRepository' available: expected single matching bean but found 2: orderRepository,archiveRepository
```

הפעם זה נכשל מיד, בעלייה, עם הסבר מלא. ושווה לקרוא את ההודעה מבחוץ פנימה: לא הצלחנו ליצור את `orderController`, כי לא הצלחנו ליצור את `orderService`, כי ל-property ‏`orderRepository` יש שני מועמדים. ‏Spring לא בוחר באקראי, ובצדק.

ועוד ניואנס אחד, מהערות הדובר. מה קורה אם נוסיף ל-`OrderController` גם constructor ריק, לצד זה שמקבל `OrderService`? עם `autowire="constructor"`, ‏Spring בוחר את ה-constructor **עם הכי הרבה ארגומנטים שהוא יכול לספק**. הוספנו constructor ריק שמדפיס הודעה, והפלט נשאר בדיוק כמו בהרצה הראשונה: ההודעה לא הודפסה, ו-Spring השתמש ב-constructor עם ה-`OrderService`. זה הגיוני, אבל זה בדיוק מסוג הדברים שצריך לדעת כדי לסמוך על autowire.

## 4.7 היתרונות והחסרונות של Autowire

**היתרון** ברור: פחות הקלדה. ב-XML גדול, autowire חוסך המון שורות של `ref`.

**החיסרון**: יותר מדי קסם. השליטה עוברת לקונטיינר, ומי שקורא את ה-XML כבר לא רואה מה מחובר למה. בנוסף, ההחלטות של Spring לפעמים עדינות: איזה constructor הוא בוחר כשיש כמה ([[#ex-2-8|בדוגמה 2.8]] נראה שהוא מעדיף את ה-constructor עם הכי הרבה ארגומנטים שהוא יכול לספק), ומה קורה כש-Bean מתאים חסר (כלום, בשקט). צריך להבין את הניואנסים האלה כדי לסמוך על autowire.

ועוד נקודה: **autowire עובד רק בשביל `ref`**, כלומר הזרקה של Beans. ערכים פשוטים (מספרים, מחרוזות) Spring לא ינחש לעולם. הם תמיד נכתבים במפורש.

## 4.8 מה עוד יש ב-Application Context

ל-Spring יש עוד המון יכולות של הגדרה ב-XML, שלא נראה בקורס, אבל כדאי לדעת שהן קיימות:

המאפיין **`depends-on`** אומר ל-Spring במפורש ש-Bean מסוים חייב להיווצר **אחרי** Bean אחר, כשהקשר ביניהם לא ידוע ל-Spring מראש. למשל, Bean שמאתחל את מבנה הטבלאות במסד הנתונים צריך לרוץ לפני ה-Bean שקורא מהן, למרות שאף אחד מהם לא מוזרק לשני.

אפשר **לפצל את הגדרות ה-Beans לכמה קבצי XML**. אפשר לייבא קובץ אחד לתוך אחר עם `<import resource="payments-beans.xml"/>`, ואפשר ליצור את ה-Application Context עם כמה קבצים ביחד: `new ClassPathXmlApplicationContext("store-beans.xml", "payments-beans.xml")`.

ואפשר להגדיר **יחסי הורה-ילד בין Beans**, כך שהילד יורש את ה-properties של ההורה ויכול לדרוס או להרחיב אותם. זה שימושי כשיש כמה Beans שמוגדרים כמעט אותו דבר. Bean הורה כזה אפשר גם להגדיר כ-`abstract="true"`, ואז הוא רק תבנית ואי אפשר ליצור ממנו מופע.

ועוד הרבה מעבר לזה, שמתואר ב[תיעוד הרשמי של ה-IoC Container](https://docs.spring.io/spring-framework/reference/core/beans.html).

> [!לסיכום] לסיכום
> ה-**scope** קובע כמה מופעים יש ל-Bean: **singleton** (ברירת המחדל, מופע אחד לכל קונטיינר, לא כמו GoF) או **prototype** (מופע חדש בכל בקשה), ועוד ארבעה scopes של ווב (request, session, application, websocket). prototype שמוזרק ל-singleton נוצר בפועל פעם אחת. כברירת מחדל Beans נוצרים **בעלייה** (fail fast), ו-`lazy-init="true"` דוחה את היצירה עד שצריך. **autowire** (‏`byName`, `byType`, `constructor`) מוצא את התלויות לבד: פחות כתיבה, אבל יותר קסם, ותלות שלא נמצאה ב-byName/byType נשארת `null` בשקט.
