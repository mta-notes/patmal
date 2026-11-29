---
title: "Aggregation ו־Dependency Management"
group: "Maven"
description: "Aggregator POM וה־Reactor, Uber JAR, ריכוז גרסאות בהורה, ו־BOM עם scope מסוג import."
exercises:
  - n: "1.13"
    id: ex-1-13
  - n: "1.14"
    id: ex-1-14
  - n: "1.15"
    id: ex-1-15
---

## 8.5 Aggregation

ירושה פתרה את בעיית השכפול. אבל נשארו בעיות. תסתכלו על המודול הבא:

```mermaid
flowchart LR
    MY["My-module"] --> C1["My-comp-1"]
    MY --> C2["My-comp-2"]
    MY --> C3["My-comp-3"]
    C1 --> L["Log4j 6.3"]
    C2 --> C1b["My-comp-1"]
    C2 --> C3b["My-comp-3"]
    C3 --> S["Sha1 3.2"]
    C3 --> C4["My-comp-4"]
    style L fill:#5bc0eb,stroke:#000
    style S fill:#5bc0eb,stroke:#000
    style C1 stroke:#d00,stroke-width:3px
    style C1b stroke:#d00,stroke-width:3px
```

**הקלט:** המודול שלנו מורכב מארבעה רכיבים (כל אחד מהם מודול Maven עצמאי), ו-My-comp-1 מפותח בסניף בסין. הרכיבים הכחולים הם מודולים חיצוניים, והאפורים הם מודולים של החברה.

**הדאגות:** באיזה **סדר** צריך לקמפל את הרכיבים כדי שכולם יהיו מוכנים? יש לנו בעיה של **תלות מעגלית**? אפשר לבנות **במקביל**? איך? האם צריך להריץ compile-test-package-install על כל אחד מהם **ידנית**? איך **עובד חדש** אמור להכיר את הדרך שבה אנחנו עובדים? ואיך מייצרים **תוצר סופי אחד** מכל המוצר שלנו (uber-jar, war, ear וכו')?

**הפתרון: Aggregation (אחת לשלוט בכולן…)!** POM **אחד**, שמחזיק **הפניות לכל תת-המודולים** — שכולם שייכים לאותו מוצר סופי. מה המאפיינים שלו? הוא **מסיק אוטומטית** את סדר התלויות ההדדיות, את האפשרויות להרצה מקבילית, ואת המעגליות בין כל המודולים. הוא **נקודה אחת שבה הבנייה מתחילה ונגמרת**. הוא **רואה את התמונה המלאה** — ולכן יכול לייצר תוצר סופי. והוא נותן **קפיצת מדרגה לעובדים חדשים** — לא צריך דף שליפה (cheatsheet) או "תורה שבעל פה". עובד חדש עושה `git clone` ו-`mvn install`, וזהו.

איך זה נראה? POM שמחזיק הפניה למודולי Maven אחרים, בעזרת האלמנט `<modules>`:

```xml
<!-- the aggregator: de.mycorp.something/pom.xml -->
<project ...>
    <groupId>de.mycorp.something</groupId>
    <artifactId>something</artifactId>
    <version>1.0.0-SNAPSHOT</version>
    <packaging>pom</packaging>

    <modules>
        <!-- folder names, relative to this pom -->
        <module>something-lib</module>
        <module>something-domain</module>
        <module>something-web</module>
    </modules>
</project>
```

כמה דברים על aggregator POM. **CoC: המודולים נמצאים מתחתיו** — כל `<module>` הוא שם של תת-תיקייה שבה יש `pom.xml`. **הוא יכול לשמש גם כ-parent POM** — ובפועל, זה המצב הנפוץ: אותו POM בשורש גם מכיר את הילדים (aggregation) וגם הילדים מכירים אותו (inheritance). למשל, תת-מודול כזה:

```xml
<!-- something-web/pom.xml -->
<project ...>
    <parent>
        <groupId>de.mycorp.something</groupId>
        <artifactId>something</artifactId>
        <version>1.0.0-SNAPSHOT</version>
    </parent>
    <artifactId>something-web</artifactId>
</project>
```

ושימו לב לכיוון החיצים — זה ההבדל המהותי בין שני המנגנונים:

```mermaid
flowchart TB
    subgraph Inheritance["Inheritance: child -> parent"]
        direction BT
        ch1["child"] -->|"&lt;parent&gt;"| pa1["parent"]
    end
    subgraph Aggregation["Aggregation: aggregator -> modules"]
        direction TB
        ag["aggregator"] -->|"&lt;modules&gt;"| m1["module A"]
        ag -->|"&lt;modules&gt;"| m2["module B"]
    end
```

בירושה, **הילד** מצביע על ההורה (וההורה לא יודע על הילדים). באגרגציה, **האגרגטור** מצביע על המודולים (והם לא חייבים לדעת עליו). אפשר להשתמש בכל אחד לבד, אבל ביחד הם הכי חזקים.

**כשמפעילים מחזור חיים על ה-aggregator POM**, הוא מוודא לבנות את כל תת-המודולים. הוא **מסיק את סדר התלויות**, **שואף להרצה מקבילית**, **מתריע על תלויות מעגליות**, ו**מאפשר להמשיך מנקודת העצירה** (אם הבנייה נכשלה באמצע). הוא **מבצע כל פעולה לכל תת-מודול** (למשל `clean install` על כולם), והוא **יכול להצהיר על plugins ולהשתמש בהם כדי לבנות את המוצר כולו**.

ב-Maven, המנגנון שמנהל את הבנייה המשותפת נקרא **Reactor**. בתחילת הבנייה הוא מדפיס את ה-"Reactor Build Order" (הסדר שהוא חישב), ובסוף את ה-"Reactor Summary" (מה הצליח, מה נכשל, וכמה זמן לקח לכל מודול).

> [!tip] אפשרויות שורת פקודה שימושיות לאגרגציה
> ```bash
> mvn install -T 4                        # build up to 4 modules in parallel
> mvn install -rf :phone-book-service     # resume from a module (after a failure)
> mvn install -pl phone-book-usage -am    # build only this module + what it needs ("also make")
> ```

___

<h4 class="hd-exercise" id="ex-1-13">דוגמה 1.13 — Aggregator POM</h4>

נוסיף ל-POM ההורה [[01-maven/09-multi-module#ex-1-12|מדוגמה 1.12]] בלוק `<modules>`. מעכשיו אותו קובץ הוא גם ההורה של המודולים (הם מצביעים עליו עם `<parent>`) וגם האגרגטור שלהם (הוא מצביע עליהם עם `<modules>`). בכוונה נכתוב את המודולים בסדר שהוא **לא** סדר הבנייה, `service` לפני `storage`:

```xml
<!-- phone-book/pom.xml -->
<groupId>mta.patmal.maven.phone-book</groupId>
<artifactId>phone-book</artifactId>
<version>1.0-SNAPSHOT</version>
<packaging>pom</packaging>

<modules>
    <!-- folder names, relative to this pom -->
    <module>phone-book-common</module>
    <module>phone-book-service</module>
    <module>phone-book-storage</module>
    <module>phone-book-usage</module>
</modules>

<!-- properties and dependencies: unchanged -->
```

כדי להוכיח שלא צריך יותר שום התקנה מוקדמת, נמחק את כל מה שהתקנו בדוגמאות הקודמות, ונריץ **פקודה אחת**, מהשורש:

```bash
rm -rf ~/.m2/repository/mta/patmal/maven/phone-book
cd phone-book
mvn clean install
```

```text
[INFO] Reactor Build Order:
[INFO]
[INFO] phone-book-common                                                  [jar]
[INFO] phone-book                                                         [pom]
[INFO] phone-book-storage                                                 [jar]
[INFO] phone-book-service                                                 [jar]
[INFO] phone-book-usage                                                   [jar]
...
[INFO] Reactor Summary for phone-book 1.0-SNAPSHOT:
[INFO]
[INFO] phone-book-common .................................. SUCCESS [  0.609 s]
[INFO] phone-book ......................................... SUCCESS [  0.004 s]
[INFO] phone-book-storage ................................. SUCCESS [  0.411 s]
[INFO] phone-book-service ................................. SUCCESS [  0.315 s]
[INFO] phone-book-usage ................................... SUCCESS [  0.036 s]
[INFO] ------------------------------------------------------------------------
[INFO] BUILD SUCCESS
```

ה-Reactor קרא את כל חמשת ה-POM-ים, בנה מהתלויות גרף, וחישב סדר. `storage` נבנה **לפני** `service`, למרות שב-`<modules>` הוא כתוב אחריו, כי `service` תלוי בו. ושימו לב לשורה השנייה: גם ה-POM ההורה הוא חלק מהגרף, והוא נבנה **אחרי** `common`, כי [[01-maven/09-multi-module#ex-1-12|בדוגמה 1.12]] הכנסנו אליו תלות ב-`common`. כל מודול נבנה עד `install`, ולכן כשמגיע תורו של מודול, כל מה שהוא צריך כבר מוכן. ה-Reactor Summary בסוף מראה כמה זמן לקח כל מודול, ואם משהו נכשל, איפה.

אפשר גם לבנות רק חלק. `-pl` (projects list) בוחר מודול, ו-`-am` (also make) מוסיף את כל מה שהוא צריך:

```bash
mvn clean install -pl phone-book-service -am
```

```text
[INFO] Reactor Build Order:
[INFO]
[INFO] phone-book-common                                                  [jar]
[INFO] phone-book                                                         [pom]
[INFO] phone-book-storage                                                 [jar]
[INFO] phone-book-service                                                 [jar]
```

`usage` לא נבנה, כי `service` לא צריך אותו.

ומה קורה כשיש מעגל? נוסיף ל-`storage`, בטעות, תלות ב-`service`:

```text
[ERROR] The projects in the reactor contain a cyclic reference: Edge between 'Vertex{label='mta.patmal.maven.phone-book:phone-book-storage:1.0-SNAPSHOT'}' and 'Vertex{label='mta.patmal.maven.phone-book:phone-book-service:1.0-SNAPSHOT'}' introduces to cycle in the graph ...
```

ה-Reactor מסרב לבנות לפני שהוא מתחיל, ואומר בדיוק בין אילו שני מודולים נסגר המעגל.

___

<h4 class="hd-exercise" id="ex-1-14">דוגמה 1.14 — Uber JAR עם Assembly</h4>

עכשיו כשהאגרגטור רואה את כל המוצר, נייצר ממנו תוצר סופי אחד: **uber jar**, כלומר jar יחיד שמכיל את הקוד של כל ארבעת המודולים, ואם היו להם תלויות חיצוניות, גם אותן. זה הפתרון השני לבעיה [[01-maven/06-dependencies#ex-1-5|מדוגמה 1.5]], אחרי תיקיית ה-`libs` של [[01-maven/06-dependencies#ex-1-7|דוגמה 1.7]].

את העבודה עושה ה-`maven-assembly-plugin`, ומגדירים אותו במודול `phone-book-usage`, כי שם נמצא ה-`main` ושם כל שאר המודולים כבר זמינים כתלויות:

```xml
<!-- phone-book-usage/pom.xml -->
<build>
    <plugins>
        <plugin>
            <groupId>org.apache.maven.plugins</groupId>
            <artifactId>maven-assembly-plugin</artifactId>
            <version>3.8.0</version>
            <configuration>
                <descriptorRefs>
                    <!-- a ready-made recipe: my classes + all my dependencies in one jar -->
                    <descriptorRef>jar-with-dependencies</descriptorRef>
                </descriptorRefs>
                <archive>
                    <manifest>
                        <mainClass>mta.patmal.maven.phonebook.usage.Main</mainClass>
                    </manifest>
                </archive>
            </configuration>
            <executions>
                <execution>
                    <id>make-uber-jar</id>
                    <phase>package</phase>
                    <goals>
                        <goal>single</goal>
                    </goals>
                </execution>
            </executions>
        </plugin>
    </plugins>
</build>
```

ה-`descriptorRef` הוא "מתכון" מוכן שמגיע עם ה-plugin. `jar-with-dependencies` אומר: קח את המחלקות שלי ואת כל התלויות שלי בזמן ריצה, ופרוס את כולן לתוך jar אחד. מריצים `mvn clean install` מהשורש, וב-`phone-book-usage/target` יש עכשיו שני jar-ים:

```text
[INFO] --- assembly:3.8.0:single (make-uber-jar) @ phone-book-usage ---
...
[INFO] Installing .../phone-book-usage/target/phone-book-usage-1.0-SNAPSHOT.jar to ~/.m2/repository/mta/patmal/maven/phone-book/phone-book-usage/1.0-SNAPSHOT/phone-book-usage-1.0-SNAPSHOT.jar
[INFO] Installing .../phone-book-usage/target/phone-book-usage-1.0-SNAPSHOT-jar-with-dependencies.jar to ~/.m2/repository/mta/patmal/maven/phone-book/phone-book-usage/1.0-SNAPSHOT/phone-book-usage-1.0-SNAPSHOT-jar-with-dependencies.jar
```

```text
 3230  phone-book-usage-1.0-SNAPSHOT.jar
10794  phone-book-usage-1.0-SNAPSHOT-jar-with-dependencies.jar
```

מכירים את הסיומת? זה **classifier** ([[01-maven/06-dependencies#6.2 Classifier|סעיף 6.2]]): השם של ה-descriptor הופך ל-classifier של הקובץ החדש, והוא מותקן ב-`.m2` ליד ה-jar הרגיל, עם אותו GAV. ומה יש בפנים?

```bash
unzip -l phone-book-usage/target/phone-book-usage-1.0-SNAPSHOT-jar-with-dependencies.jar | grep -E 'class|MANIFEST'
```

```text
META-INF/MANIFEST.MF
mta/patmal/maven/phonebook/storage/PhoneBookStorage.class
mta/patmal/maven/phonebook/storage/InMemoryPhoneBookStorage.class
mta/patmal/maven/phonebook/service/PhoneBookService.class
mta/patmal/maven/phonebook/service/PhoneBookServiceImpl.class
mta/patmal/maven/phonebook/common/PhoneBookEntry.class
mta/patmal/maven/phonebook/usage/Main.class
```

המחלקות של ארבעת המודולים, יחד. JUnit לא שם, כי הוא ב-scope `test`. ועכשיו אפשר להריץ בלי שום classpath ובלי שום תיקייה לידו:

```bash
java -jar phone-book-usage/target/phone-book-usage-1.0-SNAPSHOT-jar-with-dependencies.jar
```

```text
PhoneBookEntry[firstName=kipi, lastName=kipod, phone=777888999]
```

וה-jar הרגיל? הוא עדיין מכיל רק את `Main`, בלי manifest עם מחלקה ראשית:

```text
$ java -jar phone-book-usage/target/phone-book-usage-1.0-SNAPSHOT.jar
no main manifest attribute, in phone-book-usage/target/phone-book-usage-1.0-SNAPSHOT.jar
```

> [!הרחבה משעממת] הרחבה משעממת: למה לא לשנות את השם ל-`phone-book-app.jar`?
> אפשר. ב-`<configuration>` של ה-plugin מוסיפים `<finalName>phone-book-app</finalName>` ו-`<appendAssemblyId>false</appendAssemblyId>`, והקובץ ייקרא `phone-book-app.jar`. אבל אז אין לו classifier, ו-Maven מזהיר שהוא מחליף בו את ה-jar הראשי של המודול (`Replacing pre-existing project main-artifact file`). כלומר, מה שיותקן ב-`.m2` בתור `phone-book-usage` יהיה ה-uber jar. לפעמים זה בדיוק מה שרוצים, אבל כדאי לדעת שזה קורה. ול-uber jar יש עוד מלכודת: אם שתי תלויות מכילות קובץ באותו נתיב (נפוץ ב-`META-INF/services`), רק אחד מהם נכנס. לפרויקטים גדולים משתמשים בדרך כלל ב-`maven-shade-plugin`, שיודע למזג קבצים כאלה.

## 8.6 Dependency Management

נתחיל מסיפור אמיתי. **בדצמבר 2021, נמצאה ב-Log4j2 פרצת אבטחה שהפילה את האינטרנט.** קראו לה **Log4Shell** (‏CVE-2021-44228): מחרוזת תמימה שנכתבה ללוג יכלה לגרום לשרת להוריד ולהריץ קוד של התוקף. Log4j2 היא ספריית לוגים שנמצאת כמעט בכל מערכת Java בעולם — ופתאום כל חברה הייתה צריכה לעדכן אותה, מהר.

```mermaid
flowchart LR
    MY["My-module"] --> J["Junit 1.5"]
    MY --> S["Sha1 2.3"]
    J --> L14["log4j2 2.14.0"]
    J --> DEF["def 1.3"]
    L14 --> G22["ghi 2.2"]
    DEF --> PQR["pqr 5.3"]
    S --> JKL["jkl 3.4"]
    S --> L15["log4j2 2.15.0"]
    L15 --> G72["ghi 7.2"]
    style L14 fill:#ffb3b3,stroke:#c00,stroke-width:2px
    style L15 fill:#ffb3b3,stroke:#c00,stroke-width:2px
```

והבעיה: log4j2 בכלל לא מופיעה ב-POM שלנו! היא מגיעה **טרנזיטיבית**, בשתי גרסאות פגיעות, דרך ספריות של אחרים. השאלה של המרצה: **איך אני יכול להכתיב את הגרסאות בפרויקט?** (נגיד, לעבור ל-2.16.0.) Exclusion? צריך לעשות אותו על כל ספרייה שמביאה log4j2. הצהרה ישירה? היא תוסיף תלות שאולי לא באמת צריך. יש דרך טובה יותר.

> [!הרחבה משעממת] הרחבה משעממת: איך נגמר הסיפור של Log4Shell
> הגרסה 2.15.0 הייתה התיקון הראשון, אבל התברר שהוא לא שלם. בתוך שבועות יצאו 2.16.0, אחר כך 2.17.0 ואחר כך 2.17.1, כל אחת סוגרת פרצה נוספת שהתגלתה בעקבות הראשונה. לכן היום ההמלצה היא **לפחות 2.17.1** (או, כמובן, הגרסה העדכנית). זה בדיוק התרחיש שבו צריך להיות מסוגלים לשנות גרסה של ספרייה בכל הפרויקט — כולל כל ההופעות הטרנזיטיביות שלה — במקום אחד, ושוב ושוב.

**הפתרון: Dependency Management.** מגדירים את **מידע המטא-דאטה** של כל התלויות ב-**POM של ההורה**, כדי שה-POM-ים של הילדים ישתמשו בו. מידע המטא-דאטה מחזיק **גרסה** (version), **scope** ו-**exclusions**.

ועכשיו המשפט החשוב: **זה לא אומר שה-POM-ים של הילדים משתמשים בתלויות!** אבל **אם** הם ישתמשו בהן, הם יקבלו את מאפייני המטא-דאטה האלה. לפי הערות הדובר: זה מנגנון לשליטה ולריכוז של כל הגרסאות (בעיקר) של התלויות בפרויקט. האלמנט יופיע בדרך כלל ב-POM של ההורה, ויחזיק לכל תלות (group-artifact) את הגרסה הרצויה, את ה-scope, את ה-exclusions (אם יש) וכו'. הגדרת התלויות ב-POM של ההורה **לא** אומרת שה-POM-ים של הילדים מיד משתמשים בתלויות האלה. הילדים חייבים לציין במפורש שהם צריכים תלות מסוימת (דרך אלמנט `dependency`), וברגע שהם עושים את זה, הם מקבלים בברירת מחדל את המטא-דאטה שהוגדר ב-`dependencyManagement` של ההורה.

**איך נעשית ההתאמה** בין התלות של הילד לרשומה ב-dependency management? לפי **Group** ו-**Artifact** (ברוב המקרים זה מספיק), וגם לפי **Type** — ברירת המחדל היא `jar`, ואם התלות היא לא jar צריך לציין את ה-type במפורש — ולפי **Classifier** — ברירת המחדל היא null, ואם הוא חלק מהתלות, חייבים לציין אותו במפורש.

והאזהרה: **dependency management משפיע גם על תלויות טרנזיטיביות... זהירות!** אם תלות טרנזיטיבית כלשהי משתמשת בתלות שמוגדרת ב-dependency management — גם היא תושפע. וזה בדיוק מה שאנחנו רוצים במקרה של Log4Shell:

```xml
<!-- parent pom.xml -->
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>org.apache.logging.log4j</groupId>
            <artifactId>log4j-core</artifactId>
            <version>2.17.1</version>  <!-- every log4j-core in the tree, direct or transitive -->
        </dependency>
    </dependencies>
</dependencyManagement>
```

שורה אחת, ו**כל** ה-log4j-core בעץ — גם אלה שמגיעים דרך Junit ו-Sha1 — יקבלו את 2.17.1.

**דוגמה מהתיעוד הרשמי.** הנה דוגמה (מבוססת על [התיעוד של Maven](https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html#Dependency_Management)). נניח ששני פרויקטים, A ו-B, חולקים POM הורה משותף. **בלי** dependency management, כל אחד מהם צריך לכתוב הכול:

```xml
<!-- Project A, without dependencyManagement -->
<dependencies>
    <dependency>
        <groupId>group-a</groupId>
        <artifactId>artifact-a</artifactId>
        <version>1.0</version>
        <exclusions>
            <exclusion>
                <groupId>group-c</groupId>
                <artifactId>excluded-artifact</artifactId>
            </exclusion>
        </exclusions>
    </dependency>
    <dependency>
        <groupId>group-a</groupId>
        <artifactId>artifact-b</artifactId>
        <version>1.0</version>
        <type>bar</type>
        <scope>runtime</scope>
    </dependency>
</dependencies>
```

ופרויקט B כותב שוב חלק מאותם פרטים בדיוק, ועוד תלות ב-`group-c:artifact-b` מסוג `war`. עכשיו מעבירים את כל הפרטים ל-POM ההורה:

```xml
<!-- the shared parent pom.xml -->
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>group-a</groupId>
            <artifactId>artifact-a</artifactId>
            <version>1.0</version>
            <exclusions>
                <exclusion>
                    <groupId>group-c</groupId>
                    <artifactId>excluded-artifact</artifactId>
                </exclusion>
            </exclusions>
        </dependency>
        <dependency>
            <groupId>group-c</groupId>
            <artifactId>artifact-b</artifactId>
            <version>1.0</version>
            <type>war</type>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>group-a</groupId>
            <artifactId>artifact-b</artifactId>
            <version>1.0</version>
            <type>bar</type>
            <scope>runtime</scope>
        </dependency>
    </dependencies>
</dependencyManagement>
```

ועכשיו הילדים כותבים רק את מה שמזהה את התלות:

```xml
<!-- Project A, with dependencyManagement in the parent -->
<dependencies>
    <dependency>
        <groupId>group-a</groupId>
        <artifactId>artifact-a</artifactId>
    </dependency>
    <dependency>
        <groupId>group-a</groupId>
        <artifactId>artifact-b</artifactId>
        <!-- not a jar, so the type must be stated to match the managed entry -->
        <type>bar</type>
    </dependency>
</dependencies>
```

```xml
<!-- Project B, with dependencyManagement in the parent -->
<dependencies>
    <dependency>
        <groupId>group-c</groupId>
        <artifactId>artifact-b</artifactId>
        <type>war</type>
    </dependency>
    <dependency>
        <groupId>group-a</groupId>
        <artifactId>artifact-b</artifactId>
        <type>bar</type>
    </dependency>
</dependencies>
```

שימו לב לכמה דברים, לפי הערות הדובר. הילדים יכולים עכשיו להצהיר על השימוש בתלות **רק בעזרת הזוג group-artifact**, כי הגרסה, ה-scope וכו' יילקחו מאלמנט ה-dependency management (בתנאי שהתלות מוגדרת שם). שימו לב שהיינו צריכים להגדיר את ה-**`type`** כשהתלות היא לא jar. ופרויקט A לא משתמש ב-`group-c:artifact-b` למרות שהוא מוגדר ב-dependency management — וזה בסדר גמור, זה בדיוק "לא אומר שהילדים משתמשים".

והמשפט שסוגר את הנושא: **המטרה של dependency management היא לא לחסוך לנו כתיבת XML** (בדוגמה הזו כמעט לא חסכנו), **אלא בעיקר לנהל את מידע התלויות במקום משותף אחד**, שמודולים אחרים ישתמשו בו.

___

<h4 class="hd-exercise" id="ex-1-15">דוגמה 1.15 — Dependency Management</h4>

[[01-maven/09-multi-module#ex-1-12|בדוגמה 1.12]] ההורה הכניס את `phone-book-common` לרשימת ה-`<dependencies>` שלו, וכך כל ילד קיבל אותו, גם אם לא ביקש. זה גם יצר את המעגל עם `common`. ובכל ילד עדיין כתובה גרסה מפורשת לכל מודול אחר, `1.0-SNAPSHOT`, כך שמעבר לגרסה הבאה דורש לעבור על כל הקבצים. נעביר את התלויות בין המודולים ל-`<dependencyManagement>` בהורה:

```xml
<!-- phone-book/pom.xml -->
<!-- the versions of our modules, in one place. Nobody gets them automatically -->
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>mta.patmal.maven.phone-book</groupId>
            <artifactId>phone-book-common</artifactId>
            <version>${project.version}</version>
        </dependency>
        <dependency>
            <groupId>mta.patmal.maven.phone-book</groupId>
            <artifactId>phone-book-storage</artifactId>
            <version>${project.version}</version>
        </dependency>
        <dependency>
            <groupId>mta.patmal.maven.phone-book</groupId>
            <artifactId>phone-book-service</artifactId>
            <version>${project.version}</version>
        </dependency>
    </dependencies>
</dependencyManagement>

<!-- a real dependency: every child does get it -->
<dependencies>
    <dependency>
        <groupId>org.junit.jupiter</groupId>
        <artifactId>junit-jupiter</artifactId>
        <version>${junit.version}</version>
        <scope>test</scope>
    </dependency>
</dependencies>
```

שני בלוקים, ושני תפקידים שונים. ב-`<dependencyManagement>` כתוב רק **מה הגרסה** של כל מודול, אם מישהו ירצה אותו. אף ילד לא מקבל משם שום תלות. הגרסה עצמה היא `${project.version}`, property מובנה ([[01-maven/08-properties#7.2 Properties מובנים|סעיף 7.2]]), כך שכל המודולים תמיד באותה גרסה כמו הפרויקט. ב-`<dependencies>` הרגיל נשאר רק JUnit, שהוא תלות אמיתית, וכל ילד באמת מקבל אותו בירושה.

עכשיו כל ילד מצהיר במפורש במה הוא משתמש, אבל רק עם **group ו-artifact**, בלי version:

```xml
<!-- phone-book-usage/pom.xml -->
<dependencies>
    <dependency>
        <groupId>mta.patmal.maven.phone-book</groupId>
        <artifactId>phone-book-common</artifactId>
    </dependency>
    <dependency>
        <groupId>mta.patmal.maven.phone-book</groupId>
        <artifactId>phone-book-service</artifactId>
    </dependency>
</dependencies>
```

ובונוס: עכשיו גם `common` יכול לקבל `<parent>`, כי ההורה כבר לא מצהיר על תלות בו, רק מנהל את הגרסה שלו. אין יותר מעגל:

```xml
<!-- phone-book-common/pom.xml -->
<parent>
    <groupId>mta.patmal.maven.phone-book</groupId>
    <artifactId>phone-book</artifactId>
    <version>1.0-SNAPSHOT</version>
</parent>

<artifactId>phone-book-common</artifactId>
```

> [!example]- כל ה-POM-ים של ספר הטלפונים אחרי השינוי
> ```xml
> <!-- phone-book/pom.xml -->
> <groupId>mta.patmal.maven.phone-book</groupId>
> <artifactId>phone-book</artifactId>
> <version>1.0-SNAPSHOT</version>
> <packaging>pom</packaging>
>
> <modules>
>     <module>phone-book-common</module>
>     <module>phone-book-service</module>
>     <module>phone-book-storage</module>
>     <module>phone-book-usage</module>
> </modules>
>
> <properties>
>     <maven.compiler.release>21</maven.compiler.release>
>     <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
>     <junit.version>5.11.0</junit.version>
> </properties>
>
> <dependencyManagement>
>     <dependencies>
>         <dependency>
>             <groupId>mta.patmal.maven.phone-book</groupId>
>             <artifactId>phone-book-common</artifactId>
>             <version>${project.version}</version>
>         </dependency>
>         <dependency>
>             <groupId>mta.patmal.maven.phone-book</groupId>
>             <artifactId>phone-book-storage</artifactId>
>             <version>${project.version}</version>
>         </dependency>
>         <dependency>
>             <groupId>mta.patmal.maven.phone-book</groupId>
>             <artifactId>phone-book-service</artifactId>
>             <version>${project.version}</version>
>         </dependency>
>     </dependencies>
> </dependencyManagement>
>
> <dependencies>
>     <dependency>
>         <groupId>org.junit.jupiter</groupId>
>         <artifactId>junit-jupiter</artifactId>
>         <version>${junit.version}</version>
>         <scope>test</scope>
>     </dependency>
> </dependencies>
> ```
>
> ```xml
> <!-- phone-book-common/pom.xml -->
> <parent>
>     <groupId>mta.patmal.maven.phone-book</groupId>
>     <artifactId>phone-book</artifactId>
>     <version>1.0-SNAPSHOT</version>
> </parent>
>
> <artifactId>phone-book-common</artifactId>
> ```
>
> ```xml
> <!-- phone-book-storage/pom.xml -->
> <parent>
>     <groupId>mta.patmal.maven.phone-book</groupId>
>     <artifactId>phone-book</artifactId>
>     <version>1.0-SNAPSHOT</version>
> </parent>
>
> <artifactId>phone-book-storage</artifactId>
>
> <dependencies>
>     <dependency>
>         <groupId>mta.patmal.maven.phone-book</groupId>
>         <artifactId>phone-book-common</artifactId>
>     </dependency>
> </dependencies>
> ```
>
> ```xml
> <!-- phone-book-service/pom.xml -->
> <parent>
>     <groupId>mta.patmal.maven.phone-book</groupId>
>     <artifactId>phone-book</artifactId>
>     <version>1.0-SNAPSHOT</version>
> </parent>
>
> <artifactId>phone-book-service</artifactId>
>
> <dependencies>
>     <dependency>
>         <groupId>mta.patmal.maven.phone-book</groupId>
>         <artifactId>phone-book-common</artifactId>
>     </dependency>
>     <dependency>
>         <groupId>mta.patmal.maven.phone-book</groupId>
>         <artifactId>phone-book-storage</artifactId>
>     </dependency>
> </dependencies>
> ```
>
> ```xml
> <!-- phone-book-usage/pom.xml -->
> <parent>
>     <groupId>mta.patmal.maven.phone-book</groupId>
>     <artifactId>phone-book</artifactId>
>     <version>1.0-SNAPSHOT</version>
> </parent>
>
> <artifactId>phone-book-usage</artifactId>
>
> <dependencies>
>     <dependency>
>         <groupId>mta.patmal.maven.phone-book</groupId>
>         <artifactId>phone-book-common</artifactId>
>     </dependency>
>     <dependency>
>         <groupId>mta.patmal.maven.phone-book</groupId>
>         <artifactId>phone-book-service</artifactId>
>     </dependency>
> </dependencies>
>
> <!-- + the maven-assembly-plugin from example 1.14 -->
> ```
>
> (בכל קובץ השמטתי את השורות הקבועות של `<project>` ו-`<modelVersion>`.)

`mvn clean install` מהשורש, וסדר הבנייה השתנה:

```text
[INFO] Reactor Build Order:
[INFO]
[INFO] phone-book                                                         [pom]
[INFO] phone-book-common                                                  [jar]
[INFO] phone-book-storage                                                 [jar]
[INFO] phone-book-service                                                 [jar]
[INFO] phone-book-usage                                                   [jar]
```

ההורה נבנה עכשיו **ראשון**, כי הוא כבר לא תלוי ב-`common`. ומה קורה אם ילד מצהיר על תלות בלי version, כשהיא לא מנוהלת בהורה? למשל `commons-lang3`:

```text
[ERROR] 'dependencies.dependency.version' for org.apache.commons:commons-lang3:jar is missing. @ line 24, column 21
```

Maven לא מנחש גרסה. בלי version מפורש וכשאין ל-group וה-artifact האלה רשומה ב-`dependencyManagement`, ה-POM פשוט לא תקין.

## 8.7 סגירת מעגל: scope מסוג import ו-BOM

זוכרים [[01-maven/07-conflicts-and-scopes#6.9 Scopes — מתי תלות זמינה|שבסעיף 6.9]] אמרנו ש-scope מסוג `import` יחכה לאחר כך? הגיע הזמן. **Scope import הוא קונטיינר של מידע dependencyManagement.** קוראים לו בדרך כלל **BOM** — **B**ill **O**f **M**aterials (רשימת חומרים, כמו במפעל). מצהירים עליו כמו על תלות, אבל **הוא לא מביא שום תלות אמיתית** — רק בלוק של `dependencyManagement`. משתמשים בו בפרויקטים גדולים שרוצים להכתיב גרסאות כדי ליצור סינרגיה בין רכיבים שונים (למשל Spring Boot).

ותופתעו — כבר ראינו אחד! ב-POM שה-archetype יצר [[01-maven/02-basics#ex-1-1|בדוגמה 1.1]]:

```xml
<dependencyManagement>
    <dependencies>
        <dependency>
            <groupId>org.junit</groupId>
            <artifactId>junit-bom</artifactId>
            <version>5.11.0</version>
            <type>pom</type>          <!-- a BOM is a pom, not a jar -->
            <scope>import</scope>     <!-- "copy its dependencyManagement into mine" -->
        </dependency>
    </dependencies>
</dependencyManagement>

<dependencies>
    <!-- no version! it comes from the JUnit BOM -->
    <dependency>
        <groupId>org.junit.jupiter</groupId>
        <artifactId>junit-jupiter-api</artifactId>
        <scope>test</scope>
    </dependency>
    <dependency>
        <groupId>org.junit.jupiter</groupId>
        <artifactId>junit-jupiter-params</artifactId>
        <scope>test</scope>
    </dependency>
</dependencies>
```

JUnit 5 בנוי מהרבה מודולים קטנים (`junit-jupiter-api`, `junit-jupiter-params`, `junit-jupiter-engine` וכו'), וחייבים שכולם יהיו **באותה גרסה בדיוק**. ה-BOM של JUnit מבטיח את זה: מייבאים אותו פעם אחת, וכל מודולי JUnit שתצהירו עליהם יקבלו גרסאות תואמות, בלי לכתוב version לאף אחד מהם. היתרון הגדול של import על פני parent: אפשר לייבא **כמה** BOM-ים, אבל לרשת רק מ-**parent אחד**.

> [!לסיכום] לסיכום
> כשיש כמה מודולים, Maven נותן שני מנגנונים משלימים. **ירושה** (`<parent>`): הילד מצביע על ההורה ומקבל ממנו group, version, properties, תלויות ו-plugins — הכול חוץ מ-**artifactId**. ילד יכול להרחיב או לדרוס, וה-**Effective POM** (`mvn help:effective-pom`) מראה את התוצאה הסופית. הורה טהור הוא `<packaging>pom</packaging>`. מעל כולם יושב ה-**Super POM**, שבו נמצאות כל ברירות המחדל של CoC. **אגרגציה** (`<modules>`): POM אחד מצביע על כל המודולים, מחשב את סדר הבנייה (Reactor), מזהה מעגלים, מאפשר מקביליות והמשך מנקודת עצירה. **Dependency Management** מרכז גרסאות, scopes ו-exclusions בהורה — הילדים כותבים רק GA, וזה משפיע גם על תלויות טרנזיטיביות (מושלם ל-Log4Shell). **BOM** (`scope import` על `type pom`) הוא dependency management שאפשר לייבא.
