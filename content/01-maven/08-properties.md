---
title: "Properties"
group: "Maven"
description: "הגדרה ושימוש, properties מובנים ודריסה משורת הפקודה."
exercises:
  - n: "1.10"
    id: ex-1-10
---

## 7.1 הגדרה ושימוש

כשה-POM מתחיל לגדול, מגלים שחוזרים על אותם ערכים שוב ושוב. אותה גרסת JUnit בשני מקומות, אותה גרסת Java ב-plugin ובמקום אחר, אותו שם של מחלקה ראשית ב-exec plugin וב-jar plugin. מה קורה כשצריך לשנות? צריך לזכור לשנות בכל המקומות — ואם שוכחים אחד, מקבלים באגים מוזרים.

הפתרון: **ה-`pom.xml` יכול להחזיק הגדרות של Properties** (מאפיינים). אתם קובעים מפתח וערך:

```xml
<properties>
    <junit-version>3.8.1</junit-version>
    <source-jdk-version>1.8</source-jdk-version>
    <target-jdk-version>1.8</target-jdk-version>
</properties>
```

שם התגית הוא המפתח, והתוכן שלה הוא הערך. אפשר לבחור כל שם שרוצים.

ואיך משתמשים בערך? בתחביר:

```text
${<property key>}
```

ואפשר להשתמש ב-properties כמעט בכל מקום — בתלויות, בהגדרות של plugins, ועוד:

```xml
<dependency>
    <groupId>junit</groupId>
    <artifactId>junit</artifactId>
    <version>${junit-version}</version>
</dependency>

<plugin>
    <groupId>org.apache.maven.plugins</groupId>
    <artifactId>maven-compiler-plugin</artifactId>
    <version>3.7.0</version>
    <configuration>
        <source>${source-jdk-version}</source>
        <target>${target-jdk-version}</target>
    </configuration>
</plugin>
```

עכשיו, כדי לעבור לגרסת JUnit אחרת, משנים מקום **אחד**. זה כמו קבועים (`final static`) בקוד Java — רק ל-POM.

ועוד משהו מעניין: ראינו [[01-maven/05-plugins|בפרק 5]] את ה-properties `maven.compiler.source`, `maven.compiler.target` ו-`maven.compiler.release`. אלה properties "מיוחדים" — לא ה-POM שלכם משתמש בהם, אלא ה-compiler plugin קורא אותם ישירות כברירת מחדל לפרמטרים שלו. הרבה plugins עובדים ככה, וזה מה שמאפשר לשנות התנהגות של plugin בלי לגעת בבלוק שלו.

## 7.2 Properties מובנים

חוץ מה-properties שאתם מגדירים, יש **כמה properties מובנים** שמוכנים לשימוש:

| Property | מה הוא מחזיק |
|---|---|
| `${project.basedir}` | התיקייה הנוכחית — איפה שנמצא ה-`pom.xml` |
| `${project.build.directory}` | המיקום של תיקיית `target` |
| `${project.build.sourceDirectory}` | המיקום של תיקיית `src/main/java` |
| `${project.version}`, `${project.artifactId}` | ה-version וה-artifactId של המודול (כל אלמנט ב-POM נגיש דרך `project.`) |
| `${settings.*}` | הגדרות מקומיות של המשתמש (מתוך `settings.xml`) |
| `${env.*}` | גישה למשתני סביבה, למשל `${env.HOME}` |

ויש עוד הרבה — ה-IDE משלים אותם אוטומטית: ב-IntelliJ, תקלידו `${` בתוך ה-POM ותקבלו רשימה. (בשקף יש קישור למדריך הרשמי עם הרשימה המלאה של properties שאפשר להשתמש בהם.)

> [!tip] שני טריקים עם properties משורת הפקודה
> אפשר **לדרוס** property בזמן הרצה, בלי לגעת ב-POM, עם `-D`. למשל `mvn package -Djunit-version=4.13.2`. ואפשר **להדפיס** ערך של property, כדי לראות למה הוא מתורגם בפועל:
> ```bash
> mvn help:evaluate -Dexpression=project.build.directory -q -DforceStdout
> ```

___

<h4 class="hd-exercise" id="ex-1-10">דוגמה 1.10 — שימוש ב-Properties</h4>

נחזור ל-`hello-world`, כמו שהשארנו אותו [[01-maven/06-dependencies#ex-1-7|בדוגמה 1.7]], ונעשה לו סדר עם properties. יש בו ארבעה ערכים שמופיעים ביותר ממקום אחד, או שמסתתרים בתוך הגדרות של plugin:

```xml
<properties>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
    <!-- read directly by the compiler plugin: no <configuration> needed -->
    <maven.compiler.release>21</maven.compiler.release>

    <kafka.version>4.1.1</kafka.version>
    <main.class>mta.patmal.maven.App</main.class>
    <libs.dir>libs</libs.dir>
</properties>
```

הראשון, `maven.compiler.release`, כבר היה ב-POM עם 17. עכשיו הוא 21, ומוחקים את ה-`<configuration>` של ה-compiler plugin: ה-plugin קורא את ה-property לבד ([[01-maven/05-plugins#5.4 הגדרת Plugins בתוך pom.xml|סעיף 5.4]]), אז נשאר מקום אחד לגרסת Java. השני, `kafka.version`, הוא גרסה של תלות. השלישי, `main.class`, הוא שם המחלקה הראשית, שמופיע גם ב-exec plugin וגם ב-manifest של ה-jar plugin. והרביעי, `libs.dir`, הוא שם התיקייה של התלויות, שגם הוא מופיע בשני plugins שחייבים להסכים ביניהם: ה-dependency plugin מעתיק **לתוכה**, וה-manifest מצביע **עליה**. אם מישהו ישנה רק אחד מהם, `java -jar` יישבר. ככה זה נראה כשמשתמשים בהם:

```xml
<dependency>
    <groupId>org.apache.kafka</groupId>
    <artifactId>kafka-clients</artifactId>
    <version>${kafka.version}</version>
</dependency>
```

```xml
<!-- maven-dependency-plugin, copy-dependencies execution -->
<configuration>
    <!-- a property built from a built-in property -->
    <outputDirectory>${project.build.directory}/${libs.dir}</outputDirectory>
    <includeScope>runtime</includeScope>
</configuration>

<!-- maven-jar-plugin -->
<manifest>
    <mainClass>${main.class}</mainClass>
    <addClasspath>true</addClasspath>
    <classpathPrefix>${libs.dir}/</classpathPrefix>
</manifest>
```

(הוספתי בדרך גם את ה-`<includeScope>runtime</includeScope>` [[01-maven/06-dependencies#ex-1-7|מדוגמה 1.7]], כדי ש-JUnit לא יגיע ל-`libs`.)

> [!example]- ה-`pom.xml` המלא של `hello-world` אחרי השינוי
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
>   <properties>
>     <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
>     <!-- read directly by the compiler plugin: no <configuration> needed -->
>     <maven.compiler.release>21</maven.compiler.release>
>
>     <kafka.version>4.1.1</kafka.version>
>     <main.class>mta.patmal.maven.App</main.class>
>     <libs.dir>libs</libs.dir>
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
>     <dependency>
>       <groupId>org.junit.jupiter</groupId>
>       <artifactId>junit-jupiter-params</artifactId>
>       <scope>test</scope>
>     </dependency>
>     <dependency>
>       <groupId>org.apache.kafka</groupId>
>       <artifactId>kafka-clients</artifactId>
>       <version>${kafka.version}</version>
>     </dependency>
>   </dependencies>
>
>   <build>
>     <plugins>
>       <plugin>
>         <groupId>org.apache.maven.plugins</groupId>
>         <artifactId>maven-compiler-plugin</artifactId>
>         <version>3.14.1</version>
>       </plugin>
>
>       <plugin>
>         <groupId>org.codehaus.mojo</groupId>
>         <artifactId>exec-maven-plugin</artifactId>
>         <version>3.6.2</version>
>         <configuration>
>           <mainClass>${main.class}</mainClass>
>         </configuration>
>         <executions>
>           <execution>
>             <phase>verify</phase>
>             <goals>
>               <goal>java</goal>
>             </goals>
>           </execution>
>         </executions>
>       </plugin>
>
>       <plugin>
>         <groupId>org.apache.maven.plugins</groupId>
>         <artifactId>maven-dependency-plugin</artifactId>
>         <version>3.9.0</version>
>         <executions>
>           <execution>
>             <id>copy-dependencies</id>
>             <phase>prepare-package</phase>
>             <goals>
>               <goal>copy-dependencies</goal>
>             </goals>
>             <configuration>
>               <outputDirectory>${project.build.directory}/${libs.dir}</outputDirectory>
>               <includeScope>runtime</includeScope>
>             </configuration>
>           </execution>
>         </executions>
>       </plugin>
>
>       <plugin>
>         <groupId>org.apache.maven.plugins</groupId>
>         <artifactId>maven-jar-plugin</artifactId>
>         <version>3.5.0</version>
>         <configuration>
>           <archive>
>             <manifest>
>               <mainClass>${main.class}</mainClass>
>               <addClasspath>true</addClasspath>
>               <classpathPrefix>${libs.dir}/</classpathPrefix>
>             </manifest>
>           </archive>
>         </configuration>
>         <executions>
>           <execution>
>             <id>classified-jar</id>
>             <phase>package</phase>
>             <goals>
>               <goal>jar</goal>
>             </goals>
>             <configuration>
>               <classifier>test</classifier>
>             </configuration>
>           </execution>
>         </executions>
>       </plugin>
>     </plugins>
>   </build>
> </project>
> ```
>
> כדי לקצר, הורדתי את ה-`name`, את ה-`url` ואת בלוק ה-`pluginManagement` שה-archetype יצר. בלי `pluginManagement`, ה-plugins שלא כתבנו להם גרסה (clean, ‏resources, ‏surefire, ‏install) מקבלים את ברירות המחדל של גרסת Maven שמריצה את הבנייה.

הבנייה עובדת בדיוק כמו קודם, עם `release 21` ועם `Hello World!` בשלב `verify`, ובתיקייה `libs` יש עכשיו רק חמשת ה-jar-ים של Kafka. כדי לבדוק למה property מתורגם בפועל, יש את `help:evaluate` (הנתיב תלוי באיפה הפרויקט שלכם):

```bash
mvn help:evaluate -Dexpression=libs.dir -q -DforceStdout
mvn help:evaluate -Dexpression=project.build.directory -q -DforceStdout
mvn help:evaluate -Dexpression=main.class -q -DforceStdout
```

```text
libs
/Users/you/IdeaProjects/hello-world/target
mta.patmal.maven.App
```

ואפשר לדרוס property לבנייה אחת, משורת הפקודה, בלי לגעת ב-POM. למשל, לבדוק מה קורה עם גרסה קודמת של Kafka:

```bash
mvn dependency:tree -Dkafka.version=4.0.0 -Dincludes=org.apache.kafka
```

```text
mta.patmal.maven:hello-world:jar:1.0-SNAPSHOT
\- org.apache.kafka:kafka-clients:jar:4.0.0:compile
```

> [!tip] טיפ: properties לגרסאות, או dependency management?
> `kafka.version` עובד, אבל בפרויקט עם כמה מודולים זו לא הדרך המומלצת לנהל גרסאות. הדרך הנכונה היא Dependency Management ([[01-maven/10-aggregation#8.6 Dependency Management|סעיף 8.6]]), ושם property של גרסה עדיין שימושי, למשל כשכמה ספריות מאותה משפחה חייבות להיות באותה גרסה.

> [!לסיכום] לסיכום
> מגדירים properties ב-`<properties>` (מפתח = שם התגית, ערך = התוכן), ומשתמשים בהם עם `${key}` כמעט בכל מקום ב-POM. זה חוסך שכפול ומבטיח שינוי במקום אחד. יש גם properties מובנים: `${project.basedir}`, `${project.build.directory}`, `${project.build.sourceDirectory}`, `${settings.*}`, `${env.*}` ועוד. חלק מה-properties (כמו `maven.compiler.release`) נקראים ישירות על ידי plugins. אפשר לדרוס property משורת הפקודה עם `-Dkey=value`.
