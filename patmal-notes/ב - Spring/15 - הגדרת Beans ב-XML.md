---
publish: true
url: spring/15-xml-beans
description: "קובץ ההגדרות, getBean, Setter ו-Constructor Injection, ref, Bean אנונימי ואוספים."
---
# חלק 15: הגדרת Beans ב-XML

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

כל `<bean>` מתאים לקוד Java מסוים: ה-`class` אומר ל-Spring איזו מחלקה ליצור (ב-reflection, כמו שראינו בסעיף 2.5), וה-`id` הוא השם שבו נבקש אותו אחר כך. את הקובץ שמים בדרך כלל ב-`src/main/resources`, וככה הוא נכנס ל-classpath ו-Spring יכול למצוא אותו.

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

#### דוגמה 2.4 — Application Context מינימלי

קובץ XML עם Bean אחד בלבד: יוצרים את ה-Application Context, שולפים את ה-Bean לפי id ולפי טיפוס, ומדליקים את הלוג של Spring כדי לראות מה הוא עושה מאחורי הקלעים. בסוף מוסיפים Bean שני מאותו טיפוס, ורואים ששליפה לפי טיפוס נכשלת.

## 3.3 Setter Injection

עד עכשיו ה-Beans שלנו היו פשוטים. מה אם צריך להגדיר להם ערכים? הדרך הראשונה היא **Setter Injection**: אחרי ש-Spring יוצר את האובייקט (עם constructor ריק), הוא קורא ל-setters שלו. ב-XML עושים את זה עם התגית `<property>`:

```xml
<bean id="shippingCalculator" class="mta.patmal.spring.xml.ShippingCalculator">
    <property name="fee" value="25"/>
    <property name="freeAbove" value="200"/>
</bean>
```

ה-`name` הוא שם ה"שדה" שיש לו setter במחלקה. אם כתוב `name="freeAbove"`, Spring מצפה למצוא מתודה בשם `setFreeAbove(...)`, עם אות ראשונה גדולה אחרי ה-`set`. וה-`value` הוא הערך שיועבר ל-setter. שימו לב שב-XML הכול מחרוזות, אבל Spring **ממיר את הערך לטיפוס הנכון** לבד: `"200"` יהפוך ל-`int` אם ה-setter מקבל `int`, ו-`"EXPRESS"` יהפוך לערך של enum אם ה-setter מקבל enum.

וזה הזמן לזכור את סעיף 2.5: Spring מסתמך על **התאמה בין שמות של מתודות**. אין שום קשר בין `name="freeAbove"` לבין שם השדה הפרטי בתוך המחלקה. מה שקובע הוא שיש מתודה בשם `setFreeAbove`. וכיוון שזה קורה ב-reflection, טעות הקלדה בשם לא תיתפס בקומפילציה, אלא רק כשהאפליקציה עולה.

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

ובשני המקרים, את הערך עצמו נותנים עם `value`. ואפשר כמובן לשלב: ליצור Bean עם constructor-arg-ים, ואחר כך להשלים לו עוד ערכים עם `<property>`. נראה את זה בדוגמה 2.5, ונראה בה גם מלכודת אחת ב-`name` ששווה להכיר.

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

#### דוגמה 2.5 — Constructor ו-Setter Injection

שולח מיילים שמקבל שרת ופורט ב-constructor וכתובת שולח ב-setter, ושני שירותי הזמנות: אחד שמפנה לשולח עם `ref`, ואחד עם שולח SMS אנונימי משלו. בדרך נראה ש-`constructor-arg name` עובד באמת לפי שם רק כשמקמפלים עם `-parameters`, ומה Spring אומר כשיש טעות בשם של property.

## 3.8 אוספים (Collections)

Spring יודע גם להגדיר **אוספים** של ערכים ושל Beans, ולהזריק אותם כמו כל Bean אחר. הוא תומך ב-`List`, ב-`Set`, ב-`Map` וב-`Properties`. אפשר להגדיר אוסף **כ-Bean עצמאי** (עם id), ואז Beans אחרים מפנים אליו עם `ref`, או **כ-Bean מקונן** בתוך Bean אחר, בדיוק כמו ה-Bean האנונימי מסעיף 3.6.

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

#### דוגמה 2.6 — אוספים ב-XML

רשימה של ערוצי הודעות (Bean עם `ref` ו-Bean מקונן) ש-`Notifier` שולח דרך כולם, ו-Map של קודי קופון שנמצא כולו בקונפיגורציה: מוסיפים קופון חדש בלי לגעת בשורה של Java. ההדפסה מראה גם איזה מימוש של `List` ושל `Map` Spring באמת יצר.

___

> [!לסיכום] לסיכום
> קובץ XML של Spring הוא `<beans>` עם רשימה של `<bean id="..." class="...">`. יוצרים ממנו `ClassPathXmlApplicationContext` ושולפים Beans עם `getBean`, לפי id (מומלץ) או לפי טיפוס (רק כשאין עמימות). את ה-Beans מגדירים ב-**Setter Injection** (`<property>`, לפי שם ה-setter) או ב-**Constructor Injection** (`<constructor-arg>`, לפי `name` או `index`). ערכים פשוטים עוברים ב-`value` ו-Beans אחרים ב-`ref`. Bean שקיים רק בשביל Bean אחר אפשר להגדיר בתוכו, בלי id. ובעזרת ה-namespace ‏`util` אפשר להגדיר רשימות, sets ו-maps של ערכים ושל Beans.
