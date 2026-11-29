---
title: "מחזור החיים של Bean"
group: "Spring"
description: "ממשקי Aware, מתודות אתחול והשמדה, shutdown hook, Bean Post Processor ו-Bean Factory Post Processor."
exercises:
  - n: "2.9"
    id: ex-2-9
  - n: "2.10"
    id: ex-2-10
---

## 5.1 השלבים

Spring מנהל את מחזור החיים של ה-Beans שלו מהרגע שהם נוצרים, דרך ההזרקה, ועד שהם מושמדים. כדי להשתמש בו נכון, צריך להכיר את השלבים, כי Spring נותן לנו "ווים" (hooks) להתערב בכל אחד מהם:

```mermaid
flowchart LR
    subgraph CR["Creation"]
        direction LR
        C1["Instantiation<br/>(constructor DI)"] --> C2["DI<br/>(setters)"] --> C3["Awareness<br/>name, factory,<br/>app context"]
    end
    subgraph MA["Manipulation"]
        direction LR
        M1["Bean Post Processor<br/>before initialization"] --> M2["Post construction<br/>@PostConstruct, afterPropertiesSet,<br/>init method"] --> M3["Bean Post Processor<br/>after initialization"]
    end
    CR --> MA --> READY(["Bean ready"])
    style READY fill:#d6f5d6,stroke:#2a2,stroke-width:2px
```

השלב הראשון הוא **יצירה** (Creation): Spring קורא ל-constructor (ואם יש Constructor Injection, מעביר לו את הארגומנטים), ואחר כך מזריק את מה שמוגדר דרך setters. אחר כך מגיע שלב ה-**Awareness**: אם ה-Bean ביקש לדעת דברים על הסביבה שלו, כמו השם שלו, ה-Bean Factory או ה-Application Context, Spring מספק לו אותם עכשיו. ואחרי היצירה מגיע שלב ה**מניפולציה** (Manipulation): Bean Post Processors מקבלים הזדמנות לעבד את ה-Bean לפני האתחול ואחריו, ובאמצע רצות מתודות האתחול של ה-Bean עצמו. רק אחרי כל זה ה-Bean **מוכן** (Bean Ready), ונכנס לשימוש. ובסוף החיים, כשהאפליקציה נסגרת, מגיע שלב ה**השמדה** (Destruction).

בפרק הזה נעבור על כל השלבים האלה אחד אחד.

## 5.2 Aware: Bean שרוצה לדעת דברים על Spring

לפעמים Bean צריך גישה לאובייקטים שהם בעצם של Spring. למשל, Bean שרוצה לדעת **מה השם שלו** בהגדרות של Spring, כדי לכתוב אותו בלוג ("ה-Bean בשם `backupSender` שלח הודעה"). או Bean שצריך גישה ל-**Application Context** עצמו, כדי להשתמש ביכולות שלו (למשל לפרסם אירועים, שנראה [[02-spring/09-events|בפרק 21]]) או כדי לחשוף אותו לחלקים במערכת ש-Spring לא מנהל.

לשם כך Spring מציע **ממשקי Awareness** שכל מחלקה יכולה לבחור לממש. לכל אחד מהם יש מתודת set אחת, ו-Spring קורא לה בזמן היצירה של ה-Bean (ב-reflection, כמובן). שני הנפוצים ביותר הם:

```java
public class ConnectionPool implements BeanNameAware, ApplicationContextAware {

    @Override
    public void setBeanName(String name) {
        // Spring tells the bean its own id
    }

    @Override
    public void setApplicationContext(ApplicationContext ctx) {
        // Spring hands over the container itself
    }
}
```

`BeanNameAware` נותן ל-Bean את השם שלו, ו-`ApplicationContextAware` נותן לו את ה-Application Context. יש עוד ממשקים כאלה, למשל `BeanFactoryAware` (שהערות הדובר מזכירות כשלישי), `EnvironmentAware` (שנפגוש [[02-spring/08-properties|בפרק 20]]) ו-`ApplicationEventPublisherAware`, אבל שני אלה הם הנפוצים. ואת ה-Application Context אפשר לקבל גם בלי לממש שום ממשק, פשוט עם autowiring, כמו כל Bean אחר. נראה את זה [[02-spring/07-components|בפרק 19]].

> [!הרחבה משעממת] הרחבה משעממת: BeanFactory מול ApplicationContext
> מתחת ל-`ApplicationContext` יושב ממשק בסיסי יותר בשם `BeanFactory`, שיודע רק ליצור Beans ולתת אותם. `ApplicationContext` יורש ממנו ומרחיב אותו הרבה: אירועים, properties, הודעות בשפות שונות ועוד. לכן בקוד של אפליקציה אין סיבה לעבוד עם `BeanFactory` ישירות, וההערות של המצגת מתארות אותו כמיושן שנשאר בשביל תאימות לאחור. זה נכון מבחינת הקוד שלנו, אבל בפנים הוא עדיין חי ובועט: ה-Application Context מחזיק `BeanFactory` ומעביר אליו את העבודה, [[#5.7 Bean Factory Post Processor|ובסעיף 5.7]] נקבל אותו ישירות כפרמטר.

## 5.3 אחרי הבנייה: מתודות אתחול

לפעמים צריך לעשות משהו **ברגע שה-Bean נבנה לגמרי**. למשל, לבדוק שכל הערכים שהוזרקו תקינים ושה-Bean בכלל יכול לעבוד. או ליצור אובייקטים שלא מנוהלים על ידי Spring, על סמך מה שהוזרק. או לפתוח משאב: חיבורים למסד נתונים, קובץ, socket. ואחרי autowiring, לוודא ש-Spring באמת הזריק את מה שציפינו.

רגע, למה לא לעשות את זה פשוט ב-constructor? כי **ב-constructor, ה-Setter Injection עוד לא קרה**. אם ה-`url` של מאגר החיבורים מוזרק ב-setter, ב-constructor הוא עדיין `null`. ובתוך setter? גם לא, כי בתוך setter אחד אי אפשר לדעת אם ה-setters האחרים כבר נקראו. צריך נקודה בזמן שבה **בטוח** שכל ה-constructors, ה-setters וה-autowiring כבר קרו, וה-Bean מוכן לעבודה. וזה בדיוק מה ש-Spring נותן.

יש שלוש דרכים להגדיר מתודת אתחול:

```java
public class ConnectionPool implements InitializingBean {

    @PostConstruct                  // 1. annotation (JSR-250), on any method
    public void checkSettings() { ... }

    @Override
    public void afterPropertiesSet() { ... }   // 2. the InitializingBean interface

    public void open() { ... }      // 3. a plain method, named in the XML: init-method="open"
}
```

```xml
<bean id="connectionPool" class="mta.patmal.spring.lifecycle.ConnectionPool" init-method="open">
    <property name="url" value="jdbc:postgresql://localhost/store"/>
</bean>
```

הדרך הראשונה היא להוסיף את האנוטציה **`@PostConstruct`** לכל מתודה שרוצים. האנוטציה הזו היא לא של Spring, היא מגיעה מתקן של Java בשם JSR-250. הדרך השנייה היא לממש את הממשק **`InitializingBean`** של Spring, עם המתודה `void afterPropertiesSet()`. והשלישית היא להגדיר מתודה רגילה, ולתת את השם שלה ב-XML עם המאפיין **`init-method`**.

ואם משתמשים בכמה מהן על אותו Bean? אז זה בדיוק **סדר הקריאה**: קודם `@PostConstruct`, אחר כך `afterPropertiesSet()`, ובסוף ה-`init-method`. בפועל אף אחד לא משתמש בשלושתן על אותה מחלקה, אבל [[#ex-2-9|בדוגמה 2.9]] נעשה את זה בדיוק כדי לראות את הסדר.

## 5.4 השמדה: מתודות destroy ו-shutdown hook

כשהאפליקציה יורדת, היינו רוצים שגם הקונטיינר ייסגר **בצורה מסודרת** (graceful shutdown): שמאגר החיבורים יסגור את החיבורים, שקבצים ייסגרו, שהודעות אחרונות יישלחו. ה-JVM מציע "וו" (shutdown hook) שנקרא אוטומטית כשהתוכנית מסתיימת, ו-Spring מאפשר להירשם אליו בשורה אחת:

```java
ConfigurableApplicationContext ctx = new ClassPathXmlApplicationContext("lifecycle-beans.xml");
ctx.registerShutdownHook();
```

כשה-`main` מסתיים (או כשמישהו עוצר את התהליך), ה-hook נקרא והקונטיינר מקבל הודעה. הקונטיינר משמיד את כל ה-Beans, ולכל Bean יש ווים משלו לתהליך הזה. שימו לב שהמתודה `registerShutdownHook` נמצאת בממשק `ConfigurableApplicationContext`, שמרחיב את `ApplicationContext`, ולכן משתנה מסוג `ApplicationContext` לא יספיק כאן. אפשר גם לסגור את הקונטיינר במפורש עם `ctx.close()`, בלי לחכות לסוף התוכנית.

ובדיוק כמו באתחול, יש שלוש דרכים להגדיר מתודת השמדה: האנוטציה **`@PreDestroy`** (גם היא מ-JSR-250), הממשק **`DisposableBean`** של Spring עם המתודה `void destroy()`, והמאפיין **`destroy-method`** ב-XML. וגם כאן, זה סדר הקריאה כשיש כמה.

ועוד דבר שחשוב לזכור: Spring קורא למתודות ההשמדה רק של **singletons**. Bean מסוג prototype נמסר למי שביקש אותו, ומשם Spring כבר לא עוקב אחריו. אף אחד לא יקרא ל-`@PreDestroy` שלו.

## 5.5 להפעיל את @PostConstruct ו-@PreDestroy

יש קאץ' אחד בשימוש ב-`@PostConstruct` וב-`@PreDestroy` עם XML: מישהו צריך לחפש את האנוטציות האלה על המתודות ולהפעיל אותן, ו-Spring לא עושה את זה מעצמו כשעובדים עם XML. צריך להוסיף לקובץ Bean מיוחד בשם `CommonAnnotationBeanPostProcessor`:

```xml
<bean class="org.springframework.context.annotation.CommonAnnotationBeanPostProcessor"/>
```

או, בדרך המקובלת יותר, להוסיף את התגית `<context:annotation-config/>` (מה-namespace ‏`context`), שרושמת אותו יחד עם עוד כמה עוזרים שנפגוש בהמשך. בלי אחד מהם, Spring פשוט **מתעלם** מהאנוטציות, בלי שגיאה ובלי אזהרה. נראה את זה בדוגמה.

ולמה בכל זאת כדאי להעדיף את האנוטציות? כי הן **פחות פולשניות**: אין צורך לקשור את הקוד לממשקים של Spring (`InitializingBean`, ‏`DisposableBean`), והמחלקה נשארת מחלקת Java רגילה. והן גם **לא מחייבות הגדרה נוספת**, כמו לממש מתודה בשם מסוים או לזכור לכתוב `init-method` בכל Bean.

> [!שימו לב] שימו לב: `jakarta.annotation` ולא `javax.annotation`
> האנוטציות `@PostConstruct` ו-`@PreDestroy` היו פעם חלק מה-JDK, בחבילה `javax.annotation`. ב-Java 11 הן הוצאו מה-JDK, ובמעבר של עולם ה-Java הארגוני מ-Java EE ל-Jakarta EE הן עברו לחבילה **`jakarta.annotation`**. Spring 7 כבר לא תומך בכלל בגרסאות ה-`javax`. לכן צריך להוסיף ל-`pom.xml` את התלות `jakarta.annotation:jakarta.annotation-api` (הגרסה האחרונה היא `3.0.0`), ולייבא מ-`jakarta.annotation.PostConstruct`. מדריכים ישנים ברשת עם `import javax.annotation.PostConstruct` לא יעבדו.

___

<h4 class="hd-exercise" id="ex-2-9">דוגמה 2.9 — מחזור החיים של Bean</h4>

מאגר חיבורים למסד נתונים (connection pool) הוא הדוגמה המושלמת למחזור חיים: כשהוא נוצר הוא צריך לבדוק שקיבל כתובת ולפתוח חיבורים, וכשהאפליקציה נסגרת הוא חייב לסגור אותם. כדי לראות את **הסדר** המדויק של כל הווים, נממש את כולם באותה מחלקה. זו מחלקה להדגמה בלבד: מחלקה אמיתית בוחרת דרך אחת לאתחול ודרך אחת להשמדה. כל וו מדפיס את המספר שלו:

> [!example]- המחלקה ConnectionPool עם כל הווים
> ```java
> // Demonstration only: a real class would pick ONE init style and ONE destroy style
> public class ConnectionPool implements BeanNameAware, ApplicationContextAware,
>         InitializingBean, DisposableBean {
>
>     private String url;
>     private int size;
>
>     public ConnectionPool() {
>         System.out.println("1. constructor (url=" + url + ")");
>     }
>
>     public void setUrl(String url) {
>         this.url = url;
>         System.out.println("2. setter injection: url=" + url);
>     }
>
>     public void setSize(int size) {
>         this.size = size;
>         System.out.println("2. setter injection: size=" + size);
>     }
>
>     @Override
>     public void setBeanName(String name) {
>         System.out.println("3. BeanNameAware: my name is '" + name + "'");
>     }
>
>     @Override
>     public void setApplicationContext(ApplicationContext ctx) {
>         System.out.println("3. ApplicationContextAware: got the context");
>     }
>
>     @PostConstruct
>     public void postConstruct() {
>         System.out.println("4. @PostConstruct: all dependencies are in, checking them");
>         if (url == null) {
>             throw new IllegalStateException("ConnectionPool needs a url");
>         }
>     }
>
>     @Override
>     public void afterPropertiesSet() {
>         System.out.println("5. InitializingBean.afterPropertiesSet()");
>     }
>
>     public void open() {
>         System.out.println("6. init-method: opening " + size + " connections to " + url);
>     }
>
>     @PreDestroy
>     public void preDestroy() {
>         System.out.println("7. @PreDestroy");
>     }
>
>     @Override
>     public void destroy() {
>         System.out.println("8. DisposableBean.destroy()");
>     }
>
>     public void close() {
>         System.out.println("9. destroy-method: closing " + size + " connections");
>     }
> }
> ```

`@PostConstruct` ו-`@PreDestroy` מגיעים מ-`jakarta.annotation`, אז צריך להוסיף ל-`pom.xml` את התלות:

```xml
<dependency>
    <groupId>jakarta.annotation</groupId>
    <artifactId>jakarta.annotation-api</artifactId>
    <version>3.0.0</version>
</dependency>
```

ב-XML, `lifecycle-beans.xml`, מוסיפים את ה-namespace ‏`context` ואת `<context:annotation-config/>`, ונותנים ל-Bean את שתי המתודות של ה-XML:

```xml
<beans xmlns="http://www.springframework.org/schema/beans"
       xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
       xmlns:context="http://www.springframework.org/schema/context"
       xsi:schemaLocation="http://www.springframework.org/schema/beans
                           https://www.springframework.org/schema/beans/spring-beans.xsd
                           http://www.springframework.org/schema/context
                           https://www.springframework.org/schema/context/spring-context.xsd">

    <!-- makes Spring notice @PostConstruct and @PreDestroy -->
    <context:annotation-config/>

    <bean id="connectionPool" class="mta.patmal.spring.lifecycle.ConnectionPool"
          init-method="open" destroy-method="close">
        <property name="url" value="jdbc:postgresql://localhost/store"/>
        <property name="size" value="5"/>
    </bean>
</beans>
```

וה-`main` רושם shutdown hook, כדי שהקונטיינר ייסגר כשהתוכנית נגמרת:

```java
ConfigurableApplicationContext ctx = new ClassPathXmlApplicationContext("lifecycle-beans.xml");
ctx.registerShutdownHook();

System.out.println("--- context is ready, main is working ---");
ctx.getBean("connectionPool", ConnectionPool.class);
System.out.println("--- main is over ---");
```

```text
1. constructor (url=null)
2. setter injection: url=jdbc:postgresql://localhost/store
2. setter injection: size=5
3. BeanNameAware: my name is 'connectionPool'
3. ApplicationContextAware: got the context
4. @PostConstruct: all dependencies are in, checking them
5. InitializingBean.afterPropertiesSet()
6. init-method: opening 5 connections to jdbc:postgresql://localhost/store
--- context is ready, main is working ---
--- main is over ---
7. @PreDestroy
8. DisposableBean.destroy()
9. destroy-method: closing 5 connections
```

זה כל מחזור החיים [[#5.1 השלבים|מסעיף 5.1]], לפי הסדר. בשורה הראשונה רואים בדיוק למה אי אפשר לבדוק דברים ב-constructor: ה-`url` עדיין `null`, כי ה-setters עוד לא נקראו. אחר כך ההזרקות, אחר כך ה-Aware, ורק אז שלוש מתודות האתחול, בסדר [[#5.3 אחרי הבנייה: מתודות אתחול|שבסעיף 5.3]]. השמדה קורית אחרי `main is over`, כשה-shutdown hook מפעיל את הקונטיינר, וגם היא בסדר הקבוע.

עכשיו נמחק מה-XML את השורה `<context:annotation-config/>`, ונריץ שוב:

```text
1. constructor (url=null)
2. setter injection: url=jdbc:postgresql://localhost/store
2. setter injection: size=5
3. BeanNameAware: my name is 'connectionPool'
3. ApplicationContextAware: got the context
5. InitializingBean.afterPropertiesSet()
6. init-method: opening 5 connections to jdbc:postgresql://localhost/store
--- context is ready, main is working ---
--- main is over ---
8. DisposableBean.destroy()
9. destroy-method: closing 5 connections
```

שלבים 4 ו-7 נעלמו, בלי שגיאה ובלי אזהרה. ושימו לב מה זה אומר: הבדיקה שה-`url` קיים, שכתבנו ב-`@PostConstruct`, **לא רצה בכלל**. אילו ה-`url` היה חסר, אף אחד לא היה מגלה עד שמישהו היה מנסה להתחבר.

נחזיר את השורה, ובמקום זה נמחק את `ctx.registerShutdownHook()`:

```text
6. init-method: opening 5 connections to jdbc:postgresql://localhost/store
--- context is ready, main is working ---
--- main is over ---
```

(השורות 1 עד 5 זהות, ולכן קיצרתי.) הפעם אף אחת משלוש מתודות ההשמדה לא נקראה. התוכנית נגמרה, ה-JVM יצא, ואף אחד לא הודיע לקונטיינר. במאגר חיבורים אמיתי, החיבורים היו נשארים פתוחים בצד של מסד הנתונים עד שהיה נגמר להם הזמן.

## 5.6 Bean Post Processor

מה זה בכלל ה-`CommonAnnotationBeanPostProcessor` הזה, שהיינו צריכים להוסיף? כדי להבין, נשאל שאלה: מה אם רוצים לבצע **משימה משותפת על כל ה-Beans** כחלק מתהליך היצירה שלהם? למשל, לוודא שלכל שולחי ההודעות באפליקציה מוגדרת כתובת שולח.

אפשרות אחת היא להוסיף מתודת init לכל אחד מה-Beans, באחת הדרכים שראינו. אבל אז צריך לכתוב את אותה בדיקה בכל מחלקה, ו**לזכור לעשות את זה גם בכל Bean שיתווסף בעתיד**. המפתח שיכתוב בשנה הבאה `WhatsAppSender` בטח לא יזכור.

האפשרות השנייה היא להשתמש ב"מעדכן ה-Beans הגלובלי" של Spring: **ה-Bean Post Processor**. הוא מקבל הזדמנות לרוץ על **כל Bean ו-Bean במערכת**. הוא יכול להפעיל לוגיקה משותפת ורלוונטית על כל Bean, הוא פועל אוטומטית על כל Bean עתידי ברגע שיתווסף, ויש לו שני ווים: **לפני** שלב האתחול (ה-init methods) ו**אחריו**.

טכנית, זה ממשק של Spring בשם `BeanPostProcessor`, עם שתי מתודות לממש. כל אחת מקבלת את ה-Bean עצמו (כ-`Object`) ואת השם שלו, ומחזירה את ה-Bean (או, במקרים מתקדמים, אובייקט אחר שיבוא במקומו):

```java
public class SenderValidator implements BeanPostProcessor {

    @Override
    public Object postProcessBeforeInitialization(Object bean, String beanName) {
        return bean; // called before @PostConstruct / afterPropertiesSet / init-method
    }

    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) {
        if (bean instanceof MessageSender sender && sender.getFrom() == null) {
            throw new IllegalStateException("Sender '" + beanName + "' has no 'from' address");
        }
        return bean; // called after all the init methods
    }
}
```

Spring יקרא לכל ה-Bean Post Processors הרשומים **עבור כל Bean מוגדר** (כן, לכולם). ואיך רושמים אותם? ב-XML כ-Beans רגילים לגמרי, אבל **בלי id**, כי אף אחד לא ישתמש בהם לפי שם. Spring מזהה לבד שהם מממשים את `BeanPostProcessor` ומפעיל אותם אוטומטית:

```xml
<bean class="mta.patmal.spring.processors.SenderValidator"/>
```

ועכשיו אפשר לענות על השאלה מתחילת הסעיף: Spring עצמו משתמש ב-Bean Post Processors **בכל מקום**, כדי לממש הרבה מהיכולות שלו. חלק מממשקי ה-Aware [[#5.2 Aware: Bean שרוצה לדעת דברים על Spring|מסעיף 5.2]], כמו `ApplicationContextAware`, ממומשים כך. ה-`CommonAnnotationBeanPostProcessor` הוא Bean Post Processor שמחפש `@PostConstruct` ו-`@PreDestroy` (ו-`@Resource`, שנפגוש [[02-spring/07-components|בפרק 19]]) ומפעיל אותם. ה-`AutowiredAnnotationBeanPostProcessor` הוא זה שיממש את `@Autowired`. ועוד הרבה. הרבה מה"קסם" של Spring הוא בעצם Bean Post Processor שמישהו כתב.

## 5.7 Bean Factory Post Processor

עד עכשיו דיברנו על Beans, כלומר על **מופעים**. אבל לפני ש-Spring יוצר מופע כלשהו, הוא קורא את ההגדרות ושומר אותן בפנים, באובייקטים מסוג **`BeanDefinition`**. `BeanDefinition` מחזיק מידע **על** ה-Bean, לא את ה-Bean עצמו: שם המחלקה, ה-id, הארגומנטים ל-constructor, ה-setters, ה-scope, ה-factory method, מתודות ה-init וה-destroy, ועוד. זה בדיוק כל מה שכתוב ב-`<bean>` ב-XML, רק כאובייקט Java:

```xml
<bean id="emailSender" class="mta.patmal.spring.processors.EmailSender"
      init-method="open" destroy-method="close" scope="singleton">
    <property name="from" value="orders@mystore.com"/>
</bean>
```

Spring מאפשר לקבל גישה להגדרות האלה **לפני שאף Bean נוצר**, דרך הממשק `BeanFactoryPostProcessor`. יש לו מתודה אחת:

```java
@Override
public void postProcessBeanFactory(ConfigurableListableBeanFactory beanFactory) throws BeansException {
    // all the BeanDefinitions are here; no bean has been created yet
}
```

הוא נקרא **פעם אחת**, אחרי שכל ההגדרות נקראו ולפני שאף Bean נוצר. הוא נרשם כ-Bean רגיל, ובלי id, כמו Bean Post Processor. בתוכו אפשר לקרוא את ההגדרות, ואפילו **לשנות** אותן: להחליף ערך של property, לשנות scope, להוסיף הגדרה. ה-Bean Factory Post Processor המפורסם ביותר של Spring עושה בדיוק את זה: הוא עובר על כל ההגדרות ומחליף ערכים כמו `${shipping.fee}` בערכים אמיתיים מקובץ properties. נכיר אותו [[02-spring/08-properties|בפרק 20]].

ההבדל בין השניים, בשורה אחת: **Bean Post Processor** רץ על כל **Bean** (מופע), אחרי שנוצר. **Bean Factory Post Processor** רץ פעם אחת על **ההגדרות**, לפני שמשהו נוצר.

```mermaid
flowchart LR
    XML[/"XML"/] --> DEF["BeanDefinitions"]
    DEF --> BFPP["BeanFactoryPostProcessor<br/>(once, on definitions)"]
    BFPP --> NEW["create each bean<br/>constructor + DI + aware"]
    NEW --> BPP1["BeanPostProcessor<br/>before init"] --> INIT["init methods"] --> BPP2["BeanPostProcessor<br/>after init"] --> READY(["ready"])
```

___

<h4 class="hd-exercise" id="ex-2-10">דוגמה 2.10 — Post Processors</h4>

בדוגמה הזו לשולחי ההודעות יש כתובת שולח, `from`, ולממשק יש getter עבורה:

```java
public interface MessageSender {
    String getFrom();

    void send(String to, String text);
}
```

`EmailSender` ו-`SmsSender` מממשים אותו עם setter ל-`from`, ושניהם מדפיסים הודעה ב-constructor, כדי שנראה מתי הם נוצרים. החוק העסקי: **לכל שולח חייבת להיות כתובת שולח**. במקום לכתוב את הבדיקה הזו בכל שולח (ולקוות שמי שיכתוב את השולח הבא יזכור), נכתוב Bean Post Processor אחד, שבודק את כל השולחים, גם את אלה שעוד לא נכתבו:

```java
// Runs for EVERY bean in the context, including senders that will be added next year
public class SenderValidator implements BeanPostProcessor {

    @Override
    public Object postProcessBeforeInitialization(Object bean, String beanName) {
        System.out.println("SenderValidator: before init of '" + beanName + "'");
        return bean;
    }

    @Override
    public Object postProcessAfterInitialization(Object bean, String beanName) {
        if (bean instanceof MessageSender sender && sender.getFrom() == null) {
            throw new IllegalStateException("Sender '" + beanName + "' has no 'from' address");
        }
        System.out.println("SenderValidator: '" + beanName + "' is OK");
        return bean;
    }
}
```

ולידו, Bean Factory Post Processor שמסתכל על ההגדרות, לפני שנוצר משהו:

```java
// Runs once, after the XML was read and BEFORE any bean is created
public class BeanCounter implements BeanFactoryPostProcessor {

    @Override
    public void postProcessBeanFactory(ConfigurableListableBeanFactory factory) {
        System.out.println("BeanCounter: " + factory.getBeanDefinitionCount() + " bean definitions, nothing created yet");
        BeanDefinition sms = factory.getBeanDefinition("smsSender");
        System.out.println("BeanCounter: 'smsSender' is a " + sms.getBeanClassName()
                + ", scope=" + (sms.isSingleton() ? "singleton" : "prototype")
                + ", properties=" + sms.getPropertyValues());
    }
}
```

ב-XML, שני השולחים, ושני ה-post processors כ-Beans רגילים בלי id:

```xml
<bean id="emailSender" class="mta.patmal.spring.processors.EmailSender">
    <property name="from" value="orders@mystore.com"/>
</bean>

<bean id="smsSender" class="mta.patmal.spring.processors.SmsSender">
    <property name="from" value="MyStore"/>
</bean>

<!-- post processors are regular beans without an id: nobody asks for them by name -->
<bean class="mta.patmal.spring.processors.SenderValidator"/>
<bean class="mta.patmal.spring.processors.BeanCounter"/>
```

```java
ApplicationContext ctx = new ClassPathXmlApplicationContext("processors-beans.xml");
System.out.println("--- context is ready ---");
ctx.getBean("smsSender", MessageSender.class).send("054-1234567", "Your order has shipped");
```

```text
BeanCounter: 4 bean definitions, nothing created yet
BeanCounter: 'smsSender' is a mta.patmal.spring.processors.SmsSender, scope=singleton, properties=PropertyValues: length=1; bean property 'from'
EmailSender: constructor
SenderValidator: before init of 'emailSender'
SenderValidator: 'emailSender' is OK
SmsSender: constructor
SenderValidator: before init of 'smsSender'
SenderValidator: 'smsSender' is OK
--- context is ready ---
  [sms from MyStore] to 054-1234567: Your order has shipped
```

בואו נקרא את הפלט לפי הסדר. ה-`BeanCounter` רץ **ראשון**, לפני כל constructor, ורואה ארבע הגדרות: שני השולחים ושני ה-post processors. הוא יודע על `smsSender` את המחלקה, את ה-scope, ושיש לו property אחד בשם `from`, אבל ה-Bean עצמו עוד לא קיים. זה ההבדל בין הגדרה לבין Bean. אחר כך נוצר כל שולח, ו-`SenderValidator` עוטף אותו מלפני ומאחרי: לא שכחנו לרשום אותו לאף שולח, הוא פשוט רץ על כולם.

עכשיו מישהו שוכח להגדיר כתובת ל-SMS:

```xml
<bean id="smsSender" class="mta.patmal.spring.processors.SmsSender"/>
```

```text
BeanCounter: 4 bean definitions, nothing created yet
BeanCounter: 'smsSender' is a mta.patmal.spring.processors.SmsSender, scope=singleton, properties=PropertyValues: length=0
EmailSender: constructor
SenderValidator: before init of 'emailSender'
SenderValidator: 'emailSender' is OK
SmsSender: constructor
SenderValidator: before init of 'smsSender'
Exception in thread "main" org.springframework.beans.factory.BeanCreationException: Error creating bean with name 'smsSender' defined in class path resource [processors-beans.xml]: Sender 'smsSender' has no 'from' address
```

כבר ב-`BeanCounter` רואים שלהגדרה אין properties (`length=0`). וה-`SenderValidator` עוצר את כל העלייה של האפליקציה עם הודעה שאומרת בדיוק איזה Bean ומה חסר לו. הבדיקה הזו תפעל גם על `WhatsAppSender` שמישהו יכתוב בשנה הבאה, בלי שאף אחד יצטרך לזכור אותה.

___

> [!לסיכום] לסיכום
> Bean עובר **יצירה** (constructor, setters, Aware), **מניפולציה** (Bean Post Processors לפני ואחרי, ובאמצע מתודות האתחול) ובסוף **השמדה**. ממשקי **Aware** (‏`BeanNameAware`, `ApplicationContextAware`) נותנים ל-Bean מידע מ-Spring. לאתחול יש שלוש דרכים, ובסדר הזה: `@PostConstruct`, ‏`afterPropertiesSet()`, ‏`init-method`. ולהשמדה: `@PreDestroy`, ‏`destroy()`, ‏`destroy-method`. ההשמדה קורית רק כשהקונטיינר נסגר (`registerShutdownHook` או `close`), ורק ל-singletons. האנוטציות עדיפות, אבל ב-XML הן עובדות רק עם `<context:annotation-config/>`. **Bean Post Processor** רץ על כל Bean, ו-**Bean Factory Post Processor** רץ פעם אחת על ההגדרות, לפני שנוצר Bean כלשהו.
