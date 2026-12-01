---
title: "סיכום ודף עזר"
group: "Spring"
topic: 2
description: "התמונה הגדולה, מה כותבים בכל אחת משלוש הדרכים, מילון מונחים וקישורים להרחבה."
---

## 10.1 התמונה הגדולה

בואו נחבר הכול לתמונה אחת. בבסיס יש **הגדרות**: קובץ XML, מחלקות `@Configuration` עם מתודות `@Bean`, ומחלקות עם `@Component` שנמצאות ב-component scan. Spring קורא את כולן והופך אותן ל-**BeanDefinitions**. על ההגדרות רצים ה-**Bean Factory Post Processors** (למשל `PropertySourcesPlaceholderConfigurer`, שמחליף `${...}` בערכים מה-**Environment**). אחר כך נוצרים ה-Beans: constructor, הזרקות, Aware, ‏**Bean Post Processors** לפני ואחרי מתודות האתחול. ה-Beans חיים ב-**Application Context** לפי ה-scope שלהם, מדברים זה עם זה דרך הזרקות ודרך **אירועים**, ובסוף, כשהקונטיינר נסגר, מושמדים.

```mermaid
flowchart TB
    subgraph CONF["Configuration"]
        X["XML<br/>&lt;bean&gt;"]
        J["@Configuration<br/>@Bean methods"]
        C["@Component<br/>+ @ComponentScan"]
    end
    PROPS[("Environment<br/>-D, OS env,<br/>@PropertySource")]
    CONF --> DEF["BeanDefinitions"]
    DEF --> BFPP["BeanFactoryPostProcessors<br/>e.g. PropertySourcesPlaceholderConfigurer"]
    PROPS --> BFPP
    BFPP --> CREATE["Create beans<br/>constructor, DI, Aware"]
    CREATE --> BPP["BeanPostProcessors<br/>+ @PostConstruct / init"]
    BPP --> CTX(["ApplicationContext<br/>singleton / prototype beans"])
    CTX -->|"getBean / injection"| APP["Our code"]
    CTX -->|"publishEvent / @EventListener"| CTX
    CTX -->|"close / shutdown hook"| DESTROY["@PreDestroy / destroy"]
```

## 10.2 מה כותבים, איפה

| מה רוצים | XML | ‏`@Configuration` | ‏`@Component` |
|---|---|---|---|
| להגדיר Bean | `<bean id="x" class="..."/>` | מתודת `@Bean` | `@Component` על המחלקה |
| לתת לו שם | `id="x"` | `@Bean("x")` | `@Component("x")` |
| Constructor Injection | `<constructor-arg>` | פרמטרים במתודה, `new` | constructor (עם `@Autowired` או בלי) |
| Setter Injection | `<property>` | קריאה ל-setter במתודה | `@Autowired` על setter |
| להפנות ל-Bean אחר | `ref="..."` | קריאה למתודה, או פרמטר | `@Autowired`, `@Qualifier`, `@Resource` |
| Scope | `scope="prototype"` | `@Scope("prototype")` | `@Scope("prototype")` |
| אתחול עצל | `lazy-init="true"` | `@Lazy` | `@Lazy` |
| אתחול / השמדה | `init-method`, `destroy-method` | `@Bean(initMethod, destroyMethod)` | `@PostConstruct`, `@PreDestroy` |
| חיבור אוטומטי | `autowire="..."` | `@Autowired` | `@Autowired` |
| לפצל לקבצים | `<import resource="..."/>` | `@Import(...)` | `@ComponentScan` על כמה packages |
| ליצור את הקונטיינר | `ClassPathXmlApplicationContext` | `AnnotationConfigApplicationContext(Config.class)` | `AnnotationConfigApplicationContext("package")` |

וכמה דברים ששווה לזכור מכל השאר:

| נושא | מה כותבים |
|---|---|
| שליפת Bean | `ctx.getBean("id", Type.class)` או `ctx.getBean(Type.class)` |
| כל ה-Beans מטיפוס | `@Autowired List<Type>` או `Map<String, Type>`, וסדר עם `@Order` |
| Aware | `BeanNameAware`, `ApplicationContextAware`, `EnvironmentAware` |
| אתחול והשמדה (ממשקים) | `InitializingBean.afterPropertiesSet()`, `DisposableBean.destroy()` |
| סגירה מסודרת | `ctx.registerShutdownHook()` או `ctx.close()` |
| Post processors | `BeanPostProcessor` (כל Bean), `BeanFactoryPostProcessor` (ההגדרות, ב-`static`) |
| properties | `@PropertySource("classpath:x.properties")`, `@Value("${key:default}")`, `Environment.getProperty` |
| אירועים | `publishEvent(...)`, `@EventListener`, `ApplicationListener<E>` |

## 10.3 מילון מונחים

| מונח | הסבר קצר |
|---|---|
| **IoC** | Inversion of Control: האובייקט לא יוצר את התלויות שלו, מישהו אחר דואג לו להן |
| **DI** | Dependency Injection: התלויות מוזרקות לאובייקט מבחוץ (constructor או setter) |
| **Dependency Lookup** | האובייקט מבקש את התלויות שלו מקונטיינר |
| **Container / Application Context** | הקונטיינר של Spring, שמחזיק ומנהל את ה-Beans |
| **Bean** | אובייקט ש-Spring יוצר, מזריק לו תלויות, ומנהל את מחזור החיים שלו |
| **Bean Definition** | ה"מתכון" של Bean: מחלקה, id, תלויות, scope, מתודות init ו-destroy |
| **Reflection** | היכולת של Java לקרוא מחלקות, מתודות ושדות בזמן ריצה ולהפעיל אותם |
| **Scope** | כמה מופעים יש ל-Bean: singleton (ברירת מחדל), prototype, ו-4 scopes של ווב |
| **Lazy initialization** | יצירה של Bean רק כשצריך אותו, ולא בעליית האפליקציה |
| **Autowiring** | Spring מוצא לבד את התלויות: by name, by type או לפי ה-constructor |
| **Aware** | ממשקים שדרכם Bean מקבל מידע מ-Spring (שם, Application Context) |
| **BeanPostProcessor** | קוד שרץ על כל Bean, לפני האתחול שלו ואחריו |
| **BeanFactoryPostProcessor** | קוד שרץ פעם אחת על ההגדרות, לפני שנוצר Bean כלשהו |
| **Annotation** | סימון על קוד Java, שפריימוורקים קוראים ופועלים לפיו |
| **Stereotype** | ‏`@Controller`, ‏`@Service`, ‏`@Repository`: ‏`@Component` עם תפקיד מוצהר |
| **Component scan** | הסריקה של packages כדי למצוא מחלקות עם `@Component` |
| **PropertySource** | מקור של זוגות key-value של properties |
| **Environment** | אוסף ה-PropertySources, עם סדר חיפוש |
| **Placeholder** | הביטוי `${key}`, ש-Spring מחליף בערך מה-Environment |
| **Event / Listener** | הודעה ש-Bean מפרסם, ו-Beans אחרים שמגיבים לה |

## 10.4 קישורים להרחבה

הקוד שהמרצה הראה בהרצאה נמצא בריפו [patmal-spring-course](https://github.com/the-shultz/patmal-spring-course). הדוגמאות כאן מבוססות על אותם רעיונות, אבל עם קוד אחר: חנות אונליין במקום מחשבון המס של הריפו. מהתיעוד הרשמי של Spring, כדאי להכיר את [The IoC Container](https://docs.spring.io/spring-framework/reference/core/beans.html), שמכסה את כל מה שבקובץ הזה ועוד, ובמיוחד את [Bean Scopes](https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html), את [Customizing the Nature of a Bean](https://docs.spring.io/spring-framework/reference/core/beans/factory-nature.html) (מחזור החיים) ואת [Java-based Container Configuration](https://docs.spring.io/spring-framework/reference/core/beans/java.html). מה חדש בגרסאות האחרונות מופיע ב-[Release Notes של Spring Framework 7.0](https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-7.0-Release-Notes) וב-[Release Notes של 7.1](https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-7.1-Release-Notes). ולהיסטוריה של השם, יש את [הפוסט של Spring על מקור השם](https://spring.io/blog/2006/11/09/spring-framework-the-origins-of-a-project-and-a-name/).
