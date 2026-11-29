---
title: "תלויות"
group: "Maven"
description: "הצהרה על תלות, Classifier, SNAPSHOT מול RELEASE, פתרון תלויות, תלויות טרנזיטיביות וה־Dependency Plugin."
exercises:
  - n: "1.5"
    id: ex-1-5
  - n: "1.6"
    id: ex-1-6
  - n: "1.7"
    id: ex-1-7
  - n: "1.8"
    id: ex-1-8
---

עד כאן היה "מודול 1" של המצגת — מבוא, יסודות ואיך Maven עובד מבפנים. מכאן מתחיל "מודול 2", שהמרצה קרא לו בחיוך **"Advance (but not really…)"** — מתקדם, אבל לא באמת. נתחיל מהלב של Maven: ניהול תלויות.

## 6.1 למה צריך תלויות

תוכנה טיפוסית **מורכבת מכמה תוצרים**. וכל תוצר כזה יכול להיות מתוחזק על ידי צוותים אחרים — בתוך החברה שלכם או מחוצה לה. קחו לדוגמה לקוח Git (תוכנה שמדברת עם Git). הוא משתמש ב-JUnit כדי לבדוק את עצמו, ב-log4j כדי לכתוב לוגים, בספרייה של SHA1 כדי לחשב גיבובים (hashes), ובספרייה שממפה קבצים לזיכרון:

```mermaid
flowchart LR
    G(["GIT client"]) -.-> J["Junit 3.8.1"]
    G -.-> L["log4j 1.5"]
    G -.-> S["SHA1 2.5"]
    G -.-> M["Memory-map 1.3"]
```

אף אחד לא כותב בעצמו ספריית לוגים או אלגוריתם SHA1 — משתמשים במה שאחרים כבר כתבו ובדקו. אבל אז נשאלת השאלה: **איך אני אומר ל-Maven שאני צריך להשתמש בתוצר מסוים במוצר שלי?**

התשובה: **Dependencies!** ב-`pom.xml` יש אלמנט `<dependencies>`, שמחזיק פריטי `<dependency>`. לכל תוצר יש GAV, ואנחנו משתמשים בו כדי להגיד ל-Maven להשתמש בתלות הזו:

```xml
<dependencies>
    <dependency>
        <groupId>org.junit.jupiter</groupId>
        <artifactId>junit-jupiter-api</artifactId>
        <version>5.11.0</version>
        <scope>test</scope>   <!-- more on scope later -->
    </dependency>
    <!-- ...more <dependency> elements -->
</dependencies>
```

זהו. לא מורידים שום קובץ, לא מעתיקים שום jar לשום תיקייה. כותבים את ה-GAV, ו-Maven דואג לכל השאר: מוריד את ה-jar מהמאגר, שם אותו ב-`.m2`, ומוסיף אותו ל-classpath בזמן הקומפילציה, הבדיקות וההרצה.

> [!tip] איך מוצאים את ה-GAV של ספרייה?
> מחפשים אותה ב-[mvnrepository.com](https://mvnrepository.com) או ב-[central.sonatype.com](https://central.sonatype.com), בוחרים גרסה ומעתיקים את בלוק ה-XML. ב-IntelliJ יש דרך עוד יותר נוחה: פותחים את `pom.xml`, לוחצים <kbd>⌘</kbd><kbd>N</kbd> (Generate) ← **Dependency**, מחפשים את הספרייה ולוחצים Add. אחרי כל שינוי ב-POM לוחצים <kbd>⇧</kbd><kbd>⌘</kbd><kbd>I</kbd> (Load Maven Changes) או על אייקון ה-"m" הקטן שקופץ בפינת העורך.

___

<h4 class="hd-exercise" id="ex-1-5">דוגמה 1.5 — הוספת תלות (Kafka)</h4>

נוסיף ל-`hello-world` תלות אמיתית וגדולה: `kafka-clients`, ספריית הלקוח של Kafka (מערכת הודעות מבוזרת). ב-`pom.xml`, בתוך `<dependencies>`:

```xml
<dependency>
    <groupId>org.apache.kafka</groupId>
    <artifactId>kafka-clients</artifactId>
    <version>4.1.1</version>
</dependency>
```

ונשתמש בה ב-`App`, כדי שיהיה ברור שהקוד שלנו באמת צריך אותה. `ProducerRecord` הוא הודעה שמחכה להישלח ל-Kafka. אנחנו רק ניצור אחת ונדפיס אותה, בלי שרת Kafka:

```java
package mta.patmal.maven;

import org.apache.kafka.clients.producer.ProducerRecord;

public class App {
    public static void main(String[] args) {
        System.out.println("Hello World!");

        // ProducerRecord comes from the kafka-clients jar, not from the JDK
        ProducerRecord<String, String> record = new ProducerRecord<>("greetings", "user-1", "Hello Kafka!");
        System.out.println("topic=" + record.topic() + ", key=" + record.key() + ", value=" + record.value());
    }
}
```

`mvn clean install`, והפלט של ה-exec plugin [[01-maven/05-plugins#ex-1-4|מדוגמה 1.4]]:

```text
[INFO] --- exec:3.6.2:java (default) @ hello-world ---
Hello World!
topic=greetings, key=user-1, value=Hello Kafka!
```

לא הורדנו שום קובץ. Maven קרא את ה-POM, הוריד את `kafka-clients` למאגר המקומי, ושם אותו ב-classpath גם של הקומפילציה וגם של ההרצה. אפשר לראות אותו ב-`.m2`, ליד ה-POM שלו:

```bash
ls ~/.m2/repository/org/apache/kafka/kafka-clients/4.1.1/
```

```text
_remote.repositories
kafka-clients-4.1.1.jar
kafka-clients-4.1.1.jar.sha1
kafka-clients-4.1.1.pom
kafka-clients-4.1.1.pom.sha1
```

ועכשיו ההפתעה. נבקש מ-Maven את עץ התלויות:

```bash
mvn dependency:tree
```

```text
mta.patmal.maven:hello-world:jar:1.0-SNAPSHOT
+- org.junit.jupiter:junit-jupiter-api:jar:5.11.0:test
|  +- org.opentest4j:opentest4j:jar:1.3.0:test
|  +- org.junit.platform:junit-platform-commons:jar:1.11.0:test
|  \- org.apiguardian:apiguardian-api:jar:1.1.2:test
+- org.junit.jupiter:junit-jupiter-params:jar:5.11.0:test
\- org.apache.kafka:kafka-clients:jar:4.1.1:compile
   +- com.github.luben:zstd-jni:jar:1.5.6-10:runtime
   +- org.lz4:lz4-java:jar:1.8.0:runtime
   +- org.xerial.snappy:snappy-java:jar:1.1.10.7:runtime
   \- org.slf4j:slf4j-api:jar:1.7.36:runtime
```

כתבנו תלות אחת וקיבלנו חמש. `kafka-clients` מביאה איתה שלוש ספריות דחיסה (zstd, ‏lz4 ו-snappy) ואת SLF4J, ה-API של לוגים. אלה התלויות הטרנזיטיביות [[#6.5 תלויות טרנזיטיביות|מסעיף 6.5]], ו-Maven יודע עליהן מקובץ ה-`.pom` שירד ליד ה-jar. בסוף כל שורה מופיע ה-scope. אצל ארבע הספריות של Kafka הוא `runtime`, כי ה-POM של Kafka מצהיר שהן נדרשות רק בזמן ריצה ([[01-maven/07-conflicts-and-scopes#6.9 Scopes — מתי תלות זמינה|סעיף 6.9]]). גם JUnit הביא שלוש ספריות משלו, ב-scope `test`.

ומה קורה אם מריצים את ה-jar בלי Maven?

```bash
java -cp target/hello-world-1.0-SNAPSHOT.jar mta.patmal.maven.App
```

```text
Hello World!
Exception in thread "main" java.lang.NoClassDefFoundError: org/apache/kafka/clients/producer/ProducerRecord
	at mta.patmal.maven.App.main(App.java:10)
Caused by: java.lang.ClassNotFoundException: org.apache.kafka.clients.producer.ProducerRecord
```

ה-jar שלנו מכיל רק את המחלקה שלנו. כש-Maven מריץ את `App`, הוא בונה classpath עם כל ה-jar-ים מ-`.m2`. כשאנחנו מריצים `java` לבד, אף אחד לא אומר ל-JVM איפה Kafka נמצאת. ושימו לב ש-`Hello World!` הספיק להיות מודפס לפני הקריסה: ה-JVM טוען מחלקה רק ברגע שצריך אותה לראשונה. איך מוסרים תוכנית כזו למחשב אחר? בשתי דרכים: תיקייה של jar-ים ליד ה-jar שלנו ([[#ex-1-7|דוגמה 1.7]]), או jar אחד שמכיל הכול ([[01-maven/10-aggregation#ex-1-14|דוגמה 1.14]]).

> [!tip] טיפ: הוספת תלות מתוך IntelliJ
> ב-`pom.xml` לוחצים <kbd>⌘</kbd><kbd>N</kbd> ← **Dependency**, מחפשים `kafka-clients` ובוחרים גרסה. אחרי כל שינוי ב-POM לוחצים <kbd>⇧</kbd><kbd>⌘</kbd><kbd>I</kbd> (Load Maven Changes), ואז הספרייה מופיעה תחת **External Libraries** בעץ הפרויקט.

## 6.2 Classifier

לפעמים ה-GAV לא מספיק. ל-GAV יש תוספת אופציונלית שנקראת **Classifier** — **מחרוזת שרירותית ואופציונלית** שמוסיפים לתוצר כדי לאפיין אותו לפי התוכן שלו. ה-classifier עוזר להבדיל בין תוצרים שיש להם בדיוק אותו GAV, ונותן רמז על התוכן שלהם.

למה זה משמש? למשל, למצב הגרסה (`alpha`, `beta`). לתוכן התוצר — `jar-with-dependencies`, `shade-jar`, `sources` (קוד המקור), `docs` (תיעוד). לתוצר שקשור למערכת הפעלה — `windows`, `unix`. או לגרסת Java — `JDK1.8`, `JDK1.9`. לדוגמה:

```text
com.my.company:my-app:1.0:windows
com.my.company:my-app:1.0:unix
```

אותו GAV בדיוק, אבל שני קבצים שונים — אחד בנוי ל-Windows ואחד ל-Unix. בתיקייה במאגר הם יישבו אחד ליד השני, וה-classifier יופיע **כסיומת בשם הקובץ**: `my-app-1.0-windows.jar` ו-`my-app-1.0-unix.jar`.

**איך יוצרים classifier?** צריך להגדיר את `maven-jar-plugin`. התוצאה תותקן במאגר עם ה-classifier כסיומת:

```xml
<plugin>
    <groupId>org.apache.maven.plugins</groupId>
    <artifactId>maven-jar-plugin</artifactId>
    <version>3.0.2</version>
    <configuration>
        <classifier>test</classifier>   <!-- produces <artifact>-<version>-test.jar -->
    </configuration>
</plugin>
```

לפי הערות הדובר, אפשר להוסיף classifier גם דרך plugins אחרים של אריזה, כמו `assembly` ו-`shade` (נראה את assembly [[01-maven/10-aggregation#ex-1-14|בדוגמה 1.14]]).

**ואיך משתמשים ב-classifier?** כשמצהירים על תלות, ה-classifier מופיע **אחרי ה-version**, וכך לוקחים את התוצר הרלוונטי מתוך כמה תוצרים עם אותו GAV:

```xml
<dependency>
    <groupId>log4j</groupId>
    <artifactId>log4j</artifactId>
    <version>1.2.17</version>
    <classifier>JDK-9</classifier>
</dependency>
```

___

<h4 class="hd-exercise" id="ex-1-6">דוגמה 1.6 — יצירת Classifier</h4>

נגרום ל-`hello-world` לייצר שני jar-ים עם אותו GAV, שנבדלים רק ב-classifier. לשם כך מגדירים את ה-`maven-jar-plugin` ומוסיפים לו execution שני בשלב `package`, עם `<classifier>` משלו:

```xml
<plugin>
    <groupId>org.apache.maven.plugins</groupId>
    <artifactId>maven-jar-plugin</artifactId>
    <version>3.5.0</version>
    <executions>
        <execution>
            <id>classified-jar</id>
            <phase>package</phase>
            <goals>
                <goal>jar</goal>
            </goals>
            <configuration>
                <!-- this execution only: <artifactId>-<version>-test.jar -->
                <classifier>test</classifier>
            </configuration>
        </execution>
    </executions>
</plugin>
```

אחרי `mvn clean install`:

```text
[INFO] --- jar:3.5.0:jar (default-jar) @ hello-world ---
[INFO] Building jar: .../hello-world/target/hello-world-1.0-SNAPSHOT.jar
[INFO] --- jar:3.5.0:jar (classified-jar) @ hello-world ---
[INFO] Building jar: .../hello-world/target/hello-world-1.0-SNAPSHOT-test.jar
...
[INFO] Installing .../target/hello-world-1.0-SNAPSHOT.jar to ~/.m2/repository/mta/patmal/maven/hello-world/1.0-SNAPSHOT/hello-world-1.0-SNAPSHOT.jar
[INFO] Installing .../target/hello-world-1.0-SNAPSHOT-test.jar to ~/.m2/repository/mta/patmal/maven/hello-world/1.0-SNAPSHOT/hello-world-1.0-SNAPSHOT-test.jar
```

ה-jar plugin רץ פעמיים באותו שלב. את `default-jar` לא כתבנו בכלל: הוא קיים תמיד כשה-packaging הוא `jar`, כמו שראינו [[01-maven/04-lifecycle#ex-1-2|בדוגמה 1.2]]. אנחנו רק הוספנו לידו execution נוסף. וה-`<configuration>` כתוב **בתוך** ה-execution שלנו, ולכן הוא חל רק עליו, וה-jar הרגיל נשאר בלי classifier. שני הקבצים הותקנו אחד ליד השני באותה תיקייה ב-`.m2`, וה-classifier הוא הסיומת שמבדילה ביניהם.

כאן התוכן של שני ה-jar-ים זהה, כי זו רק הדגמה של המנגנון. בעולם האמיתי classifier מסמן תוכן אחר: `sources` לקוד המקור, `javadoc` לתיעוד, או `jar-with-dependencies` ל-jar שמכיל גם את כל התלויות (נייצר כזה [[01-maven/10-aggregation#ex-1-14|בדוגמה 1.14]]). ומי שרוצה דווקא את הקובץ עם ה-classifier מוסיף אותו להצהרה על התלות:

```xml
<dependency>
    <groupId>mta.patmal.maven</groupId>
    <artifactId>hello-world</artifactId>
    <version>1.0-SNAPSHOT</version>
    <classifier>test</classifier>
</dependency>
```

> [!הרחבה משעממת] הרחבה משעממת: `test` מול `tests`
> השם `test` כאן הוא סתם תווית, ואפשר היה לבחור כל מחרוזת. אבל יש ל-jar plugin גם goal בשם `test-jar`, שאורז את **מחלקות הבדיקה** (מתוך `target/test-classes`) ל-jar עם ה-classifier `tests`. משתמשים בו כשמודול אחד רוצה לשתף כלי עזר לבדיקות עם מודולים אחרים.

## 6.3 סוגי גרסאות: SNAPSHOT מול RELEASE

Maven מייצר **שני סוגים** של תוצרים, והסוג נקבע לפי הגרסה.

**SNAPSHOT** — הקוד **עדיין בפיתוח**: מניחים שהוא משתנה כל הזמן. מניחים שהוא **לא** יציב. הוא מייצג את המצב הנוכחי, האחרון והעדכני ביותר של הבנייה של המודול, ולכן Maven ינסה **לעדכן אותו כל יום** (בברירת מחדל) מהמאגר המרוחק.

**RELEASE** — אמור להיות **יציב ומאומת**. הוא **עמיד בזמן** — לא ישתנה בעתיד. לעולם.

איך קובעים את הסוג? פשוט מאוד. לתוצר SNAPSHOT מוסיפים את הסיומת `-SNAPSHOT`, ולתוצר RELEASE פשוט **לא** מוסיפים אותה:

```xml
<!-- SNAPSHOT: work in progress -->
<groupId>puk.team</groupId>
<artifactId>test</artifactId>
<version>1.0-SNAPSHOT</version>
```

```xml
<!-- RELEASE: sealed forever -->
<groupId>puk.team</groupId>
<artifactId>test</artifactId>
<version>1.0</version>
```

הערות הדובר מסבירות יפה את ההיגיון. בתהליך עבודה טיפוסי אתם מפתחים את המוצר (= התוצר), ובנקודת זמן מסוימת אתם מגיעים למצב יציב או לאבן דרך. בזמן הפיתוח, אנשים אחרים אולי ירצו כבר להתחיל לעבוד עם התוצר שלכם. מה שאתם רוצים להגיד להם זה: "אתם יכולים, אבל תבינו שזה עוד לא סופי — יכולים להיות בו באגים, הוא לא יציב ובסופו של דבר הוא אמור להשתנות. זה המצב הנוכחי של המוצר בנקודת הזמן הזו". למקרים האלה משתמשים בסיומת `-SNAPSHOT`. זו **מילת מפתח** ב-Maven, והיא חייבת להתחיל ב-`-` ולהיות **באותיות גדולות**. Maven ידע להוריד אותה כל יום מהמאגרים המרוחקים כדי לקבל עדכונים.

כשאתם מסיימים לפתח, אתם פשוט מסירים את הסיומת `-SNAPSHOT` ומפיצים את התוצר עם גרסה סופית וקבועה. מעכשיו Maven (והמשתמשים שלכם) יודעים שזה תוצר **חתום**, שלא ישתנה בזמן, ושאפשר לסמוך עליו שיעבוד.

אנלוגיה: SNAPSHOT זה כמו מסמך Google Docs משותף — כל פעם שתפתחו אותו הוא עלול להיראות אחרת. RELEASE זה כמו ספר מודפס עם מספר מהדורה — "מהדורה 1.0" תהיה תמיד בדיוק אותו טקסט.

## 6.4 תהליך פתרון התלויות (Resolution)

אז מה קורה בפועל כשכתבתם תלות ב-POM? **Maven קורא את ה-POM, מנתח את התלויות שלו, ומוריד אותן.** וכאן יש עיקרון חשוב: **כל התלויות מוגשות אך ורק מהמאגר המקומי** (`.m2`). כלומר, גם כש-Maven מוריד משהו מהאינטרנט, הוא קודם שם אותו ב-`.m2`, ורק משם משתמש בו. ואם תלות מסוימת **לא נמצאת** מקומית וגם **לא ניתן להוריד אותה** מרחוק — **התהליך נעצר!**

התהליך משתנה לפי סוג התוצר — SNAPSHOT או RELEASE. עבור כל תלות שהיא **RELEASE**: מחפשים אותה במאגר המקומי. אם נמצאה — סיימנו. אם לא, מנסים לחפש אותה במאגרים המרוחקים. אם נמצאה שם — מורידים אותה למאגר המקומי. אם לא — נכשלים.

עבור כל תלות שהיא **SNAPSHOT**: מחפשים אותה במאגר המקומי. אם לא נמצאה, מחפשים במאגרים המרוחקים — אם נמצאה, מורידים אותה למקומי **ומצמידים לה חותמת זמן** (timestamp); אם לא — נכשלים. ואם היא **כן** נמצאה במקומי, בודקים **מתי הורדה לאחרונה**, ופועלים לפי **מדיניות ה-snapshot**.

```mermaid
flowchart TB
    START(["dependency in pom"]) --> T{"SNAPSHOT<br/>or RELEASE?"}
    T -- RELEASE --> R1{"in .m2?"}
    R1 -- yes --> DONE(["use it"])
    R1 -- no --> R2{"in remote?"}
    R2 -- yes --> R3["download to .m2"] --> DONE
    R2 -- no --> FAIL(["BUILD FAILURE"])
    T -- SNAPSHOT --> S1{"in .m2?"}
    S1 -- no --> S2{"in remote?"}
    S2 -- yes --> S3["download to .m2<br/>+ timestamp"] --> DONE
    S2 -- no --> FAIL
    S1 -- yes --> S4{"update policy<br/>says check again?"}
    S4 -- no --> DONE
    S4 -- yes --> S2
```

**מדיניות התלויות של snapshots** נקבעת בהגדרת המאגר — ב-`settings.xml` או ב-`pom.xml`. ברירת המחדל היא **daily** — פעם ביום (CoC). האפשרויות הן `always` (בכל בנייה), `interval:<minutes>` (כל X דקות), ו-`never` (אף פעם):

```xml
<repository>
    <id>company-snapshots</id>
    <url>https://repo.mycompany.com/snapshots</url>
    <snapshots>
        <enabled>true</enabled>
        <updatePolicy>interval:60</updatePolicy>  <!-- always | daily (default) | interval:N | never -->
    </snapshots>
</repository>
```

**תזכרו: תלויות SNAPSHOT יכולות להשתנות, ובברירת מחדל זה קורה על בסיס יומי!** זה אומר שקוד שעבד לכם אתמול יכול להישבר היום בלי שנגעתם בו, רק כי מישהו העלה SNAPSHOT חדש של ספרייה שאתם תלויים בה.

ההבדל העיקרי בין פתרון RELEASE לפתרון SNAPSHOT, לפי הערות הדובר: ברגע ש-RELEASE נמצא במקומי — **לעולם לא יחפשו אותו שוב בחוץ**, כי לא מצפים שהוא ישתנה. SNAPSHOT, לעומת זאת, ייבדק מחדש בחוץ (בברירת מחדל) כל יום — אלא אם אמרו ל-Maven במפורש לא לעשות את זה. CoC בפעולה. להסבר מפורט יותר, המרצה ממליץ על [התשובה השנייה בשאלה הזו ב-Stack Overflow](https://stackoverflow.com/questions/5901378/what-exactly-is-a-maven-snapshot-and-why-do-we-need-it).

## 6.5 תלויות טרנזיטיביות

עכשיו לחלק שהופך את Maven לבאמת חכם. נגיד שהמודול שלכם תלוי ב-JUnit, ב-Log4j וב-Sha1. אבל רגע — גם **להם** יש תלויות! ול**תלויות שלהם** יש תלויות משלהן:

```mermaid
flowchart LR
    MY["My-module"] --> J["Junit 1.5"]
    MY --> L["Log4j 3.2"]
    MY --> S["Sha1 2.3"]
    J --> ABC["abc 1.2"]
    J --> DEF["def 1.3"]
    DEF --> PQR["pqr 5.3"]
    L --> GHI["ghi 4.2"]
    S --> JKL["jkl 3.4"]
    S --> MNO["mno 65.3"]
```

את Junit, Log4j ו-Sha1 כתבתם בעצמכם ב-POM — הן **תלויות ישירות**. את abc, def, pqr, ghi, jkl ו-mno לא כתבתם, אבל אתם צריכים אותן, אחרת Junit ושות' לא יעבדו. אלה **תלויות טרנזיטיביות** (transitive — "עוברות הלאה").

וכאן נכנס הכוח של Maven: **בתהליך פתרון התלויות, כל התלויות הטרנזיטיביות נפתרות גם הן**, באותו תהליך בדיוק כמו תלות רגילה. Maven יודע את זה כי לכל תוצר במאגר יש גם `pom` משלו, שמפרט את התלויות **שלו**. וכל התלויות הטרנזיטיביות יהיו זמינות גם הן ב-classpath, ויוגשו **אך ורק מהמאגר המקומי** (`.m2`).

זה בדיוק מה שראינו [[#ex-1-5|בדוגמה 1.5]]: הוספנו תלות אחת (`kafka-clients`), ו-Maven הוריד כמה ספריות, כי Kafka בעצמה תלויה בספריות דחיסה ולוגים.

## 6.6 ה-Dependency Plugin

כשיש הרבה תלויות, ישירות וטרנזיטיביות, צריך כלים כדי להבין מה בעצם קורה. תכירו את **maven-dependency-plugin**. יש לו המון goals שעוזרים לנהל ולהבין את מבנה התלויות של הפרויקט. **`tree`** — מציג מבנה ASCII של כל התלויות, ישירות וטרנזיטיביות. **`build-classpath`** — מציג את ה-classpath של הפרויקט (כלומר, את הנתיבים ל-jar-ים ב-`.m2`). **`analyze`** — נותן דוח על השימוש בתלויות: למשל, תלויות שהצהרתם עליהן ואתם לא משתמשים בהן, או תלויות שאתם משתמשים בהן בלי שהצהרתם עליהן (כי הן הגיעו טרנזיטיבית — מתכון לצרות). **`copy-dependencies`** — מעתיק את כל התלויות לתיקייה אחרת. ועוד הרבה.

```bash
mvn dependency:tree             # who brought what
mvn dependency:build-classpath  # the full classpath, served from ~/.m2
mvn dependency:analyze          # used-but-undeclared / declared-but-unused
```

ככה בערך נראה הפלט של `tree` עבור המודול הדמיוני מהסעיף הקודם (הפלט האמיתי מכיל גם את ה-scope של כל תלות):

```text
my.group:my-module:jar:1.0
+- junit:junit:jar:1.5:compile
|  +- x:abc:jar:1.2:compile
|  \- x:def:jar:1.3:compile
|     \- x:pqr:jar:5.3:compile
+- log4j:log4j:jar:3.2:compile
|  \- x:ghi:jar:4.2:compile
\- x:sha1:jar:2.3:compile
   +- x:jkl:jar:3.4:compile
   \- x:mno:jar:65.3:compile
```

לפי הערות הדובר, הדמו של החלק הזה מתחלק לשניים. בחלק הראשון רואים את ה-classpath ואת עץ התלויות, ומעתיקים את כל התלויות (כולל הטרנזיטיביות) לתיקייה, יחד עם יצירת **manifest** — וכך יוצרים מוצר שאפשר להריץ (executable delivery). רואים גם את ה-plugin של IntelliJ בשם **Maven Helper**, שמוסיף לשונית של עץ תלויות בתחתית ה-`pom.xml`. בחלק השני — JAXB, שזה כבר דבר מגניב במיוחד (המרצה שם עליו שלושה סימני קריאה).

לדרכים נוספות ליצור jar בר-הרצה עם Maven, המרצה ממליץ על [המדריך של Baeldung](https://www.baeldung.com/executable-jar-with-maven).

___

<h4 class="hd-exercise" id="ex-1-7">דוגמה 1.7 — Dependency Plugin ו-JAR בר-הרצה</h4>

לדוגמה הזו שני חלקים. בראשון נכיר שלושה goals של ה-`maven-dependency-plugin` שעוזרים להבין את התלויות. בשני נפתור את הבעיה [[#ex-1-5|מדוגמה 1.5]]: נבנה מ-`hello-world` מוצר שאפשר להעביר למחשב אחר ולהריץ עם `java -jar`.

**חלק א': להבין את התלויות.** את `dependency:tree` כבר הכרנו. `dependency:build-classpath` מדפיס את ה-classpath ש-Maven בונה, שורה אחת ארוכה עם `:` בין הנתיבים (פיצלתי אותה כאן לשורות):

```bash
mvn dependency:build-classpath
```

```text
[INFO] Dependencies classpath:
~/.m2/repository/org/junit/jupiter/junit-jupiter-api/5.11.0/junit-jupiter-api-5.11.0.jar
~/.m2/repository/org/opentest4j/opentest4j/1.3.0/opentest4j-1.3.0.jar
~/.m2/repository/org/junit/platform/junit-platform-commons/1.11.0/junit-platform-commons-1.11.0.jar
~/.m2/repository/org/apiguardian/apiguardian-api/1.1.2/apiguardian-api-1.1.2.jar
~/.m2/repository/org/junit/jupiter/junit-jupiter-params/5.11.0/junit-jupiter-params-5.11.0.jar
~/.m2/repository/org/apache/kafka/kafka-clients/4.1.1/kafka-clients-4.1.1.jar
~/.m2/repository/com/github/luben/zstd-jni/1.5.6-10/zstd-jni-1.5.6-10.jar
~/.m2/repository/org/lz4/lz4-java/1.8.0/lz4-java-1.8.0.jar
~/.m2/repository/org/xerial/snappy/snappy-java/1.1.10.7/snappy-java-1.1.10.7.jar
~/.m2/repository/org/slf4j/slf4j-api/1.7.36/slf4j-api-1.7.36.jar
```

הכול מגיע מ-`.m2`, כמו שאמרנו [[#6.4 תהליך פתרון התלויות (Resolution)|בסעיף 6.4]]. ו-`dependency:analyze` בודק את ה-bytecode ומשווה אותו למה שהצהרנו:

```bash
mvn dependency:analyze
```

```text
[WARNING] Unused declared dependencies found:
[WARNING]    org.junit.jupiter:junit-jupiter-params:jar:5.11.0:test
```

צודק. ה-archetype הוסיף את `junit-jupiter-params` ("Optionally: parameterized tests support"), אבל הבדיקה שלנו לא משתמשת בו.

**חלק ב': jar שרץ לבד.** כדי ש-`java -jar` יעבוד, צריך שני דברים: שה-jar יגיד איזו מחלקה היא הראשית, ושה-jar-ים של התלויות יהיו לידו, עם רשימה שלהם בתוך ה-jar. את התלויות יעתיק ה-goal `copy-dependencies`, לתיקייה `target/libs`. מחברים אותו ל-`prepare-package`, השלב הפנימי שמגיע ממש לפני `package`, כך שבסוף האריזה גם ה-jar וגם התיקייה מוכנים:

```xml
<plugin>
    <groupId>org.apache.maven.plugins</groupId>
    <artifactId>maven-dependency-plugin</artifactId>
    <version>3.9.0</version>
    <executions>
        <execution>
            <id>copy-dependencies</id>
            <phase>prepare-package</phase>
            <goals>
                <goal>copy-dependencies</goal>
            </goals>
            <configuration>
                <outputDirectory>${project.build.directory}/libs</outputDirectory>
            </configuration>
        </execution>
    </executions>
</plugin>
```

ואת ה-manifest יכתוב ה-jar plugin [[#ex-1-6|מדוגמה 1.6]]. מוסיפים לו `<configuration>` ברמת ה-plugin, ולכן הוא חל על שני ה-executions:

```xml
<configuration>
    <archive>
        <manifest>
            <mainClass>mta.patmal.maven.App</mainClass>  <!-- Main-Class: ... -->
            <addClasspath>true</addClasspath>             <!-- Class-Path: ... -->
            <classpathPrefix>libs/</classpathPrefix>      <!-- every Class-Path entry starts with libs/ -->
        </manifest>
    </archive>
</configuration>
```

אחרי `mvn clean install`, ה-goal החדש רץ לפני ה-jar-ים:

```text
[INFO] --- dependency:3.9.0:copy-dependencies (copy-dependencies) @ hello-world ---
[INFO] --- jar:3.5.0:jar (default-jar) @ hello-world ---
[INFO] --- jar:3.5.0:jar (classified-jar) @ hello-world ---
```

וזה ה-manifest שבתוך ה-jar:

```bash
unzip -p target/hello-world-1.0-SNAPSHOT.jar META-INF/MANIFEST.MF
```

```text
Manifest-Version: 1.0
Created-By: Maven JAR Plugin 3.5.0
Java-Version: 21
Build-Jdk-Spec: 25
Class-Path: libs/kafka-clients-4.1.1.jar libs/zstd-jni-1.5.6-10.jar libs
 /lz4-java-1.8.0.jar libs/snappy-java-1.1.10.7.jar libs/slf4j-api-1.7.36
 .jar
Main-Class: mta.patmal.maven.App
```

(השורה `Build-Jdk-Spec` היא גרסת ה-JDK שהריצה את Maven, ואצלכם היא יכולה להיות אחרת. והשבירה של `Class-Path` לכמה שורות היא חלק מהפורמט של manifest.) עכשיו `java -jar` עובד בלי שום classpath:

```bash
java -jar target/hello-world-1.0-SNAPSHOT.jar
```

```text
Hello World!
topic=greetings, key=user-1, value=Hello Kafka!
```

הנתיבים ב-`Class-Path` יחסיים למיקום של ה-jar, ולכן אפשר להעביר את ה-jar ואת `libs` לכל מקום, כל עוד הם יחד:

```bash
mkdir -p ~/delivery
cp -r target/hello-world-1.0-SNAPSHOT.jar target/libs ~/delivery/
cd ~/delivery && java -jar hello-world-1.0-SNAPSHOT.jar
```

> [!שימו לב] שימו לב: `libs` מחזיקה גם את JUnit
> ```bash
> ls target/libs
> ```
> ```text
> apiguardian-api-1.1.2.jar          lz4-java-1.8.0.jar
> junit-jupiter-api-5.11.0.jar       opentest4j-1.3.0.jar
> junit-jupiter-params-5.11.0.jar    slf4j-api-1.7.36.jar
> junit-platform-commons-1.11.0.jar  snappy-java-1.1.10.7.jar
> kafka-clients-4.1.1.jar            zstd-jni-1.5.6-10.jar
> ```
> בברירת מחדל `copy-dependencies` מעתיק תלויות מכל ה-scopes, גם `test`. ה-manifest כן חכם יותר, ו-`Class-Path` כולל רק את מה שצריך בזמן ריצה, אבל אין סיבה לשלוח ללקוח ספריות של בדיקות. מוסיפים ל-`<configuration>` של ה-execution את `<includeScope>runtime</includeScope>`, ונשארים רק חמשת ה-jar-ים של Kafka. נעשה את זה [[01-maven/08-properties#ex-1-10|בדוגמה 1.10]].

___

<h4 class="hd-exercise" id="ex-1-8">דוגמה 1.8 — יצירת קוד מ-XSD עם JAXB</h4>

הפעם plugin ש**כותב קוד Java** בזמן הבנייה. נכתוב סכמת XSD שמתארת מסמך XML של מדינות, וה-`jaxb2-maven-plugin` ייצר ממנה מחלקות Java, עוד לפני שהקומפיילר מתחיל לעבוד. בשביל זה ניצור פרויקט קטן ונפרד, `world-reader`:

```text
world-reader/
├── pom.xml
└── src/main/
    ├── java/mta/patmal/maven/App.java
    └── resources/
        ├── world.xsd      <- the schema: what a <countries> document looks like
        └── world.xml      <- the data
```

הסכמה אומרת ש-`<countries>` מחזיק מדינה אחת או יותר, ולכל מדינה יש שם, אוכלוסייה, יבשת וכמה ערים שרוצים:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<xs:schema xmlns:xs="http://www.w3.org/2001/XMLSchema">

    <!-- <countries> holds one or more <country> -->
    <xs:element name="countries">
        <xs:complexType>
            <xs:sequence>
                <xs:element name="country" type="Country" maxOccurs="unbounded"/>
            </xs:sequence>
        </xs:complexType>
    </xs:element>

    <!-- a country: name, population and any number of cities -->
    <xs:complexType name="Country">
        <xs:sequence>
            <xs:element name="name" type="xs:string"/>
            <xs:element name="population" type="xs:long"/>
            <xs:element name="city" type="xs:string" minOccurs="0" maxOccurs="unbounded"/>
        </xs:sequence>
        <xs:attribute name="continent" type="xs:string" use="required"/>
    </xs:complexType>

</xs:schema>
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<countries>
    <country continent="Asia">
        <name>Israel</name>
        <population>10000000</population>
        <city>Jerusalem</city>
        <city>Tel Aviv-Yafo</city>
    </country>
    <country continent="Europe">
        <name>France</name>
        <population>68000000</population>
        <city>Paris</city>
    </country>
</countries>
```

ב-POM, ה-goal `xjc` של ה-plugin מחובר לשלב `generate-sources`. זה אחד השלבים הפנימיים של ה-Default Lifecycle (התכלכלים הבהירים בתמונה [[01-maven/04-lifecycle#4.3 ה-Default Lifecycle|שבסעיף 4.3]]), שמגיע לפני `compile` בדיוק בשביל מקרים כאלה:

```xml
<plugin>
    <groupId>org.codehaus.mojo</groupId>
    <artifactId>jaxb2-maven-plugin</artifactId>
    <version>3.1.0</version>
    <executions>
        <execution>
            <id>xjc</id>
            <phase>generate-sources</phase>
            <goals>
                <goal>xjc</goal>
            </goals>
        </execution>
    </executions>
    <configuration>
        <sources>
            <source>src/main/resources/world.xsd</source>
        </sources>
        <!-- the package of the generated classes -->
        <packageName>mta.patmal.maven.generated</packageName>
    </configuration>
</plugin>
```

> [!example]- ה-`pom.xml` המלא של `world-reader`
> ```xml
> <?xml version="1.0" encoding="UTF-8"?>
> <project xmlns="http://maven.apache.org/POM/4.0.0"
>          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
>          xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
>     <modelVersion>4.0.0</modelVersion>
>
>     <groupId>mta.patmal.maven</groupId>
>     <artifactId>world-reader</artifactId>
>     <version>1.0-SNAPSHOT</version>
>
>     <properties>
>         <maven.compiler.release>21</maven.compiler.release>
>         <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
>     </properties>
>
>     <dependencies>
>         <!-- The JAXB API: the code compiles against these interfaces -->
>         <dependency>
>             <groupId>jakarta.xml.bind</groupId>
>             <artifactId>jakarta.xml.bind-api</artifactId>
>             <version>4.0.4</version>
>         </dependency>
>         <!-- The implementation: needed only when the program runs -->
>         <dependency>
>             <groupId>org.glassfish.jaxb</groupId>
>             <artifactId>jaxb-runtime</artifactId>
>             <version>4.0.6</version>
>             <scope>runtime</scope>
>         </dependency>
>     </dependencies>
>
>     <build>
>         <plugins>
>             <plugin>
>                 <groupId>org.codehaus.mojo</groupId>
>                 <artifactId>jaxb2-maven-plugin</artifactId>
>                 <version>3.1.0</version>
>                 <executions>
>                     <execution>
>                         <id>xjc</id>
>                         <phase>generate-sources</phase>
>                         <goals>
>                             <goal>xjc</goal>
>                         </goals>
>                     </execution>
>                 </executions>
>                 <configuration>
>                     <sources>
>                         <source>src/main/resources/world.xsd</source>
>                     </sources>
>                     <packageName>mta.patmal.maven.generated</packageName>
>                 </configuration>
>             </plugin>
>             <plugin>
>                 <groupId>org.codehaus.mojo</groupId>
>                 <artifactId>exec-maven-plugin</artifactId>
>                 <version>3.6.2</version>
>                 <configuration>
>                     <mainClass>mta.patmal.maven.App</mainClass>
>                 </configuration>
>             </plugin>
>         </plugins>
>     </build>
> </project>
> ```

ב-`App` משתמשים במחלקות `Countries` ו-`Country`, שעדיין לא קיימות בשום מקום. הן ייווצרו בבנייה:

```java
package mta.patmal.maven;

import jakarta.xml.bind.JAXBContext;
import jakarta.xml.bind.JAXBException;
import mta.patmal.maven.generated.Countries;
import mta.patmal.maven.generated.Country;

import java.io.InputStream;

public class App {
    public static void main(String[] args) throws JAXBException {
        // world.xml sits in src/main/resources, so it is on the classpath
        InputStream xml = App.class.getResourceAsStream("/world.xml");

        // Countries and Country were generated from world.xsd before compilation
        JAXBContext context = JAXBContext.newInstance(Countries.class);
        Countries countries = (Countries) context.createUnmarshaller().unmarshal(xml);

        for (Country country : countries.getCountry()) {
            System.out.println(country.getName() + " (" + country.getContinent() + "): " + country.getCity());
        }
    }
}
```

מריצים שלב ואחריו goal, באותה פקודה: עד `compile`, ואז `exec:java`:

```bash
mvn clean compile exec:java
```

```text
[INFO] --- jaxb2:3.1.0:xjc (xjc) @ world-reader ---
[INFO] --- resources:3.4.0:resources (default-resources) @ world-reader ---
[INFO] --- compiler:3.15.0:compile (default-compile) @ world-reader ---
[INFO] Compiling 4 source files with javac [debug release 21] to target/classes
[INFO] --- exec:3.6.2:java (default-cli) @ world-reader ---
Israel (Asia): [Jerusalem, Tel Aviv-Yafo]
France (Europe): [Paris]
[INFO] BUILD SUCCESS
```

`xjc` רץ ראשון, וכתב שלוש מחלקות לתוך `target`:

```text
target/generated-sources/jaxb/mta/patmal/maven/generated/
├── Countries.java
├── Country.java
└── ObjectFactory.java
```

ולכן הקומפיילר מדווח על **4** קבצי מקור, למרות שכתבנו רק אחד: ה-plugin הוסיף את התיקייה של הקוד שנוצר לרשימת תיקיות המקור. הקוד הזה לא נכנס ל-git (הוא ב-`target`), ונוצר מחדש בכל בנייה, כך שהסכמה היא המקור היחיד לאמת. (הגרסאות של `resources` ו-`compiler` בפלט הן ברירות המחדל של Maven 3.9.16, כי ב-POM הזה לא נעלנו אותן.)

> [!example]- מה `xjc` כתב ב-`Country.java` (בלי ההערות וה-imports)
> ```java
> package mta.patmal.maven.generated;
>
> @XmlAccessorType(XmlAccessType.FIELD)
> @XmlType(name = "Country", propOrder = {
>     "name",
>     "population",
>     "city"
> })
> public class Country {
>
>     @XmlElement(required = true)
>     protected String name;
>     protected long population;
>     protected List<String> city;
>     @XmlAttribute(name = "continent", required = true)
>     protected String continent;
>
>     public String getName() {
>         return name;
>     }
>
>     public void setName(String value) {
>         this.name = value;
>     }
>
>     public long getPopulation() {
>         return population;
>     }
>
>     public void setPopulation(long value) {
>         this.population = value;
>     }
>
>     public List<String> getCity() {
>         if (city == null) {
>             city = new ArrayList<String>();
>         }
>         return this.city;
>     }
>
>     public String getContinent() {
>         return continent;
>     }
>
>     public void setContinent(String value) {
>         this.continent = value;
>     }
> }
> ```
>
> כל אלמנט בסכמה הפך לשדה, ה-attribute הפך לשדה עם `@XmlAttribute`, ו-`city`, שיכול להופיע כמה פעמים, הפך ל-`List<String>`. האנוטציות האלה הן מה ש-JAXB קורא בזמן ריצה כדי לדעת איך למפות XML לאובייקט.

שימו לב גם לשתי התלויות. הקוד שלנו מדבר רק עם ה-API של JAXB (`jakarta.xml.bind-api`), אז רק הוא צריך להיות זמין בקומפילציה. המימוש (`jaxb-runtime`) נדרש רק כשהתוכנית רצה, ולכן הוא ב-scope `runtime`. זו בדיוק ההפרדה בין API למימוש שנפגוש [[01-maven/07-conflicts-and-scopes#6.9 Scopes — מתי תלות זמינה|בסעיף 6.9]]. ומה קורה אם שוכחים את המימוש? הקומפילציה עוברת, וההרצה נכשלת:

```text
jakarta.xml.bind.JAXBException: Implementation of Jakarta XML Binding-API has not been found on module path or classpath.
Caused by: java.lang.ClassNotFoundException: org.glassfish.jaxb.runtime.v2.ContextFactory
```
