---
title: "למה צריך את Spring"
group: "Spring"
topic: 2
description: "Spring כמטרייה של פרויקטים, שליטה מלאה מול היפוך שליטה (IoC), הזרקת תלויות וחיפוש תלויות."
exercises:
  - n: "2.1"
    id: ex-2-1
  - n: "2.2"
    id: ex-2-2
---

## 1.1 Spring: מטרייה של פרויקטים

כשאומרים "Spring", רוב האנשים מתכוונים לדבר אחד, אבל בפועל Spring הוא **מטרייה של פרויקטים**. כל אחד מהם בא לפתור בעיה נפוצה שחוזרת שוב ושוב בפיתוח יומיומי של אפליקציות ארגוניות (enterprise applications): אבטחה, גישה למסדי נתונים, אפליקציות ווב, ענן, הודעות ב-Kafka, ועוד הרבה.

```mermaid
flowchart TB
    CORE["Spring Core<br/>(IoC container)"]
    CORE --- SEC["Spring Security"]
    CORE --- DATA["Spring Data"]
    CORE --- WEB["Spring Web / MVC"]
    CORE --- CLOUD["Spring Cloud"]
    CORE --- BOOT["Spring Boot"]
    CORE --- KAFKA["Spring Kafka"]
    CORE --- MORE["Spring ..."]
    style CORE fill:#d6f5d6,stroke:#2a2,stroke-width:2px
```

שימו לב איפה יושב **Spring Core** בתמונה: בבסיס. כל הפרויקטים האחרים בנויים עליו ומשתמשים ביכולות שלו. Spring Security, למשל, הוא אוסף של אובייקטים ש-Spring Core יוצר ומחבר ביחד, ו-Spring Boot (שנלמד בהמשך הקורס) הוא בעיקר דרך להגדיר את Spring Core מהר ובלי לכתוב הרבה. לכן הנושא של הקובץ הזה הוא Spring Core: מי שמבין אותו, מבין איך עובד כל השאר.

ומה Spring Core עושה? במשפט אחד: הוא **יוצר בשבילנו את האובייקטים של האפליקציה ומחבר אותם זה לזה**. זה נשמע כמו משהו קטן, אז בואו נראה קודם למה בכלל צריך עזרה בדבר כזה.

## 1.2 שליטה מלאה: כל אובייקט יוצר את מה שהוא צריך

במערכת מונחית עצמים רגילה, מחלקה כמעט אף פעם לא עובדת לבד. היא **תלויה** במחלקות אחרות כדי לעשות את העבודה שלה. מכונית צריכה מנוע וגלגלים, ושירות שמקבל הזמנות צריך מישהו ששולח מיילים. הדרך הטבעית, זו שכולנו כותבים בלי לחשוב, היא שכשנוצר האובייקט (נגיד `Car`), הוא יוצר בעצמו, עם `new`, את האובייקטים שהוא תלוי בהם: מנוע, ארבעה גלגלים, נגן דיסקים.

```mermaid
flowchart TB
    CAR["Car"] -->|new| ENG["Engine"]
    CAR -->|new| W1["Wheel"]
    CAR -->|new| W2["Wheel"]
    CAR -->|new| W3["Wheel"]
    CAR -->|new| W4["Wheel"]
    CAR -->|new| CD["CD player"]
    BIKE["Bicycle"] -->|new| W5["Wheel"]
    BIKE -->|new| W6["Wheel"]
```

בקוד זה נראה ככה:

```java
public class Car {
    private final Engine engine = new Engine();
    private final List<Wheel> wheels = List.of(new Wheel(), new Wheel(), new Wheel(), new Wheel());
}
```

למצב הזה קוראים **שליטה מלאה** (full control): כל אובייקט שולט לגמרי בתלויות שלו. הוא מחליט **איזו** מחלקה ליצור, **איך** להגדיר אותה ו**מתי** ליצור אותה. נשמע הגיוני, לא? הוא צריך מנוע, אז הוא בונה לעצמו מנוע.

בדוגמאות של הקובץ הזה נעבוד עם משהו קצת יותר קרוב לעבודה של מפתחים: **חנות אונליין קטנה**. יש בה שירות של הזמנות, שירות של חשבוניות, שולחי הודעות (מייל, SMS), עגלת קניות ועוד. כל מחלקה בחנות היא **תפקיד** במערכת, ובסוף נראה איך Spring מרכיב את כל התפקידים האלה לאפליקציה אחת.

___

<h4 class="hd-exercise" id="ex-2-1">דוגמה 2.1 — שליטה מלאה</h4>

נתחיל מהחנות כמו שרובנו היינו כותבים אותה בלי לחשוב פעמיים. יש שירות הזמנות שצריך לשלוח ללקוח מייל אישור, אז הוא יוצר לעצמו שולח מיילים:

```java
public class EmailSender {
    private final String smtpServer;

    public EmailSender(String smtpServer) {
        this.smtpServer = smtpServer;
        System.out.println("EmailSender: connected to " + smtpServer);
    }

    public void send(String to, String text) {
        System.out.println("  [email via " + smtpServer + "] to " + to + ": " + text);
    }
}
```

```java
public class OrderService {
    // OrderService creates its own sender: it decides which class, and how to configure it
    private final EmailSender sender = new EmailSender("smtp.mystore.com");

    public void placeOrder(String customer, String product) {
        System.out.println("Order placed: " + product + " for " + customer);
        sender.send(customer, "Thanks for ordering " + product + "!");
    }
}
```

`InvoiceService`, ששולח חשבוניות, בנוי בדיוק אותו דבר: גם הוא עושה `new EmailSender("smtp.mystore.com")` לעצמו. ה-`main` יוצר את שני השירותים ומשתמש בהם:

```java
OrderService orders = new OrderService();
InvoiceService invoices = new InvoiceService();

orders.placeOrder("dana@mail.com", "Keyboard");
invoices.sendInvoice("dana@mail.com", 250);
```

```text
EmailSender: connected to smtp.mystore.com
EmailSender: connected to smtp.mystore.com
Order placed: Keyboard for dana@mail.com
  [email via smtp.mystore.com] to dana@mail.com: Thanks for ordering Keyboard!
Invoice issued: 250 NIS for dana@mail.com
  [email via smtp.mystore.com] to dana@mail.com: Your invoice: 250 NIS
```

הכול עובד. אבל תסתכלו על שתי השורות הראשונות בפלט: נפתחו **שני** חיבורים לשרת המייל, כי כל שירות יצר לעצמו שולח משלו. אין לנו דרך לגרום להם לחלוק שולח אחד, כי כל אחד מהם עושה `new` בתוך הקוד שלו.

ועכשיו כמה בקשות שיכולות להגיע מחר בבוקר. "לקוחות בישראל מעדיפים SMS": צריך לפתוח את `OrderService`, להחליף את הטיפוס של השדה ואת ה-`new`, ולקמפל מחדש. "שרת המייל עובר לכתובת אחרת": הכתובת כתובה בשני מקומות, בתוך שני שירותים שבכלל לא אמורים לדעת עליה. ו"תכתבו בדיקה ל-`placeOrder`": כל הרצה של הבדיקה תשלח מייל אמיתי, כי אין שום דרך להכניס ל-`OrderService` שולח אחר. שלוש הבעיות האלה הן בדיוק הצימוד הגבוה והפולימורפיזם החלש מהסעיף הבא, [[#ex-2-2|ובדוגמה 2.2]] נפתור את שלושתן.

## 1.3 הבעיות של שליטה "מלאה"

אז מה רע בזה ש-`Car` יוצר לעצמו מנוע? בקוד קטן, כלום. אבל ככל שהמערכת גדלה, צצות שתי בעיות גדולות.

הבעיה הראשונה היא **צימוד גבוה** (high coupling). `Car` "נעול" על `Engine` מסוים ועל `Wheel` מסוים. ומה אם נרצה לייצר מכוניות עם מנועים שונים, או עם גלגלים אחרים? נצטרך לשנות את הקוד של `Car` עצמו, או לשכפל אותו. ומה אם נרצה **להשתמש באותו מופע** בכמה מקומות? למשל, שכל הנוסעים במכונית ישמעו את אותה רשימת שירים מאותו נגן, ולא שכל אחד ייצור לעצמו נגן משלו. כשכל אובייקט עושה `new` בעצמו, אין לנו דרך לשתף מופע אחד. ולבסוף, **בדיקות**: כדי לבדוק את `Car` לבד, היינו רוצים להחליף את המנוע והגלגלים במנוע "מזויף" (mock) שקל לשלוט בו. אבל אי אפשר, כי `Car` יוצר את המנוע האמיתי בעצמו, בתוך הקוד שלו.

הבעיה השנייה היא **פולימורפיזם חלש** (poor polymorphism). כשהקוד כותב `new Engine()`, הוא תלוי במחלקה הקונקרטית, ולא בממשק. זה דוחף אותנו לעיצוב שמבוסס על **מימושים** (implementation-based design), ולא על **חוזים** (ממשקים). גם אם נגדיר ממשק `Engine` ונכתוב כמה מימושים שלו, השורה `new BoxEngine()` שבתוך `Car` עדיין קובעת מראש איזה מימוש ייבחר.

בחנות שלנו זה בדיוק מה שראינו [[#ex-2-1|בדוגמה 2.1]]: `OrderService` יודע שהוא שולח מיילים, יודע את הכתובת של שרת המייל, ואי אפשר לבדוק אותו בלי לשלוח מיילים אמיתיים. ו-`InvoiceService`, שיצר לעצמו שולח משלו, פתח חיבור שני לאותו שרת.

## 1.4 היפוך שליטה (IoC)

הפתרון נקרא **היפוך שליטה**, **Inversion of Control**, או בקיצור **IoC**. הרעיון פשוט: במקום שהאובייקט ישלוט בתלויות שלו (ייצור אותן בעצמו), **מישהו אחר** ידאג לו להן. השליטה עוברת מהאובייקט החוצה, ומכאן השם "היפוך".

יש שתי דרכים עיקריות להפוך את השליטה. הדרך הראשונה, הנפוצה יותר, היא **הזרקת תלויות** (Dependency Injection, או **DI**): במקום ש-`Car` יעשה `new` למנוע ולגלגלים, **נספק לו אותם מבחוץ**. מישהו אחר, נקרא לו "מפעל" (Factory), בונה את המנוע ואת הגלגלים ו"מזריק" אותם ל-`Car`, למשל דרך ה-constructor. עכשיו `Car` בכלל לא יודע אם הוא קיבל מנוע בוקסר (Box Engine) או מנוע אחר, ואם הגלגלים הם גלגלים בלי פנימית (tubeless) או רגילים. הוא רק יודע שיש לו `Engine` ו-`Wheel`-ים.

```mermaid
flowchart LR
    F["Factory"] -->|creates| E["Box Engine"]
    F -->|creates| W["Tubeless Wheel"]
    F -->|"injects engine + wheels"| C["Car"]
    C -.->|"knows only"| I1(["Engine interface"])
    C -.->|"knows only"| I2(["Wheel interface"])
    style F fill:#d6f5d6,stroke:#2a2,stroke-width:2px
```

הדרך השנייה היא **חיפוש תלויות** (Dependency Lookup): `Car` עדיין לא עושה `new`, אבל במקום לקבל את התלויות מבחוץ, הוא **הולך ומחפש אותן** במקום מרכזי אחר, מעין מאגר או **קונטיינר** (Container) שמחזיק את כל האובייקטים. "תן לי בבקשה מנוע". גם כאן ה-`Car` לא מחליט איזה מנוע יקבל, אבל הוא כן זה שיוזם את הבקשה, והוא כן מכיר את הקונטיינר.

```mermaid
flowchart LR
    subgraph CT["Container"]
        E["Box Engine"]
        W["Tubeless Wheel"]
    end
    C["Car"] -->|"give me an Engine"| CT
    C -->|"give me Wheels"| CT
```

ולכל אחת משתי הדרכים יש שני סוגים, וכדאי להכיר את כל התמונה:

```mermaid
flowchart TB
    IOC["IoC"] --> DI["Dependency Injection"]
    IOC --> DL["Dependency Lookup"]
    DI --> CI["Constructor Injection"]
    DI --> SI["Setter Injection"]
    DL --> DP["Dependency Pull"]
    DL --> CDL["Contextual Dependency Lookup"]
```

ב-**Constructor Injection**, כל התלויות של האובייקט מוזרקות **בזמן היצירה**, כארגומנטים של ה-constructor. ב-**Setter Injection**, התלויות מוזרקות **אחרי היצירה**, דרך מתודות `set...`. נרחיב על ההבדלים ביניהם [[spring/15-xml-beans|בפרק 15]].

ב-**Dependency Pull**, יש קונטיינר שמחזיק ומנהל את כל התלויות, והקוד שלנו ניגש אליו (ישירות או בעקיפין) ו"מושך" ממנו את מה שהוא צריך. נראה את זה ב-Spring כשנבקש אובייקטים מה-Application Context. ב-**Contextual Dependency Lookup**, שהוא פחות נפוץ, הכיוון הפוך: הקונטיינר עובר על כל האובייקטים שלו, קורא לכל אחד מהם במתודה מסוימת ונותן לו את עצמו כפרמטר, וכל אובייקט מחפש בקונטיינר את מה שהוא צריך. זו דרך מאוד **פולשנית** (intrusive): צריך לשנות את הקוד שלנו כך שיממש ממשקים מיוחדים של הקונטיינר, ולכן ב-Spring כמעט לא משתמשים בה.

> [!מושגים] מושגים
> **IoC (Inversion of Control)** — האובייקט לא שולט בתלויות שלו. מישהו אחר דואג לו להן.
>
> **Dependency Injection (DI)** — מישהו אחר יוצר את התלויות ונותן אותן לאובייקט, דרך ה-constructor או דרך setters.
>
> **Dependency Lookup** — האובייקט מבקש את התלויות שלו מקונטיינר מרכזי.
>
> **Container (קונטיינר)** — האובייקט שמחזיק את כל האובייקטים של האפליקציה ומנהל אותם.

אנלוגיה שעוזרת: חשבו על שף במסעדה. בשליטה מלאה, השף יוצא בבוקר לשוק, בוחר ירקות, קונה בשר וחוזר לבשל. בחיפוש תלויות, השף הולך למחסן של המסעדה ולוקח משם את מה שהוא צריך. בהזרקת תלויות, השף מגיע למטבח, וכל המצרכים כבר מחכים לו על השיש, חתוכים ומוכנים. הוא בכלל לא יודע מאיזה ספק הם הגיעו, והוא גם לא צריך לדעת. אם מחר המסעדה תחליף ספק עגבניות, השף לא ירגיש בזה.

___

<h4 class="hd-exercise" id="ex-2-2">דוגמה 2.2 — DI ידני עם מפעל משלנו</h4>

עדיין בלי Spring. הצעד הראשון הוא שהשירותים יכירו **ממשק**, ולא מחלקה מסוימת:

```java
public interface MessageSender {
    void send(String to, String text);
}
```

ל-`EmailSender` מהדוגמה הקודמת מוסיפים `implements MessageSender`, וכותבים לידו `SmsSender` שמממש את אותו ממשק. והצעד השני, העיקרי: `OrderService` כבר לא יוצר את השולח שלו. הוא **מקבל** אותו ב-constructor:

```java
public class OrderService {
    private final MessageSender sender;

    // the dependency comes from outside: OrderService only knows the interface
    public OrderService(MessageSender sender) {
        this.sender = sender;
    }

    public void placeOrder(String customer, String product) {
        System.out.println("Order placed: " + product + " for " + customer);
        sender.send(customer, "Thanks for ordering " + product + "!");
    }
}
```

`InvoiceService` משתנה באותה צורה. אבל רגע, אם אף שירות לא עושה `new`, מישהו אחר צריך לעשות את זה. בשביל זה נכתוב "מפעל" קטן, המקום **היחיד** באפליקציה שיודע איזה מימוש מחברים לאיזה שירות. זה בעצם קונטיינר שכתבנו בעצמנו:

```java
// A hand-made container: the only class that knows which implementation goes where
public class AppFactory {
    private static final MessageSender sender = new EmailSender("smtp.mystore.com");

    public static OrderService orderService() {
        return new OrderService(sender);
    }

    public static InvoiceService invoiceService() {
        return new InvoiceService(sender);
    }
}
```

וה-`main` כבר לא יוצר שירותים. הוא מבקש אותם מהמפעל:

```java
OrderService orders = AppFactory.orderService();
InvoiceService invoices = AppFactory.invoiceService();

orders.placeOrder("dana@mail.com", "Keyboard");
invoices.sendInvoice("dana@mail.com", 250);
```

```text
EmailSender: connected to smtp.mystore.com
Order placed: Keyboard for dana@mail.com
  [email via smtp.mystore.com] to dana@mail.com: Thanks for ordering Keyboard!
Invoice issued: 250 NIS for dana@mail.com
  [email via smtp.mystore.com] to dana@mail.com: Your invoice: 250 NIS
```

הפעם יש **חיבור אחד** לשרת, ששני השירותים חולקים. אז מה קיבלנו? בואו נעבור על שלוש הבקשות מהדוגמה הקודמת. כדי לעבור ל-SMS, משנים שורה אחת ב-`AppFactory` (‏`new SmsSender()` במקום `new EmailSender(...)`), ואף שירות לא יודע שמשהו השתנה. כתובת השרת כתובה במקום אחד בלבד. והבדיקה? עכשיו אפשר להעביר ל-`OrderService` שולח "מזויף" שלא שולח כלום, רק זוכר מה ביקשו ממנו לשלוח. וכיוון ש-`MessageSender` הוא ממשק עם מתודה אחת, אפשר לכתוב אותו כ-lambda:

```java
List<String> outbox = new ArrayList<>();
// a fake sender: remembers the messages instead of sending them
OrderService orders = new OrderService((to, text) -> outbox.add(to + " | " + text));

orders.placeOrder("dana@mail.com", "Keyboard");
System.out.println("Messages that would have been sent: " + outbox);
```

```text
Order placed: Keyboard for dana@mail.com
Messages that would have been sent: [dana@mail.com | Thanks for ordering Keyboard!]
```

אף מייל לא נשלח, ובכל זאת אפשר לבדוק בדיוק מה השירות ניסה לשלוח. זה כל הכוח של DI, בלי שורה אחת של Spring. מה ש-Spring יוסיף, [[spring/14-spring-core#ex-2-3|בדוגמה 2.3]], הוא שלא נצטרך לכתוב ולתחזק את `AppFactory` בעצמנו.

___

> [!פלשבקים מגיא רונן] פלשבקים מגיא רונן
> ב-.NET המודרני (ASP.NET Core) הזרקת תלויות בנויה לתוך הפריימוורק. רושמים את המימושים ב-`Program.cs`, למשל `builder.Services.AddSingleton<IMessageSender, EmailSender>();`, וכל מחלקה שמבקשת `IMessageSender` ב-constructor שלה מקבלת אותו אוטומטית. ה-`IServiceCollection` הזה הוא בדיוק ה"מפעל" מהדוגמה, והקונטיינר של Spring הוא המקבילה שלו בעולם של Java. ההבדל ההיסטורי הוא ש-Spring הגיע ראשון, בשנות האלפיים המוקדמות, כספרייה חיצונית, והקונטיינר של מיקרוסופט נכנס לפריימוורק עצמו רק ב-2016.

> [!לסיכום] לסיכום
> Spring הוא מטרייה של פרויקטים, ובבסיס של כולם יושב Spring Core. כשכל אובייקט יוצר את התלויות שלו בעצמו (שליטה מלאה), הקוד צמוד למימושים מסוימים, קשה לשתף מופעים, וקשה לבדוק כל חלק לבד. **IoC** הופך את השליטה: האובייקט מקבל את התלויות מבחוץ (**DI**, דרך constructor או setter) או מבקש אותן מקונטיינר (**Dependency Lookup**). ככה כל מחלקה מכירה רק ממשקים, ומקום אחד בלבד יודע מה מחובר למה.
