---
publish: true
url: spring/17-lifecycle
description: "ממשקי Aware, מתודות אתחול והשמדה, shutdown hook, Bean Post Processor ו-Bean Factory Post Processor."
---
# חלק 17: מחזור החיים של Bean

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

לפעמים Bean צריך גישה לאובייקטים שהם בעצם של Spring. למשל, Bean שרוצה לדעת **מה השם שלו** בהגדרות של Spring, כדי לכתוב אותו בלוג ("ה-Bean בשם `backupSender` שלח הודעה"). או Bean שצריך גישה ל-**Application Context** עצמו, כדי להשתמש ביכולות שלו (למשל לפרסם אירועים, שנראה בפרק 9) או כדי לחשוף אותו לחלקים במערכת ש-Spring לא מנהל.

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

`BeanNameAware` נותן ל-Bean את השם שלו, ו-`ApplicationContextAware` נותן לו את ה-Application Context. יש עוד ממשקים כאלה, למשל `BeanFactoryAware` (שהערות הדובר מזכירות כשלישי), `EnvironmentAware` (שנפגוש בפרק 8) ו-`ApplicationEventPublisherAware`, אבל שני אלה הם הנפוצים. ואת ה-Application Context אפשר לקבל גם בלי לממש שום ממשק, פשוט עם autowiring, כמו כל Bean אחר. נראה את זה בפרק 7.

> [!הרחבה משעממת] הרחבה משעממת: BeanFactory מול ApplicationContext
> מתחת ל-`ApplicationContext` יושב ממשק בסיסי יותר בשם `BeanFactory`, שיודע רק ליצור Beans ולתת אותם. `ApplicationContext` יורש ממנו ומרחיב אותו הרבה: אירועים, properties, הודעות בשפות שונות ועוד. לכן בקוד של אפליקציה אין סיבה לעבוד עם `BeanFactory` ישירות, וההערות של המצגת מתארות אותו כמיושן שנשאר בשביל תאימות לאחור. זה נכון מבחינת הקוד שלנו, אבל בפנים הוא עדיין חי ובועט: ה-Application Context מחזיק `BeanFactory` ומעביר אליו את העבודה, ובסעיף 5.7 נקבל אותו ישירות כפרמטר.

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

ואם משתמשים בכמה מהן על אותו Bean? אז זה בדיוק **סדר הקריאה**: קודם `@PostConstruct`, אחר כך `afterPropertiesSet()`, ובסוף ה-`init-method`. בפועל אף אחד לא משתמש בשלושתן על אותה מחלקה, אבל בדוגמה 2.9 נעשה את זה בדיוק כדי לראות את הסדר.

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

#### דוגמה 2.9 — מחזור החיים של Bean

מאגר חיבורים (`ConnectionPool`) שמממש את כל הווים בבת אחת: Aware, שלוש מתודות אתחול ושלוש מתודות השמדה, וכל אחד מהם מדפיס את עצמו. ככה רואים את הסדר המדויק, וגם מה קורה כששוכחים את `<context:annotation-config/>` או את `registerShutdownHook`.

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

ועכשיו אפשר לענות על השאלה מתחילת הסעיף: Spring עצמו משתמש ב-Bean Post Processors **בכל מקום**, כדי לממש הרבה מהיכולות שלו. חלק מממשקי ה-Aware מסעיף 5.2, כמו `ApplicationContextAware`, ממומשים כך. ה-`CommonAnnotationBeanPostProcessor` הוא Bean Post Processor שמחפש `@PostConstruct` ו-`@PreDestroy` (ו-`@Resource`, שנפגוש בפרק 7) ומפעיל אותם. ה-`AutowiredAnnotationBeanPostProcessor` הוא זה שיממש את `@Autowired`. ועוד הרבה. הרבה מה"קסם" של Spring הוא בעצם Bean Post Processor שמישהו כתב.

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

הוא נקרא **פעם אחת**, אחרי שכל ההגדרות נקראו ולפני שאף Bean נוצר. הוא נרשם כ-Bean רגיל, ובלי id, כמו Bean Post Processor. בתוכו אפשר לקרוא את ההגדרות, ואפילו **לשנות** אותן: להחליף ערך של property, לשנות scope, להוסיף הגדרה. ה-Bean Factory Post Processor המפורסם ביותר של Spring עושה בדיוק את זה: הוא עובר על כל ההגדרות ומחליף ערכים כמו `${shipping.fee}` בערכים אמיתיים מקובץ properties. נכיר אותו בפרק 8.

ההבדל בין השניים, בשורה אחת: **Bean Post Processor** רץ על כל **Bean** (מופע), אחרי שנוצר. **Bean Factory Post Processor** רץ פעם אחת על **ההגדרות**, לפני שמשהו נוצר.

```mermaid
flowchart LR
    XML[/"XML"/] --> DEF["BeanDefinitions"]
    DEF --> BFPP["BeanFactoryPostProcessor<br/>(once, on definitions)"]
    BFPP --> NEW["create each bean<br/>constructor + DI + aware"]
    NEW --> BPP1["BeanPostProcessor<br/>before init"] --> INIT["init methods"] --> BPP2["BeanPostProcessor<br/>after init"] --> READY(["ready"])
```

___

#### דוגמה 2.10 — Post Processors

Bean Factory Post Processor שסופר את ההגדרות ומדפיס את ההגדרה של Bean אחד לפני שמשהו נוצר, ו-Bean Post Processor שבודק שלכל שולח הודעות יש כתובת שולח. כשמוחקים את הכתובת מאחד השולחים ב-XML, כל האפליקציה נכשלת בעלייה, עם הודעה שמסבירה בדיוק מה חסר.

___

> [!לסיכום] לסיכום
> Bean עובר **יצירה** (constructor, setters, Aware), **מניפולציה** (Bean Post Processors לפני ואחרי, ובאמצע מתודות האתחול) ובסוף **השמדה**. ממשקי **Aware** (‏`BeanNameAware`, `ApplicationContextAware`) נותנים ל-Bean מידע מ-Spring. לאתחול יש שלוש דרכים, ובסדר הזה: `@PostConstruct`, ‏`afterPropertiesSet()`, ‏`init-method`. ולהשמדה: `@PreDestroy`, ‏`destroy()`, ‏`destroy-method`. ההשמדה קורית רק כשהקונטיינר נסגר (`registerShutdownHook` או `close`), ורק ל-singletons. האנוטציות עדיפות, אבל ב-XML הן עובדות רק עם `<context:annotation-config/>`. **Bean Post Processor** רץ על כל Bean, ו-**Bean Factory Post Processor** רץ פעם אחת על ההגדרות, לפני שנוצר Bean כלשהו.
