---
title: "התקנה ומושגי יסוד"
group: "Maven"
description: "התקנה, Convention over Configuration, מבנה התיקיות, POM, GAV, סוגי אריזה ו־Archetype."
exercises:
  - n: "1.1"
    id: ex-1-1
---

## 2.1 התקנה

ההתקנה של Maven היא מהפשוטות שתראו. אין פה אשף התקנה של "Next, Next, Next..." — מורידים **קובץ zip אחד** ופשוט פותחים אותו. זהו, אין התקנה במובן הרגיל של המילה.

![[maven-install-folder.png|260]]

אחרי שפותחים את הקובץ, מקבלים תיקייה עם כמה תת-תיקיות. תיקיית `bin` מכילה את **קובץ ההרצה היחיד** של Maven, שנקרא `mvn`. תיקיית `conf` מכילה את קובץ ההגדרות הגלובלי `settings.xml` (נדבר עליו [[01-maven/03-repositories|בפרק 3]]). תיקיית `lib` מכילה את כל ה-jar-ים ש-Maven עצמו בנוי מהם (זוכרים? Maven כתוב ב-Java), ותיקיית `boot` מכילה את מה שצריך כדי להרים אותו.

כדי ש-`mvn` יהיה זמין מכל מקום בטרמינל, צריך להגדיר משתני סביבה. לפי המצגת מגדירים `M2_HOME` שמצביע על תיקיית ה-Maven, ומוסיפים ל-`Path` את התיקייה `bin` שלו. ככה, כשתקלידו `mvn` בכל תיקייה שהיא, מערכת ההפעלה תדע איפה למצוא אותו.

על **Mac** יש שתי דרכים נוחות. הדרך הקלה היא דרך **Homebrew**, מנהל החבילות של Mac:

```bash
brew install maven
mvn -v   # prints Maven version, Maven home and the Java it uses
```

הדרך הידנית, שקרובה יותר למה שמתואר במצגת, היא להוריד את קובץ ה-`apache-maven-X.Y.Z-bin.tar.gz` מאתר Maven, לפתוח אותו (למשל לתוך `~/tools`), ולהוסיף לקובץ `~/.zshrc` שורה שמכניסה את `bin` ל-PATH:

```bash
# ~/.zshrc  (zsh is the default shell on macOS)
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
export PATH="$HOME/tools/apache-maven-3.10.0/bin:$PATH"
```

אחרי ששומרים, פותחים טרמינל חדש ומריצים `mvn -v`. אם רואים את גרסת Maven ואת גרסת ה-Java — הכול תקין.

> [!tip] טיפ: IntelliJ מגיע עם Maven משלו
> IntelliJ IDEA מגיע עם גרסת Maven מובנית (Bundled). כלומר, גם בלי להתקין שום דבר, אפשר לפתוח פרויקט Maven ב-IntelliJ ולהריץ אותו מהחלון של Maven. ההתקנה של `mvn` נדרשת רק כשרוצים להריץ פקודות מהטרמינל — ובקורס הזה נרצה, כי חשוב להבין מה קורה "מתחת למכסה המנוע".

> [!הרחבה משעממת] הרחבה משעממת: האם צריך את `M2_HOME`?
> השם `M2_HOME` הוא שריד מתקופת Maven 2 (מכאן ה-"2"). בגרסאות החדשות של Maven 3, הסקריפט `mvn` מחשב לבד איפה הוא מותקן, ולכן מספיק לדאוג ש-`bin` יהיה ב-PATH ושיש Java זמינה (דרך `JAVA_HOME` או דרך ה-PATH). זה לא מזיק להגדיר את `M2_HOME`, פשוט כבר לא חייבים.

## 2.2 CoC — Convention over Configuration

הגענו לרעיון הכי חשוב של Maven, הרעיון שיושב מתחת לכל מה שנלמד היום: **CoC — Convention over Configuration**, או בעברית: **מוסכמה עדיפה על הגדרה**.

הרעיון הוא כזה: Maven לוקח **ברירות מחדל סבירות** לרוב ההגדרות. במקום שתגדירו כל דבר, Maven מניח הנחות. מה הוא מניח? קודם כול את **מבנה התיקיות** — הוא יודע מראש איפה יושב הקוד, איפה הבדיקות, ולאן לשים את התוצרים. שנית, את **שלבי הבנייה** — הוא יודע שקודם מקמפלים, אחר כך בודקים, אחר כך אורזים, אחר כך מתקינים ובסוף מפיצים (compile ← test ← package ← install ← deploy). ושלישית, את **סטנדרטים של ההרצה** — אילו דגלים להעביר לקומפיילר, באיזה מנוע להריץ בדיקות, איך לייצר את התוצר.

Maven בא עם סט של ברירות מחדל שנועד להכניס קצת סדר ואחידות לאיך שפרויקטים ב-Java מפותחים. ובזכות זה בדיוק Maven יכול להיות **דקלרטיבי** ולא אימפרטיבי. הוא לא צריך שתגידו לו "תקמפל את התיקייה src", כי הוא כבר יודע שהקוד נמצא ב-`src/main/java`.

חשבו על זה כמו על דירה חדשה בבניין שבו כל הדירות בנויות אותו דבר. כשאתם נכנסים לדירה של חבר באותו בניין, אתם יודעים בלי לשאול איפה המטבח ואיפה השירותים. ככה גם עם Maven: כשתפתחו פרויקט Maven של מישהו אחר — בחברה אחרת, בקוד פתוח, לא משנה — תדעו מיד איפה הקוד, איפה הבדיקות ואיך בונים אותו (`mvn install`). זה ערך עצום.

ומה אם אני **לא** רוצה את ברירת המחדל? אז **אפשר לדרוס אותה** בכל פעם שצריך. למשל, אם הקוד שלכם יושב בתיקייה בשם `sources` ולא ב-`src/main/java`:

```xml
<build>
    <!-- Override the default (src/main/java) - possible, but rarely a good idea -->
    <sourceDirectory>sources</sourceDirectory>
</build>
```

אבל שימו לב — כל ברירות המחדל ניתנות לדריסה אם ממש רוצים, ולפעמים זה קל, ולפעמים זה ממש לא רצוי ותצטרכו לעבוד מאוד קשה כדי שזה יקרה. הכלל המעשי: **לכו עם המוסכמות**, ותדרסו רק כשאין ברירה.

## 2.3 מודולים ומבנה התיקיות

ב-Maven, **כל פרויקט נחשב מודול** (module). המודול הוא **יחידת העבודה הבסיסית** של Maven. לכל מודול יש **מבנה תיקיות מוגדר מראש** (שוב, CoC), וזה נראה ככה:

```text
my-app/                     <- project home
├── pom.xml                 <- describes the module
├── src/
│   ├── main/
│   │   ├── java/           <- production code
│   │   └── resources/      <- production resources (config files, images...)
│   └── test/
│       ├── java/           <- test code
│       └── resources/      <- test-only resources
└── target/                 <- everything Maven produces (created by the build)
```

בואו נעבור על זה. בשורש יש את קובץ ה-`pom.xml` שמתאר את המודול. תחת `src/main/java` יושב הקוד ה"אמיתי" שלכם, ותחת `src/main/resources` יושבים קבצים שהקוד צריך בזמן ריצה (קבצי הגדרות, קבצי טקסט וכו'). במקביל, תחת `src/test/java` יושבות הבדיקות, ותחת `src/test/resources` משאבים שרק הבדיקות צריכות. ההפרדה הזו חשובה: קוד הבדיקות **לא** ייכנס לתוצר הסופי. ותיקיית `target` היא המקום שבו Maven שם את **כל** מה שהוא מייצר — קבצים מקומפלים, דוחות בדיקות, ה-jar עצמו. התיקייה הזו נוצרת בזמן הבנייה, ואף פעם לא מכניסים אותה ל-git (בגלל זה היא מופיעה ב-`.gitignore` של הריפו של הקורס).

עוד כמה כללים על מודולים: **כל מודול מייצר תוצר אחד** (artifact). גם זו מוסכמה, ואפשר לשנות אותה, אבל זה המצב הרגיל. קל מאוד לבחור איזה סוג תוצר זה יהיה — `jar`, `war` או `ear`. **כל מודול מתואר על ידי קובץ XML אחד: `pom.xml`**. וה-POM-ים האלה הם **הקלט שאנחנו נותנים לפקודה `mvn`** — כשאתם מריצים `mvn` בתיקייה, הדבר הראשון שהוא מחפש זה `pom.xml`.

## 2.4 POM — Project Object Model

**POM** זה ראשי תיבות של **Project Object Model**. זה קובץ XML שמגדיר את כל המידע על מודול יחיד, ו-Maven משתמש במידע הזה בהמשך. כשאתם מריצים את `mvn`, הוא קורא את קובץ ה-POM, ולפי ה"הוראות" שכתובות בו הוא יודע **מה** לעשות ו**איך**. הגישה הדקלרטיבית של Maven באה לידי ביטוי בעיקר דרך ה-`pom.xml`.

מה יש בתוך POM (בין השאר)? **זיהוי** של המודול (התוצר), סוג **האריזה** של התוצר, מידע על **התלויות**, **plugins** נוספים, ועוד המון פריטים — properties, profiles, repositories ועוד. ונזכור את הכלל: **לכל מודול יש בדיוק קובץ `pom.xml` אחד** שמתאר אותו.

בואו נסתכל על POM אמיתי ומינימלי:

```xml
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <!-- 1) Identify the project: group, artifact, version -->
    <groupId>sample-project</groupId>
    <artifactId>myproject</artifactId>
    <version>1.0-SNAPSHOT</version>

    <!-- 2) WHAT I want: a jar. Maven knows HOW (declarative style!) -->
    <packaging>jar</packaging>

    <!-- 3) My project depends on junit: Maven brings it and puts it on the classpath -->
    <dependencies>
        <dependency>
            <groupId>junit</groupId>
            <artifactId>junit</artifactId>
            <version>4.11</version>
            <scope>test</scope>
        </dependency>
    </dependencies>
</project>
```

שלושה חלקים, שלושה רעיונות. החלק הראשון **מזהה את הפרויקט** — group, artifact, version. החלק השני אומר "**אני רוצה לקבל jar** מהקבצים האלה" — שימו לב, זה ה**מה**. Maven כבר אמור לדעת **איך** להשיג את זה. זה הסגנון הדקלרטיבי. והחלק השלישי אומר "**הפרויקט שלי תלוי ב-junit**" — ו-Maven יביא את junit מהאינטרנט וישים אותו ב-classpath בשבילנו. גם פה, זה ה**איך** ש-Maven לוקח על עצמו.

ומה זה ה-`modelVersion` הזה עם `4.0.0`? נחזור אליו [[01-maven/09-multi-module#8.3 ה-Super POM|בסעיף 8.3]], כשנדבר על ה-Super POM. כרגע תתייחסו אליו כחלק קבוע שתמיד מופיע.

> [!tip] טיפ
> אף אחד לא כותב את שורות ה-`xmlns` וה-`schemaLocation` בעל-פה. הן מגיעות מה-archetype ([[#2.7 Archetype — תבנית לפרויקט חדש|סעיף 2.7]]) או מ-IntelliJ. מה שכן חשוב להן — הן מאפשרות ל-IntelliJ להשלים לכם אוטומטית תגיות בתוך ה-POM, ולסמן באדום תגיות שלא קיימות.

## 2.5 GAV — הזהות של מודול

לכל מודול ב-Maven יש **זיהוי ייחודי**, שנקרא **GAV** — ראשי תיבות של **G**roup, **A**rtifact, **V**ersion.

ה-**Group** (`groupId`) הוא שם החברה או הארגון שהמודול שייך אליו. המוסכמה היא שמות מופרדים בנקודות, בדרך כלל כמו דומיין הפוך — `org.springframework`, `com.google.guava`, או בקורס שלנו `mta.patmal.maven`. ה-**Artifact** (`artifactId`) הוא שם התוצר עצמו. לארגון אחד יכולים להיות הרבה תוצרים, ולכן צריך שם נפרד לכל אחד. המוסכמה כאן היא מילים מופרדות במקפים, למשל `spring-core` או `hello-world`. וה-**Version** (`version`) הוא הגרסה של התוצר. ל-Artifact אחד יכולות להיות הרבה גרסאות, ו-Maven יודע לנהל אותן בשבילכם — אתם יכולים להגיד לו בדיוק באיזו גרסה של ספרייה להשתמש.

את ה-GAV כותבים בדרך כלל בשורה אחת, עם נקודתיים בין החלקים:

```text
<group>:<artifact>:<version>

org.springframework:spring-core:4.1-RELEASE
```

כאן `org.springframework` הוא הקבוצה (החברה), `spring-core` הוא התוצר, ו-`4.1-RELEASE` היא הגרסה.

אפשר לחשוב על GAV כמו על כתובת דואר: עיר, רחוב ומספר בית. העיר לבדה לא מספיקה, גם הרחוב לבד לא — רק שלושתם ביחד מזהים בית אחד בדיוק בכל העולם. [[01-maven/03-repositories|בפרק 3]] נראה שזו לא רק אנלוגיה: GAV ממש הופך לנתיב של תיקיות במחשב.

## 2.6 Packaging — סוג האריזה

Maven תומך ברשימה ארוכה של סוגי אריזה, ואת הסוג קובעים עם האלמנט `<packaging>`:

```xml
<groupId>puk.team</groupId>
<artifactId>component-1</artifactId>
<version>1.0</version>
<packaging>war</packaging>
```

כמה סוגים מוכרים: **`jar`** — ארכיון Java רגיל, ספרייה או אפליקציה. **`war`** (Web ARchive) — אפליקציית ווב שמתקינים על שרת כמו Tomcat. **`ear`** (Enterprise ARchive) — חבילה ארגונית שמאגדת כמה מודולים (למשל כמה war-ים ו-jar-ים) לשרתי Java EE. **`pom`** — מודול שאין בו קוד בכלל, רק POM. זה נשמע מוזר עכשיו, אבל זה סוג חשוב מאוד שנחזור אליו [[01-maven/09-multi-module#8.2 ירושה (Inheritance)|בסעיף 8.2]] (ירושה) [[01-maven/10-aggregation#8.5 Aggregation|ובסעיף 8.5]] (Aggregation). **`maven-plugin`** — מודול שהוא בעצמו plugin של Maven. ו-**`rar`** (Resource Adapter Archive) — סוג נדיר יחסית, לחיבור שרתי Java EE למערכות חיצוניות.

ומה קורה אם לא כותבים `<packaging>` בכלל? אז נכנס CoC: **ברירת המחדל היא `jar`**. וגם לשם של קובץ ה-jar הסופי יש ברירת מחדל:

```text
<artifactId>-<version>.jar

e.g.  artifactId = test, version = 1.0   ->   test-1.0.jar
```

## 2.7 Archetype — תבנית לפרויקט חדש

אוקיי, אז הבנו שיש מבנה תיקיות קבוע ו-POM. אבל לבנות את כל זה ידנית בכל פעם זה מעייף. בשביל זה יש **Archetype** — **תבנית מוכנה של מבנה Maven** (project template). Archetype זו דרך קלה לייצר את המבנה הבסיסי ואת הקבצים ש-Maven מצפה לעבוד איתם.

יש archetypes שמתאימים למטרות שונות — Hello World, אפליקציית ווב, פרויקט שעובד עם מסד נתונים ועוד. כל archetype מחזיק **POM בסיסי מוכן לשימוש**. וכל אחד יכול ליצור archetype משלו, ולהגדיר אילו קבצים ייווצרו ומה התוכן שלהם.

הפקודה היא **אינטראקטיבית**:

```bash
mvn archetype:generate
```

היא תציג רשימה ענקית של archetypes ותשאל אתכם מה לבחור. ה-archetype הקלאסי שנשתמש בו נקרא **`maven-archetype-quickstart`** — הוא יוצר את מבנה ה-Maven הבסיסי, `pom.xml`, ומחלקת Java פשוטה של Hello World (וגם בדיקה אחת לדוגמה).

אם לא בא לכם לענות על שאלות, יש גם גרסה של "שורה אחת" (one liner), שמעבירה את כל התשובות כפרמטרים:

```bash
mvn archetype:generate \
  -DgroupId=com.mycompany.app \
  -DartifactId=my-app \
  -DarchetypeArtifactId=maven-archetype-quickstart \
  -DinteractiveMode=false
```

הפרויקט ייווצר בתיקייה חדשה בשם ה-`artifactId` (כאן: `my-app`). שימו לב לתחביר `-Dkey=value` — ככה מעבירים "פרמטרים" ל-Maven משורת הפקודה. נראה אותו עוד הרבה.

___

<h4 class="hd-exercise" id="ex-1-1">דוגמה 1.1 — יצירת פרויקט מ-Archetype</h4>

בדוגמה הזו נייצר את הפרויקט שילווה אותנו בדוגמאות של הפרקים הבאים: Hello World קטן בשם `hello-world`, תחת ה-group `mta.patmal.maven`. במקום לבנות את התיקיות ואת ה-POM ביד, נבקש מה-archetype `maven-archetype-quickstart` לעשות את זה, בגרסת השורה האחת:

```bash
cd ~/IdeaProjects
mvn archetype:generate \
  -DgroupId=mta.patmal.maven \
  -DartifactId=hello-world \
  -DarchetypeArtifactId=maven-archetype-quickstart \
  -DarchetypeVersion=1.5 \
  -DinteractiveMode=false
```

Maven מדפיס את הפרמטרים שהוא עבד איתם, וגם כאלה שלא נתנו לו. את ה-`version` לא כתבנו, אז הוא לקח את ברירת המחדל `1.0-SNAPSHOT`. ה-`package` של הקוד נגזר מה-groupId. ומה-archetype עצמו הגיעו גרסת JUnit וגרסת Java. הפלט, בקיצור:

```text
[INFO] Using following parameters for creating project from Archetype: maven-archetype-quickstart:1.5
[INFO] Parameter: groupId, Value: mta.patmal.maven
[INFO] Parameter: artifactId, Value: hello-world
[INFO] Parameter: version, Value: 1.0-SNAPSHOT
[INFO] Parameter: package, Value: mta.patmal.maven
[INFO] Parameter: junitVersion, Value: 5.11.0
[INFO] Parameter: javaCompilerVersion, Value: 17
[INFO] Project created from Archetype in dir: /Users/you/IdeaProjects/hello-world
[INFO] BUILD SUCCESS
```

וזה מה שנוצר:

```text
hello-world/
├── .mvn/
│   ├── jvm.config        <- empty: JVM options for running Maven on this project
│   └── maven.config      <- empty: default mvn flags for this project
├── pom.xml
└── src/
    ├── main/java/mta/patmal/maven/App.java
    └── test/java/mta/patmal/maven/AppTest.java
```

זה בדיוק המבנה [[#2.3 מודולים ומבנה התיקיות|מסעיף 2.3]]: הקוד תחת `src/main/java`, הבדיקות תחת `src/test/java`, וה-package `mta.patmal.maven` הפך לשלוש תיקיות. אין עדיין `target`, היא תיווצר בבנייה הראשונה. ואין תיקיות `resources`: כשנצטרך אותן, פשוט ניצור אותן, ו-Maven כבר יודע לחפש שם. התיקייה `.mvn` מחזיקה שני קבצים ריקים שאפשר לכתוב בהם הגדרות לפרויקט הזה בלבד, ואפשר להתעלם ממנה.

הקוד עצמו הוא Hello World קלאסי, ולידו בדיקת JUnit 5 אחת שתמיד עוברת:

```java
package mta.patmal.maven;

/**
 * Hello world!
 */
public class App {
    public static void main(String[] args) {
        System.out.println("Hello World!");
    }
}
```

```java
package mta.patmal.maven;

import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

public class AppTest {

    @Test
    public void shouldAnswerWithTrue() {
        assertTrue(true);
    }
}
```

> [!example]- ה-`pom.xml` שה-archetype יצר
> ```xml
> <?xml version="1.0" encoding="UTF-8"?>
> <project xmlns="http://maven.apache.org/POM/4.0.0" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
>   xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
>   <modelVersion>4.0.0</modelVersion>
>
>   <groupId>mta.patmal.maven</groupId>
>   <artifactId>hello-world</artifactId>
>   <version>1.0-SNAPSHOT</version>
>
>   <name>hello-world</name>
>   <!-- FIXME change it to the project's website -->
>   <url>http://www.example.com</url>
>
>   <properties>
>     <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
>     <maven.compiler.release>17</maven.compiler.release>
>   </properties>
>
>   <dependencyManagement>
>     <dependencies>
>       <dependency>
>         <groupId>org.junit</groupId>
>         <artifactId>junit-bom</artifactId>
>         <version>5.11.0</version>
>         <type>pom</type>
>         <scope>import</scope>
>       </dependency>
>     </dependencies>
>   </dependencyManagement>
>
>   <dependencies>
>     <dependency>
>       <groupId>org.junit.jupiter</groupId>
>       <artifactId>junit-jupiter-api</artifactId>
>       <scope>test</scope>
>     </dependency>
>     <!-- Optionally: parameterized tests support -->
>     <dependency>
>       <groupId>org.junit.jupiter</groupId>
>       <artifactId>junit-jupiter-params</artifactId>
>       <scope>test</scope>
>     </dependency>
>   </dependencies>
>
>   <build>
>     <pluginManagement><!-- lock down plugins versions to avoid using Maven defaults (may be moved to parent pom) -->
>       <plugins>
>         <!-- clean lifecycle, see https://maven.apache.org/ref/current/maven-core/lifecycles.html#clean_Lifecycle -->
>         <plugin>
>           <artifactId>maven-clean-plugin</artifactId>
>           <version>3.4.0</version>
>         </plugin>
>         <!-- default lifecycle, jar packaging: see https://maven.apache.org/ref/current/maven-core/default-bindings.html#Plugin_bindings_for_jar_packaging -->
>         <plugin>
>           <artifactId>maven-resources-plugin</artifactId>
>           <version>3.3.1</version>
>         </plugin>
>         <plugin>
>           <artifactId>maven-compiler-plugin</artifactId>
>           <version>3.13.0</version>
>         </plugin>
>         <plugin>
>           <artifactId>maven-surefire-plugin</artifactId>
>           <version>3.3.0</version>
>         </plugin>
>         <plugin>
>           <artifactId>maven-jar-plugin</artifactId>
>           <version>3.4.2</version>
>         </plugin>
>         <plugin>
>           <artifactId>maven-install-plugin</artifactId>
>           <version>3.1.2</version>
>         </plugin>
>         <plugin>
>           <artifactId>maven-deploy-plugin</artifactId>
>           <version>3.1.2</version>
>         </plugin>
>         <!-- site lifecycle, see https://maven.apache.org/ref/current/maven-core/lifecycles.html#site_Lifecycle -->
>         <plugin>
>           <artifactId>maven-site-plugin</artifactId>
>           <version>3.12.1</version>
>         </plugin>
>         <plugin>
>           <artifactId>maven-project-info-reports-plugin</artifactId>
>           <version>3.6.1</version>
>         </plugin>
>       </plugins>
>     </pluginManagement>
>   </build>
> </project>
> ```

ב-POM הזה כבר יש דברים שנלמד רק בהמשך, אז אל תיבהלו. ה-GAV הוא מה שנתנו בפקודה, ואין `<packaging>`, כלומר `jar`. ה-property `maven.compiler.release` אומר לקומפיילר לקמפל ל-Java 17 (זה ה-`javaCompilerVersion` מהפלט), [[01-maven/05-plugins#ex-1-4|ובדוגמה 1.4]] נעבור ל-21. הבלוק `dependencyManagement` מייבא את ה-BOM של JUnit, ולכן לשתי התלויות של JUnit אין `<version>`: את זה נבין [[01-maven/10-aggregation#8.7 סגירת מעגל: scope מסוג import ו-BOM|בסעיף 8.7]]. והבלוק `pluginManagement` נועל את הגרסאות של ה-plugins הסטנדרטיים, כדי שהבנייה לא תשתנה כשמשדרגים את Maven עצמו. זה אותו רעיון כמו ה-Dependency Management [[01-maven/10-aggregation#8.6 Dependency Management|שבסעיף 8.6]], רק ל-plugins.

> [!שימו לב] שימו לב: בלי `-DarchetypeVersion` מקבלים archetype ישן מאוד
> במצב הלא אינטראקטיבי, כשלא מציינים גרסה, Maven לקח את גרסה 1.0 של ה-archetype, ומודיע על זה בשורה `creating project from Old (1.x) Archetype: maven-archetype-quickstart:1.0`. ה-POM שיוצא ממנה תלוי ב-JUnit 3.8.1, ואין בו שום הגדרה של גרסת Java. במצב האינטראקטיבי Maven מציע לבחור גרסה, וברירת המחדל שם היא האחרונה, ולכן מי שעובר על השאלות אחת-אחת לא נתקל בזה. הפקודה [[#2.7 Archetype — תבנית לפרויקט חדש|שבסעיף 2.7]] והפתרון של תרגיל א' [[01-maven/05-plugins#5.5 תרגול: פרויקט Maven ראשון|בסעיף 5.5]] כתובים בלי הדגל, אז כדאי להוסיף להם `-DarchetypeVersion=1.5`.

> [!לסיכום] לסיכום
> מתקינים Maven על ידי פתיחת zip (או `brew install maven` ב-Mac) והוספת `bin` ל-PATH. העיקרון המרכזי הוא **CoC** — ברירות מחדל לכל דבר, שאפשר לדרוס כשצריך. כל פרויקט Maven הוא **מודול** עם מבנה תיקיות קבוע (`src/main/java`, `src/test/java`, `target`) ו-**`pom.xml` אחד** שמתאר אותו. כל מודול מזוהה בצורה ייחודית על ידי **GAV**, האריזה שלו נקבעת ב-`<packaging>` (ברירת מחדל `jar`), ואת השלד של פרויקט חדש מייצרים בעזרת **archetype**.
