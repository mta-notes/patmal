---
title: "הגדרת Beans ב-XML"
group: "Spring"
description: "קובץ ההגדרות, getBean, Setter ו-Constructor Injection, ref, Bean אנונימי ואוספים."
exercises:
  - n: "2.4"
    id: ex-2-4
  - n: "2.5"
    id: ex-2-5
  - n: "2.6"
    id: ex-2-6
---

## 3.1 קובץ ההגדרות ב-XML

הדרך הראשונה, והוותיקה ביותר, להגיד ל-Spring אילו Beans ליצור היא קובץ XML. הכללים פשוטים. האלמנט שעוטף הכול (root element) הוא `<beans>`, ובתוכו יש רשימה של אלמנטים מסוג `<bean>`, אחד לכל Bean. לכל Bean יש **id ייחודי**, שדרכו נפנה אליו, ו-**class**, השם המלא של מחלקת ה-Java ש-Spring ינהל:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<beans xmlns="http://www.springframework.org/schema/beans"
       xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
       xsi:schemaLocation="http://www.springframework.org/schema/beans
                           https://www.springframework.org/schema/beans/spring-beans.xsd">

    <bean id="emailSender" class="mta.patmal.spring.di.EmailSender">
        <constructor-arg value="smtp.mystore.com"/>
    </bean>
</beans>
```

כמו ב-`pom.xml`, את שורות ה-`xmlns` וה-`schemaLocation` אף אחד לא כותב בעל-פה: מעתיקים אותן מקובץ קיים או מהתיעוד של Spring. הן מצביעות על ה-XSD של Spring, וזה מה שמאפשר ל-IntelliJ להשלים תגיות ולסמן טעויות, ול-Spring לבדוק שהקובץ תקין לפני שהוא מתחיל ליצור Beans.

כל `<bean>` מתאים לקוד Java מסוים: ה-`class` אומר ל-Spring איזו מחלקה ליצור (ב-reflection, כמו שראינו [[02-spring/02-spring-core#2.5 Reflection: איך Spring עושה את זה|בסעיף 2.5]]), וה-`id` הוא השם שבו נבקש אותו אחר כך. את הקובץ שמים בדרך כלל ב-`src/main/resources`, וככה הוא נכנס ל-classpath ו-Spring יכול למצוא אותו.

## 3.2 לשלוף Bean מה-Application Context

כדי לקבל Beans, צריך קודם כול ליצור את ה-`ApplicationContext`, שהוא ה"סוס" המרכזי של Spring: הוא מייצג את קונטיינר ה-IoC ומחזיק את כל ה-Beans. אחד המימושים שלו, `ClassPathXmlApplicationContext`, מקבל שם של קובץ XML, מחפש אותו ב-classpath, קורא ממנו את ההגדרות, ויוצר את ה-Beans:

```java
ApplicationContext ctx = new ClassPathXmlApplicationContext("sender-beans.xml");
```

עכשיו אפשר לבקש Bean עם `getBean`. הדרך המומלצת היא **לפי ה-id**, יחד עם הטיפוס שאנחנו מצפים לקבל (ככה לא צריך לעשות casting):

```java
MessageSender sender = ctx.getBean("emailSender", MessageSender.class);
```

ואפשר גם לבקש **רק לפי טיפוס**, מחלקה או ממשק. אם יש בדיוק Bean אחד שמתאים, Spring יודע לבד איזה להביא:

```java
MessageSender sender = ctx.getBean(MessageSender.class);
```

אבל מה קורה כשיש שניים? אז אין ל-Spring דרך לנחש, והוא נכשל. נראה את זה בדוגמה הבאה.

___

<h4 class="hd-exercise" id="ex-2-4">דוגמה 2.4 — Application Context מינימלי</h4>

הפעם נחזור לבסיס: קובץ XML עם Bean אחד בלבד, בשם `sender-beans.xml`:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<beans xmlns="http://www.springframework.org/schema/beans"
       xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
       xsi:schemaLocation="http://www.springframework.org/schema/beans
                           https://www.springframework.org/schema/beans/spring-beans.xsd">

    <bean id="emailSender" class="mta.patmal.spring.di.EmailSender">
        <constructor-arg value="smtp.mystore.com"/>
    </bean>
</beans>
```

נשלוף את ה-Bean בשתי הדרכים, לפי id ולפי טיפוס, ונבדוק אם קיבלנו את אותו אובייקט:

```java
ApplicationContext ctx = new ClassPathXmlApplicationContext("sender-beans.xml");

// by id (recommended): the id from the XML, and the type we expect back
MessageSender byId = ctx.getBean("emailSender", MessageSender.class);
// by type only: works as long as exactly one bean matches
MessageSender byType = ctx.getBean(MessageSender.class);

byId.send("dana@mail.com", "Hello from Spring");
System.out.println("Same object? " + (byId == byType));
```

```text
EmailSender: connected to smtp.mystore.com
  [email via smtp.mystore.com] to dana@mail.com: Hello from Spring
Same object? true
```

שימו לב שביקשנו `MessageSender`, ממשק, ולא `EmailSender`. ‏Spring מצא את ה-Bean היחיד שמממש אותו. ו-`true` בשורה האחרונה אומר ששתי הבקשות החזירו **אותו אובייקט**. למה? נגיע לזה [[02-spring/04-scope-and-autowire#4.1 Scope: כמה מופעים יש ל-Bean|בסעיף 4.1]].

ומה Spring עושה מאחורי הקלעים? הוא כותב את זה ללוג, רק שכברירת מחדל לא רואים כלום. Spring 7 כותב ללוג דרך Apache Commons Logging, שמזהה לבד איזו ספריית לוגים יש בפרויקט. נוסיף ל-`pom.xml` את Log4j 2:

```xml
<dependency>
    <groupId>org.apache.logging.log4j</groupId>
    <artifactId>log4j-core</artifactId>
    <version>2.26.1</version>
</dependency>
```

ואת קובץ ההגדרות שלו, `src/main/resources/log4j2.xml`, שבו כל מה שמגיע מ-`org.springframework` נכתב ברמת `DEBUG`:

```xml
<Configuration status="warn">
    <Appenders>
        <Console name="Console" target="SYSTEM_OUT">
            <PatternLayout pattern="%-5level %logger{1} - %msg%n"/>
        </Console>
    </Appenders>
    <Loggers>
        <Logger name="org.springframework" level="DEBUG"/>
        <Root level="INFO">
            <AppenderRef ref="Console"/>
        </Root>
    </Loggers>
</Configuration>
```

מריצים שוב:

```text
DEBUG ClassPathXmlApplicationContext - Refreshing org.springframework.context.support.ClassPathXmlApplicationContext@14dd9eb7
DEBUG XmlBeanDefinitionReader - Loaded 1 bean definitions from class path resource [sender-beans.xml]
DEBUG DefaultListableBeanFactory - Creating shared instance of singleton bean 'emailSender'
EmailSender: connected to smtp.mystore.com
  [email via smtp.mystore.com] to dana@mail.com: Hello from Spring
Same object? true
```

שלוש שורות, ושלושה שלבים. ה-Application Context מתחיל לעלות ("Refreshing"), קורא מה-XML **הגדרה** אחת של Bean ("Loaded 1 bean definitions"), ורק אז יוצר ממנה Bean: "Creating shared instance of singleton bean". את ההבדל בין הגדרה לבין Bean, ואת המילים "shared" ו-"singleton", נפגוש שוב בהמשך. אם הלוג המפורט מפריע, מחזירים את הרמה ל-`WARN`, ואז Spring כותב רק אזהרות ושגיאות. בשאר הדוגמאות נשאיר אותה ככה.

ועכשיו נשבור משהו. נוסיף לקובץ Bean שני שמממש את אותו ממשק:

```xml
<bean id="smsSender" class="mta.patmal.spring.di.SmsSender"/>
```

השליפה לפי id עדיין עובדת, אבל השליפה לפי טיפוס כבר לא:

```text
EmailSender: connected to smtp.mystore.com
SmsSender: ready
Exception in thread "main" org.springframework.beans.factory.NoUniqueBeanDefinitionException: No qualifying bean of type 'mta.patmal.spring.di.MessageSender' available: expected single matching bean but found 2: emailSender,smsSender
```

ההודעה ברורה: ביקשנו "את ה-`MessageSender`", ויש שניים, `emailSender` ו-`smsSender`. ל-Spring אין דרך לדעת לאיזה התכוונו, אז הוא לא מנחש. זו בדיוק הסיבה ששליפה לפי id היא הדרך המומלצת: היא ממשיכה לעבוד גם כשמישהו מוסיף Bean חדש מאותו טיפוס.

## 3.3 Setter Injection

עד עכשיו ה-Beans שלנו היו פשוטים. מה אם צריך להגדיר להם ערכים? הדרך הראשונה היא **Setter Injection**: אחרי ש-Spring יוצר את האובייקט (עם constructor ריק), הוא קורא ל-setters שלו. ב-XML עושים את זה עם התגית `<property>`:

```xml
<bean id="shippingCalculator" class="mta.patmal.spring.xml.ShippingCalculator">
    <property name="fee" value="25"/>
    <property name="freeAbove" value="200"/>
</bean>
```

ה-`name` הוא שם ה"שדה" שיש לו setter במחלקה. אם כתוב `name="freeAbove"`, Spring מצפה למצוא מתודה בשם `setFreeAbove(...)`, עם אות ראשונה גדולה אחרי ה-`set`. וה-`value` הוא הערך שיועבר ל-setter. שימו לב שב-XML הכול מחרוזות, אבל Spring **ממיר את הערך לטיפוס הנכון** לבד: `"200"` יהפוך ל-`int` אם ה-setter מקבל `int`, ו-`"EXPRESS"` יהפוך לערך של enum אם ה-setter מקבל enum.

וזה הזמן לזכור את [[02-spring/02-spring-core#2.5 Reflection: איך Spring עושה את זה|סעיף 2.5]]: Spring מסתמך על **התאמה בין שמות של מתודות**. אין שום קשר בין `name="freeAbove"` לבין שם השדה הפרטי בתוך המחלקה. מה שקובע הוא שיש מתודה בשם `setFreeAbove`. וכיוון שזה קורה ב-reflection, טעות הקלדה בשם לא תיתפס בקומפילציה, אלא רק כשהאפליקציה עולה.

## 3.4 Constructor Injection

ומה אם למחלקה **אין** constructor ריק? למשל, `EmailSender` שחייב לקבל כתובת שרת ופורט כבר ביצירה. במקרה כזה **חייבים** להגיד ל-Spring אילו ארגומנטים להעביר ל-constructor, וזה נעשה עם `<constructor-arg>`:

```xml
<bean id="emailSender" class="mta.patmal.spring.xml.EmailSender">
    <constructor-arg name="host" value="smtp.mystore.com"/>
    <constructor-arg name="port" value="587"/>
</bean>
```

יש שתי דרכים להגיד ל-Spring **איזה** ארגומנט זה. אפשר להפנות לארגומנט **לפי השם שלו** עם `name`, כמו למעלה. ואפשר להפנות אליו **לפי המיקום שלו** עם `index`, כשהספירה מתחילה מ-0:

```xml
<bean id="backupSender" class="mta.patmal.spring.xml.EmailSender">
    <constructor-arg index="0" value="smtp.backup.com"/>
    <constructor-arg index="1" value="25"/>
</bean>
```

ובשני המקרים, את הערך עצמו נותנים עם `value`. ואפשר כמובן לשלב: ליצור Bean עם constructor-arg-ים, ואחר כך להשלים לו עוד ערכים עם `<property>`. נראה את זה [[#ex-2-5|בדוגמה 2.5]], ונראה בה גם מלכודת אחת ב-`name` ששווה להכיר.

## 3.5 הפניה ל-Bean אחר: ref

`value` מתאים להזרקה של ערכים "פשוטים": מספרים, מחרוזות, ערכים בוליאניים וכדומה (`Integer`, `Double`, `Float`, `Boolean`, `String`...). אבל בדרך כלל, מה שבאמת מעניין הוא **קשר בין Beans**. כשמחלקה A תלויה במחלקה B, שתיהן מוגדרות כ-Beans, ובמקום `value` משתמשים ב-**`ref`**, שמצביע על ה-**id** של Bean אחר:

```xml
<bean id="orderService" class="mta.patmal.spring.xml.OrderService">
    <constructor-arg ref="emailSender"/>
</bean>
```

ו-`ref` עובד בדיוק אותו דבר גם ב-Setter Injection:

```xml
<bean id="reportService" class="mta.patmal.spring.xml.ReportService">
    <property name="sender" ref="emailSender"/>
</bean>
```

ההבדל בין `value` ל-`ref` קריטי: `value="emailSender"` היה מעביר את **המחרוזת** "emailSender", ו-`ref="emailSender"` מעביר את **האובייקט** שה-id שלו הוא `emailSender`.

> [!tip] טיפ: ה-namespace בשם `p`
> יש גם תחביר מקוצר, בלי תגיות `<property>`: מוסיפים ל-`<beans>` את ה-namespace ‏`xmlns:p="http://www.springframework.org/schema/p"`, וכותבים את ה-properties כמאפיינים של ה-`<bean>` עצמו, למשל `<bean id="emailSender" class="..." p:from="orders@mystore.com"/>`. כשהערך הוא Bean אחר, מוסיפים לשם הסיומת `-ref`: ‏`p:sender-ref="emailSender"`. בלי הסיומת, `p:sender="emailSender"` היה מעביר את המחרוזת ולא את ה-Bean, בדיוק כמו ההבדל בין `value` ל-`ref`.

## 3.6 Bean אנונימי

לפעמים Bean קיים **רק בשביל Bean אחר**: אף אחד חוץ ממנו לא צריך אותו, ואין טעם לתת לו שם. במקרה כזה אפשר להגדיר אותו **בתוך** ה-Bean שמשתמש בו, כ-Bean מקונן (nested), בלי `id`:

```xml
<bean id="expressOrderService" class="mta.patmal.spring.xml.OrderService">
    <constructor-arg>
        <bean class="mta.patmal.spring.xml.SmsSender"/>
    </constructor-arg>
</bean>
```

ה-`SmsSender` הזה שייך רק ל-`expressOrderService`. אי אפשר להפנות אליו עם `ref` מ-Bean אחר, ואי אפשר לבקש אותו מה-Application Context לפי שם. זה דומה למחלקה אנונימית ב-Java: משהו שמוגדר בדיוק במקום שבו משתמשים בו.

## 3.7 Setter או Constructor?

אז מתי להשתמש בכל אחת מהדרכים? לכל אחת יש סיבות טובות.

למה להעדיף **Setter Injection**? קודם כול, הוא מאפשר **להגדיר את ה-Bean מחדש** אחרי שנוצר, כי אפשר לקרוא ל-setter שוב. שנית, כשיש **הרבה ארגומנטים**, constructor עם שמונה פרמטרים נהיה מייגע ומבלבל, ועם setters כל ערך מקבל שם ברור. ושלישית, כשחלק מה-properties הם **אופציונליים**: מה שלא הוגדר פשוט נשאר עם ערך ברירת המחדל.

למה להעדיף **Constructor Injection**? כשאובייקט **חייב להיווצר במצב מלא ותקין**. אם `OrderService` לא יכול לעבוד בלי `MessageSender`, עדיף שלא יהיה אפשר ליצור אותו בלי אחד. עם setter, יש רגע (ולפעמים יותר מרגע) שבו האובייקט קיים אבל עוד חסרה לו תלות. ובנוסף, כשרוצים שהאובייקט יהיה **immutable** (שדות `final` שלא משתנים), למשל כדי לקבל thread safety, אין ברירה: שדה `final` אפשר לאתחל רק ב-constructor.

השורה התחתונה של המצגת: **אזור אפור**. בודקים כל מקרה לפי הצרכים שלו. בפועל, ההמלצה של Spring עצמו היום היא Constructor Injection לתלויות חובה, ו-Setter Injection לתלויות אופציונליות. וזה בדיוק השילוב שנראה בדוגמה הבאה: השולח מגיע ב-constructor, כי בלעדיו אין שירות, ודמי המשלוח מגיעים ב-setter, כי יש להם ברירת מחדל.

___

<h4 class="hd-exercise" id="ex-2-5">דוגמה 2.5 — Constructor ו-Setter Injection</h4>

ה-`EmailSender` של הדוגמה הזו צריך שני דברים כדי להתקיים, שרת ופורט, ולכן הם מגיעים ב-constructor. כתובת השולח, לעומת זאת, היא אופציונלית (יש לה ברירת מחדל), ולכן היא מגיעה ב-setter:

```java
public class EmailSender implements MessageSender {
    private final String host;
    private final int port;
    private String from = "noreply@mystore.com";

    public EmailSender(String host, int port) {
        this.host = host;
        this.port = port;
    }

    public void setFrom(String from) {
        this.from = from;
    }

    @Override
    public void send(String to, String text) {
        System.out.println("  [email " + host + ":" + port + ", from " + from + "] to " + to + ": " + text);
    }
}
```

`OrderService` בנוי באותו היגיון: בלי שולח אין שירות, אז השולח ב-constructor. דמי המשלוח הם הגדרה, אז הם ב-setter:

```java
public class OrderService {
    private final MessageSender sender;
    private int shippingFee;

    public OrderService(MessageSender sender) {
        this.sender = sender;
    }

    public void setShippingFee(int shippingFee) {
        this.shippingFee = shippingFee;
    }

    public void placeOrder(String customer, String product, int price) {
        int total = price + shippingFee;
        System.out.println("Order placed: " + product + " for " + customer + ", total " + total);
        sender.send(customer, "Your " + product + " is on its way. Total: " + total + " NIS");
    }
}
```

וה-XML, `injection-beans.xml`, משתמש בכל מה שראינו בפרק:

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

<bean id="expressOrderService" class="mta.patmal.spring.xml.OrderService">
    <constructor-arg>
        <bean class="mta.patmal.spring.xml.SmsSender"/>
    </constructor-arg>
    <property name="shippingFee" value="60"/>
</bean>
```

`emailSender` נוצר עם שני constructor-arg לפי שם, ואז מקבל `from` ב-setter. `orderService` מקבל ב-constructor הפניה (`ref`) ל-`emailSender`, ואת דמי המשלוח ב-setter. ו-`expressOrderService` הוא Bean נוסף **מאותה מחלקה**, עם הגדרות אחרות: שולח SMS אנונימי משלו, שאף Bean אחר לא יכול להשתמש בו, ודמי משלוח גבוהים יותר. ה-`main` משתמש בשניהם:

```java
ApplicationContext ctx = new ClassPathXmlApplicationContext("injection-beans.xml");

ctx.getBean("orderService", OrderService.class).placeOrder("dana@mail.com", "Keyboard", 250);
ctx.getBean("expressOrderService", OrderService.class).placeOrder("054-1234567", "Mouse", 90);
```

```text
Order placed: Keyboard for dana@mail.com, total 275
  [email smtp.mystore.com:587, from orders@mystore.com] to dana@mail.com: Your Keyboard is on its way. Total: 275 NIS
Order placed: Mouse for 054-1234567, total 150
  [sms] to 054-1234567: Your Mouse is on its way. Total: 150 NIS
```

הכול הגיע למקום הנכון: `"587"` הפך ל-`int`, ‏`from` הוחלף, ולכל שירות יש שולח ודמי משלוח משלו.

ועכשיו, המלכודת שהבטחתי. נחליף את הסדר של שני ה-constructor-arg ב-XML, קודם `port` ואחר כך `host`. הרי נתנו לכל אחד מהם `name`, אז הסדר לא אמור לשנות, נכון? אם מקמפלים בלי שום הגדרה מיוחדת, זה מה שקורה:

```text
Exception in thread "main" org.springframework.beans.factory.UnsatisfiedDependencyException: Error creating bean with name 'emailSender' defined in class path resource [injection-beans.xml]: Unsatisfied dependency expressed through constructor parameter 1: Could not convert argument value of type [java.lang.String] to required type [int]: Failed to convert value of type 'java.lang.String' to required type 'int'; For input string: "smtp.mystore.com"
```

(לפני השורה הזו Spring כותב את אותה הודעה גם ללוג, בשורה שמתחילה ב-`WARN`. בכל השגיאות של עליית הקונטיינר מכאן והלאה אשמיט אותה, ואת ה-stack trace, ואשאיר רק את השורה של ה-exception.) ‏Spring ניסה להכניס את `"smtp.mystore.com"` לפרמטר השני, ה-`int`. כלומר הוא **התעלם מה-`name`** והלך לפי הסדר. למה? כי שמות של פרמטרים לא נשמרים ב-bytecode כברירת מחדל: הקומפיילר זורק אותם, ו-Spring, שעובד ב-reflection, פשוט לא יודע איך קוראים לפרמטרים של ה-constructor. מה שגרם לגרסה הקודמת לעבוד הוא שבמקרה כתבנו את הארגומנטים בסדר הנכון.

הפתרון הוא להגיד לקומפיילר לשמור את השמות, עם הדגל `-parameters`. ב-Maven זה property אחד ב-`pom.xml` (וזו הסיבה שהוספנו אותו כבר [[02-spring/02-spring-core#2.6 איך מוסיפים את Spring לפרויקט|בסעיף 2.6]]):

```xml
<properties>
    <maven.compiler.parameters>true</maven.compiler.parameters>
</properties>
```

אחרי `mvn clean compile`, אותו XML עם הסדר ההפוך עובד, ומדפיס בדיוק את הפלט התקין שלמעלה. אפשר גם לראות את ההבדל ב-bytecode עצמו: `javap -v target/classes/mta/patmal/spring/xml/EmailSender.class` מראה טבלה בשם `MethodParameters` רק כשמקמפלים עם הדגל.

> [!שימו לב] שימו לב: `name` בלי `-parameters`
> עד Spring 6.0, ‏Spring ידע לחלץ שמות של פרמטרים גם בלי `-parameters`, מתוך מידע ה-debug שהקומפיילר משאיר. היכולת הזו הוסרה ב-Spring 6.1, ולכן מדריכים ישנים, ואפילו קוד שעבד לכם פעם, יכולים להתנהג אחרת היום. ‏Spring Boot מוסיף את הדגל אוטומטית, אבל בפרויקט Maven רגיל צריך להוסיף אותו בעצמכם. אם אתם לא בטוחים, `index` עובד תמיד.

ולסיום, בואו נראה מה קורה כשמתבלבלים בשם של **property**. נכתוב `name="shippingfee"`, עם f קטנה:

```text
Exception in thread "main" org.springframework.beans.factory.BeanCreationException: Error creating bean with name 'orderService' defined in class path resource [injection-beans.xml]: Invalid property 'shippingfee' of bean class [mta.patmal.spring.xml.OrderService]: Bean property 'shippingfee' is not writable or has an invalid setter method. Did you mean 'shippingFee'?
```

Spring חיפש מתודה בשם `setShippingfee`, לא מצא, ואפילו הציע את השם הנכון. וזה קרה כשהאפליקציה עלתה, לא כשמישהו ניסה לבצע הזמנה. זה ה-fail fast שנדבר עליו [[02-spring/04-scope-and-autowire#4.5 אתחול עצל (Lazy Initialization)|בסעיף 4.5]].

## 3.8 אוספים (Collections)

Spring יודע גם להגדיר **אוספים** של ערכים ושל Beans, ולהזריק אותם כמו כל Bean אחר. הוא תומך ב-`List`, ב-`Set`, ב-`Map` וב-`Properties`. אפשר להגדיר אוסף **כ-Bean עצמאי** (עם id), ואז Beans אחרים מפנים אליו עם `ref`, או **כ-Bean מקונן** בתוך Bean אחר, בדיוק כמו ה-Bean האנונימי [[#3.6 Bean אנונימי|מסעיף 3.6]].

כדי להגדיר אוסף עצמאי משתמשים ב-namespace בשם `util`, שצריך להוסיף לראש הקובץ:

```xml
<beans xmlns="http://www.springframework.org/schema/beans"
       xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
       xmlns:util="http://www.springframework.org/schema/util"
       xsi:schemaLocation="http://www.springframework.org/schema/beans
                           https://www.springframework.org/schema/beans/spring-beans.xsd
                           http://www.springframework.org/schema/util
                           https://www.springframework.org/schema/util/spring-util.xsd">
```

הנה **רשימה** עצמאית בשם `channels`. היא יכולה להכיל `ref` ל-Beans אחרים, וגם Beans מקוננים שמוגדרים בתוכה:

```xml
<util:list id="channels" list-class="java.util.LinkedList">
    <ref bean="emailSender"/>
    <bean class="mta.patmal.spring.xml.SmsSender"/>
    <ref bean="pushSender"/>
</util:list>
```

ה-`list-class` הוא אופציונלי: הוא קובע איזה מימוש של `List` ייווצר. בלעדיו מקבלים `ArrayList`. ואז מזריקים את הרשימה כמו כל Bean: `<constructor-arg ref="channels"/>`.

ו-**`Map`** מוגדר כרשימה של אלמנטים מסוג `<entry>`, שלכל אחד מהם יש מפתח (key) וערך (value). הערך יכול להיות `ref` ל-Bean, וגם המפתח יכול להיות `ref`:

```xml
<util:map id="coupons">
    <entry key="WELCOME10" value="10"/>
    <entry key="VIP25" value="25"/>
</util:map>

<util:map id="channelByCountry">
    <entry>
        <key><value>IL</value></key>
        <ref bean="smsSender"/>
    </entry>
</util:map>
```

הכתיב הראשון, עם `key` ו-`value` כמאפיינים, הוא הקיצור הנוח. הכתיב השני, עם `<key>` כתת-אלמנט, הוא הארוך, ומאפשר לשים בתוכו כל דבר, גם Bean. ויש גם `key-ref` ו-`value-ref` כמאפיינים, כשהמפתח או הערך הם Beans.

> [!שימו לב] שימו לב: איזה מימוש Spring יוצר בפועל
> בשקף כתוב ש-`Set` נוצר כ-`HashSet` ו-`Map` נוצר כ-`TreeMap`. זה לא מה שקורה. בדקתי בהרצה עם Spring 7.1: `util:list` הוא `ArrayList`, `util:set` הוא **`LinkedHashSet`**, `util:map` הוא **`LinkedHashMap`**, ו-`util:properties` הוא `Properties`. ההבדל חשוב: `LinkedHashSet` ו-`LinkedHashMap` שומרים על **הסדר שבו כתבתם את האיברים ב-XML**, ו-`TreeMap` היה ממיין אותם לפי המפתח. אם צריך מימוש אחר, אומרים את זה במפורש עם `list-class`, `set-class` או `map-class`.

___

<h4 class="hd-exercise" id="ex-2-6">דוגמה 2.6 — אוספים ב-XML</h4>

שתי מחלקות חדשות, ושתיהן מקבלות אוסף ב-constructor. `Notifier` שולח הודעה דרך **כל** הערוצים שיש לו (מייל, SMS, וכל מה שיתווסף), ו-`CouponService` מחזיק מיפוי של קוד קופון לאחוז הנחה. שתיהן מדפיסות איזה אוסף בדיוק הן קיבלו:

```java
public class Notifier {
    private final List<MessageSender> channels;

    public Notifier(List<MessageSender> channels) {
        this.channels = channels;
        System.out.println("Notifier got a " + channels.getClass().getSimpleName() + " of " + channels.size() + " channels");
    }

    public void notifyAll(String to, String text) {
        for (MessageSender channel : channels) {
            channel.send(to, text);
        }
    }
}
```

```java
public class CouponService {
    private final Map<String, Integer> coupons;

    public CouponService(Map<String, Integer> coupons) {
        this.coupons = coupons;
        System.out.println("CouponService got a " + coupons.getClass().getSimpleName() + ": " + coupons);
    }

    public int apply(String code, int price) {
        int percent = coupons.getOrDefault(code, 0);
        return price - price * percent / 100;
    }
}
```

ב-XML, `collections-beans.xml`, מוסיפים את ה-namespace ‏`util` (כמו [[#3.8 אוספים (Collections)|בסעיף 3.8]]), ומגדירים את שני האוספים כ-Beans עצמאיים:

```xml
<bean id="emailSender" class="mta.patmal.spring.xml.EmailSender">
    <constructor-arg name="host" value="smtp.mystore.com"/>
    <constructor-arg name="port" value="587"/>
</bean>

<!-- an independent list bean: a reference and a nested bean -->
<util:list id="channels">
    <ref bean="emailSender"/>
    <bean class="mta.patmal.spring.xml.SmsSender"/>
</util:list>

<bean id="notifier" class="mta.patmal.spring.collections.Notifier">
    <constructor-arg ref="channels"/>
</bean>

<!-- coupon code -> discount percent -->
<util:map id="coupons">
    <entry key="WELCOME10" value="10"/>
    <entry key="VIP25" value="25"/>
</util:map>

<bean id="couponService" class="mta.patmal.spring.collections.CouponService">
    <constructor-arg ref="coupons"/>
</bean>
```

ברשימה יש איבר אחד שהוא `ref` ל-Bean קיים, ואיבר שני שהוא Bean מקונן, שנוצר רק בשביל הרשימה. וה-`main`:

```java
ApplicationContext ctx = new ClassPathXmlApplicationContext("collections-beans.xml");

Notifier notifier = ctx.getBean("notifier", Notifier.class);
notifier.notifyAll("dana", "Big sale starts tomorrow!");

CouponService coupons = ctx.getBean("couponService", CouponService.class);
System.out.println("WELCOME10 on 250: " + coupons.apply("WELCOME10", 250));
System.out.println("NOSUCHCODE on 250: " + coupons.apply("NOSUCHCODE", 250));
```

```text
Notifier got a ArrayList of 2 channels
CouponService got a LinkedHashMap: {WELCOME10=10, VIP25=25}
  [email smtp.mystore.com:587, from noreply@mystore.com] to dana: Big sale starts tomorrow!
  [sms] to dana: Big sale starts tomorrow!
WELCOME10 on 250: 225
NOSUCHCODE on 250: 250
```

שתי השורות הראשונות עונות על השאלה מה Spring יוצר בפועל: `ArrayList` לרשימה, ו-`LinkedHashMap` למפה, ששומר על הסדר שבו הקופונים כתובים ב-XML. ושימו לב לעוד פרט: ב-XML הערך `"10"` הוא מחרוזת, אבל ה-constructor מבקש `Map<String, Integer>`, ו-Spring המיר כל ערך ל-`Integer`. אחרת `getOrDefault` היה מחזיר מחרוזת, והחישוב היה נכשל.

ועכשיו החלק החשוב, מה שהערות הדובר מדגישות: המחלקה השיווקית רוצה קופון חדש לחגים. מוסיפים שורה אחת ל-XML:

```xml
<entry key="HOLIDAY15" value="15"/>
```

ו-`CouponService` מכיר אותו, בלי שינוי של שורה בקוד Java, ובלי לקמפל אותו מחדש. אותו דבר עם ערוץ חדש: אם יש כבר מחלקה `PushSender`, מספיק להוסיף לרשימה `<ref bean="pushSender"/>`, ו-`Notifier` ישלח גם דרכו. הקוד יודע **איך** לעבוד עם אוסף, וההגדרות קובעות **מה** יש בו.

___

> [!לסיכום] לסיכום
> קובץ XML של Spring הוא `<beans>` עם רשימה של `<bean id="..." class="...">`. יוצרים ממנו `ClassPathXmlApplicationContext` ושולפים Beans עם `getBean`, לפי id (מומלץ) או לפי טיפוס (רק כשאין עמימות). את ה-Beans מגדירים ב-**Setter Injection** (`<property>`, לפי שם ה-setter) או ב-**Constructor Injection** (`<constructor-arg>`, לפי `name` או `index`). ערכים פשוטים עוברים ב-`value` ו-Beans אחרים ב-`ref`. Bean שקיים רק בשביל Bean אחר אפשר להגדיר בתוכו, בלי id. ובעזרת ה-namespace ‏`util` אפשר להגדיר רשימות, sets ו-maps של ערכים ושל Beans.
