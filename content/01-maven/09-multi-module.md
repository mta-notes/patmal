---
title: "פרויקטים מרובי מודולים"
group: "Maven"
description: "למה מפצלים למודולים, ירושה בין POM־ים, ה־Effective POM וה־Super POM, ואפליקציית ספר הטלפונים."
exercises:
  - n: "1.11"
    id: ex-1-11
  - n: "1.12"
    id: ex-1-12
---

## 8.1 למה צריך כמה מודולים

לעתים קרובות, הפרויקט שלנו מורכב מ**כמה רכיבים**, כשכל רכיב הוא **מודול Maven עצמאי**. דוגמאות מהחיים לפי הערות הדובר: **JUnit** בנוי מכמה מודולים — מנוע (engine), מאמת (validator), מעבד אנוטציות (annotation processor) ועוד. **Maven עצמו** בנוי ממודולים — ניהול תלויות, מפענח POM, מריץ מחזורי חיים ועוד.

וכשיש כמה מודולים, צצים כמה שיקולים. **הגדרות דומות בין מודולים** (ב-`pom.xml`) — אפשר לחסוך את השכפול? **תלויות הדדיות בין המודולים** — איך מנהלים אותן? **התנגשות של תלויות טרנזיטיביות בין מודולים** — איך דואגים שכל המודולים ישתמשו באותה גרסה של כל ספרייה?

Maven מציע **שני מנגנונים**, שמשלימים זה את זה, כדי לנהל פרויקט מרובה מודולים: **ירושה** (Inheritance) ו**אגרגציה** (Aggregation). נתחיל בירושה.

## 8.2 ירושה (Inheritance)

תסתכלו על שני ה-POM-ים הבאים, של שני רכיבים שונים — Component 1 ו-Component 2:

```xml
<!-- component-1/pom.xml -->
<groupId>puk.team</groupId>
<artifactId>component-1</artifactId>
<version>1.0</version>

<properties>
    <junit-version>3.8.1</junit-version>
    <source-jdk-version>1.8</source-jdk-version>
    <target-jdk-version>1.8</target-jdk-version>
</properties>

<dependencies>
    <dependency>
        <groupId>junit</groupId>
        <artifactId>junit</artifactId>
        <version>${junit-version}</version>
    </dependency>
</dependencies>
<!-- + an identical <build> with the compiler plugin... -->
```

```xml
<!-- component-2/pom.xml -->
<groupId>puk.team</groupId>
<artifactId>component-2</artifactId>   <!-- the ONLY difference -->
<version>1.0</version>
<!-- ...exactly the same properties, dependencies and build as component-1 -->
```

בשקף המקורי שמו אותם אחד ליד השני עם סימני `==` בין כל בלוק — כי **הכול** זהה. ה-group זהה, ה-version זהה, ה-properties זהים, התלויות זהות וה-build זהה. ההבדל **היחיד** הוא ה-`artifactId`. ועכשיו תחשבו שיש לכם עשרים רכיבים כאלה, ומחליטים לעבור ל-JUnit חדש. עשרים קבצים לשנות.

הפתרון הוא בדיוק כמו בתכנות מונחה עצמים: **מוציאים את המשותף למחלקת בסיס**. יוצרים **Base component** — POM שמחזיק את כל ההגדרות המשותפות — ושני הרכיבים **יורשים** ממנו:

```xml
<!-- base-component/pom.xml : the parent -->
<groupId>puk.team</groupId>
<artifactId>base-component</artifactId>
<version>1.0</version>
<packaging>pom</packaging>   <!-- a parent-only container: no code -->

<properties>...</properties>
<dependencies>...</dependencies>
<build>...</build>
```

```xml
<!-- component-1/pom.xml : the child -->
<parent>
    <groupId>puk.team</groupId>
    <artifactId>base-component</artifactId>
    <version>1.0</version>
</parent>

<artifactId>component-1</artifactId>   <!-- that's all! -->
```

```mermaid
flowchart BT
    C1["component-1"] -->|"&lt;parent&gt;"| BASE["base-component<br/>(packaging: pom)"]
    C2["component-2"] -->|"&lt;parent&gt;"| BASE
```

לפי הערות הדובר, ירושה מאפשרת לנו לאחד הגדרות משותפות ב-POM מסוים, ולגרום ל-POM-ים אחרים לרשת ממנו — ובכך לקבל את ההגדרות בלי צורך להגדיר אותן בעצמם. זה עוזר לקצר את אורך ההגדרות ב-POM, ומאפשר שימוש חוזר ושיתוף של הגדרות משותפות בין כמה מודולים.

**מאפייני הירושה.** הירושה היא **בין POM-ים**, בעזרת האלמנט `<parent>`. ה-POM של ההורה מזוהה בעזרת... **GAV**, כמובן. מה (בעיקר) עובר בירושה? ה-**group**, ה-**version**, ה-**properties**, ה-**dependencies**, ההגדרות של ה-plugins ועוד. ומה **לא** עובר בירושה (הכי חשוב)? ה-**artifactId**. וזה הגיוני — ה-artifactId הוא השם הסופי והייחודי של כל מודול. אם הוא היה עובר בירושה, היו לנו שני מודולים עם אותו GAV בדיוק, וזה בלתי אפשרי.

**המשך המאפיינים.** POM של ילד יכול **להרחיב** או **לדרוס** את ההגדרות של ההורה. פריטים חדשים שהילד מוסיף — ישמשו (הרחבה). פריטים קיימים שהילד מגדיר מחדש — ישמשו במקום אלה של ההורה (דריסה). למשל, הילד הבא מוסיף תלות ב-log4j, שלא קיימת אצל ההורה:

```xml
<parent>
    <groupId>puk.team</groupId>
    <artifactId>base-component</artifactId>
    <version>1.0</version>
</parent>

<artifactId>component-1</artifactId>

<dependencies>
    <!-- extends the parent's dependencies -->
    <dependency>
        <groupId>log4j</groupId>
        <artifactId>log4j</artifactId>
        <version>1.2.17</version>
    </dependency>
</dependencies>
```

**Effective POM.** אז איך יודעים מה בסוף מודול מסוים "רואה", אחרי כל הירושות והדריסות? בשביל זה יש את ה-**Effective POM** — ה-POM הסופי שמודול מסוים רואה, אחרי חישוב של כל שרשרת הירושה שלו:

```bash
mvn help:effective-pom
```

ב-IntelliJ: לחיצה ימנית על `pom.xml` ← **Maven** ← **Show Effective POM**. זה כלי דיבאג מצוין בכל פעם ש-Maven עושה משהו שאתם לא מבינים.

**POM שהוא רק הורה.** ה-POM של ההורה יכול להיות מודול רגיל (עם קוד), או לשמש **רק כקונטיינר של POM הורה**. בפועל, בדרך כלל ההורה משמש רק להורות, ולא כמודול רגיל שמכיל קוד. Maven מגדיר סוג אריזה עצמאי בשם **`pom`** כדי לסמן את זה. למודול כזה **אין** זרימה של compile-test-package, והוא ישמש רק כחלק מהילדים שמפנים אליו. הוא ייכנס למאגר כשמריצים `install`, אבל יכיל רק את ההגדרות שלו (קובץ ה-`pom` עצמו, בלי jar).

> [!פלשבקים מגיא רונן] פלשבקים מגיא רונן
> הקבלה לירושה ב-C# כמעט מושלמת: מחלקת בסיס עם קוד משותף, מחלקות יורשות שמרחיבות או דורסות (`override`), ו-`artifactId` הוא כמו שם המחלקה — אותו דבר אי אפשר לרשת. וגם בעולם של .NET יש מקבילה ישירה: קובץ `Directory.Build.props`, שכל ה-`.csproj` בתיקייה "יורשים" ממנו הגדרות משותפות.

## 8.3 ה-Super POM

עכשיו, אם יש ירושה — האם יש POM שאין לו הורה? מסתבר שלא ממש. **כל POM יורש בברירת מחדל מה-SUPER-POM.** ה-Super POM הוא **השורש של כל ה-POM-ים**: כל POM, בסופו של דבר, יורש ממנו הגדרות בסיסיות.

ה-Super POM מגדיר כמה מבנים בסיסיים ויסודיים של Maven שכולנו משתמשים בהם (ואוהבים): **מבנה התיקיות** — `target`, `src/main/java`, `src/test/java` וכו'. **מאגרים** — Maven Central. ו-**מאגרי plugins**.

אז זוכרים את ה-CoC? את כל ברירות המחדל שדיברנו עליהן? **הן יושבות ב-Super POM.** ה-CoC הוא לא קסם — הוא POM שכל ה-POM-ים יורשים ממנו. וזה גם מסביר למה אפשר לדרוס כל ברירת מחדל: זו פשוט דריסה רגילה בירושה!

```mermaid
flowchart BT
    C["component-1/pom.xml"] -->|"&lt;parent&gt;"| P["base-component/pom.xml"]
    P -->|"implicit"| S["Super POM<br/>(src/main/java, target,<br/>Maven Central, ...)"]
```

**איפה הוא יושב?** ה-Super POM נמצא בתוך `<maven home>/lib/maven-model-builder-<version>.jar` (בתוך ה-jar, בנתיב `org/apache/maven/model/pom-4.0.0.xml`). וזוכרים את ה-`<modelVersion>4.0.0</modelVersion>` שראינו בכל POM? **זו הפניה לאיזה Super POM צריך להשתמש!** לפי המצגת, כרגע קיים רק 4.0.0. אתם מוזמנים [לבדוק את ה-Super POM בעצמכם](https://maven.apache.org/ref/current/maven-model-builder/super-pom.html) — הוא לא ארוך, ושווה לקרוא.

> [!הרחבה משעממת] הרחבה משעממת: Maven 4 ו-4.1.0
> "כרגע קיים רק 4.0.0" נכון לכל Maven 3. ב-Maven 4 (שנמצא בשלבי Release Candidate נכון לסוף 2026) נוספה גרסת מודל חדשה, `4.1.0`, עם כמה שיפורים — למשל, אפשר לוותר על חלק מהשכפולים בין הורה לילדים. Maven 4 עדיין יודע לקרוא POM-ים של `4.0.0`, כך שכל מה שלומדים פה ממשיך לעבוד.

## 8.4 הדוגמה המלווה: אפליקציית ספר טלפונים

כדי לראות את כל זה בפעולה, המרצה בנה **אפליקציית ספר טלפונים** (Phone Book App). מה היא עושה? מאפשרת לשמור אנשי קשר ולשלוף אותם. זה הכול, פשוט מאוד. אבל היא בנויה מ**ארבעה מודולים**:

**`phone-book-usage`** — מודול שמראה דוגמה איך משתמשים באפליקציה (יש בו `main`). **`phone-book-storage`** — מודול שאחראי על אחסון אנשי הקשר. כרגע — בזיכרון (רשימה). **`phone-book-common`** — מודול שמחזיק מחלקות משותפות של מודל התחום (domain model), כמו הפרטים של איש קשר בספר הטלפונים. **`phone-book-service`** — מודול שמחזיק את הלוגיקה העסקית של המערכת.

```mermaid
flowchart BT
    USAGE["phone-book-usage<br/>Main"] --> SERVICE["phone-book-service<br/>PhoneBookService"]
    SERVICE --> STORAGE["phone-book-storage<br/>PhoneBookStorage"]
    SERVICE --> COMMON["phone-book-common<br/>PhoneBookEntry"]
    STORAGE --> COMMON
    USAGE --> COMMON
```

החץ פירושו "תלוי ב-". כולם צריכים את `PhoneBookEntry` מ-`common`. ה-`service` משתמש ב-`storage`, ו-`usage` משתמש ב-`service`. הקוד עצמו פשוט, למשל ה-`Main`:

```java
PhoneBookService phoneBook = new PhoneBookServiceImpl();
phoneBook.addContact("moishe", "ufnik", "111222333");
phoneBook.addContact("arik", "bentz", "444555666");
phoneBook.addContact("kipi", "kipod", "777888999");

PhoneBookEntry kipi = phoneBook.getContact("kipi");
System.out.println(kipi); // PhoneBookEntry[firstName=kipi, lastName=kipod, phone=777888999]
```

ה-`service` וה-`storage` מגיעים גם עם בדיקות JUnit 5. הקוד של Java הוא לא העניין פה — העניין הוא איך ה-POM-ים של ארבעת המודולים מתנהגים.

___

<h4 class="hd-exercise" id="ex-1-11">דוגמה 1.11 — ספר טלפונים בלי ירושה</h4>

נתחיל מהגרסה הנאיבית של ספר הטלפונים: ארבעה מודולים, ולכל אחד POM עצמאי לגמרי, בלי שום קשר בין ה-POM-ים. בתיקייה `phone-book` יש רק ארבע תיקיות, ואין בה אפילו `pom.xml`:

```text
phone-book/
├── phone-book-common/     pom.xml + PhoneBookEntry
├── phone-book-storage/    pom.xml + PhoneBookStorage, InMemoryPhoneBookStorage (+ test)
├── phone-book-service/    pom.xml + PhoneBookService, PhoneBookServiceImpl (+ test)
└── phone-book-usage/      pom.xml + Main
```

הקוד קצר, והוא לא העיקר כאן. `PhoneBookEntry` הוא record, כך שה-constructor, ה-getters וה-`toString` מגיעים בחינם. האחסון שומר את אנשי הקשר ברשימה, והשירות מוסיף כלל עסקי אחד: אותו מספר טלפון לא נכנס פעמיים.

> [!example]- הקוד של ארבעת המודולים
> ```java
> // phone-book-common: PhoneBookEntry.java
> package mta.patmal.maven.phonebook.common;
>
> /** One contact. A record gives us the constructor, the getters, equals and toString. */
> public record PhoneBookEntry(String firstName, String lastName, String phone) {
> }
> ```
>
> ```java
> // phone-book-storage: PhoneBookStorage.java
> package mta.patmal.maven.phonebook.storage;
>
> import mta.patmal.maven.phonebook.common.PhoneBookEntry;
>
> import java.util.List;
> import java.util.Optional;
>
> public interface PhoneBookStorage {
>     void add(PhoneBookEntry entry);
>
>     Optional<PhoneBookEntry> findByPhone(String phone);
>
>     List<PhoneBookEntry> findByFirstName(String firstName);
>
>     int size();
> }
> ```
>
> ```java
> // phone-book-storage: InMemoryPhoneBookStorage.java
> package mta.patmal.maven.phonebook.storage;
>
> import mta.patmal.maven.phonebook.common.PhoneBookEntry;
>
> import java.util.ArrayList;
> import java.util.List;
> import java.util.Optional;
>
> /** Keeps the contacts in a list, in memory. A database version could replace it later. */
> public class InMemoryPhoneBookStorage implements PhoneBookStorage {
>     private final List<PhoneBookEntry> entries = new ArrayList<>();
>
>     @Override
>     public void add(PhoneBookEntry entry) {
>         entries.add(entry);
>     }
>
>     @Override
>     public Optional<PhoneBookEntry> findByPhone(String phone) {
>         return entries.stream().filter(entry -> entry.phone().equals(phone)).findFirst();
>     }
>
>     @Override
>     public List<PhoneBookEntry> findByFirstName(String firstName) {
>         return entries.stream().filter(entry -> entry.firstName().equals(firstName)).toList();
>     }
>
>     @Override
>     public int size() {
>         return entries.size();
>     }
> }
> ```
>
> ```java
> // phone-book-service: PhoneBookService.java
> package mta.patmal.maven.phonebook.service;
>
> import mta.patmal.maven.phonebook.common.PhoneBookEntry;
>
> public interface PhoneBookService {
>     boolean addContact(String firstName, String lastName, String phone);
>
>     PhoneBookEntry getContact(String firstName);
>
>     int getTotalContacts();
> }
> ```
>
> ```java
> // phone-book-service: PhoneBookServiceImpl.java
> package mta.patmal.maven.phonebook.service;
>
> import mta.patmal.maven.phonebook.common.PhoneBookEntry;
> import mta.patmal.maven.phonebook.storage.InMemoryPhoneBookStorage;
> import mta.patmal.maven.phonebook.storage.PhoneBookStorage;
>
> import java.util.List;
>
> public class PhoneBookServiceImpl implements PhoneBookService {
>     private final PhoneBookStorage storage = new InMemoryPhoneBookStorage();
>
>     @Override
>     public boolean addContact(String firstName, String lastName, String phone) {
>         // business rule: a phone number may appear only once
>         if (storage.findByPhone(phone).isPresent()) {
>             return false;
>         }
>         storage.add(new PhoneBookEntry(firstName, lastName, phone));
>         return true;
>     }
>
>     @Override
>     public PhoneBookEntry getContact(String firstName) {
>         List<PhoneBookEntry> found = storage.findByFirstName(firstName);
>         return found.isEmpty() ? null : found.get(0);
>     }
>
>     @Override
>     public int getTotalContacts() {
>         return storage.size();
>     }
> }
> ```
>
> ```java
> // phone-book-usage: Main.java
> package mta.patmal.maven.phonebook.usage;
>
> import mta.patmal.maven.phonebook.common.PhoneBookEntry;
> import mta.patmal.maven.phonebook.service.PhoneBookService;
> import mta.patmal.maven.phonebook.service.PhoneBookServiceImpl;
>
> public class Main {
>     public static void main(String[] args) {
>         PhoneBookService phoneBook = new PhoneBookServiceImpl();
>         phoneBook.addContact("moishe", "ufnik", "111222333");
>         phoneBook.addContact("arik", "bentz", "444555666");
>         phoneBook.addContact("kipi", "kipod", "777888999");
>
>         PhoneBookEntry kipi = phoneBook.getContact("kipi");
>         System.out.println(kipi);
>     }
> }
> ```
>
> ```java
> // phone-book-storage (test): InMemoryPhoneBookStorageTest.java
> package mta.patmal.maven.phonebook.storage;
>
> import mta.patmal.maven.phonebook.common.PhoneBookEntry;
> import org.junit.jupiter.api.Test;
>
> import static org.junit.jupiter.api.Assertions.assertEquals;
> import static org.junit.jupiter.api.Assertions.assertTrue;
>
> class InMemoryPhoneBookStorageTest {
>
>     @Test
>     void findsAnEntryByPhone() {
>         PhoneBookStorage storage = new InMemoryPhoneBookStorage();
>         storage.add(new PhoneBookEntry("kipi", "kipod", "777888999"));
>
>         assertEquals("kipi", storage.findByPhone("777888999").orElseThrow().firstName());
>         assertTrue(storage.findByPhone("000").isEmpty());
>     }
> }
> ```
>
> ```java
> // phone-book-service (test): PhoneBookServiceImplTest.java
> package mta.patmal.maven.phonebook.service;
>
> import org.junit.jupiter.api.Test;
>
> import static org.junit.jupiter.api.Assertions.assertEquals;
> import static org.junit.jupiter.api.Assertions.assertFalse;
> import static org.junit.jupiter.api.Assertions.assertTrue;
>
> class PhoneBookServiceImplTest {
>
>     @Test
>     void aPhoneNumberIsAddedOnlyOnce() {
>         PhoneBookService service = new PhoneBookServiceImpl();
>
>         assertTrue(service.addContact("moishe", "ufnik", "111222333"));
>         assertFalse(service.addContact("arik", "bentz", "111222333"));
>         assertEquals(1, service.getTotalContacts());
>     }
> }
> ```

ועכשיו ה-POM-ים, שהם העיקר. הנה של `phone-book-storage`:

```xml
<groupId>mta.patmal.maven.phone-book</groupId>
<artifactId>phone-book-storage</artifactId>
<version>1.0-SNAPSHOT</version>

<properties>
    <maven.compiler.release>21</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
</properties>

<dependencies>
    <dependency>
        <groupId>mta.patmal.maven.phone-book</groupId>
        <artifactId>phone-book-common</artifactId>
        <version>1.0-SNAPSHOT</version>
    </dependency>
    <dependency>
        <groupId>org.junit.jupiter</groupId>
        <artifactId>junit-jupiter</artifactId>
        <version>5.11.0</version>
        <scope>test</scope>
    </dependency>
</dependencies>
```

ה-POM של `phone-book-service` זהה כמעט לגמרי: אותו groupId, אותה version, אותם properties ואותה תלות ב-JUnit, ועוד תלות ב-`phone-book-storage`. ל-`phone-book-usage` יש את ה-groupId, ה-version וה-properties, ותלויות ב-`common` וב-`service`. ול-`phone-book-common` יש רק את ה-GAV וה-properties. כל שורה משותפת כתובה שלוש או ארבע פעמים, וכל אחת מהן היא מקום שאפשר לשכוח לעדכן.

והבעיה השנייה מופיעה כשבונים. ננסה לבנות את `service` ראשון:

```bash
cd phone-book/phone-book-service
mvn clean install
```

```text
[ERROR] Failed to execute goal on project phone-book-service: Could not resolve dependencies for project mta.patmal.maven.phone-book:phone-book-service:jar:1.0-SNAPSHOT
[ERROR] dependency: mta.patmal.maven.phone-book:phone-book-common:jar:1.0-SNAPSHOT (compile)
[ERROR] 	Could not find artifact mta.patmal.maven.phone-book:phone-book-common:jar:1.0-SNAPSHOT
[ERROR] dependency: mta.patmal.maven.phone-book:phone-book-storage:jar:1.0-SNAPSHOT (compile)
[ERROR] 	Could not find artifact mta.patmal.maven.phone-book:phone-book-storage:jar:1.0-SNAPSHOT
```

`service` לא מכיר את התיקייה שלידו. הוא מחפש את `common` ואת `storage` ב-`.m2` ([[01-maven/06-dependencies#6.4 תהליך פתרון התלויות (Resolution)|סעיף 6.4]]), ושם הם עוד לא נמצאים. זה בדיוק ההבדל בין `package` ל-`install` [[01-maven/04-lifecycle#4.3 ה-Default Lifecycle|מסעיף 4.3]]: רק `install` שם מודול במקום שבו מודול אחר יכול למצוא אותו. אז צריך להתקין כל מודול בעצמו, ובסדר הנכון:

```bash
cd phone-book
for module in common storage service usage; do
    (cd phone-book-$module && mvn clean install)
done
```

והאפליקציה רצה. ב-`usage` אין exec plugin ב-POM, אז נותנים לו את המחלקה הראשית בשורת הפקודה:

```bash
cd phone-book-usage
mvn exec:java -Dexec.mainClass=mta.patmal.maven.phonebook.usage.Main
```

```text
PhoneBookEntry[firstName=kipi, lastName=kipod, phone=777888999]
```

זה עובד, אבל כל מי שמצטרף לפרויקט צריך לדעת את הסדר בעל-פה, וכל שינוי משותף דורש לערוך ארבעה קבצים. את השכפול נפתור [[#ex-1-12|בדוגמה 1.12]], ואת הסדר [[01-maven/10-aggregation#ex-1-13|בדוגמה 1.13]].

___

<h4 class="hd-exercise" id="ex-1-12">דוגמה 1.12 — ירושה ו-Effective POM</h4>

נוסיף לשורש של `phone-book` [[#ex-1-11|מדוגמה 1.11]] POM הורה, עם `<packaging>pom</packaging>`, ונעביר אליו את כל מה שמשותף: ה-groupId, ה-version, ה-properties, ושתי תלויות שכל המודולים צריכים, `phone-book-common` ו-JUnit:

```xml
<!-- phone-book/pom.xml -->
<groupId>mta.patmal.maven.phone-book</groupId>
<artifactId>phone-book</artifactId>
<version>1.0-SNAPSHOT</version>
<packaging>pom</packaging>

<properties>
    <maven.compiler.release>21</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    <junit.version>5.11.0</junit.version>
</properties>

<!-- every child gets these two -->
<dependencies>
    <dependency>
        <groupId>mta.patmal.maven.phone-book</groupId>
        <artifactId>phone-book-common</artifactId>
        <version>1.0-SNAPSHOT</version>
    </dependency>
    <dependency>
        <groupId>org.junit.jupiter</groupId>
        <artifactId>junit-jupiter</artifactId>
        <version>${junit.version}</version>
        <scope>test</scope>
    </dependency>
</dependencies>
```

ה-POM-ים של הילדים מתכווצים. `storage` צריך רק את `common` ואת JUnit, ושניהם מגיעים מההורה, אז נשאר לו רק `<parent>` ו-artifactId:

```xml
<!-- phone-book-storage/pom.xml -->
<parent>
    <groupId>mta.patmal.maven.phone-book</groupId>
    <artifactId>phone-book</artifactId>
    <version>1.0-SNAPSHOT</version>
</parent>

<artifactId>phone-book-storage</artifactId>
```

ל-`service` ול-`usage` נשארת רק התלות שייחודית להם:

```xml
<!-- phone-book-usage/pom.xml -->
<parent>
    <groupId>mta.patmal.maven.phone-book</groupId>
    <artifactId>phone-book</artifactId>
    <version>1.0-SNAPSHOT</version>
</parent>

<artifactId>phone-book-usage</artifactId>

<dependencies>
    <dependency>
        <groupId>mta.patmal.maven.phone-book</groupId>
        <artifactId>phone-book-service</artifactId>
        <version>1.0-SNAPSHOT</version>
    </dependency>
</dependencies>
```

(`service` נראה אותו דבר, עם תלות ב-`phone-book-storage`.) שימו לב שאף ילד לא כותב groupId או version משלו: שניהם עוברים בירושה. רק ה-artifactId חייב להיות שלו.

ומה עם `common`? הוא נשאר עם ה-POM העצמאי שלו [[#ex-1-11|מדוגמה 1.11]]. אם ניתן גם לו `<parent>`, הוא יירש מההורה את התלות ב-`phone-book-common`, כלומר בעצמו:

```text
[ERROR]     'dependencies.dependency.[mta.patmal.maven.phone-book:phone-book-common:1.0-SNAPSHOT]' for mta.patmal.maven.phone-book:phone-book-common:1.0-SNAPSHOT is referencing itself. @ mta.patmal.maven.phone-book:phone-book:1.0-SNAPSHOT, phone-book/pom.xml, line 20, column 21
```

את זה נפתור [[01-maven/10-aggregation#ex-1-15|בדוגמה 1.15]].

**לבנות.** עדיין אין אגרגציה, אז עדיין בונים מודול-מודול. אבל יש מלכודת חדשה. `storage` נבנה בלי בעיה, כי Maven מוצא את ההורה בתיקייה שמעליו (`../pom.xml` היא ברירת המחדל). אבל כשבונים את `service`, הוא קורא מ-`.m2` את ה-POM של `storage`, ושם כתוב ש-`storage` יורש מ-`phone-book`, שלא נמצא ב-`.m2`:

```text
[ERROR] Failed to execute goal on project phone-book-service: Could not collect dependencies for project mta.patmal.maven.phone-book:phone-book-service:jar:1.0-SNAPSHOT
[ERROR] Failed to read artifact descriptor for mta.patmal.maven.phone-book:phone-book-storage:jar:1.0-SNAPSHOT
[ERROR] 	Caused by: The following artifacts could not be resolved: mta.patmal.maven.phone-book:phone-book:pom:1.0-SNAPSHOT (absent): Could not find artifact mta.patmal.maven.phone-book:phone-book:pom:1.0-SNAPSHOT
```

כלומר, גם ההורה צריך `install`. בשורש, `mvn install` מתקין רק אותו (עוד אין `<modules>`), ומה שנכנס ל-`.m2` הוא רק קובץ pom, בלי jar:

```bash
cd phone-book
mvn install
```

```text
[INFO] Installing .../phone-book/pom.xml to ~/.m2/repository/mta/patmal/maven/phone-book/phone-book/1.0-SNAPSHOT/phone-book-1.0-SNAPSHOT.pom
[INFO] BUILD SUCCESS
```

ואחרי זה `service` ו-`usage` נבנים.

**Effective POM.** ה-POM של `service` כמעט ריק, אז מה Maven רואה בפועל? נשאל אותו:

```bash
cd phone-book-service
mvn help:effective-pom
```

> [!example]- קטעים מה-Effective POM של `phone-book-service`
> ```xml
> <dependencies>
>   <dependency>
>     <groupId>mta.patmal.maven.phone-book</groupId>
>     <artifactId>phone-book-storage</artifactId>
>     <version>1.0-SNAPSHOT</version>
>     <scope>compile</scope>
>   </dependency>
>   <dependency>
>     <groupId>mta.patmal.maven.phone-book</groupId>
>     <artifactId>phone-book-common</artifactId>
>     <version>1.0-SNAPSHOT</version>
>     <scope>compile</scope>
>   </dependency>
>   <dependency>
>     <groupId>org.junit.jupiter</groupId>
>     <artifactId>junit-jupiter</artifactId>
>     <version>5.11.0</version>
>     <scope>test</scope>
>   </dependency>
> </dependencies>
>
> <repositories>
>   <repository>
>     <snapshots>
>       <enabled>false</enabled>
>     </snapshots>
>     <id>central</id>
>     <name>Central Repository</name>
>     <url>https://repo.maven.apache.org/maven2</url>
>   </repository>
> </repositories>
>
> <build>
>   <sourceDirectory>/Users/you/IdeaProjects/phone-book/phone-book-service/src/main/java</sourceDirectory>
>   <scriptSourceDirectory>/Users/you/IdeaProjects/phone-book/phone-book-service/src/main/scripts</scriptSourceDirectory>
>   <testSourceDirectory>/Users/you/IdeaProjects/phone-book/phone-book-service/src/test/java</testSourceDirectory>
>   <outputDirectory>/Users/you/IdeaProjects/phone-book/phone-book-service/target/classes</outputDirectory>
>   <testOutputDirectory>/Users/you/IdeaProjects/phone-book/phone-book-service/target/test-classes</testOutputDirectory>
>   ...
> </build>
> ```

יש בו שלוש שכבות. `phone-book-storage` הגיע מה-POM של `service` עצמו. `phone-book-common` ו-JUnit (עם `${junit.version}` שכבר תורגם ל-5.11.0) הגיעו מההורה. וה-`repositories` עם `central`, ונתיבי התיקיות `src/main/java` ו-`target/classes`, לא כתובים באף אחד משני הקבצים: הם הגיעו מה-Super POM ([[#8.3 ה-Super POM|סעיף 8.3]]). ב-IntelliJ: לחיצה ימנית על `pom.xml` ← **Maven** ← **Show Effective POM**.
