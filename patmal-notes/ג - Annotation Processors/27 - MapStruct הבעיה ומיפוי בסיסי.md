---
publish: true
url: annotations/27-mapstruct-basics
description: "למה צריך להמיר אובייקטים בין שכבות, מה זה MapStruct, ממשק @Mapper, ההנחות של ברירת המחדל, Mappers.getMapper ו-@Mapping לשמות ולטיפוסים שונים."
---
# חלק 27: MapStruct: הבעיה ומיפוי בסיסי

## 5.1 הבעיה: אותו מידע, כמה מחלקות

[[ב - Spring/19 - Beans עצמאיים עם @Component#7.7 Stereotypes|בנושא של Spring]] ראינו שאפליקציות בנויות בשכבות: Controller, ‏Service, ‏Repository. מה שלא אמרנו אז הוא שכל שכבה מעדיפה **אובייקטים משלה** כדי להעביר מידע (carrier objects). זה חלק מ"הפרדת האחריות" (separation of concerns): כל שכבה מחזיקה את המידע בצורה שמתאימה **לה**.

ניקח מוצר בחנות. בשכבת הנתונים הוא **Entity**: מחלקה שמשקפת שורה בטבלה, עם המזהה הפנימי, המחיר כמספר, תאריך ההוספה כ-`LocalDate`, ודגל `active`. אבל מה שהאתר מציג ללקוח הוא משהו אחר: מחיר כטקסט מעוצב ("199.90 ש"ח"), סטטוס במילים ("במבצע") במקום `true`, ובלי שדות פנימיים שהלקוח לא אמור לראות. לאובייקט שעובר בין השרת ללקוח קוראים **DTO** (Data Transfer Object). ושני האובייקטים צריכים **לעבור תרגום** הלוך וחזור: מ-Entity ל-DTO כשמציגים, ומ-DTO ל-Entity כשהלקוח שולח עדכון.

```mermaid
flowchart LR
    UI["Browser / mobile app"] <-->|"JSON"| C["Controller layer<br/>works with DTOs"]
    C <-->|"mapping"| S["Service layer"]
    S <-->|"mapping"| R["Repository layer<br/>works with Entities"]
    R <--> DB[("Database")]
```

הנה הדוגמה מהמצגת. מכונית, בשתי שכבות:

```java
public class Car {
    private String make;
    private int numberOfSeats;
    private CarType type;          // an enum
    // constructor, getters, setters etc.
}

public class CarDto {
    private String make;
    private int seatCount;         // a different name
    private String type;           // a different type
    // constructor, getters, setters etc.
}
```

והתרגום, כמו שכותבים אותו ביד:

```java
public CarDto toDto(Car car) {
    if (car == null) {
        return null;
    }
    CarDto dto = new CarDto();
    dto.setMake(car.getMake());
    dto.setSeatCount(car.getNumberOfSeats());
    dto.setType(car.getType() == null ? null : car.getType().name());
    return dto;
}
```

שלושה שדות, ועשר שורות. במערכת אמיתית יש עשרות מחלקות כאלה, עם עשרות שדות, וכל אחת בשני כיוונים. המצגת מונה את הבעיות: התרגום **מייגע** לכתיבה, ל**קריאה** ולתחזוקה, והוא **מועד לטעויות**. וטעויות כאן הן מהסוג השקט. מי שיכתוב `dto.setFirstName(customer.getLastName())` יקבל קוד שמתקמפל. מי שיוסיף שדה חדש לשתי המחלקות וישכח לעדכן את התרגום, יקבל `null` בשדה הזה, בלי שום שגיאה.

והבעיה האחרונה בשקף: הקוד הזה הוא **אימפרטיבי** (imperative): הוא מתאר **איך**, שלב אחרי שלב (צור אובייקט, העתק את זה, העתק את זה). מה שבאמת רצינו לומר הוא **דקלרטיבי** (declarative): **מה** הקשר בין המחלקות. "`Car` הופך ל-`CarDto`, ו-`numberOfSeats` נקרא שם `seatCount`." זה בדיוק ההבדל שראינו [[א - Maven/01 - למה בכלל צריך כלי בנייה#1.3 קצת היסטוריה: Make, Ant ו-Maven|בין Ant ל-Maven]].

## 5.2 מה זה MapStruct

**MapStruct** היא ספרייה ש**כותבת בשבילנו את הקוד של המיפוי** (object mapping) בין אובייקטים. אנחנו מצהירים **מה** ממופה למה, והיא כותבת את ה**איך**.

היא עובדת לפי עיקרון שכבר פגשנו ב-Maven: **Convention over Configuration** (‏CoC). יש לה **ברירות מחדל הגיוניות** שמכסות את רוב המקרים (שדה בשם `make` עובר לשדה בשם `make`), ומקום להגדרות **רק איפה שצריך** (`numberOfSeats` עובר ל-`seatCount`).

וכמו Lombok, ‏**MapStruct היא annotation processor**. מה זה אומר בפועל? יש ספריות מיפוי אחרות, כמו **ModelMapper**, שעושות את העבודה **בזמן ריצה**: בכל מיפוי הן בודקות ב-reflection אילו שדות יש לכל מחלקה, ומעתיקות לפי השמות. ‏MapStruct עושה את הבדיקה הזו **פעם אחת, בקומפילציה**, ומייצרת קוד Java רגיל, בדיוק כמו הקוד שהיינו כותבים ביד. מכאן שלושת היתרונות שבשקף: **אין reflection בזמן ריצה**, ולכן **המיפוי מהיר** (קריאה רגילה ל-getter ול-setter), ו**הקוד שנוצר ברור ותמציתי**: אפשר לפתוח אותו, לקרוא אותו ולדבג אותו. ויש עוד יתרון, שהוא אולי החשוב מכולם: טעויות במיפוי (שדה שלא קיים, טיפוס שאי אפשר להמיר) מתגלות **בקומפילציה**, ולא אצל הלקוח.

| | מיפוי ידני | ModelMapper (reflection) | MapStruct (annotation processor) |
|---|---|---|---|
| מי כותב את הקוד | אנחנו | אף אחד: הכול נעשה בזמן ריצה | MapStruct, בקומפילציה |
| מהירות | מהיר | איטי יחסית | מהיר, כמו ידני |
| שדה ביעד שאף אחד לא ממלא | `null` בשקט | `null` בשקט (אלא אם מבקשים בדיקה בזמן ריצה) | אזהרה (או שגיאה) בקומפילציה |
| אפשר לקרוא את הקוד ולדבג אותו? | כן | אין קוד | כן, ב-`target/generated-sources` |

קצת היסטוריה: MapStruct נוצרה ב-2013 (את הפרויקט הקים Gunnar Morling), והגרסה ה"בוגרת" הראשונה, 1.0, יצאה בסוף 2015 (בשקף כתוב 2016). זה פרויקט קוד פתוח, והתיעוד שלו, כולל מדריך מפורט עם דוגמאות, נמצא ב-[mapstruct.org](https://mapstruct.org/documentation/stable/reference/html/).

## 5.3 להוסיף את MapStruct לפרויקט

השקף מציין את התלות `org.mapstruct:mapstruct:1.6.3`. ‏1.6.3 היא גם הגרסה היציבה האחרונה בזמן כתיבת שורות אלה (הגרסה 1.7 נמצאת בשלב של release candidate). אבל כאן יש פרט שקל לפספס: MapStruct מגיעה ב**שני** artifacts. ‏`mapstruct` הוא ספרייה קטנה עם **האנוטציות** (`@Mapper`, ‏`@Mapping`) ועם המחלקה `Mappers`, והוא נדרש גם בזמן ריצה. ‏`mapstruct-processor` הוא **ה-processor עצמו**, שנדרש רק בקומפילציה. לכן ההגדרה המלאה היא:

```xml
<properties>
    <mapstruct.version>1.6.3</mapstruct.version>
</properties>

<dependencies>
    <dependency>
        <groupId>org.mapstruct</groupId>
        <artifactId>mapstruct</artifactId>       <!-- the annotations: compile + runtime -->
        <version>${mapstruct.version}</version>
    </dependency>
</dependencies>

<build>
    <plugins>
        <plugin>
            <groupId>org.apache.maven.plugins</groupId>
            <artifactId>maven-compiler-plugin</artifactId>
            <version>3.15.0</version>
            <configuration>
                <annotationProcessorPaths>
                    <path>
                        <groupId>org.mapstruct</groupId>
                        <artifactId>mapstruct-processor</artifactId>   <!-- the processor: compile only -->
                        <version>${mapstruct.version}</version>
                    </path>
                </annotationProcessorPaths>
            </configuration>
        </plugin>
    </plugins>
</build>
```

> [!שימו לב] שימו לב
> עם התלות מהשקף בלבד (`mapstruct`, בלי `mapstruct-processor`), הפרויקט **מתקמפל בלי שום שגיאה**, כי האנוטציות והממשק קיימים. אבל אף אחד לא מייצר את המימוש, והתוכנה נופלת רק כשהיא רצה, בשורה הראשונה שנוגעת ב-mapper:
>
> ```text
> Exception in thread "main" java.lang.ExceptionInInitializerError
> Caused by: java.lang.RuntimeException: java.lang.ClassNotFoundException: Cannot find implementation for mta.patmal.mapstruct.basics.CustomerMapper
> ```
>
> וזה קורה בכל גרסה של JDK, לא רק מ-23: ה-processor פשוט לא נמצא באף מקום. אם רואים את השגיאה הזו, הדבר הראשון לבדוק הוא `annotationProcessorPaths`.

## 5.4 ‏@Mapper: ממשק, ומתודות מיפוי

איך משתמשים? שני צעדים, לפי השקף. **יוצרים ממשק ומסמנים אותו ב-`@Mapper`.** ובתוכו **כותבים מתודות מיפוי**: כל מתודה מקבלת פרמטר **אחד**, ומחזירה ערך, ו-MapStruct ממפה מהטיפוס של הפרמטר לטיפוס של ערך ההחזרה:

```java
@Mapper
public interface CustomerMapper {

    CustomerDto toDto(Customer customer);      // Customer -> CustomerDto

    Customer toEntity(CustomerDto dto);        // and back
}
```

זה הכול. אין כאן אף שורת מימוש. בזמן הקומפילציה, MapStruct רואה את `@Mapper`, עובר על המתודות, ולכל אחת בודק אילו שדות יש בטיפוס המקור ואילו בטיפוס היעד. ואז הוא כותב מחלקה בשם **`CustomerMapperImpl`**, שמממשת את הממשק, ושומר אותה ב-`target/generated-sources/annotations`. שם המתודות לא משנה ל-MapStruct (אפשר `toDto`, ‏`customerToCustomerDto`, ‏`convert`); מה שקובע הוא הטיפוסים.

כדי לבנות את המימוש, MapStruct מניח כמה הנחות על המחלקות, ואלה **ברירות המחדל** שבשקף:

**השדות נקראים אותו דבר.** ‏`firstName` עובר ל-`firstName`. ‏MapStruct לא מנחש ש-`numberOfSeats` ו-`seatCount` הם אותו דבר.

**לכל מחלקה יש getter ו-setter מתאים.** ‏MapStruct לא ניגש לשדות הפרטיים: הוא קורא מהמקור עם `getX()` (או `isX()`) וכותב ליעד עם `setX(...)`.

**לכל מחלקה יש בנאי ריק (default constructor).** כי המימוש מתחיל ב-`new CustomerDto()` ורק אז קורא ל-setters.

ומה קורה כשהשמות או הטיפוסים שונים? בשביל זה יש את **`@Mapping`**. כל `@Mapping` מעל מתודה מגדיר שדה אחד: `target` הוא השם בטיפוס היעד, ו-`source` הוא השם בטיפוס המקור. זה הקוד מהשקף:

```java
@Mapper
public interface CarMapper {

    @Mapping(target = "manufacturer", source = "make")
    @Mapping(target = "seatCount", source = "numberOfSeats")
    CarDto carToCarDto(Car car);

    @Mapping(target = "fullName", source = "name")
    PersonDto personToPersonDto(Person person);
}
```

את השדות שלא כתבנו עליהם `@Mapping` (כאן, למשל, `type`), MapStruct ממפה לבד לפי השם, כרגיל. כלומר, כותבים `@Mapping` **רק** לחריגים. זה ה-CoC.

> [!שימו לב] שימו לב
> שני השקפים לא מתאימים זה לזה. ב-`CarDto` של סעיף 5.1 (שקף 21) השדה נקרא `make`, אבל ה-mapper שלמעלה (שקף 25, שמגיע מהתיעוד של MapStruct) ממפה את `make` לשדה בשם `manufacturer`, שלא קיים ב-`CarDto` הזה. אם מקמפלים את שניהם ביחד, MapStruct עוצר את הבנייה:
>
> ```text
> [ERROR] .../CarMapper.java:[13,12] Unknown property "manufacturer" in result type CarDto. Did you mean "make"?
> ```
>
> וזו בעצם הדגמה טובה ליתרון של MapStruct: טעות בשם של שדה היא שגיאת קומפילציה, עם הצעה לתיקון. עם `CarDto` של שקף 21, שבו השם זהה, ה-`@Mapping` הראשון פשוט מיותר. מוחקים אותו, ו-MapStruct ממפה את `make` לבד, את `numberOfSeats` ל-`seatCount` לפי ה-`@Mapping` השני, ואת ה-enum `CarType` ל-`String` עם `car.getType().name()`.

וטיפוסים שונים? הרבה המרות MapStruct עושה לבד (implicit type conversions): בין פרימיטיבים לעטיפות שלהם (`int` ו-`Integer`), בין מספרים למחרוזות, בין enum למחרוזת (ה-`CarType` ל-`String` שבדוגמה), ובין תאריכים למחרוזות. ולהמרות שהוא לא מכיר, כותבים מתודה משלנו. נראה את זה בסעיף 5.6.

## 5.5 להשיג mapper: ‏Mappers.getMapper ו-INSTANCE

יש לנו ממשק, ו-MapStruct ייצר לו מימוש. איך מקבלים מופע? המחלקה `Mappers` נותנת מתודת factory:

```java
CarMapper mapper = Mappers.getMapper(CarMapper.class);
```

`getMapper` מחפש מחלקה בשם `CarMapperImpl` (שם הממשק עם `Impl`), טוען אותה ויוצר ממנה מופע. זו פעולה של reflection, אבל היא קורית **פעם אחת**. המיפויים עצמם הם קריאות רגילות למתודות.

ובגלל שאין טעם ליצור mapper חדש בכל פעם (אין לו שום מצב, הוא רק מעתיק), יש **מוסכמה**: מחזיקים מופע אחד בתוך הממשק עצמו, בשדה בשם `INSTANCE`:

```java
@Mapper
public interface CarMapper {

    CarMapper INSTANCE = Mappers.getMapper(CarMapper.class);

    CarDto carToCarDto(Car car);
}
```

(שדה בממשק הוא תמיד `public static final`, גם בלי לכתוב את זה.) ואז, מכל מקום בקוד:

```java
Car car = ...;
CarDto dto = CarMapper.INSTANCE.carToCarDto(car);
```

> [!tip] טיפ: mapper בתור Bean של Spring
> באפליקציית Spring לא צריך `INSTANCE`: אפשר לבקש מ-MapStruct שהמימוש יהיה Bean. ‏`@Mapper(componentModel = "spring")` גורם למחלקה שנוצרת להיות מסומנת ב-`@Component`, ואז מזריקים אותה כמו כל Bean אחר. בדקנו:
>
> ```java
> @Mapper(componentModel = "spring")   // the generated class gets @Component
> public interface ProductMapper {
>     ProductDto toDto(Product product);
> }
>
> @Service
> public class CatalogService {
>     private final ProductMapper mapper;
>
>     public CatalogService(ProductMapper mapper) {   // injected like any other bean
>         this.mapper = mapper;
>     }
> }
> ```
>
> ב-`ProductMapperImpl` שנוצר מופיעה השורה `@Component` מעל `public class ProductMapperImpl implements ProductMapper`, ו-`ctx.getBean(ProductMapper.class)` מחזיר אותה.

___

#### דוגמה 3.7 — mapper ראשון

לקוח ו-DTO של לקוח עם אותם שדות בדיוק, וממשק `@Mapper` עם שתי מתודות, הלוך וחזור. מריצים, ואז פותחים את `CustomerMapperImpl` ש-MapStruct כתב, ורואים שזה קוד Java רגיל לגמרי.

___

## 5.6 ‏@Mapping לעומק: שמות, טיפוסים ומתודות משלנו

בדוגמה של המצגת (Demo 2) המחלקות כבר לא מתאימות זו לזו: לחלק מהשדות יש שמות אחרים, ולחלק טיפוסים אחרים. בואו נראה מה עושים בכל מקרה.

**שם שונה, אותו טיפוס:** ‏`@Mapping(target = ..., source = ...)`, כמו שראינו.

**טיפוס שונה, ו-MapStruct יודע להמיר:** לפעמים לא צריך כלום. ‏`double` ל-`String`, למשל, ‏MapStruct ממיר לבד עם `String.valueOf`. ואם רוצים פורמט מסוים, יש לזה מאפיינים ב-`@Mapping`: ‏`numberFormat` למספרים (בפורמט של `DecimalFormat`) ו-`dateFormat` לתאריכים (בפורמט של `DateTimeFormatter`):

```java
@Mapping(target = "price", numberFormat = "#,##0.00 ILS")               // 199.9 -> "199.90 ILS"
@Mapping(target = "addedYear", source = "addedOn", dateFormat = "yyyy") // 2024-03-15 -> "2024"
```

**טיפוס שונה, עם לוגיקה משלנו:** כשההמרה היא החלטה עסקית (`true` הופך ל-"במבצע", ו-`false` ל-"הוצא מהמלאי"), כותבים מתודה. הממשק יכול להכיל מתודות `default`, ו-MapStruct ישתמש בהן. כדי לקשר מתודה מסוימת לשדה מסוים, נותנים לה שם עם **`@Named`**, ומפנים אליו מה-`@Mapping` עם **`qualifiedByName`**:

```java
@Mapping(target = "status", source = "active", qualifiedByName = "activeToStatus")
ProductDto toDto(Product product);

@Named("activeToStatus")
default String activeToStatus(boolean active) {
    return active ? "On sale" : "Discontinued";
}
```

למה צריך את `@Named`, ולא מספיק שהטיפוסים מתאימים? כי בלי שם, MapStruct ישתמש במתודה `boolean -> String` הזו **בכל** מקום שבו יש המרה מ-`boolean` ל-`String` באותו mapper. השם הופך אותה ממתודה "כללית" למתודה שמשתמשים בה רק כשמבקשים.

ומה קורה כשמשהו לא מסתדר? כאן MapStruct מראה את הכוח של עבודה בזמן קומפילציה. **שדה ביעד שאף אחד לא ממלא** הוא **אזהרה** בקומפילציה:

```text
[WARNING] .../ProductMapper.java:[11,16] Unmapped target properties: "productId, name, addedYear, status".
```

ואם רוצים שזה יהיה **שגיאה**, שמונעת בנייה, כותבים `@Mapper(unmappedTargetPolicy = ReportingPolicy.ERROR)`. ו**שם שגוי** ב-`source` הוא תמיד שגיאה, כולל הצעה לתיקון:

```text
[ERROR] .../ProductMapper.java:[18,16] No property named "titel" exists in source parameter(s). Did you mean "title"?
```

___

#### דוגמה 3.8 — שמות וטיפוסים שונים

מוצר בחנות ו-DTO שנראה אחרת לגמרי: מזהה ושם בשמות אחרים, מחיר כטקסט מעוצב, שנה במקום תאריך, וסטטוס במילים. קודם בלי שום `@Mapping`, כדי לראות את האזהרה ואת ה-`null`-ים, ואחר כך עם `@Mapping`, ‏`numberFormat`, ‏`dateFormat` ומתודה עם `@Named`.

___

> [!פלשבקים מגיא רונן] פלשבקים מגיא רונן
> ב-.NET הספרייה הוותיקה והמוכרת למיפוי היא **AutoMapper**, והיא עובדת כמו ModelMapper: בזמן ריצה, עם reflection (ובונה מראש פונקציות מיפוי כדי להאיץ). המקבילה הישירה של MapStruct היא **Mapperly**, שבנויה על Source Generators, שהכרנו בפרק 1: מגדירים `partial class` עם `[Mapper]` ומתודות `partial` בלי גוף, וה-generator כותב את הגוף בזמן הקומפילציה. בדיוק אותו רעיון, כולל אזהרות קומפילציה על שדות שלא מופו.

> [!לסיכום] לסיכום
> באפליקציה בשכבות, לאותו מידע יש כמה מחלקות (Entity, ‏DTO), וצריך להמיר ביניהן. המרה ידנית מייגעת, מועדת לטעויות שקטות ואימפרטיבית. **MapStruct** הוא annotation processor שכותב את קוד המיפוי בקומפילציה, לפי Convention over Configuration: בלי reflection בזמן ריצה, מהיר, וקריא. צריך גם את `mapstruct` (אנוטציות) וגם את `mapstruct-processor` (ב-`annotationProcessorPaths`), אחרת מקבלים `Cannot find implementation` בזמן ריצה. כותבים ממשק עם **`@Mapper`** ומתודות שממפות מהפרמטר לערך ההחזרה, ו-MapStruct מייצר `...Impl`. ברירת המחדל: שמות זהים, getters ו-setters ובנאי ריק. לשמות שונים כותבים **`@Mapping(target, source)`**, לפורמטים `numberFormat` ו-`dateFormat`, ולהמרה עם לוגיקה משלנו מתודה עם **`@Named`** ו-`qualifiedByName`. את המופע מקבלים עם **`Mappers.getMapper`**, ובמוסכמה שומרים אותו ב-`INSTANCE` (או, ב-Spring, עם `componentModel = "spring"`). שדה שלא מופה הוא אזהרת קומפילציה, ושם שגוי הוא שגיאה.
