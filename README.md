# EPI — Electronic Plagiarism & Integrity
### نظام الاستلال الإلكتروني والتحقق من الأصالة الأكاديمية
**Developed by Dr. Mohammed Rafid**  
*Academic Integrity Through Intelligent Technology*

---

## نظرة عامة | Overview

**EPI** هي منصة أكاديمية ذكية ومجانية ومفتوحة المصدر بالكامل، صُمّمت للكشف عن الاستلال والتشابه العلمي وتحليل احتمالية استخدام الذكاء الاصطناعي في البحوث العلمية والرسائل والأطاريح الجامعية باللغتين **العربية والإنجليزية**.

- **بوابة دخول محمية (Access Gate):** تشفير كلمات المرور بخوارزمية `PBKDF2-HMAC-SHA256` مع جلسات موقّعة وسجل تدقيق عمليات (Audit Log).
- **خياران منفصلان للفحص في الواجهة الرئيسية:**
  1. **فحص نسبة الاستلال والتشابه العلمي (Plagiarism & Similarity Check):** كشف حرفي، جزئي، دلالي، وإعادة صياغة مقابل المصادر الأكاديمية المفتوحة والقاعدة الداخلية الاختيارية.
  2. **فحص نسبة الذكاء الاصطناعي المستخدم (Independent AI Content Detection):** تحليل لغوي وإحصائي مستقل للفقرات والجمل بمعايرة منفصلة للعربية والإنجليزية وتنبيه علمي شفاف.
- **ثلاثة مؤشرات منفصلة في التقرير:**
  - `Similarity Index` (نسبة التشابه والاستلال)
  - `AI Detection Indicator` (مؤشر الذكاء الاصطناعي)
  - `Unmatched Text Indicator` (مؤشر النص غير المطابق — مع التوضيح بأنه لا يُعد إثباتاً للأصالة المطلقة)
- **تقارير أكاديمية على نمط Turnitin:** تمييز لوني للمقاطع، مقارنة جنباً إلى جنب مع المصادر وروابطها الأصلية، بيان الاستثناءات المطبقة، الإفصاح الشفاف عن المصادر المغلقة (مثل Scopus وWeb of Science)، وتصدير **PDF** ثنائي اللغة (عربي RTL / إنجليزي LTR) جاهز للطباعة.

---

## المحركات السبعة | Seven Modular Engines

| # | المحرك | Engine | الوظيفة الأساسية |
|---|--------|--------|------------------|
| 1 | محرك الاستلال الحرفي | `ExactMatchEngine` | اكتشاف التطابق الحرفي باستخدام تجزئة n-gram وتطبيع النصوص العربية والإنجليزية |
| 2 | محرك التشابه الجزئي | `PartialMatchEngine` | رصد المقاطع المعدّلة أو المحذوف بعض مفرداتها |
| 3 | محرك التشابه الدلالي | `SemanticMatchEngine` | حساب التشابه الدلالي عبر متجهات TF-IDF وChar N-grams |
| 4 | محرك إعادة الصياغة | `ParaphraseEngine` | كشف إعادة الصياغة بالمطابقة المفاهيمية والجذرية |
| 5 | محرك البحث الأكاديمي | `AcademicSearchEngine` | الربط الحي المجاني مع OpenAlex، Crossref، Semantic Scholar، DOAJ، OpenAIRE، arXiv، Wikipedia، CORE والقاعدة الداخلية |
| 6 | محرك كشف الذكاء الاصطناعي | `AIDetectionEngine` | تحليل Burstiness والتنوع المعجمي والإنتروبيا والروابط النمطية لكل فقرة |
| 7 | محرك التحقق وتجميع النتائج | `VerifierAggregatorEngine` | إزالة التداخلات ومنع تضخيم النسب وتجميع التقرير النهائي |

---

## روابط التثبيت والتشغيل المحدّثة (الإصدار 2.0) | Live Platform Links

| المنصة | الرابط المباشر |
|---|---|
| **رابط الآيفون المخصّص (iPhone Edition)** | https://mrafidm7-sudo.github.io/epi-academic-integrity/iphone/ |
| **رابط حاسوب ويندوز 11 المخصّص (Windows 11 Edition)** | https://mrafidm7-sudo.github.io/epi-academic-integrity/windows/ |
| **الرابط الرئيسي الشامل (جميع الأجهزة)** | https://mrafidm7-sudo.github.io/epi-academic-integrity/ |
| **نشر سحابي مجاني بضغطة واحدة (Render)** | [نشر EPI مجاناً على Render](https://render.com/deploy?repo=https://github.com/mrafidm7-sudo/epi-academic-integrity) |
| **تشغيل سحابي فوري (GitHub Codespaces)** | [فتح EPI في Codespaces](https://codespaces.new/mrafidm7-sudo/epi-academic-integrity) |
| **تحميل محلي للحاسوب (Windows 11 / macOS / Linux)** | [تحميل الحزمة الكاملة ZIP](https://github.com/mrafidm7-sudo/epi-academic-integrity/archive/refs/heads/main.zip) ثم تشغيل `install_windows.bat` أو `./install_macos_linux.sh` |

---

## التشغيل السريع | Quick Start (100% Free)

### 1. التثبيت التلقائي على Windows / macOS / Linux
- **Windows:** فك الضغط عن الملف ثم اضغط مرتين على `install_windows.bat`.
- **macOS / Linux:**
```bash
chmod +x install_macos_linux.sh
./install_macos_linux.sh
```

### 2. التشغيل عبر Docker
```bash
docker build -t epi-platform .
docker run -p 8000:8000 epi-platform
```

### 3. تشغيل الاختبارات العلمية والآلية
```bash
pytest -v
python -m backend.evaluation.benchmark
```

---

## قاعدة البيانات المؤسسية (PostgreSQL + pgvector)
يعمل النظام افتراضياً بقاعدة `SQLite` بدون أي إعدادات أو تكلفة، كما يتضمن ملف [`backend/postgres_schema.sql`](backend/postgres_schema.sql) جاهزاً للترقية المؤسسية والجامعية إلى **PostgreSQL + pgvector**.

---

**EPI — Electronic Plagiarism & Integrity**  
**Developed by Dr. Mohammed Rafid** · *Academic Integrity Through Intelligent Technology*
