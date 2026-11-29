---
title: "Spring Core: הקונטיינר וה-Beans"
group: "Spring"
description: "הקונטיינר וה-Beans, קצת היסטוריה, שלוש דרכים להגדיר את Spring, reflection, והוספת Spring לפרויקט."
exercises:
  - n: "2.3"
    id: ex-2-3
---

## 2.1 מה זה Spring Core

![[spring-logo.png|220]]

[[02-spring/01-why-spring#ex-2-2|בדוגמה 2.2]] כתבנו בעצמנו "מפעל" קטן שיודע לבנות את האובייקטים ולחבר אותם. זה עבד, אבל דמיינו אפליקציה עם מאות מחלקות. המפעל יהפוך לקובץ ענק, ונצטרך לטפל בו בדברים שעוד לא חשבנו עליהם: באיזה סדר ליצור את האובייקטים? מה עושים כשאובייקט צריך לסגור חיבור כשהאפליקציה נגמרת? ומה אם חלק מהאובייקטים צריכים להיות משותפים וחלק לא?

**Spring Core** הוא המפעל הזה, בגרסה מקצועית. הוא **קונטיינר של אובייקטים**, ולאובייקטים שהוא מחזיק קוראים **Beans**. מה הוא עושה בשבילנו? הוא **מנהל את מחזור החיים** של ה-Beans שלו: יוצר אותם, מזריק להם את התלויות שלהם, ובסוף גם משמיד אותם. הוא **מממש הזרקת תלויות** (DI), והוא גם **מממש חיפוש תלויות** (Dependency Lookup). והוא **שולט ב-scope** של כל Bean: האם יש ממנו מופע אחד שכולם חולקים (singleton), או מופע חדש בכל פעם שמבקשים (prototype). ועוד הרבה דברים, שנגיע אליהם בהמשך.

רגע, Spring מממש גם Dependency Lookup? כן, אבל לא בצורה הקלאסית. ב-Spring, חיפוש תלויות קורה רק כשאנחנו, מהקוד שלנו, מבקשים Bean מה-Application Context במפורש (נראה את זה עוד מעט עם `getBean`). ה-Beans עצמם כמעט אף פעם לא מחפשים כלום. הם פשוט מקבלים את מה שהם צריכים בהזרקה.

## 2.2 קצת היסטוריה

![[spring-rod-johnson.jpg|200]]

את Spring המציא **רוד ג'ונסון** (Rod Johnson). ב-2002 הוא פרסם ספר בשם *Expert One-on-One J2EE Design and Development*, שבו הוא ביקר בחריפות את הדרך המסורבלת שבה פיתחו אז אפליקציות ארגוניות ב-Java (J2EE ו-EJB), וצירף לספר קוד של פריימוורק קטן שמראה איך אפשר לעשות את זה פשוט יותר. מהקוד הזה צמח Spring: ב-2003 הוא הפך לפרויקט קוד פתוח, ובמרץ 2004 יצאה גרסה 1.0. מאז הוא מפותח כפרויקט קוד פתוח, וגם היום, יותר מעשרים שנה אחר כך, הוא הפריימוורק הנפוץ ביותר לפיתוח צד שרת ב-Java.

המצגת מציינת שהפרויקט מפותח תחת חברת Pivotal. זה היה נכון כשהיא נכתבה, אבל החברות שמאחורי Spring התחלפו כמה פעמים: ג'ונסון הקים את Interface21, שהפכה ל-SpringSource ב-2007, שנקנתה על ידי VMware ב-2009. ב-2013 הפרויקט עבר ל-Pivotal, ב-2019 VMware קנתה את Pivotal וחזרה להחזיק בו, ומאז ש-Broadcom קנתה את VMware (2023), Spring נמצא תחתיה. הקוד עצמו נשאר קוד פתוח לאורך כל הדרך.

> [!הרחבה משעממת] הרחבה משעממת: למה "Spring"?
> בספר של ג'ונסון הפריימוורק עוד נקרא "Interface21". את השם Spring הציע אחד המפתחים הראשונים בפרויקט, והרעיון היה **אביב** אחרי ה"חורף" של J2EE: התחלה חדשה וקלילה אחרי שנים של קוד ארגוני כבד. אם תרצו לקרוא עוד על ההיסטוריה של Spring ושל Spring Boot, הערות הדובר מפנות ל[מאמר הזה ב-DZone](https://dzone.com/articles/history-of-spring-framework-spring-boot-framework).

## 2.3 הארכיטקטורה: Application Context ו-Beans

איך זה נראה מבפנים? במרכז יש את ה-**Application Context**, שהוא הקונטיינר עצמו (ה-IoC Container). בתוכו חיים ה-Beans: A, B, C, D וכן הלאה, ולחלקם יש קשרים ביניהם, למשל A צריך את B, ו-B צריך את C. כדי לדעת **אילו** Beans ליצור ו**איך** לחבר אותם, ה-Application Context קורא **הגדרות**: קובץ XML, קוד Java, או שילוב של שניהם. ובצד השני, הקוד שלנו (Java Code) פונה ל-Application Context ומקבל ממנו Beans מוכנים לשימוש.

```mermaid
flowchart LR
    CONF[/"Configuration<br/>XML or Java code"/] --> CTX
    subgraph CTX["Application Context (IoC container)"]
        A["Bean A"] --> B["Bean B"]
        B --> C["Bean C"]
        D["Bean D"]
        E["Bean E"] --> F["Bean F"]
        G["Bean G"]
        H["Bean H"]
    end
    APP[/"Our Java code"/] -->|"getBean(...)"| CTX
```

כמה מונחים שנשתמש בהם כל הזמן:

> [!מושגים] מושגים
> **Bean** — אובייקט (מופע) ש-Spring מנהל. Spring יוצר אותו ומשמיד אותו, מזריק לו את התלויות שלו, וקובע את ה-scope שלו (singleton או prototype). Bean לא חייב לעמוד בכללים של "Java Beans" הישנים (constructor ריק, getters ו-setters לכל שדה), זו סתם מחלקה רגילה.
>
> **Container (קונטיינר)** — הישות של Spring שמחזיקה בתוכה את ה-Beans עצמם. בדרך כלל פונים אליה דרך הממשק `ApplicationContext`, ולכן "קונטיינר" ו-"Application Context" הם כמעט מילים נרדפות.
>
> **Bean Definition** — ה"מתכון" של Bean: איזו מחלקה, איזה id, מה להזריק לו, איזה scope. Spring קורא את ההגדרות, ורק אחר כך יוצר מהן Beans.

ומה **לא** צריך להיות Bean? בדרך כלל, הנתונים עצמם. הזמנה של לקוח, מוצר בקטלוג או לקוח מסוים הם **מידע** שזורם במערכת, ונוצר ונעלם בזמן הריצה, תוך כדי שהאפליקציה עובדת. ה-Beans הם ה**תפקידים** הקבועים של המערכת: השירות שמקבל הזמנות, הרכיב ששולח מיילים, המחלקה ששומרת למסד הנתונים. זה עוזר לחשוב על Bean כמו על עובד בחנות: יש קופאי אחד, מחסנאי אחד ושליח אחד, ולכל אחד יש תפקיד. הלקוחות וההזמנות הם לא עובדים, הם מה שהעובדים מטפלים בו.

## 2.4 שלוש דרכים להגדיר את Spring

את ההגדרות של ה-Beans אפשר לתת ל-Spring בכמה דרכים, ונלמד את שלושתן לפי הסדר ההיסטורי שבו הן הופיעו:

```mermaid
flowchart LR
    X["XML<br/>(chapters 3-5)"] --> J["Java code: @Configuration<br/>(chapter 6)"] --> C["Java code: @Component<br/>(chapter 7)"]
```

הראשונה היא **קובץ XML**, שבו מתארים כל Bean בתגית. השנייה היא **מחלקת Java עם `@Configuration`**, שבה כל Bean הוא מתודה. והשלישית היא **`@Component`**, אנוטציה שמסמנים בה את המחלקות עצמן, ו-Spring מוצא אותן לבד. היום רוב הקוד החדש משתמש בשתי הדרכים האחרונות, אבל XML הוא הדרך הכי מפורשת לראות מה Spring עושה, ולכן נתחיל ממנו. כל מה שנלמד עליו נכון גם לשתי הדרכים האחרות, רק בתחביר אחר.

## 2.5 Reflection: איך Spring עושה את זה

איך בדיוק Spring יוצר אובייקט ממחלקה שהוא לא הכיר כשכתבו אותו? הרי כשמישהו כתב את Spring, המחלקה `OrderService` שלנו עוד לא הייתה קיימת. התשובה היא **Reflection**: היכולת של Java לחשוף את המטא-דאטה (metadata) של מחלקה בזמן ריצה.

בואו נעשה סדר בשלוש רמות. יש את **המידע** עצמו: מופע של `Person` עם id 7, השם "דנה" וכתובת כלשהי. מעליו יש את **המחלקה** `Person`, שמגדירה שלכל אדם יש `id` מסוג `int`, `name` מסוג `String`, וכמה מתודות כמו `getId()` ו-`getName()`. ומעל שתיהן יש **מחלקה שמתארת מחלקות**: `Class`. האובייקט `Person.class` הוא מופע של `Class`, ובתוכו יש מערכים של כל השדות (`Field[]`), כל המתודות (`Method[]`), כל ה-constructors (`Constructor[]`), הממשקים שהמחלקה מממשת, מחלקת האב שלה, ועוד.

```mermaid
flowchart LR
    D["Data (instance)<br/>id = 7<br/>name = Dana"] -->|"is an instance of"| P["class Person<br/>int id, String name<br/>getId(), getName()"]
    P -->|"is described by"| PC["Person.class<br/>Field[], Method[],<br/>Constructor[], interfaces,<br/>superclass"]
```

ועם `Class` אפשר לעשות הכול, החל משם של מחלקה בתוך מחרוזת: לטעון את המחלקה, ליצור ממנה מופע, למצוא מתודה לפי שם ולהפעיל אותה:

```java
// everything starts from a String, exactly like class="..." in the XML
Class<?> type = Class.forName("mta.patmal.spring.di.EmailSender");

Object sender = type.getConstructor(String.class).newInstance("smtp.mystore.com");
Method send = type.getMethod("send", String.class, String.class);
send.invoke(sender, "dana@mail.com", "Created with reflection");

System.out.println(type.getSimpleName() + " implements " + Arrays.toString(type.getInterfaces()));
```

```text
EmailSender: connected to smtp.mystore.com
  [email via smtp.mystore.com] to dana@mail.com: Created with reflection
EmailSender implements [interface mta.patmal.spring.di.MessageSender]
```

שימו לב שבשום מקום בקוד לא כתבנו `new EmailSender(...)`, ובכל זאת נוצר `EmailSender` ונשלח מייל. זה בדיוק מה ש-Spring עושה, רק בהרבה יותר גדול: הוא קורא מההגדרות את שם המחלקה כמחרוזת, יוצר ממנה מופע ב-reflection, מוצא את ה-setters לפי השמות שלהם ומפעיל אותם. **כל** היכולות של Spring מבוססות על reflection. וזה גם מסביר הרבה מהשגיאות שנראה בהמשך: כש-Spring לא מוצא מתודה בשם שכתבנו, הוא לא יכול לדעת את זה בזמן קומפילציה, אלא רק כשהוא מנסה ליצור את ה-Bean.

> [!פלשבקים מגיא רונן] פלשבקים מגיא רונן
> ב-C# זה כמעט אחד לאחד: `Type.GetType("MyStore.EmailSender")` הוא `Class.forName`, האובייקט `typeof(EmailSender)` הוא `EmailSender.class`, ו-`Activator.CreateInstance(type, "smtp.mystore.com")` יוצר מופע. גם `type.GetMethod("Send").Invoke(...)` עובד בדיוק כמו `getMethod(...).invoke(...)`. הקונטיינר של ASP.NET Core משתמש באותו מנגנון כדי למצוא את ה-constructor של מחלקה ולהזריק לו את מה שהוא צריך.

## 2.6 איך מוסיפים את Spring לפרויקט

עכשיו כשאנחנו מכירים Maven, החלק הזה קל. Spring מופץ דרך Maven Central, ומה שצריך הוא תלות אחת:

```text
Group:    org.springframework
Artifact: spring-context
Version:  7.1.0
```

`spring-context` הוא ה-artifact שמכיל את ה-Application Context, והוא מושך איתו טרנזיטיבית את שאר החלקים של Spring Core: `spring-core`, `spring-beans`, `spring-aop` ו-`spring-expression` (וגם את `commons-logging`, שדרכו Spring כותב ללוג). ב-`pom.xml` זה נראה ככה:

```xml
<properties>
    <maven.compiler.release>21</maven.compiler.release>
    <!-- keep parameter names in the bytecode; we'll see why in example 2.5 -->
    <maven.compiler.parameters>true</maven.compiler.parameters>
</properties>

<dependencies>
    <dependency>
        <groupId>org.springframework</groupId>
        <artifactId>spring-context</artifactId>
        <version>7.1.0</version>
    </dependency>
</dependencies>
```

> [!שימו לב] שימו לב: הגרסה בשקף
> בשקף כתוב שהגרסה היא `7.0.10` "נכון לנובמבר 2026", והקישור בשקף מוביל בכלל לדף של `7.0.2`. בפועל, ב-19 בנובמבר 2026 יצאו שתי גרסאות: `7.0.11` ו-**`7.1.0`**, שהיא הגרסה האחרונה כרגע. כל הדוגמאות כאן נבדקו עם `7.1.0`. ההבדלים בין 7.0 ל-7.1 לא נוגעים לשום דבר בקובץ הזה, אז כל גרסה של Spring 7 תעבוד. Spring 7 דורש לפחות Java 17.

___

<h4 class="hd-exercise" id="ex-2-3">דוגמה 2.3 — מ-DI ידני ל-Spring</h4>

הפעם המחלקות לא משתנות בכלל: `MessageSender`, ‏`EmailSender`, ‏`SmsSender`, ‏`OrderService` ו-`InvoiceService` נשארים בדיוק כמו [[02-spring/01-why-spring#ex-2-2|בדוגמה 2.2]]. מה שמשתנה הוא **מי** בונה אותם. במקום `AppFactory`, נותנים ל-Spring קובץ XML שמתאר את אותם חיבורים. קודם מוסיפים ל-`pom.xml` את התלות [[#2.6 איך מוסיפים את Spring לפרויקט|מסעיף 2.6]]:

```xml
<dependency>
    <groupId>org.springframework</groupId>
    <artifactId>spring-context</artifactId>
    <version>7.1.0</version>
</dependency>
```

ואז כותבים את ה-XML, בקובץ `src/main/resources/store-beans.xml`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<beans xmlns="http://www.springframework.org/schema/beans"
       xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
       xsi:schemaLocation="http://www.springframework.org/schema/beans
                           https://www.springframework.org/schema/beans/spring-beans.xsd">

    <bean id="emailSender" class="mta.patmal.spring.di.EmailSender">
        <constructor-arg value="smtp.mystore.com"/>
    </bean>

    <bean id="smsSender" class="mta.patmal.spring.di.SmsSender"/>

    <bean id="orderService" class="mta.patmal.spring.di.OrderService">
        <constructor-arg ref="emailSender"/>
    </bean>

    <bean id="invoiceService" class="mta.patmal.spring.di.InvoiceService">
        <constructor-arg ref="emailSender"/>
    </bean>
</beans>
```

אפשר לקרוא את הקובץ הזה כמעט כמו את `AppFactory`: יש Bean בשם `emailSender`, שנוצר מהמחלקה `EmailSender` עם הארגומנט `"smtp.mystore.com"`. יש Bean בשם `smsSender`. ו-`orderService` נוצר עם `ref` ל-`emailSender`, כלומר מקבל ב-constructor את **ה-Bean** שה-id שלו הוא `emailSender`. על כל הפרטים של התחביר נעבור [[02-spring/03-xml-beans|בפרק 15]].

ה-`main` יוצר Application Context מהקובץ, ומבקש ממנו את השירותים:

```java
ApplicationContext ctx = new ClassPathXmlApplicationContext("store-beans.xml");
System.out.println("--- context is ready ---");

OrderService orders = ctx.getBean("orderService", OrderService.class);
InvoiceService invoices = ctx.getBean("invoiceService", InvoiceService.class);

orders.placeOrder("dana@mail.com", "Keyboard");
invoices.sendInvoice("dana@mail.com", 250);
```

מריצים מהטרמינל (או עם הכפתור הירוק ב-IntelliJ):

```bash
mvn -q compile exec:java -Dexec.mainClass=mta.patmal.spring.di.SpringMain
```

```text
EmailSender: connected to smtp.mystore.com
SmsSender: ready
--- context is ready ---
Order placed: Keyboard for dana@mail.com
  [email via smtp.mystore.com] to dana@mail.com: Thanks for ordering Keyboard!
Invoice issued: 250 NIS for dana@mail.com
  [email via smtp.mystore.com] to dana@mail.com: Your invoice: 250 NIS
```

שימו לב לכמה דברים בפלט. שני השירותים עובדים עם אותו שולח, ונפתח רק חיבור אחד לשרת, בדיוק כמו עם המפעל הידני. כל ה-Beans נוצרו **לפני** השורה `context is ready`, כלומר כבר בשורה שיצרה את ה-Application Context. ו-`SmsSender` נוצר גם הוא, למרות שאף אחד לא משתמש בו. נבין למה [[02-spring/04-scope-and-autowire#4.5 אתחול עצל (Lazy Initialization)|בסעיף 4.5]].

ועכשיו הבקשה של "לקוחות מעדיפים SMS". ב-XML משנים מילה אחת, ב-Bean של `orderService`:

```xml
<constructor-arg ref="smsSender"/>
```

מריצים שוב, **בלי לשנות שורה של Java**:

```text
EmailSender: connected to smtp.mystore.com
SmsSender: ready
--- context is ready ---
Order placed: Keyboard for dana@mail.com
  [sms] to dana@mail.com: Thanks for ordering Keyboard!
Invoice issued: 250 NIS for dana@mail.com
  [email via smtp.mystore.com] to dana@mail.com: Your invoice: 250 NIS
```

ההזמנות יוצאות עכשיו ב-SMS, והחשבוניות ממשיכות במייל. אז מה Spring נתן לנו מעבר למפעל הידני? כרגע, בעיקר את זה שלא כתבנו מפעל. אבל בפרקים הבאים נראה שהוא יודע הרבה יותר: לקבוע אילו אובייקטים משותפים ואילו לא, לאתחל ולסגור אותם בזמן הנכון, ולמצוא את החיבורים בעצמו.

___

> [!לסיכום] לסיכום
> **Spring Core** הוא קונטיינר (ה-**Application Context**) שמחזיק אובייקטים שנקראים **Beans**: הוא יוצר אותם, מזריק להם תלויות, קובע את ה-scope שלהם ומשמיד אותם בסוף. Beans הם התפקידים הקבועים של המערכת (שירותים, שולחים, מאגרים), לא הנתונים שזורמים בה. את ההגדרות נותנים ב-XML, במחלקת `@Configuration` או עם `@Component`, ו-Spring מממש אותן בעזרת **reflection**. כדי להשתמש ב-Spring מוסיפים תלות ב-`org.springframework:spring-context`.
