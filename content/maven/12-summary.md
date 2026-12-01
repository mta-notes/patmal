---
title: "סיכום ודף עזר"
group: "Maven"
topic: 1
description: "התמונה הגדולה, פקודות שכדאי להכיר, מילון מונחים וקישורים להרחבה."
---

## 10.1 התמונה הגדולה

בואו נחבר את כל מה שלמדנו לתמונה אחת. בלב הכול יושב ה-`pom.xml`, שמתאר מודול אחד. הוא יורש (דרך `<parent>`) מ-POM הורה, וכולם בסוף יורשים מה-Super POM, שבו יושבות ברירות המחדל (CoC). כשמריצים `mvn <phase>`, Maven עובר על השלבים של ה-lifecycle, ובכל שלב מריץ את ה-goals של ה-plugins שמחוברים אליו. בדרך הוא פותר תלויות (ישירות וטרנזיטיביות) — קודם מ-`.m2`, ואם אין, מהמאגר הארגוני או המרכזי. ובסוף, `install` שם את התוצר ב-`.m2`, ו-`deploy` מעלה אותו למאגר מרוחק, כדי שאחרים יוכלו להשתמש בו בתור תלות — וחוזר חלילה.

```mermaid
flowchart TB
    SUPER["Super POM<br/>(CoC defaults)"] --> PARENT["Parent POM<br/>packaging=pom<br/>properties, dependencyManagement,<br/>pluginManagement, modules"]
    PARENT --> POM["Module pom.xml<br/>GAV, packaging,<br/>dependencies, build/plugins"]
    POM --> MVN(["mvn clean install"])
    MVN --> LC["Lifecycle phases<br/>validate ... compile ... test ... package ... install"]
    LC --> PL["Plugin goals<br/>compiler:compile, surefire:test, jar:jar, install:install"]
    MVN --> RES["Dependency resolution<br/>direct + transitive,<br/>nearest wins"]
    RES <--> M2[("~/.m2/repository")]
    M2 <--> REMOTE[("Org repo / Maven Central")]
    PL --> ART["Artifact<br/>target/artifact-version.jar"]
    ART -->|"install"| M2
    ART -->|"deploy"| REMOTE
```

## 10.2 פקודות שכדאי להכיר

| פקודה | מה היא עושה |
|---|---|
| `mvn -v` | גרסת Maven, ה-Maven home וה-Java שבשימוש |
| `mvn archetype:generate` | יצירת פרויקט חדש מתבנית |
| `mvn compile` / `mvn test` / `mvn package` | הרצת מחזור החיים עד השלב הזה |
| `mvn clean install` | בנייה נקייה מלאה + התקנה ב-`.m2` ("הפקודה הבטוחה") |
| `mvn clean:clean` | הרצת goal בודד של plugin, בלי lifecycle |
| `mvn help:describe -Dplugin=<prefix>` | אילו goals יש ל-plugin |
| `mvn help:effective-pom` | ה-POM הסופי אחרי ירושה |
| `mvn help:evaluate -Dexpression=<prop>` | למה מתורגם property |
| `mvn dependency:tree` | עץ התלויות (ישירות + טרנזיטיביות) |
| `mvn dependency:build-classpath` | ה-classpath המלא |
| `mvn dependency:analyze` | תלויות מיותרות / חסרות |
| `mvn release:prepare -B` | הכנת release אוטומטית |
| `mvn install -DskipTests` | בנייה בלי להריץ בדיקות |
| `mvn install -o` / `-U` | offline / לכפות עדכון SNAPSHOTs |

## 10.3 מילון מונחים

| מונח | הסבר קצר |
|---|---|
| **Artifact** | תוצר של מודול (jar, war, pom...) |
| **Module** | פרויקט Maven אחד עם `pom.xml` אחד, שמייצר תוצר אחד |
| **POM** | Project Object Model — קובץ ה-XML שמתאר מודול |
| **GAV** | groupId:artifactId:version — הזהות הייחודית של תוצר |
| **Classifier** | תוספת אופציונלית ל-GAV להבדיל בין קבצים (sources, windows...) |
| **Packaging** | סוג התוצר: jar (ברירת מחדל), war, ear, pom... |
| **Archetype** | תבנית לפרויקט חדש |
| **CoC** | Convention over Configuration — ברירות מחדל לכל דבר |
| **Lifecycle / Phase** | מחזור חיים / שלב בו (compile, test, package...) |
| **Plugin / Goal** | קוד שמבצע עבודה / יכולת ספציפית שלו |
| **Repository** | מאגר תוצרים: מקומי (`.m2`), ארגוני, מרכזי |
| **SNAPSHOT / RELEASE** | גרסה בפיתוח שמתעדכנת / גרסה חתומה לנצח |
| **Transitive dependency** | תלות של תלות |
| **Scope** | מתי תלות זמינה: compile, test, provided, runtime, import |
| **Effective POM** | ה-POM הסופי אחרי חישוב הירושה |
| **Super POM** | ה-POM שכולם יורשים ממנו |
| **Aggregator** | POM עם `<modules>` שבונה כמה מודולים ביחד (Reactor) |
| **dependencyManagement** | ריכוז גרסאות/scopes/exclusions בהורה |
| **BOM** | Bill Of Materials — dependencyManagement שמייבאים עם `scope import` |

## 10.4 קישורים להרחבה

הקוד שהמרצה הראה בהרצאה נמצא בשני ריפוזיטוריז: [patmal-maven-course-part-I](https://github.com/the-shultz/patmal-maven-course-part-I) (פרויקט ה-Hello World) ו-[patmal-maven-course-part-II](https://github.com/the-shultz/patmal-maven-course-part-II) (ספר הטלפונים). הדוגמאות כאן מבוססות עליו, עם כמה שינויים. מהתיעוד הרשמי של Maven, כדאי להכיר את [Introduction to the Build Lifecycle](https://maven.apache.org/guides/introduction/introduction-to-the-lifecycle.html), את [Introduction to the Dependency Mechanism](https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html), את [Maven – Guides](https://maven.apache.org/guides/index.html), ואת [היסטוריית הגרסאות](https://maven.apache.org/docs/history.html). ומהצד של IntelliJ — [התיעוד של חלון ה-Maven](https://www.jetbrains.com/help/idea/maven-projects-tool-window.html) ו[העבודה עם תלויות Maven](https://www.jetbrains.com/help/idea/work-with-maven-dependencies.html).
