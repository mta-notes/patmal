---
publish: true
url: spring/20-properties
description: "משתני סביבה ו-system properties, Environment ו-PropertySource, @PropertySource, @Value ו-PropertySourcesPlaceholderConfigurer."
---
# חלק 20: Properties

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

#### דוגמה 2.18 — Environment ו-PropertySources

שולפים מה-Environment property של ה-JVM ומשתנה סביבה, מוסיפים מקור עם `addLast` ומקור עם `addFirst`, ומריצים עם משתנה סביבה ועם `-D` כדי לראות מי מנצח את מי. בדרך מתגלה ש-Spring מוצא את `store.mode` גם במשתנה סביבה בשם `STORE_MODE`.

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

אז איך ומתי Spring מחשב את הביטוי `${...}` ומחליף אותו בערך? מאחורי הקלעים עובד Bean Factory Post Processor מיוחד בשם **`PropertySourcesPlaceholderConfigurer`**. זוכרים את סעיף 5.7? זה בדיוק ה-BFPP המפורסם שהבטחנו: הוא רץ על ההגדרות לפני שנוצרים ה-Beans, ומחליף כל `${...}` בערך מה-Environment. ובדיוק כמו כל Bean Factory Post Processor, מגדירים אותו במתודה `static`:

```java
@Bean
public static PropertySourcesPlaceholderConfigurer placeholderConfigurer() {
    return new PropertySourcesPlaceholderConfigurer();
}
```

> [!שימו לב] שימו לב: עם ה-Bean הזה ובלעדיו
> שתי הערות על השקף. הראשונה, קטנה: השם שכתוב בו הוא `PropertySourcePlaceholderConfigurer`, והשם הנכון של המחלקה הוא `PropertySourcesPlaceholderConfigurer`, ‏Sources ברבים. השנייה, חשובה יותר: מהשקף נראה שבלי ה-Bean הזה `@Value` לא יעבוד. בגרסאות הישנות של Spring זה היה נכון, אבל היום, עם `AnnotationConfigApplicationContext`, ‏Spring מוסיף מנגנון גיבוי שפותר את `${...}` מול ה-Environment גם בלי ה-Bean. ההבדל הוא במה שקורה כשמפתח **לא נמצא**: עם ה-Bean, האפליקציה נכשלת בעלייה (`Could not resolve placeholder`). בלעדיו, הערך נשאר **המחרוזת עצמה**, למשל `${store.nmae}`, והאפליקציה ממשיכה לרוץ איתה כאילו כלום. בדקתי את שני המצבים בדוגמה 2.19. ההמלצה: להגדיר את ה-Bean, כדי שטעות הקלדה במפתח תתגלה מיד.

___

#### דוגמה 2.19 — @PropertySource ו-@Value

מחשבון דמי משלוח שמקבל את ההגדרות שלו מקובץ `store.properties` עם `@Value`, כולל ערך ברירת מחדל, ודריסה של ערך מהקובץ עם `-D` בלי לגעת בקובץ. בסוף טעות הקלדה בשם של מפתח, פעם עם `PropertySourcesPlaceholderConfigurer` ופעם בלעדיו.

___

#### דוגמה 2.20 — לקשור קבוצת properties למחלקה

במקום `@Value` נפרד לכל ערך, מחלקה אחת, `ShippingSettings`, שמשקפת את כל המפתחות שמתחילים ב-`shipping`, ו-Bean Post Processor קטן שממלא אותה אוטומטית מה-Environment. זה הרעיון שעומד מאחורי `@ConfigurationProperties` של Spring Boot, שנפגוש בהמשך הקורס.

___

> [!פלשבקים מגיא רונן] פלשבקים מגיא רונן
> ב-ASP.NET Core כל זה נקרא Configuration. ה-`appsettings.json` הוא ה-`store.properties`, ‏`IConfiguration` הוא ה-`Environment`, וגם שם יש שכבות שנבדקות לפי סדר: הקובץ, אחריו `appsettings.Development.json`, אחריו משתני סביבה, ואחריהם הארגומנטים של שורת הפקודה. המקור שנוסף אחרון מנצח. ומה שעשינו בדוגמה 2.20 הוא בדיוק ה-**Options pattern**: ‏`builder.Services.Configure<ShippingSettings>(builder.Configuration.GetSection("Shipping"))`, ואז מזריקים `IOptions<ShippingSettings>`.

> [!לסיכום] לסיכום
> ל-Java יש שתי שכבות של properties: משתני סביבה (`System.getenv`) ו-properties של ה-JVM (`System.getProperties`, ‏`-D`). ב-Spring כל מקור של properties הוא **PropertySource**, וה-**Environment** מחזיק את כולם ומחפש בהם לפי סדר: JVM, אחריו משתני הסביבה, אחריו מקורות מותאמים (שאפשר למקם עם `addFirst`, ‏`addLast`, ‏`addBefore`, ‏`addAfter`). את ה-Environment מקבלים מה-context או עם `@Autowired`. ‏**`@PropertySource`** מוסיף קובץ properties, ו-**`@Value("${key:default}")`** מזריק ערך (אחרי ה-constructor, אלא אם הוא על פרמטר). את ה-`${}` מחליף ה-BFPP ‏**`PropertySourcesPlaceholderConfigurer`**, שמגדירים כ-`static`, וכדאי להגדיר אותו כדי שמפתח חסר יכשיל את העלייה.
