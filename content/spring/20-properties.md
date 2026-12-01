---
title: "Properties"
group: "Spring"
topic: 2
description: "משתני סביבה ו-system properties, Environment ו-PropertySource, @PropertySource, @Value ו-PropertySourcesPlaceholderConfigurer."
exercises:
  - n: "2.18"
    id: ex-2-18
  - n: "2.19"
    id: ex-2-19
  - n: "2.20"
    id: ex-2-20
---

## 8.1 שכבות של properties ב-Java

עד עכשיו כתבנו ערכים כמו `"smtp.mystore.com"` או דמי משלוח של 25 שקלים ישירות בקוד (או ב-XML). אבל הערכים האלה **משתנים**: בסביבת פיתוח השרת הוא אחד ובייצור הוא אחר, והמחלקה השיווקית רוצה לשנות את דמי המשלוח בלי לחכות לגרסה חדשה. לכן הם צריכים לשבת **מחוץ לקוד**. Java כבר מחזיקה כמה שכבות של properties כאלה.

השכבה הראשונה היא **properties של מערכת ההפעלה**, שנקראים גם **משתני סביבה** (environment variables). ב-Mac אתם מכירים אותם מהטרמינל: `HOME`, ‏`PATH`, ‏`SHELL`, וגם `JAVA_HOME` שהגדרנו כשהתקנו את Maven. ב-Java מקבלים אותם עם `System.getenv()`, בצורה של `Map<String, String>`.

השכבה השנייה היא **properties של ה-JVM**, שנקראים גם **system properties**: ‏`java.version`, ‏`os.name`, ‏`user.home` ועוד. ב-Java מקבלים אותם עם `System.getProperties()`, בצורה של אובייקט `Properties`. ואפשר להוסיף להם ערכים משלנו **בשורת הפקודה**, עם `-D<key>=<value>`. בדיוק כמו ב-Maven:

```bash
java -Dstore.mode=sale -cp ... mta.patmal.spring.environment.Main
```

## 8.2 properties של האפליקציה

מעבר לשתי השכבות האלה, לאפליקציה יש סט נוסף של properties **פנימיים** שהיא צריכה בשביל עצמה: פרטי חיבור למסד הנתונים (כתובת, משתמש), **feature flags** (מתגים שמדליקים או מכבים יכולת, למשל "תשלום ב-Bit פעיל?"), הגדרות של הלוגיקה העסקית (דמי משלוח, אחוז מע"מ, מינימום להזמנה) ועוד.

ו-Spring מציע דרכים פשוטות במיוחד לחבר את ה-properties הפנימיים האלה **יחד** עם ה-properties של המערכת ושל הסביבה, ולגשת לכולם באותה דרך.

## 8.3 PropertySource ו-Environment

שני מונחים עומדים במרכז:

> [!מושגים] מושגים
> **PropertySource** — כל אוסף של זוגות מפתח-ערך (key-value) של properties, ממקור כלשהו: Map, קובץ, משתני הסביבה.
>
> **Environment** — אוסף של PropertySources, שנותן דרך קלה ואחידה לשלוף properties מכולם, בלי לדעת מאיזה מקור כל ערך הגיע.

ושתי השכבות של Java כבר ממודלות בתוך ה-Environment כ-PropertySources: משתני הסביבה (`System.getenv`) ו-properties של ה-JVM ‏(`System.getProperties`). כלומר, גם בלי לעשות כלום, ה-Environment של Spring כבר יודע לענות על `java.version` ועל `HOME`.

איך מגיעים ל-Environment? אפשר **לקבל אותו ישירות מה-Application Context**, או **להזריק אותו עם `@Autowired`**, כמו כל Bean:

```java
Environment environment = ctx.getEnvironment();
```

```java
@Autowired
private Environment environment;
```

ועכשיו אפשר לשלוף כל property שרוצים, בלי לדעת אם הוא משתנה סביבה, property של ה-JVM או משהו אחר:

```java
environment.getProperty("java.vendor");
environment.getProperty("store.vat", Integer.class);   // converted to the requested type
```

יש הרבה מימושים של PropertySource: **`MapPropertySource`**, שמבוסס על `Map`. **`PropertiesPropertySource`**, שמבוסס על אובייקט `Properties`. **`ResourcePropertySource`**, שמבוסס על קובץ (properties, XML ועוד). ועוד. ואפשר להוסיף ל-Environment מקורות **משלנו**:

```java
ConfigurableEnvironment environment = ctx.getEnvironment();
MutablePropertySources propertySources = environment.getPropertySources();
propertySources.addLast(new MapPropertySource("storeDefaults", storeDefaults));
```

כל PropertySource נרשם עם **שם ייחודי** (כאן `storeDefaults`). השם הזה חשוב, כי בעזרתו אפשר אחר כך למקם מקורות אחרים יחסית אליו.

אז מה קורה כשאותו מפתח מופיע בכמה מקורות? ה-Environment מחפש לפי **סדר**, והראשון שיש לו את המפתח מנצח. הסדר הוא: קודם **properties של ה-JVM** (`System.getProperties()`), אחר כך **משתני הסביבה** (`System.getenv()`), ואחר כך כל PropertySource מותאם שנרשם. כשמוסיפים מקור משלנו, אפשר לקבוע איפה הוא ייכנס לתור: `addFirst` (לפני כולם, ואז הוא מנצח תמיד), `addLast` (אחרי כולם, ואז הוא רק ברירת מחדל), ו-`addBefore` או `addAfter`, שמקבלים את **השם** של מקור קיים ומכניסים לפניו או אחריו.

```mermaid
flowchart LR
    Q(["getProperty(key)"]) --> F["addFirst source"] --> J["systemProperties<br/>(-D, JVM)"] --> E["systemEnvironment<br/>(OS)"] --> L["addLast source"]
    style F fill:#d6f5d6,stroke:#2a2
```

___

<h4 class="hd-exercise" id="ex-2-18">דוגמה 2.18 — Environment ו-PropertySources</h4>

בדוגמה הזו אין בכלל Beans. יוצרים Application Context ריק, רק כדי להגיע ל-Environment שלו, ומשחקים איתו:

```java
AnnotationConfigApplicationContext ctx = new AnnotationConfigApplicationContext();
ConfigurableEnvironment env = ctx.getEnvironment();

System.out.println("java.version = " + env.getProperty("java.version")); // a JVM property
System.out.println("SHELL        = " + env.getProperty("SHELL"));        // an OS environment variable
System.out.println("store.mode   = " + env.getProperty("store.mode"));

// last in line: used only if nobody else has the key
env.getPropertySources().addLast(new MapPropertySource("storeDefaults",
        Map.of("store.mode", "from-defaults", "store.vat", "18")));
System.out.println("\nafter addLast:  store.mode = " + env.getProperty("store.mode")
        + ", store.vat = " + env.getProperty("store.vat", Integer.class));

// first in line: beats everyone
env.getPropertySources().addFirst(new MapPropertySource("storeOverrides",
        Map.of("store.mode", "from-overrides")));
System.out.println("after addFirst: store.mode = " + env.getProperty("store.mode"));

System.out.println("\nsearch order: " + env.getPropertySources().stream().map(PropertySource::getName).toList());
```

מריצים פעם ראשונה, בלי שום דבר מיוחד:

```bash
mvn -q compile exec:java -Dexec.mainClass=mta.patmal.spring.environment.Main
```

```text
java.version = 25.0.3
SHELL        = /bin/zsh
store.mode   = null

after addLast:  store.mode = from-defaults, store.vat = 18
after addFirst: store.mode = from-overrides

search order: [storeOverrides, systemProperties, systemEnvironment, storeDefaults]
```

אותה מתודה, `getProperty`, ענתה על property של ה-JVM (‏`java.version`) ועל משתנה סביבה של ה-Mac (‏`SHELL`), בלי שהקוד יודע מאיפה כל אחד מגיע. `store.mode` לא קיים בהתחלה, אז הוא `null`. אחרי `addLast` הוא מגיע מ-`storeDefaults`, ו-`store.vat` גם הומר ל-`Integer` כמו שביקשנו. אחרי `addFirst`, המקור החדש מנצח. והשורה האחרונה מראה את כל התור, לפי הסדר: המקור שהוספנו ראשון, אחריו ה-JVM ‏(`systemProperties`), אחריו מערכת ההפעלה ‏(`systemEnvironment`), ובסוף המקור שהוספנו אחרון.

עכשיו נראה את התחרות בין השכבות. נריץ עם משתנה סביבה בשם `STORE_MODE`:

```bash
STORE_MODE=from-env mvn -q compile exec:java -Dexec.mainClass=mta.patmal.spring.environment.Main
```

```text
java.version = 25.0.3
SHELL        = /bin/zsh
store.mode   = from-env
```

רגע, ביקשנו `store.mode`, עם נקודה ואותיות קטנות, וקיבלנו את `STORE_MODE`. זה לא מקרה: בשמות של משתני סביבה אי אפשר (או לא נהוג) להשתמש בנקודות, ולכן ה-PropertySource של משתני הסביבה ב-Spring מנסה גם את הגרסה עם קו תחתון ואותיות גדולות. ככה אפשר להגדיר כל property של האפליקציה ממשתנה סביבה, וזה בדיוק מה שעושים בשרתים ובקונטיינרים של Docker.

ועכשיו גם משתנה סביבה וגם `-D` לאותו מפתח:

```bash
STORE_MODE=from-env mvn -q compile exec:java -Dexec.mainClass=mta.patmal.spring.environment.Main -Dstore.mode=from-jvm
```

```text
java.version = 25.0.3
SHELL        = /bin/zsh
store.mode   = from-jvm

after addLast:  store.mode = from-jvm, store.vat = 18
```

ה-JVM מנצח את מערכת ההפעלה, כמו שאמרנו [[#8.3 PropertySource ו-Environment|בסעיף 8.3]]. ושימו לב לשורה של `addLast`: המקור `storeDefaults` כבר לא משפיע על `store.mode`, כי הוא אחרון בתור ומישהו לפניו כבר ענה. הוא עדיין עונה על `store.vat`, שאין לאף אחד אחר. זה בדיוק מה שהופך את `addLast` למקום הטבעי לברירות מחדל, ואת `-D` ומשתני סביבה לדרך לדרוס אותן בלי לגעת בקוד.

> [!tip] טיפ: ‏`-D` ב-IntelliJ
> כשמריצים מ-IntelliJ, את `-Dstore.mode=from-jvm` כותבים ב-Run ‏← Edit Configurations, בשדה VM options (אם הוא לא מוצג, מוסיפים אותו מ-Modify options). משתני סביבה נכנסים באותו חלון, בשדה Environment variables.

## 8.4 קבצי properties: @PropertySource

הוספה ידנית של `MapPropertySource` נחמדה להבנה, אבל ברוב המקרים ה-properties של האפליקציה יושבים ב**קובץ**. ל-Spring יש דרך פשוטה להוסיף PropertySource שמבוסס על קובץ (‏`.properties`, ‏`.xml` ועוד), עם האנוטציה **`@PropertySource`** על מחלקת ההגדרות:

```properties
# src/main/resources/store.properties
store.name=MTA Gadgets
shipping.fee=25
shipping.freeAbove=200
```

```java
@Configuration
@ComponentScan
@PropertySource("classpath:store.properties")
public class StoreConfig {
}
```

הקידומת `classpath:` אומרת ל-Spring לחפש את הקובץ ב-classpath, ולכן שמים אותו ב-`src/main/resources`. אפשר לתת כמה קבצים: ‏`@PropertySource({"classpath:store.properties", "classpath:shipping.properties"})`. והקבצים האלה נכנסים ל-Environment **אחרי** ה-properties של ה-JVM ומשתני הסביבה. כלומר, כל ערך בקובץ הוא בעצם ברירת מחדל, ואפשר לדרוס אותו בעלייה עם `-D`, בלי לגעת בקובץ.

## 8.5 @Value

ועכשיו החלק הכי שימושי: Spring מאפשר להשתמש ב-properties **ישירות בקוד**, עם הביטוי המיוחד **`${<key>}`**. בקוד Java עושים את זה עם האנוטציה **`@Value`**:

```java
@Component
public class ShippingCalculator {

    @Value("${shipping.fee}")
    private int fee;

    @Value("${shipping.express:false}")   // default value after the colon
    private boolean express;
}
```

Spring מחפש את המפתח `shipping.fee` ב-Environment, ממיר את הערך לטיפוס של השדה (כאן `int`) ומזריק אותו. ואם אחרי שם המפתח יש נקודתיים, מה שאחריהן הוא **ערך ברירת מחדל**, שישמש כשהמפתח לא נמצא באף מקור.

שתי הערות מהמצגת. הראשונה: אפשר להשתמש ב-`@Value` גם כדי לקבוע **ערך קבוע**, בלי הביטוי `${}`. ‏`@Value("25")` פשוט מזריק 25. השנייה: **`@Value` על שדה מוזרק אחרי שה-constructor נקרא**, בדיוק כמו `@Autowired`. בתוך ה-constructor השדה עדיין 0 או `null`. ואם צריך את הערך כבר ב-constructor, שמים את `@Value` על **פרמטר של ה-constructor**:

```java
public StoreInfo(@Value("${store.name}") String name) {
    this.name = name;   // already resolved here
}
```

## 8.6 PropertySourcesPlaceholderConfigurer

אז איך ומתי Spring מחשב את הביטוי `${...}` ומחליף אותו בערך? מאחורי הקלעים עובד Bean Factory Post Processor מיוחד בשם **`PropertySourcesPlaceholderConfigurer`**. זוכרים את [[spring/17-lifecycle#5.7 Bean Factory Post Processor|סעיף 5.7]]? זה בדיוק ה-BFPP המפורסם שהבטחנו: הוא רץ על ההגדרות לפני שנוצרים ה-Beans, ומחליף כל `${...}` בערך מה-Environment. ובדיוק כמו כל Bean Factory Post Processor, מגדירים אותו במתודה `static`:

```java
@Bean
public static PropertySourcesPlaceholderConfigurer placeholderConfigurer() {
    return new PropertySourcesPlaceholderConfigurer();
}
```

> [!שימו לב] שימו לב: עם ה-Bean הזה ובלעדיו
> שתי הערות על השקף. הראשונה, קטנה: השם שכתוב בו הוא `PropertySourcePlaceholderConfigurer`, והשם הנכון של המחלקה הוא `PropertySourcesPlaceholderConfigurer`, ‏Sources ברבים. השנייה, חשובה יותר: מהשקף נראה שבלי ה-Bean הזה `@Value` לא יעבוד. בגרסאות הישנות של Spring זה היה נכון, אבל היום, עם `AnnotationConfigApplicationContext`, ‏Spring מוסיף מנגנון גיבוי שפותר את `${...}` מול ה-Environment גם בלי ה-Bean. ההבדל הוא במה שקורה כשמפתח **לא נמצא**: עם ה-Bean, האפליקציה נכשלת בעלייה (`Could not resolve placeholder`). בלעדיו, הערך נשאר **המחרוזת עצמה**, למשל `${store.nmae}`, והאפליקציה ממשיכה לרוץ איתה כאילו כלום. בדקתי את שני המצבים [[#ex-2-19|בדוגמה 2.19]]. ההמלצה: להגדיר את ה-Bean, כדי שטעות הקלדה במפתח תתגלה מיד.

___

<h4 class="hd-exercise" id="ex-2-19">דוגמה 2.19 — @PropertySource ו-@Value</h4>

ההגדרות של החנות יושבות עכשיו בקובץ, `src/main/resources/store.properties`:

```properties
store.name=MTA Gadgets
shipping.fee=25
shipping.freeAbove=200
```

מחלקת ההגדרות מצרפת את הקובץ ל-Environment, וסורקת את ה-package שלה. ובנוסף היא מגדירה את ה-`PropertySourcesPlaceholderConfigurer`, במתודה סטטית, כמו כל Bean Factory Post Processor:

```java
@Configuration
@ComponentScan
@PropertySource("classpath:store.properties")
public class StoreConfig {

    // the bean factory post processor that replaces ${...}; static, like every BFPP
    @Bean
    public static PropertySourcesPlaceholderConfigurer placeholderConfigurer() {
        return new PropertySourcesPlaceholderConfigurer();
    }
}
```

מחשבון דמי המשלוח מקבל את הערכים שלו עם `@Value`. לאחד מהם, `shipping.express`, אין שורה בקובץ, ולכן יש לו ערך ברירת מחדל:

```java
@Component
public class ShippingCalculator {

    @Value("${shipping.fee}")
    private int fee;

    @Value("${shipping.freeAbove}")
    private int freeAbove;

    @Value("${shipping.express:false}")  // not in the file: the default after ':' is used
    private boolean express;

    public ShippingCalculator() {
        System.out.println("ShippingCalculator constructor: fee = " + fee);
    }

    public int shippingFor(int orderTotal) {
        return orderTotal >= freeAbove ? 0 : fee;
    }

    @Override
    public String toString() {
        return "fee=" + fee + ", freeAbove=" + freeAbove + ", express=" + express;
    }
}
```

ובשביל ההשוואה, `StoreInfo` מקבל את שם החנות עם `@Value` על **פרמטר של ה-constructor**:

```java
@Component
public class StoreInfo {
    private final String name;

    // @Value works on constructor parameters too, and then the value is there from the start
    public StoreInfo(@Value("${store.name}") String name) {
        this.name = name;
    }

    public String getName() {
        return name;
    }
}
```

```java
ApplicationContext ctx = new AnnotationConfigApplicationContext(StoreConfig.class);

ShippingCalculator shipping = ctx.getBean(ShippingCalculator.class);
System.out.println("Welcome to " + ctx.getBean(StoreInfo.class).getName());
System.out.println("Shipping settings: " + shipping);
System.out.println("Shipping for 150: " + shipping.shippingFor(150));
System.out.println("Shipping for 250: " + shipping.shippingFor(250));
```

```text
ShippingCalculator constructor: fee = 0
Welcome to MTA Gadgets
Shipping settings: fee=25, freeAbove=200, express=false
Shipping for 150: 25
Shipping for 250: 0
```

השורה הראשונה מראה את ההערה מהשקף: `@Value` על שדה מוזרק **אחרי** ה-constructor, ולכן בתוכו `fee` עדיין 0. ב-`StoreInfo`, שבו `@Value` יושב על פרמטר, השם קיים כבר ב-constructor. שאר הערכים הגיעו מהקובץ, הומרו ל-`int` ול-`boolean`, ו-`express` קיבל את ברירת המחדל. הזמנה של 150 משלמת משלוח, והזמנה של 250 עוברת את הסף ומקבלת משלוח חינם.

ועכשיו מבצע: משלוח חינם לכולם, רק להיום. לא נוגעים בקובץ ולא בקוד, רק מוסיפים `-D` בעלייה:

```bash
mvn -q compile exec:java -Dexec.mainClass=mta.patmal.spring.properties.Main -Dshipping.fee=0
```

```text
Shipping settings: fee=0, freeAbove=200, express=false
Shipping for 150: 0
Shipping for 250: 0
```

(השורות הראשונות זהות, ולכן קיצרתי.) ה-JVM קודם לקובץ בתור של ה-Environment, אז `-Dshipping.fee=0` דרס את הערך מהקובץ.

ומה קורה כשטועים בשם של מפתח? נכתוב ב-`StoreInfo` את `${store.nmae}` במקום `${store.name}`:

```text
Exception in thread "main" org.springframework.beans.factory.BeanCreationException: Error creating bean with name 'storeInfo' defined in file [.../target/classes/mta/patmal/spring/properties/StoreInfo.class]: Unexpected exception during bean creation
...
Caused by: org.springframework.util.PlaceholderResolutionException: Could not resolve placeholder 'store.nmae' in value "${store.nmae}"
```

האפליקציה לא עולה, והשורה של `Caused by` אומרת בדיוק איזה מפתח לא נמצא. מצוין. עכשיו נשאיר את הטעות, ונוריד מ-`StoreConfig` את ה-`@Bean` של ה-`PropertySourcesPlaceholderConfigurer`, כמו שבמקרה קרה בקוד של המרצה בדמו 19:

```text
ShippingCalculator constructor: fee = 0
Welcome to ${store.nmae}
Shipping settings: fee=25, freeAbove=200, express=false
Shipping for 150: 25
Shipping for 250: 0
```

הפתעה כפולה. קודם כול, כל שאר ה-`@Value` **עדיין עובדים**, בלי ה-configurer. ‏Spring מוסיף מנגנון גיבוי שפותר `${...}` מול ה-Environment. אבל המנגנון הזה **סלחני**: מפתח שלא נמצא לא מכשיל את העלייה, והביטוי נשאר כמו שהוא, כמחרוזת. החנות מברכת את הלקוחות ב-"Welcome to ${store.nmae}", וזה בדיוק מה שתיבת ה"שימו לב" [[#8.6 PropertySourcesPlaceholderConfigurer|בסעיף 8.6]] מזהירה ממנו. עם ה-configurer, אותה טעות לא הייתה מגיעה ללקוחות.

___

<h4 class="hd-exercise" id="ex-2-20">דוגמה 2.20 — לקשור קבוצת properties למחלקה</h4>

[[#ex-2-19|בדוגמה 2.19]] כל ערך קיבל `@Value` משלו. עם שלושה ערכים זה בסדר, אבל במערכת אמיתית יש עשרות, והם מתפזרים בין מחלקות, כל אחד עם המחרוזת `"${...}"` שלו. הרעיון של הדוגמה הזו: מחלקה **אחת** שמשקפת קבוצה של properties, כאן כל המפתחות שמתחילים ב-`shipping`, וממולאת אוטומטית. אותו קובץ `store.properties`:

```properties
store.name=MTA Gadgets
shipping.fee=25
shipping.freeAbove=200
```

נתחיל מממשק קטן. Bean שרוצה להתמלא מ-properties אומר מאיזו קידומת (prefix) הוא קורא:

```java
// A bean that wants to be filled from properties says which prefix it reads
public interface Settings {
    String prefix();
}
```

ומחלקת ההגדרות של המשלוחים היא Bean רגיל, עם שדות, getters ו-setters, בלי אף `@Value`:

```java
@Component
public class ShippingSettings implements Settings {
    private int fee;
    private int freeAbove;
    private boolean express;

    @Override
    public String prefix() {
        return "shipping";
    }

    public int getFee() { return fee; }
    public void setFee(int fee) { this.fee = fee; }

    public int getFreeAbove() { return freeAbove; }
    public void setFreeAbove(int freeAbove) { this.freeAbove = freeAbove; }

    public boolean isExpress() { return express; }
    public void setExpress(boolean express) { this.express = express; }

    @Override
    public String toString() {
        return "fee=" + fee + ", freeAbove=" + freeAbove + ", express=" + express;
    }
}
```

מי ממלא אותה? Bean Post Processor, כמו [[spring/17-lifecycle#5.6 Bean Post Processor|בסעיף 5.6]]. הוא רץ על כל Bean, וכשהוא פוגש Bean שמממש `Settings`, הוא עובר על כל ה-properties שלו (במובן של Java Beans: זוגות של getter ו-setter), בונה לכל אחד מפתח מהקידומת ומהשם (‏`shipping.freeAbove`), ואם יש מפתח כזה ב-Environment, הוא מכניס את הערך. כדי לקבל את ה-Environment, הוא מממש `EnvironmentAware`, עוד ממשק Aware [[spring/17-lifecycle#5.2 Aware: Bean שרוצה לדעת דברים על Spring|מסעיף 5.2]]:

```java
@Component
public class SettingsBinder implements BeanPostProcessor, EnvironmentAware {
    private Environment environment;

    @Override
    public void setEnvironment(Environment environment) {
        this.environment = environment;
    }

    @Override
    public Object postProcessBeforeInitialization(Object bean, String beanName) {
        if (bean instanceof Settings settings) {
            BeanWrapper wrapper = new BeanWrapperImpl(bean); // reflection: finds setters, converts types
            for (PropertyDescriptor property : wrapper.getPropertyDescriptors()) {
                String key = settings.prefix() + "." + property.getName(); // e.g. shipping.freeAbove
                if (wrapper.isWritableProperty(property.getName()) && environment.containsProperty(key)) {
                    wrapper.setPropertyValue(property.getName(), environment.getProperty(key));
                }
            }
        }
        return bean;
    }
}
```

`BeanWrapper` הוא כלי של Spring שעוטף אובייקט ונותן גישה ל-properties שלו לפי שם, ב-reflection. זה אותו כלי ש-Spring עצמו משתמש בו כדי לבצע `<property name="..." value="..."/>` מה-XML, כולל ההמרה של המחרוזת `"25"` ל-`int`. ושימו לב שהמילוי קורה **לפני** האתחול, כך ש-`@PostConstruct` של `ShippingSettings`, אילו היה לה כזה, כבר היה רואה את הערכים.

מי שצריך את ההגדרות פשוט מקבל אותן בהזרקה:

```java
@Component
public class ShippingCalculator {
    private final ShippingSettings settings;

    public ShippingCalculator(ShippingSettings settings) {
        this.settings = settings;
    }

    public int shippingFor(int orderTotal) {
        return orderTotal >= settings.getFreeAbove() ? 0 : settings.getFee();
    }
}
```

מחלקת ההגדרות של Spring כוללת רק `@ComponentScan` ו-`@PropertySource("classpath:store.properties")`. מריצים:

```java
ApplicationContext ctx = new AnnotationConfigApplicationContext(StoreConfig.class);

System.out.println("Shipping settings: " + ctx.getBean(ShippingSettings.class));
System.out.println("Shipping for 150: " + ctx.getBean(ShippingCalculator.class).shippingFor(150));
```

```text
Shipping settings: fee=25, freeAbove=200, express=false
Shipping for 150: 25
```

`fee` ו-`freeAbove` הגיעו מהקובץ, ו-`express`, שאין לו שורה, נשאר עם הערך ההתחלתי שלו. וכיוון שה-binder קורא מה-Environment ולא ישירות מהקובץ, כל שכבות ה-properties עובדות גם כאן:

```bash
mvn -q compile exec:java -Dexec.mainClass=mta.patmal.spring.binding.Main -Dshipping.express=true
```

```text
Shipping settings: fee=25, freeAbove=200, express=true
Shipping for 150: 25
```

מה הרווחנו לעומת `@Value`? הגדרה חדשה של משלוחים, נגיד `shipping.maxWeight`, היא שדה ו-setter חדשים ב-`ShippingSettings`, וזהו. לא מחרוזת `"${...}"` חדשה, ולא נגיעה ב-binder. וכל ההגדרות של נושא אחד יושבות במחלקה אחת, עם טיפוסים, שאפשר להזריק לכל מי שצריך.

> [!הרחבה משעממת] הרחבה משעממת: ככה עושים את זה ב-Spring Boot
> הדמו של המרצה מציג את הרעיון כהקדמה לטכניקה של Spring Boot, ואכן Spring Boot נותן את כל זה מוכן: שמים על המחלקה `@ConfigurationProperties(prefix = "shipping")`, ו-Spring Boot ממלא אותה, בדיוק כמו ה-`SettingsBinder` שלנו, רק עם הרבה יותר יכולות. למשל, הוא מבין גם `shipping.free-above` וגם `SHIPPING_FREEABOVE`, ויודע לבדוק את הערכים עם annotations של validation. נפגוש אותו כשנגיע ל-Spring Boot.

___

> [!פלשבקים מגיא רונן] פלשבקים מגיא רונן
> ב-ASP.NET Core כל זה נקרא Configuration. ה-`appsettings.json` הוא ה-`store.properties`, ‏`IConfiguration` הוא ה-`Environment`, וגם שם יש שכבות שנבדקות לפי סדר: הקובץ, אחריו `appsettings.Development.json`, אחריו משתני סביבה, ואחריהם הארגומנטים של שורת הפקודה. המקור שנוסף אחרון מנצח. ומה שעשינו [[#ex-2-20|בדוגמה 2.20]] הוא בדיוק ה-**Options pattern**: ‏`builder.Services.Configure<ShippingSettings>(builder.Configuration.GetSection("Shipping"))`, ואז מזריקים `IOptions<ShippingSettings>`.

> [!לסיכום] לסיכום
> ל-Java יש שתי שכבות של properties: משתני סביבה (`System.getenv`) ו-properties של ה-JVM (`System.getProperties`, ‏`-D`). ב-Spring כל מקור של properties הוא **PropertySource**, וה-**Environment** מחזיק את כולם ומחפש בהם לפי סדר: JVM, אחריו משתני הסביבה, אחריו מקורות מותאמים (שאפשר למקם עם `addFirst`, ‏`addLast`, ‏`addBefore`, ‏`addAfter`). את ה-Environment מקבלים מה-context או עם `@Autowired`. ‏**`@PropertySource`** מוסיף קובץ properties, ו-**`@Value("${key:default}")`** מזריק ערך (אחרי ה-constructor, אלא אם הוא על פרמטר). את ה-`${}` מחליף ה-BFPP ‏**`PropertySourcesPlaceholderConfigurer`**, שמגדירים כ-`static`, וכדאי להגדיר אותו כדי שמפתח חסר יכשיל את העלייה.
