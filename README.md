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

## التشغيل السريع | Quick Start (100% Free)

### 1. التشغيل المحلي أو عبر GitHub Codespaces
```bash
# تثبيت حزم بايثون
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# بناء واجهة React
cd frontend
npm install
npm run build
cd ..

# تشغيل المنصة (الواجهة + الخادم الخلفي على منفذ واحد)
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```
ثم افتح المتصفح على `http://localhost:8000`.

### 2. التشغيل عبر Docker
```bash
docker build -t epi-platform .
docker run -p 8000:8000 epi-platform
```

### 3. النشر المجاني على Render.com
يحتوي المستودع على ملف [`render.yaml`](render.yaml) و[`Dockerfile`](Dockerfile) جاهزين للنشر المباشر مجاناً:
1. اربط هذا المستودع بحساب مجاني على **Render.com** أو **Hugging Face Spaces (Docker)**.
2. سيتم بناء الواجهة والخادم تلقائياً وإعطاؤك رابطاً عاماً مجانياً للمنصة.

### 4. تشغيل الاختبارات العلمية والآلية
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
