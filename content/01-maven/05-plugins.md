---
title: "Plugins"
group: "Maven"
description: "Plugin ו־Goal, הרצה ישירה ודרך מחזור החיים, הגדרה ב־pom.xml ותרגול ראשון."
exercises:
  - n: "1.3"
    id: ex-1-3
  - n: "1.4"
    id: ex-1-4
---

## 5.1 Plugin ו-Goal

עד עכשיו דיברנו על שלבים — `compile`, `test`, `package`. אבל נשאלת שאלה: **מי בעצם עושה את העבודה?** מה הפעולות שמשויכות לכל שלב? השלב `compile` הוא רק שם. מישהו צריך באמת להריץ את `javac`.

התשובה היא **Maven Plugin** — חתיכת קוד (ב-Java) שמורצת על ידי התהליך של `mvn`. כל plugin מייצג פיסת פונקציונליות. ול-plugin יכולים להיות כמה דברים שהוא יודע לעשות — את היכולות השונות שלו קוראים **Goals**. **Goal** הוא יכולת של plugin שעושה משהו מסוים, ולכל plugin יש **goal אחד או יותר**.

אנלוגיה: plugin הוא כמו אולר שווייצרי, וה-goals הם הלהבים שלו. ה-plugin `compiler` הוא האולר, ויש לו להב בשם `compile` (שמקמפל את הקוד הרגיל) ולהב בשם `testCompile` (שמקמפל את הבדיקות). ה-plugin `dependency` הוא אולר עם המון להבים: `tree`, `copy-dependencies`, `analyze` ועוד.

ועוד נקודה מגניבה: **plugin של Maven הוא בעצמו מודול Maven**. יש לו `pom.xml`, יש לו GAV, הוא שמור במאגר — בדיוק כמו כל ספרייה אחרת. ואיך יוצרים plugin? עם... Maven עצמו (אבל זה כבר לא חלק מהקורס).

> [!מושגים] מושגים
> **Plugin** — חתיכת קוד ב-Java ש-Maven מריץ. זה מי שבאמת "עושה את העבודה".
>
> **Goal** — יכולת אחת ספציפית של plugin. מסומן בפורמט `plugin:goal`, למשל `compiler:compile`.
>
> **Phase** — שלב במחזור החיים. לבד הוא רק שם; העבודה נעשית על ידי ה-goals שמחוברים אליו.

## 5.2 הרצה עצמאית של Goal

יש שתי דרכים להריץ plugin. הדרך הראשונה היא **הרצה עצמאית** — פונים ישירות ל-goal של plugin:

```bash
mvn <plugin GAV>:goal

# e.g.
mvn clean:clean
```

שימו לב שכתבנו `clean:clean` ולא את כל ה-GAV של ה-plugin. עבור plugins סטנדרטיים **אפשר להשמיט את ה-group וה-version** (GV), כי הם מוגדרים במקום אחר — ב-Super POM. והערת הדובר מוסיפה משפט חשוב: plugin אפשר להריץ ישירות דרך הפקודה `mvn`, **ולמעשה, זה מה שתמיד קורה**. גם כשאתם מריצים שלב, בסוף מה שרץ זה goals של plugins.

> [!הרחבה משעממת] הרחבה משעממת: איך `clean` הופך ל-plugin אמיתי?
> השם `clean` ב-`clean:clean` הוא **קידומת** (prefix) של ה-plugin. השם המלא של ה-plugin הוא `maven-clean-plugin`, והמוסכמה היא ש-`maven-XXX-plugin` (או `XXX-maven-plugin`) מקבל את הקידומת `XXX`. Maven מחפש את הקידומת בקבוצות ברירת המחדל `org.apache.maven.plugins` ו-`org.codehaus.mojo`. אם רוצים, אפשר לכתוב את הצורה המלאה והמפורשת, עם GAV מלא:
> ```bash
> mvn org.apache.maven.plugins:maven-clean-plugin:3.4.0:clean
> ```
> ואם אתם רוצים לדעת אילו goals יש ל-plugin מסוים, יש plugin שעוזר עם plugins:
> ```bash
> mvn help:describe -Dplugin=compiler
> ```

## 5.3 הרצת Plugins דרך מחזור החיים

הדרך השנייה, והנפוצה יותר, היא **הרצה דרך מחזור החיים**: plugin **מחובר לשלב** (attached to phase). Maven מגיע עם **סט מוגדר מראש של plugins**, שביחד מרכיבים את הפונקציונליות הבסיסית של Maven — וזה שוב CoC. ועכשיו המשפט הכי חשוב בפרק:

**כשמריצים שלב, `mvn` מריץ את כל ה-goals של כל ה-plugins שמשויכים לאותו שלב!**

ובאיזה מצב מגיעים ה-plugins האלה כברירת מחדל? הנה הטבלה (עבור packaging מסוג `jar`):

| # | Phase (lifecycle) | Plugin:goal |
|---|---|---|
| 1 | `clean` (clean) | `clean:clean` |
| 2 | `compile` (default) | `compiler:compile` |
| 3 | `test-compile` (default) | `compiler:testCompile` |
| 4 | `test` (default) | `surefire:test` |
| 5 | `package` (default) | `jar:jar` (או `war:war` וכו') |
| 6 | `install` (default) | `install:install` |
| 7 | `deploy` (default) | `deploy:deploy` |

> [!שימו לב] שימו לב
> בשקף המקורי בשורה 5 כתוב ששם השלב הוא `jar`. אין שלב כזה — השלב נקרא **`package`**, ו-goal שמחובר אליו הוא `jar:jar` (או `war:war` אם האריזה היא war). הוספתי גם את `deploy`, שלא הופיע בטבלה.

כלומר, כשאתם מריצים `mvn clean`, אתם בעצם מריצים `mvn clean:clean`. וכשאתם מריצים `mvn package`, Maven עובר על כל השלבים עד `package`, ובכל שלב מריץ את ה-goals שמחוברים אליו — קודם `resources:resources`, אחר כך `compiler:compile`, אחר כך `resources:testResources`, אחר כך `compiler:testCompile`, אחר כך `surefire:test`, ובסוף `jar:jar`. שלבים שאין להם שום goal מחובר — פשוט עוברים הלאה בלי לעשות כלום.

```mermaid
flowchart LR
    subgraph Phases
        P1["compile"] --> P2["test-compile"] --> P3["test"] --> P4["package"] --> P5["install"]
    end
    P1 -.- G1["compiler:compile"]
    P2 -.- G2["compiler:testCompile"]
    P3 -.- G3["surefire:test"]
    P4 -.- G4["jar:jar"]
    P5 -.- G5["install:install"]
```

ומה קורה אם goal של plugin נכשל? **כל ההרצה נעצרת**, בדיוק כמו שאמרנו על השלבים.

אז מה למדנו? המסקנה של המרצה היא שבבסיסו, **Maven הוא פשוט מכונה להרצת plugins!** ה-Lifecycle הוא רק דרך מסודרת להחליט אילו plugins להריץ ובאיזה סדר. לרשימה המלאה של החיבורים בין שלבים ל-plugins בכל מחזורי החיים, יש [עמוד מצוין בתיעוד הרשמי](https://maven.apache.org/guides/introduction/introduction-to-the-lifecycle.html).

___

<h4 class="hd-exercise" id="ex-1-3">דוגמה 1.3 — הרצת Plugins ישירות</h4>

[[01-maven/04-lifecycle#ex-1-2|בדוגמה 1.2]] נתנו ל-Maven שלבים, והוא בחר לבד אילו goals להריץ. עכשיו נעשה את העבודה שלו ביד: נריץ שלושה goals, אחד-אחד, בלי שום שלב:

```bash
mvn clean:clean
mvn compiler:compile
mvn jar:jar
```

השורות החשובות מכל אחת מהפקודות:

```text
[INFO] --- clean:3.4.0:clean (default-cli) @ hello-world ---
[INFO] Deleting .../hello-world/target

[INFO] --- compiler:3.13.0:compile (default-cli) @ hello-world ---
[INFO] Compiling 1 source file with javac [debug release 17] to target/classes

[INFO] --- jar:3.4.2:jar (default-cli) @ hello-world ---
[INFO] Building jar: .../hello-world/target/hello-world-1.0-SNAPSHOT.jar
```

קיבלנו jar, בלי להריץ אף שלב. כל פקודה הריצה goal אחד בדיוק, ושום דבר מלבדו: לא `resources:resources`, לא `compiler:testCompile` ולא הבדיקות. זה ההבדל בין שתי הדרכים [[#5.2 הרצה עצמאית של Goal|מסעיף 5.2]] [[#5.3 הרצת Plugins דרך מחזור החיים|ומסעיף 5.3]]: שלב מריץ את כל מה שלפניו, ו-goal מריץ רק את עצמו. שימו לב גם ל-execution id בסוגריים. כשה-goal רץ מתוך שלב, הוא נקרא `default-compile` (כמו [[01-maven/04-lifecycle#ex-1-2|בדוגמה 1.2]]), וכשהוא רץ ישירות משורת הפקודה, `default-cli`.

ולכן goal שמריצים לבד גם לא מגן עלינו מסדר לא נכון. נמחק את `target` ונבקש jar מיד, בלי לקמפל קודם:

```bash
mvn clean:clean
mvn jar:jar
```

```text
[WARNING] JAR will be empty - no content was marked for inclusion!
[INFO] Building jar: .../hello-world/target/hello-world-1.0-SNAPSHOT.jar
[INFO] BUILD SUCCESS
```

`BUILD SUCCESS`, ו-jar ריק לגמרי. עם `mvn package` זה לא יכול לקרות, כי השלב `package` מגיע תמיד אחרי `compile`.

ואם רוצים לדעת אילו goals יש ל-plugin, יש לזה goal משלו, של ה-plugin `help`:

```bash
mvn help:describe -Dplugin=compiler
```

```text
Name: Apache Maven Compiler Plugin
Group Id: org.apache.maven.plugins
Artifact Id: maven-compiler-plugin
Version: 3.13.0
Goal Prefix: compiler

This plugin has 3 goals:

compiler:compile
compiler:help
compiler:testCompile
```

(קיצרתי: ליד כל goal מופיע גם תיאור קצר.) ה-Goal Prefix הוא בדיוק ה-`compiler` שכתבנו ב-`compiler:compile`.

> [!tip] טיפ: goals בודדים מתוך IntelliJ
> בחלון של Maven, הצומת **Plugins** מציג את כל ה-plugins של הפרויקט, ומתחת לכל אחד את ה-goals שלו. לחיצה כפולה על `compiler:compile` מריצה אותו לבד, בדיוק כמו `mvn compiler:compile`.

## 5.4 הגדרת Plugins בתוך pom.xml

עד עכשיו השתמשנו ב-plugins בהגדרות ברירת המחדל שלהם. אבל מה אם אנחנו רוצים לשנות התנהגות של plugin, או להוסיף plugin חדש? בשביל זה מגדירים plugins בתוך ה-`pom.xml`.

ה-plugins מופיעים כחלק מהאלמנט **`<build>`**. יכולים להיות כמה plugins בפרויקט Maven אחד, וכולם עטופים באלמנט **`<plugins>`**. לכל plugin יש **שלושה רכיבים עיקריים**: ה-**GAV** שלו, **Configuration** (הגדרות), ו-**Execution(s)** (הרצות). כל execution מציין **באיזה שלב** להריץ את ה-plugin, ו**אילו goals** של ה-plugin להריץ. ול-execution יכול להיות גם אלמנט `<configuration>` משלו.

הנה השלד:

```xml
<build>
    <plugins>
        <plugin>
            <!-- 1) GAV section -->
            <groupId>...</groupId>
            <artifactId>...</artifactId>
            <version>...</version>

            <!-- 2) Configuration: applies to all executions of this plugin -->
            <configuration>...</configuration>

            <!-- 3) Executions: when (phase) and what (goals) -->
            <executions>
                <execution>
                    <phase>...</phase>
                    <goals>
                        <goal>...</goal>
                    </goals>
                    <!-- optional: configuration for this execution only -->
                </execution>
            </executions>
        </plugin>
        <!-- more <plugin> elements... -->
    </plugins>
</build>
```

בואו נראה את זה על plugin שכולנו משתמשים בו, גם אם לא ידענו: **Compiler plugin** — זה שמקמפל את הקוד. יש לו **שני goals**: `compile`, שרץ בשלב `compile`, ו-`testCompile`, שרץ בשלב `test-compile`. ויש לו כמה properties חשובים: גרסת קוד המקור (`source`), גרסת קוד היעד (`target`), ו**אחרי JDK 9 — בלוק `release` אחד** שמחליף את שניהם.

התמונה הבאה היא מתוך IntelliJ, מה-**Effective POM** (ה-POM ה"סופי" ש-Maven באמת רואה — נלמד עליו [[01-maven/09-multi-module#8.2 ירושה (Inheritance)|בסעיף 8.2]]). רואים שם שני executions של ה-compiler plugin: `default-compile` שמחובר לשלב `compile` עם ה-goal `compile`, ו-`default-testCompile` שמחובר לשלב `test-compile` עם ה-goal `testCompile`. אלה בדיוק החיבורים מהטבלה למעלה. מישהו הגדיר אותם בשבילנו.

![[maven-compiler-plugin-effective-pom.png|520]]

ולמה בכלל לגעת בו? כי לפי הערות הדובר, ה-source וה-target של ה-compiler plugin מקבלים מסיבה כלשהי ברירת מחדל של גרסה ישנה מאוד. אם אתם עובדים עם גרסת Java מתקדמת (ואתם עובדים!), אתם צריכים לציין את זה ב-`pom.xml` על ידי "הגדרה מחדש" של ה-compiler plugin. הנה מה שעשה המרצה בקוד הדוגמאות:

```xml
<plugin>
    <groupId>org.apache.maven.plugins</groupId>
    <artifactId>maven-compiler-plugin</artifactId>
    <version>3.14.1</version>
    <configuration>
        <!-- compile for Java 21 (instead of the plugin's old default) -->
        <release>21</release>
    </configuration>
</plugin>
```

ויש גם קיצור דרך. בגלל שזה כל כך נפוץ לעדכן את ה-source וה-target, אפשר פשוט להשתמש בזוג properties (נלמד על properties [[01-maven/08-properties|בפרק 8]]) כדי לקבל את אותה תוצאה, בלי לגעת בכלל בבלוק ה-plugin:

```xml
<properties>
    <maven.compiler.source>21</maven.compiler.source>
    <maven.compiler.target>21</maven.compiler.target>
    <!-- or, since JDK 9, a single one: -->
    <maven.compiler.release>21</maven.compiler.release>
</properties>
```

> [!הרחבה משעממת] הרחבה משעממת: מה ברירת המחדל באמת, ומה ההבדל בין `release` ל-`source`/`target`?
> הערות הדובר (מ-2018) מדברות על ברירת מחדל של Java 1.5. ב-plugin של הקומפיילר בגרסאות החדשות ברירת המחדל עלתה ל-**8** — וזה בדיוק מה שכתב המרצה בהודעת ה-commit בריפו: "Set compiler plugin to work with JDK 21 (instead of default JDK 8)". כך או כך, זה ישן מדי לכל דבר מודרני. ההבדל בין השניים: `source` ו-`target` אומרים לקומפיילר "תקבל תחביר של גרסה X ותייצר bytecode של גרסה Y", אבל הוא עדיין מקמפל מול ספריית ה-JDK **שמותקנת אצלכם**, ולכן אפשר "בטעות" להשתמש במתודה שלא קיימת ב-Java הישנה. `release` (הדגל `--release` של `javac`) סוגר גם את הפרצה הזו — הוא מקמפל מול ה-API של הגרסה המבוקשת בדיוק. לכן מאז JDK 9 עדיף `release`.

רשימה של כל ה-plugins המובנים של Maven נמצאת ב[עמוד ה-plugins הרשמי](https://maven.apache.org/plugins/index.html).

עכשיו ה-plugin השני של הדמו: **Exec plugin**. ה-plugin הזה משמש להפעלת תוכניות דרך Maven, ונשתמש בו כדי להריץ את ה-main של ה-Hello World שכתבנו — כחלק מהבנייה עצמה! ככה הוא מוגדר בקוד הדוגמאות:

```xml
<plugin>
    <groupId>org.codehaus.mojo</groupId>
    <artifactId>exec-maven-plugin</artifactId>
    <version>3.6.2</version>
    <configuration>
        <!-- FQN of the class with main() -->
        <mainClass>mta.patmal.maven.App</mainClass>
    </configuration>
    <executions>
        <execution>
            <goals>
                <goal>java</goal>   <!-- exec:java = run a Java main inside Maven's JVM -->
            </goals>
            <phase>verify</phase>   <!-- after package, before install -->
        </execution>
    </executions>
</plugin>
```

שימו לב לשלושת הרכיבים שדיברנו עליהם: GAV (קבוצה `org.codehaus.mojo` — לא של Apache, אלא של פרויקט קהילתי שמתחזק plugins), Configuration (איזו מחלקה להריץ), ו-Execution (להריץ את ה-goal בשם `java` בשלב `verify`). המשמעות: מעכשיו, בכל פעם שמריצים `mvn install` (שעובר דרך `verify`), התוכנית שלנו תרוץ ותדפיס `Hello World!` באמצע הבנייה. בשקף התרגיל מופיעה גרסה 1.6.0 של ה-plugin; בקוד הדוגמאות המעודכן משתמשים ב-3.6.2.

___

<h4 class="hd-exercise" id="ex-1-4">דוגמה 1.4 — הגדרת Compiler ו-Exec ב-pom</h4>

נוסיף ל-`hello-world` שני plugins, בתוך `<build><plugins>`. הראשון הוא ה-compiler plugin, עם גרסה מפורשת ועם `<release>21</release>`. השני הוא ה-exec plugin, שיריץ את `App` בשלב `verify`, כלומר כחלק מכל `mvn install`:

```xml
<build>
    <plugins>
        <plugin>
            <groupId>org.apache.maven.plugins</groupId>
            <artifactId>maven-compiler-plugin</artifactId>
            <version>3.14.1</version>
            <configuration>
                <release>21</release>
            </configuration>
        </plugin>

        <plugin>
            <groupId>org.codehaus.mojo</groupId>
            <artifactId>exec-maven-plugin</artifactId>
            <version>3.6.2</version>
            <configuration>
                <mainClass>mta.patmal.maven.App</mainClass>
            </configuration>
            <executions>
                <execution>
                    <phase>verify</phase>
                    <goals>
                        <goal>java</goal>
                    </goals>
                </execution>
            </executions>
        </plugin>
    </plugins>

    <pluginManagement>
        <!-- unchanged: what the archetype generated -->
    </pluginManagement>
</build>
```

מריצים `mvn clean install`, ובפלט יש שלושה שינויים:

```text
[INFO] --- compiler:3.14.1:compile (default-compile) @ hello-world ---
[INFO] Compiling 1 source file with javac [debug release 21] to target/classes
...
[INFO] --- jar:3.4.2:jar (default-jar) @ hello-world ---
[INFO] Building jar: .../hello-world/target/hello-world-1.0-SNAPSHOT.jar
[INFO] --- exec:3.6.2:java (default) @ hello-world ---
Hello World!
[INFO] --- install:3.1.2:install (default-install) @ hello-world ---
[INFO] BUILD SUCCESS
```

הראשון: הקומפיילר עובד עכשיו עם `release 21` ולא 17. ה-archetype השאיר ב-POM את ה-property `maven.compiler.release` עם 17, אבל property כזה הוא רק ערך ברירת מחדל לפרמטר של ה-plugin, ו-`<configuration>` מפורש גובר עליו. השני: הגרסה של ה-compiler היא 3.14.1, כי גרסה שכתובה ב-`<plugins>` גוברת על זו שב-`pluginManagement`. והשלישי: `Hello World!` מודפס באמצע הבנייה, אחרי שה-jar נבנה (`package`) ולפני ההתקנה (`install`), בדיוק איפה ש-`verify` נמצא. ל-execution לא נתנו `<id>`, ולכן הוא נקרא `default`.

וה-`<mainClass>` כתוב ברמת ה-plugin ולא בתוך ה-execution, אז הוא תקף גם כשמריצים את ה-goal ישירות. פקודה כמו `mvn compile exec:java` (שלב ואחריו goal, באותה שורה) תקמפל ותריץ את `App`, בלי להגיע ל-`package` בכלל.

> [!tip] טיפ: שני מקומות לאותה גרסת Java זה מתכון לבלבול
> כרגע כתוב ב-POM גם 17 (ב-property) וגם 21 (ב-plugin), וקל לשנות את אחד ולשכוח את השני. [[01-maven/08-properties#ex-1-10|בדוגמה 1.10]] נשאיר רק את ה-property, עם 21, ונמחק את ה-`<configuration>`.

## 5.5 תרגול: פרויקט Maven ראשון

הגיע הזמן לעשות את זה לבד. במצגת יש שני תרגילים שמסכמים את כל מה שלמדנו עד עכשיו, ובעצם משחזרים את מה שעשינו [[01-maven/02-basics#ex-1-1|בדוגמה 1.1]] עד [[#ex-1-4|דוגמה 1.4]]. תנסו קודם לבד, ורק אחר כך תפתחו את הפתרון.

**תרגיל א' — יצירת פרויקט Maven פשוט:**

1. ודאו ש-Maven מותקן ומוגדר נכון (משתני סביבה וכו').
2. צרו פרויקט Maven בסיסי עם `mvn archetype:generate` (סננו ל-`maven-archetype-quickstart`).
3. חקרו את מבנה התיקיות של הפרויקט.
4. בתיקיית השורש (איפה שנמצא `pom.xml`), הקלידו `mvn clean install`.
5. היכנסו למאגר הבית (`.m2`) וחקרו את מבנה התיקיות שם.
6. הריצו את אפליקציית ה-Hello World עם `java -cp <jar name> <fqn App>`.

> [!פתרון]- פתרון לתרגיל א'
> ```bash
> mvn -v                                   # 1. Maven + Java versions are printed
> cd ~/IdeaProjects
> mvn archetype:generate \
>   -DgroupId=mta.patmal.maven -DartifactId=hello-world \
>   -DarchetypeArtifactId=maven-archetype-quickstart \
>   -DinteractiveMode=false                # 2.
> cd hello-world && find . -type f         # 3. pom.xml, src/main/java/..., src/test/java/...
> mvn clean install                        # 4. look for BUILD SUCCESS
> ls ~/.m2/repository/mta/patmal/maven/hello-world/1.0-SNAPSHOT/   # 5.
> java -cp target/hello-world-1.0-SNAPSHOT.jar mta.patmal.maven.App # 6. Hello World!
> ```
> ה-FQN (Fully Qualified Name) הוא שם המחלקה המלא כולל ה-package: `mta.patmal.maven.App`. בשלב 5 תמצאו בתיקייה את ה-jar, עותק של ה-pom (בשם `hello-world-1.0-SNAPSHOT.pom`) וקובץ metadata.

**תרגיל ב' — הגדרת plugins ב-pom.xml:** בתרגיל הזה תגדירו כמה plugins בפרויקט ה-Hello World. לשם כך תצטרכו להוסיף אלמנט `<build>` ובתוכו אלמנט `<plugins>`.

החלק הראשון הוא להגדיר את גרסת ה-JDK של ה-compiler plugin. הפרטים שצריך: group `org.apache.maven.plugins`, artifact `maven-compiler-plugin`, version `3.14.1`, ובתוך ה-configuration את המאפיין `release` עם הערך `21`.

> [!שימו לב] שימו לב
> בכותרת של השקף כתוב "Set the compiler plugin version to use JDK version 1.8", אבל בפרטים עצמם כתוב `release: 21`. זה שריד מגרסה קודמת של המצגת — הנכון הוא **21**, כמו בקוד הדוגמאות.

החלק השני הוא להשתמש ב-Exec plugin כדי שיריץ בשבילכם את הקוד — את ה-main הפשוט של ה-Hello World. הפרטים: group `org.codehaus.mojo`, artifact `exec-maven-plugin`, version `1.6.0` (או `3.6.2` העדכנית), goal `java`, phase `verify`, ובתוך ה-configuration את `mainClass` עם ה-FQN של המחלקה הראשית.

> [!פתרון]- פתרון לתרגיל ב'
> ```xml
> <build>
>     <plugins>
>         <plugin>
>             <groupId>org.apache.maven.plugins</groupId>
>             <artifactId>maven-compiler-plugin</artifactId>
>             <version>3.14.1</version>
>             <configuration>
>                 <release>21</release>
>             </configuration>
>         </plugin>
>         <plugin>
>             <groupId>org.codehaus.mojo</groupId>
>             <artifactId>exec-maven-plugin</artifactId>
>             <version>3.6.2</version>
>             <configuration>
>                 <mainClass>mta.patmal.maven.App</mainClass>
>             </configuration>
>             <executions>
>                 <execution>
>                     <phase>verify</phase>
>                     <goals><goal>java</goal></goals>
>                 </execution>
>             </executions>
>         </plugin>
>     </plugins>
> </build>
> ```
> מריצים `mvn clean install` ומחפשים בלוג את השורה שמתחילה ב-`--- exec:3.6.2:java` ומיד אחריה את `Hello World!`.

> [!לסיכום] לסיכום
> **Plugin** הוא קוד Java ש-Maven מריץ, ו-**goal** הוא יכולת ספציפית שלו (`plugin:goal`). אפשר להריץ goal **ישירות** (`mvn clean:clean`), או **דרך מחזור החיים** — כל שלב מריץ את כל ה-goals שמחוברים אליו (`compile` ← `compiler:compile`, `test` ← `surefire:test`, `package` ← `jar:jar` וכו'). בבסיסו, **Maven הוא מכונה להרצת plugins**. מגדירים plugins ב-`<build><plugins>`, ולכל plugin יש GAV, configuration ו-executions (שלב + goals). שני plugins שחשוב להכיר כבר עכשיו: **compiler** (תמיד לקבוע `release`!) ו-**exec** (להריץ `main` מתוך הבנייה).
