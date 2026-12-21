---
publish: true
url: annotations/28-mapstruct-advanced
description: "מיפוי של אובייקטים מקוננים (composition) ושל אוספים ב-MapStruct, ואיך משלבים את MapStruct עם Lombok בעזרת lombok-mapstruct-binding."
---
# חלק 28: MapStruct: מבנים מורכבים ו-Lombok

## 6.1 Composition: אובייקט בתוך אובייקט

עד עכשיו כל השדות היו "פשוטים": מספרים, מחרוזות, תאריכים. אבל אובייקטים אמיתיים מורכבים מאובייקטים אחרים. לקוח בחנות, למשל, מחזיק כתובת:

```java
public class User {
    private Long id;
    private String username;
    private String email;
    private Address homeAddress;      // an object, not a simple value
    // getters, setters...
}

public class Address {
    private String street;
    private String city;
    private String state;
    private String zipCode;
    private String country;
    // getters, setters...
}
```

ובצד של ה-DTO, ל-`UserDto` יש שדה `homeAddress` מטיפוס **`AddressDto`**. אי אפשר פשוט להעתיק את ה-`Address` לשדה הזה, כי הטיפוסים שונים: צריך **למפות** גם אותו. לזה קוראים **composition** (הרכבה): המיפוי של `User` מורכב גם ממיפוי של `Address`.

הפתרון, לפי השקף: **מצהירים על מתודת מיפוי גם לאובייקט הפנימי**, באותו mapper. ו-MapStruct **ישתמש בה אוטומטית** כשהוא נתקל בשדה מהטיפוס הזה:

```java
@Mapper
public interface UserMapper {

    /**
     * Map User to UserDto.
     * MapStruct automatically handles the nested Address -> AddressDto conversion
     */
    UserDto userToUserDto(User user);

    /**
     * Explicit Address mapping (MapStruct uses it automatically)
     */
    AddressDto addressToAddressDto(Address address);
}
```

איך MapStruct "יודע"? כשהוא כותב את `userToUserDto` ומגיע לשדה `homeAddress`, הוא רואה שצריך להפוך `Address` ל-`AddressDto`. הוא מחפש בממשק מתודה שמקבלת `Address` ומחזירה `AddressDto`, מוצא את `addressToAddressDto`, וכותב קריאה אליה:

```java
userDto.setHomeAddress( addressToAddressDto( user.getHomeAddress() ) );
```

ושוב, אותו עיקרון כמו קודם: מה שקובע הוא **הטיפוסים**, לא השם של המתודה.

ומה אם **לא** מצהירים על מתודה לאובייקט הפנימי? כדאי לדעת שבגרסאות החדשות MapStruct מסתדר גם בלעדיה: הוא רואה שחסרה המרה מ-`Address` ל-`AddressDto`, ו**מייצר בעצמו** מתודת עזר (`protected`, בתוך ה-`Impl`), לפי אותם כללים של שמות זהים. אז למה להצהיר? כי מתודה מוצהרת היא **חלק מהממשק**: אפשר לקרוא לה ישירות (למפות כתובת לבד), ואפשר לשים עליה `@Mapping` אם השדות של הכתובת לא תואמים. מתודה שנוצרה לבד היא פנימית, ואין עליה שליטה.

ויש גם הכיוון ההפוך: לפעמים ה-DTO **שטוח**, ורוצים להוציא שדה מתוך האובייקט הפנימי. למשל, סיכום של לקוח עם שם ועיר בלבד. בשביל זה, ה-`source` של `@Mapping` יכול להיות **נתיב** עם נקודה:

```java
@Mapping(target = "city", source = "homeAddress.city")   // a field from inside the nested object
CustomerSummary toSummary(Customer customer);
```

___

#### דוגמה 3.9 — אובייקטים מקוננים

לקוח עם שתי כתובות, כתובת בית וכתובת משלוח, ממופה ל-DTO עם שתי `AddressDto`. רואים איך MapStruct משתמש במתודה אחת לשתי הכתובות, מה קורה כשאחת מהן `null`, מה קורה כשמוחקים את מתודת הכתובת, ואיך מוציאים את העיר לשדה שטוח.

___

## 6.2 אוספים

ומה עם שדה שהוא **אוסף** של אובייקטים? הזמנה בחנות מחזיקה רשימה של מוצרים, ואולי גם מפה של מוצרים לפי קטגוריה:

```java
public class Order {
    private Long orderId;
    private String customerName;
    private List<Product> products;
    private Map<String, Product> productsByCategory;
    // getters, setters...
}
```

ב-`OrderDto` השדות האלה הם `List<ProductDto>` ו-`Map<String, ProductDto>`. כדי להמיר אותם, צריך לעבור על כל איבר, למפות אותו, ולהכניס לאוסף חדש. ושוב, לפי השקף, הפתרון פשוט: **מוסיפים מתודת מיפוי בין האיברים** (`Product` ל-`ProductDto`), ו-MapStruct **מזהה לבד את האוספים** ומייצר את המיפוי שלהם:

```java
@Mapper
public interface OrderMapper {

    /**
     * Map Order to OrderDto.
     * MapStruct automatically handles:
     * - List<Product> -> List<ProductDto>
     * - Map<String, Product> -> Map<String, ProductDto>
     */
    OrderDto orderToOrderDto(Order order);

    /**
     * Single Product mapping (used by the collection mappers)
     */
    ProductDto productToProductDto(Product product);
}
```

MapStruct כותב בעצמו את הלולאה: יוצר `ArrayList` חדש בגודל המתאים, ומכניס אליו את התוצאה של `productToProductDto` על כל איבר. במפה, הוא עובר על הזוגות, משאיר את המפתח כמו שהוא וממפה את הערך. אפשר גם להצהיר במפורש על מתודה בין אוספים, למשל `List<ProductDto> toDtos(List<Product> products)`, ו-MapStruct יממש גם אותה (ויקרא לה מתוך המיפוי של ההזמנה).

שני דברים שכדאי לדעת על האוספים שנוצרים. הם **חדשים**: ה-DTO לא מחזיק את הרשימה המקורית, ולכן שינוי ברשימה של ה-Entity לא "ידלוף" ל-DTO, ולהפך. ואוסף שהוא `null` במקור יוצא `null` ביעד (ולא אוסף ריק).

___

#### דוגמה 3.10 — אוספים

הזמנה עם רשימת מוצרים ומפה של מוצרים לפי מק"ט, ממופה ל-DTO. רואים את הלולאות ש-MapStruct כתב, מתודה למיפוי רשימה בפני עצמה, ומה יוצא מהזמנה שהאוספים שלה `null`.

___

## 6.3 MapStruct ו-Lombok

ראינו שני annotation processors, ובפרויקט אמיתי, סביר מאוד שנרצה את שניהם. הרי ה-Entity וה-DTO הם בדיוק המחלקות המשעממות, מלאות ה-getters וה-setters, ש-Lombok נועד לחסוך. אבל השילוב הזה מציב **אתגר**, ובשקף יש לו שני חלקים.

**העיבוד של Lombok חייב לקרות לפני המימוש של MapStruct.** ‏MapStruct מחפש getters ו-setters כדי להחליט מה ממפים. אבל אם המחלקות כתובות עם `@Data`, ה-getters וה-setters **עוד לא קיימים** עד ש-Lombok רץ ומוסיף אותם לעץ (סעיף 1.5). אם MapStruct רץ ראשון, הוא רואה מחלקות **בלי שום מתודה**. ומה הוא עושה עם מחלקה כזו? ממפה... כלום. כמו שנראה בדוגמה 3.11, זה אפילו לא נגמר בשגיאה: הכול מתקמפל, וה-mapper מחזיר אובייקטים ריקים.

**יכולות של Lombok עלולות לשנות את ההתנהגות של MapStruct.** הדוגמה בשקף היא **builder**. כשמחלקת היעד מסומנת ב-`@Builder`, ‏MapStruct לא משתמש ב-`new` וב-setters, אלא ב-builder שלה: `SupplierDto.builder()`, קריאה לכל שדה, ו-`build()`. וכשהיא `@Value` בלי builder (אין setters, ואין בנאי ריק), הוא משתמש בבנאי המלא. זה טוב, כי זה מה שמאפשר למפות למחלקות immutable, אבל זה אומר שהתוצאה של MapStruct תלויה במה ש-Lombok ייצר. ושוב, MapStruct צריך לראות את ה-builder, שעוד לא קיים לפני ש-Lombok רץ.

**הפתרון: annotation processor "מגשר"** (bridging). זו ספרייה זעירה בשם **`lombok-mapstruct-binding`**, שמוסיפים לרשימת ה-processors:

```xml
<plugin>
    <groupId>org.apache.maven.plugins</groupId>
    <artifactId>maven-compiler-plugin</artifactId>
    <version>3.15.0</version>
    <configuration>
        <annotationProcessorPaths>
            <!-- Lombok must be before MapStruct -->
            <path>
                <groupId>org.projectlombok</groupId>
                <artifactId>lombok</artifactId>
                <version>${lombok.version}</version>
            </path>
            <path>
                <groupId>org.mapstruct</groupId>
                <artifactId>mapstruct-processor</artifactId>
                <version>${mapstruct.version}</version>
            </path>
            <!-- Binding for Lombok and MapStruct -->
            <path>
                <groupId>org.projectlombok</groupId>
                <artifactId>lombok-mapstruct-binding</artifactId>
                <version>0.2.0</version>
            </path>
        </annotationProcessorPaths>
    </configuration>
</plugin>
```

ואיך היא עובדת? ל-MapStruct יש נקודת הרחבה (SPI) בשם `AstModifyingAnnotationProcessor`, שנועדה בדיוק ל-processors ש"שוברים את הכללים" ומשנים את העץ, כמו Lombok. לפני ש-MapStruct כותב mapper, הוא שואל כל מימוש של הממשק הזה: "הטיפוס הזה **גמור**? סיימת לשנות אותו?" אם התשובה היא "עוד לא", ‏MapStruct **דוחה** את ה-mapper לסבב הבא (זוכרים את הסבבים מסעיף 1.3?). ה-binding הוא בדיוק מימוש כזה: jar עם מחלקה אחת, `lombok.mapstruct.NotifierHider$AstModificationNotifier`, שעונה ל-MapStruct אם Lombok כבר רץ. כך, לא משנה מי רץ ראשון, MapStruct מחכה ל-Lombok.

> [!שימו לב] שימו לב
> ההערה בשקף אומרת ש-Lombok חייב להופיע לפני MapStruct ברשימה, ובדקנו את כל הצירופים (Lombok 1.18.48, ‏MapStruct 1.6.3, ‏JDK 25). **בלי** ה-binding, הסדר באמת קובע: כש-Lombok ראשון, המיפוי עבד; כש-MapStruct ראשון, הבנייה **הצליחה**, אבל ה-mapper שנוצר היה ריק, בלי אזהרה אחת. **עם** ה-binding, המיפוי עבד בכל סדר שניסינו. לכן ההמלצה היא לשים את שלושתם, ובסדר שבשקף: ה-binding הוא מה שמבטיח שזה יעבוד, והסדר הוא רשת ביטחון נוספת, שלא עולה כלום. והתיעוד הרשמי של MapStruct חד עוד יותר: מאז Lombok 1.18.16 (ששינה את האופן שבו הוא משתלב בקומפיילר), חובה להוסיף את ה-binding, "אחרת MapStruct מפסיק לעבוד עם Lombok".

ושימו לב לגרסאות. בפרויקט של המרצה, ה-`lombok.version` הוא 1.18.30, שלא עובד על JDK 25 בכלל (סעיף 1.5). עם JDK חדש, מעדכנים את Lombok לגרסה האחרונה. ה-binding עצמו לא השתנה מאז 2020: הגרסה 0.2.0 היא עדיין האחרונה, והיא עובדת עם הגרסאות החדשות של שתי הספריות.

___

#### דוגמה 3.11 — MapStruct עם Lombok

ספק של החנות, עם כתובת, כשכל המחלקות כתובות עם `@Data`. בונים עם ה-binding ובלעדיו, בשני הסדרים, ורואים את ה-mapper הריק. ואז הופכים את ה-DTO ל-`@Value` עם `@Builder`, ורואים איך MapStruct משנה את הקוד שהוא כותב.

___

> [!לסיכום] לסיכום
> כשבתוך אובייקט יש אובייקט אחר (**composition**), מצהירים ב-mapper על מתודה גם לאובייקט הפנימי, ו-MapStruct קורא לה אוטומטית לכל שדה מהטיפוס הזה (ואם לא הצהרנו, הוא מייצר מתודת עזר בעצמו). עם `source` מנוקד (`homeAddress.city`) אפשר "לשטח" שדה מתוך אובייקט פנימי. ל**אוספים** (`List`, ‏`Set`, ‏`Map`) מספיקה מתודה בין האיברים: MapStruct מזהה את האוסף ומייצר לולאה שבונה אוסף **חדש**, ו-`null` נשאר `null`. כשמשלבים עם **Lombok**, ‏Lombok חייב לסיים לפני ש-MapStruct כותב את ה-mapper, אחרת MapStruct לא רואה getters ו-setters (ומייצר mapper ריק, בשקט), ויכולות כמו `@Builder` משנות את הקוד ש-MapStruct כותב. הפתרון הוא **`lombok-mapstruct-binding`**, processor מגשר שגורם ל-MapStruct לחכות ל-Lombok, ולצדו Lombok לפני MapStruct ב-`annotationProcessorPaths`.
