export const TRANSLATIONS = {
  ar: {
    brandShort: 'EPI',
    brandFull: 'Electronic Plagiarism & Integrity',
    brandArabic: 'نظام الاستلال الإلكتروني والتحقق من الأصالة الأكاديمية',
    developer: 'Developed by Dr. Mohammed Rafid',
    slogan: 'Academic Integrity Through Intelligent Technology',
    heroDesc:
      'منصة أكاديمية ذكية للكشف عن الاستلال والتشابه العلمي وتحليل احتمالية استخدام الذكاء الاصطناعي، بالاعتماد على محركات بحث وتحليل متقدمة ومصادر أكاديمية متعددة ومجانية.',
    // Gate
    gateBadge: 'بوابة الدخول المحمية — دخول مصرّح به فقط',
    gateTitle: 'تسجيل الدخول إلى منصة EPI',
    gateHint: 'المنصة محمية بنظام تحقق مشفّر لمنع أي دخول غير مصرّح به. أدخل بياناتك للمتابعة.',
    usernameLabel: 'اسم الدخول :',
    passwordLabel: 'كلمة المرور :',
    usernamePlaceholder: 'أدخل اسم الدخول المصرّح به',
    passwordPlaceholder: 'أدخل كلمة المرور',
    loginBtn: 'الدخول الآمن إلى منصة EPI',
    loggingIn: 'جارٍ التحقق المشفّر من الصلاحية...',
    logout: 'قفل وخروج',
    installWinBtn: 'تثبيت على Windows 11',
    installIphoneHint: 'لتثبيت EPI كتطبيق على الآيفون: اضغط زر المشاركة (↑) في Safari ثم «إضافة إلى الشاشة الرئيسية».',
    // Nav
    navWorkspace: 'مساحة العمل والفحص',
    navManagement: 'الأرشيف والإدارة',
    navScanner: 'الرئيسية والفحص المزدوج',
    navHistory: 'نتائج الفحوص السابقة',
    navReport: 'التقرير التفصيلي',
    navStats: 'الإحصائيات والتقييم العلمي',
    navRepo: 'قاعدة البيانات الداخلية',
    navSettings: 'إعدادات الفحص والأمان',
    navInfo: 'معلومات المنصة',
    // Triple Modes (Combined + Separate Plagiarism + Separate AI)
    modeCombinedTitle: 'فحص شامل: الاستلال + الذكاء الاصطناعي معاً',
    modeCombinedDesc:
      'يفحص الملف مرة واحدة بكلا المحركين (الاستلال والتشابه العلمي + كشف الذكاء الاصطناعي) ويُخرج لك تقريراً واحداً شاملاً وموحّداً بضغطة زر.',
    modePlagTitle: 'فحص نسبة الاستلال والتشابه العلمي',
    modePlagDesc:
      'فحص مخصص للحرفي والجزئي والدلالي وإعادة الصياغة مقابل OpenAlex وCrossref وDOAJ وWikipedia والقاعدة الداخلية.',
    modeAiTitle: 'فحص نسبة الذكاء الاصطناعي المستخدم',
    modeAiDesc:
      'محرك مستقل يحلّل الخصائص الإحصائية وتباين الجمل والتراكيب اللغوية لكل فقرة بمعايرة منفصلة للعربية والإنجليزية.',
    selectedMode: 'الوضع المفعّل',
    selectMode: 'اختر هذا الفحص',
    recommendedBadge: 'موحّد · الأسرع',
    // Upload
    uploadAndScan: 'رفع البحث وفحصه الآن',
    selectPdf: 'اختيار ملف PDF',
    selectWord: 'اختيار ملف Word (.docx)',
    tabFileUpload: 'رفع ملف (PDF / Word)',
    tabPasteText: 'لصق نص البحث مباشرة',
    dropHint: 'اسحب وأفلت ملف البحث هنا، أو اختر الصيغة مباشرةً من الأزرار أدناه',
    paperTitle: 'عنوان البحث',
    paperTitlePlaceholder: 'أدخل عنوان البحث أو الرسالة العلمية...',
    researcherName: 'اسم الباحث',
    pastePlaceholder: 'الصق نص البحث هنا (بالعربية أو الإنجليزية)...',
    loadSampleAr: 'تحميل نموذج عربي للتجربة',
    loadSampleEn: 'Load English Sample',
    consentInternal:
      'أوافق صراحةً على إدراج هذا البحث في قاعدة البيانات الداخلية للمنصة لأغراض المقارنة العلمية المستقبلية (اختياري — غير مفعّل افتراضياً لحماية خصوصيتك).',
    scanOptionsToggle: 'إعدادات واستثناءات الفحص',
    startCombinedScan: 'بدء الفحص الشامل (الاستلال + الذكاء الاصطناعي معاً)',
    startPlagScan: 'بدء فحص الاستلال والتشابه',
    startAiScan: 'بدء فحص الذكاء الاصطناعي',
    scanningNow: 'جارٍ تشغيل محركات التحليل...',
    // Indicators
    simIndex: 'نسبة التشابه والاستلال',
    aiIndex: 'مؤشر الذكاء الاصطناعي',
    unmatchedIndex: 'مؤشر النص غير المطابق',
    humanIndex: 'احتمالية الكتابة البشرية',
    // Report actions
    downloadPdf: 'تحميل التقرير PDF',
    printReport: 'طباعة التقرير',
    rescanBtn: 'إعادة الفحص',
    runOtherModePlag: 'تشغيل فحص الاستلال على نفس البحث',
    runOtherModeAi: 'تشغيل فحص الذكاء الاصطناعي على نفس البحث',
    detectedSources: 'المصادر المكتشفة والروابط الأصلية',
    sideBySide: 'مقارنة المقطع المتشابه مع المصدر الأصلي',
    paperExcerpt: 'النص في البحث المرفوع',
    sourceExcerpt: 'النص في المصدر المقارن',
    openSourceUrl: 'فتح رابط المصدر الأصلي',
    noMatchesFound: 'لم تُكتشف مقاطع متشابهة تتجاوز الحد الأدنى ضمن المصادر المفتوحة المتاحة.',
    sourceAuditTitle: 'تغطية المصادر وبيان المصادر غير المتاح نصها الكامل',
    exclusionsTitle: 'الاستثناءات وإعدادات الفحص المطبّقة',
    // Settings
    excludeRefs: 'استثناء قائمة المراجع والمصادر',
    excludeQuotes: 'استثناء الاقتباسات المباشرة ("..." / «...»)',
    minWords: 'الحد الأدنى لطول النص المتشابه (كلمات)',
    langLabel: 'لغة الفحص',
    scopeLabel: 'نطاق الفحص',
    saveSettings: 'حفظ الإعدادات الافتراضية',
    settingsSaved: 'تم حفظ إعدادات الفحص بنجاح.',
    // Misc
    freeBadge: 'مجاني 100% ومفتوح المصدر',
    darkMode: 'الوضع الداكن',
    lightMode: 'الوضع الفاتح',
    deleteBtn: 'حذف نهائي',
    openReportBtn: 'عرض التقرير',
    searchPlaceholder: 'ابحث بعنوان البحث أو اسم الباحث...',
    allModes: 'جميع الفحوص',
    combinedOnly: 'فحص شامل (الاستلال + AI)',
    plagOnly: 'فحص الاستلال',
    aiOnly: 'فحص الذكاء الاصطناعي',
  },
  en: {
    brandShort: 'EPI',
    brandFull: 'Electronic Plagiarism & Integrity',
    brandArabic: 'Academic Plagiarism & Originality Verification Platform',
    developer: 'Developed by Dr. Mohammed Rafid',
    slogan: 'Academic Integrity Through Intelligent Technology',
    heroDesc:
      'An intelligent academic platform for plagiarism detection, semantic & paraphrase similarity analysis, and independent AI-content probability estimation powered by free open scholarly repositories.',
    // Gate
    gateBadge: 'Protected Access Gate — Authorized Only',
    gateTitle: 'Sign In to EPI Platform',
    gateHint: 'Access is strictly restricted. Enter your authorized credentials to unlock the workspace.',
    usernameLabel: 'Username:',
    passwordLabel: 'Password:',
    usernamePlaceholder: 'Enter authorized username',
    passwordPlaceholder: 'Enter password',
    loginBtn: 'Secure Sign In to EPI',
    loggingIn: 'Verifying encrypted credentials...',
    logout: 'Lock & Sign Out',
    installWinBtn: 'Install Windows 11 App',
    installIphoneHint: 'To install EPI on iPhone: tap Share (↑) in Safari, then choose "Add to Home Screen".',
    // Nav
    navWorkspace: 'Analysis Workspace',
    navManagement: 'Archive & Governance',
    navScanner: 'Home & Smart Scanner',
    navHistory: 'Previous Scans',
    navReport: 'Detailed Report',
    navStats: 'Statistics & Benchmarks',
    navRepo: 'Internal Repository',
    navSettings: 'Scan Settings & Security',
    navInfo: 'Platform Info',
    // Triple Modes
    modeCombinedTitle: 'Combined Scan: Plagiarism + AI Together',
    modeCombinedDesc:
      'Scan your manuscript once across BOTH Plagiarism/Similarity engines and AI Content Detection to generate ONE unified comprehensive report.',
    modePlagTitle: 'Plagiarism & Similarity Check',
    modePlagDesc:
      'Detects exact, partial, semantic, and paraphrased similarity across OpenAlex, Crossref, DOAJ, Wikipedia, and the internal repository.',
    modeAiTitle: 'AI Content Detection',
    modeAiDesc:
      'Independent stylometric and statistical analyzer estimating AI authorship probability per paragraph with separate Arabic and English calibration profiles.',
    selectedMode: 'Active Mode',
    selectMode: 'Select This Mode',
    recommendedBadge: 'Unified · Fastest',
    // Upload
    uploadAndScan: 'Upload & Scan Paper',
    selectPdf: 'Select PDF File',
    selectWord: 'Select Word (.docx)',
    tabFileUpload: 'Upload Document (PDF / Word)',
    tabPasteText: 'Paste Research Text',
    dropHint: 'Drag and drop your PDF or Word manuscript here, or pick a file format below',
    paperTitle: 'Paper Title',
    paperTitlePlaceholder: 'Enter research paper or thesis title...',
    researcherName: 'Researcher Name',
    pastePlaceholder: 'Paste your Arabic or English academic manuscript text here...',
    loadSampleAr: 'تحميل نموذج عربي',
    loadSampleEn: 'Load English Sample',
    consentInternal:
      'I explicitly consent to indexing this manuscript in the EPI Internal Repository for future similarity comparisons (optional — disabled by default for privacy).',
    scanOptionsToggle: 'Scan Settings & Exclusions',
    startCombinedScan: 'Run Unified Scan (Plagiarism + AI Together)',
    startPlagScan: 'Run Plagiarism & Similarity Scan',
    startAiScan: 'Run Independent AI Detection Scan',
    scanningNow: 'Executing EPI Analysis Engines...',
    // Indicators
    simIndex: 'Similarity Index',
    aiIndex: 'AI Detection Indicator',
    unmatchedIndex: 'Unmatched Text Indicator',
    humanIndex: 'Human Authorship Likelihood',
    // Report actions
    downloadPdf: 'Download PDF Report',
    printReport: 'Print Report',
    rescanBtn: 'Re-scan',
    runOtherModePlag: 'Run Plagiarism Check on Same Paper',
    runOtherModeAi: 'Run AI Detection on Same Paper',
    detectedSources: 'Detected Sources & Original Links',
    sideBySide: 'Side-by-Side Passage Comparison',
    paperExcerpt: 'Submitted Manuscript Excerpt',
    sourceExcerpt: 'Matched Source Excerpt',
    openSourceUrl: 'Open Original Source',
    noMatchesFound: 'No matching passages exceeding the configured threshold were detected across accessible open sources.',
    sourceAuditTitle: 'Source Coverage & Restricted Full-Text Disclosure',
    exclusionsTitle: 'Applied Exclusions & Scan Parameters',
    // Settings
    excludeRefs: 'Exclude References / Bibliography Section',
    excludeQuotes: 'Exclude Direct Quotations ("..." / «...»)',
    minWords: 'Minimum Matched Word Length',
    langLabel: 'Document Language',
    scopeLabel: 'Search Scope',
    saveSettings: 'Save Default Settings',
    settingsSaved: 'Default scan settings saved successfully.',
    // Misc
    freeBadge: '100% Free & Open Source',
    darkMode: 'Dark Mode',
    lightMode: 'Light Mode',
    deleteBtn: 'Delete Permanently',
    openReportBtn: 'Open Report',
    searchPlaceholder: 'Search by paper title or researcher...',
    allModes: 'All Scans',
    combinedOnly: 'Combined (Plagiarism + AI)',
    plagOnly: 'Plagiarism Scans',
    aiOnly: 'AI Detection Scans',
  },
};

export const SAMPLE_TEXTS = {
  ar: {
    combined: {
      title: 'أثر الذكاء الاصطناعي وأنظمة كشف الاستلال الإلكتروني في البحث العلمي المعاصر',
      researcher: 'Dr. Mohammed Rafid',
      text: `المقدمة
في عالمنا المعاصر وفي ظل التطورات التكنولوجية المتسارعة، يلعب الذكاء الاصطناعي دوراً محورياً في تطوير التعليم العالي والبحث العلمي. علاوة على ذلك، من الجدير بالذكر أن هذه التقنيات تسهم بشكل كبير في تحسين كفاءة التحليل الأكاديمي وتوسيع آفاق المعرفة.

الإطار النظري
يُعرّف الذكاء الاصطناعي بأنه سلوك وخصائص معينة تتسم بها البرامج الحاسوبية تجعلها تحاكي القدرات الذهنية البشرية وأنماط عملها، ومن أهم هذه الخاصيات القدرة على التعلم والاستنتاج ورد الفعل على أوضاع لم تبرمج في الآلة.

منهجية الدراسة الميدانية
قام الباحث بتوزيع استبانة على العينة المبحوثة من 92 طالب دراسات عليا في ثلاث كليات جامعية خلال الفصل الدراسي الأول. وأظهر جدول 2 أن المتوسط الحسابي لقبول أدوات التحقق العلمي بلغ 4.18 بانحراف معياري 0.54 على مقياس ليكرت الخماسي.

المراجع
1. الحمادي، أ. (2024). أخلاقيات البحث العلمي والتحقق الرقمي. المجلة العربية للعلوم المعلوماتية.`,
    },
    plagiarism: {
      title: 'أثر أنظمة كشف الاستلال الإلكتروني في تعزيز النزاهة الأكاديمية بالجامعات',
      researcher: 'Dr. Mohammed Rafid',
      text: `المقدمة
تُعد النزاهة الأكاديمية حجر الأساس في جودة البحث العلمي والرسائل الجامعية. ومع اتساع النشر الإلكتروني وتزايد الاعتماد على قواعد البيانات المفتوحة، برزت الحاجة إلى أنظمة ذكية قادرة على اكتشاف الاستلال الحرفي وإعادة الصياغة والتشابه الدلالي بشفافية علمية.

الإطار النظري
يُعرّف الذكاء الاصطناعي بأنه سلوك وخصائص معينة تتسم بها البرامج الحاسوبية تجعلها تحاكي القدرات الذهنية البشرية وأنماط عملها، ومن أهم هذه الخاصيات القدرة على التعلم والاستنتاج ورد الفعل على أوضاع لم تبرمج في الآلة.

منهجية البحث
اعتمدت الدراسة المنهج الوصفي التحليلي على عينة من 120 بحثاً علمياً منشوراً باللغتين العربية والإنجليزية، مع قياس الدقة والاسترجاع لكل محرك مقارنة بصورة مستقلة. "إن التوثيق العلمي السليم يحفظ حقوق الباحثين ويعزز مصداقية المعرفة الأكاديمية."

المراجع
1. الحمادي، أ. (2024). أخلاقيات البحث العلمي والتحقق الرقمي. المجلة العربية للعلوم المعلوماتية.
2. OpenAlex Academic Graph Documentation (2025).`,
    },
    ai: {
      title: 'تحليل دور الذكاء الاصطناعي التوليدي في تطوير التعليم العالي',
      researcher: 'Dr. Mohammed Rafid',
      text: `في عالمنا المعاصر وفي ظل التطورات التكنولوجية المتسارعة، يلعب الذكاء الاصطناعي دوراً محورياً في تطوير التعليم العالي والبحث العلمي. علاوة على ذلك، من الجدير بالذكر أن هذه التقنيات تسهم بشكل كبير في تحسين كفاءة التحليل الأكاديمي وتوسيع آفاق المعرفة.

بالإضافة إلى ذلك، يمكن القول أن دمج الأدوات الذكية في الجامعات يمثل نقلة نوعية تفتح آفاقاً مستقبلية واسعة للطلبة والباحثين. وبالتالي، يتضح مما سبق أن المؤسسات التعليمية بحاجة إلى سياسات واضحة توازن بين الابتكار والحفاظ على الأصالة العلمية.

أما على مستوى التجربة الميدانية، فقد قام الباحث بتوزيع استبانة على العينة المبحوثة من 85 طالب دراسات عليا في ثلاث كليات خلال الفصل الأول. وأظهر جدول 2 أن المتوسط الحسابي لقبول أدوات التدقيق اللغوي بلغ 4.12 بانحراف معياري 0.58، بينما رفض 64% من المشرفين الاعتماد الآلي الكامل دون مناقشة الباحث.`,
    },
  },
  en: {
    combined: {
      title: 'Unified Academic Integrity Verification: Similarity and Generative AI Analysis',
      researcher: 'Dr. Mohammed Rafid',
      text: `Introduction
In today's rapidly evolving academic landscape, artificial intelligence plays a pivotal role in transforming scientific communication. Furthermore, it is worth noting that automated language systems offer a comprehensive overview of multidisciplinary literature across universities.

Background
Artificial intelligence is the capability of computational systems to perform tasks typically associated with human intelligence, such as learning, reasoning, problem-solving, perception, and decision-making.

Empirical Methodology
In our laboratory benchmark (Table 3, n = 94 manuscripts, SD = 1.18, p < 0.01), we observed noisy formatting errors, uneven sentence rhythms, and domain-specific citations that clearly separated field research drafts from synthetic essays.

References
1. Priem, J., Piwowar, H., & Orr, R. (2022). OpenAlex: A fully-open index of scholarly works.`,
    },
    plagiarism: {
      title: 'Open Academic Integrity Systems and Transformer-Based Similarity Verification',
      researcher: 'Dr. Mohammed Rafid',
      text: `Introduction
Academic integrity is essential to trustworthy scientific publishing across journals, master's theses, and doctoral dissertations. Modern plagiarism verification must combine exact n-gram matching with semantic and paraphrase detection while transparently disclosing source coverage.

Background
Artificial intelligence is the capability of computational systems to perform tasks typically associated with human intelligence, such as learning, reasoning, problem-solving, perception, and decision-making. Large language models have transformed how researchers draft and edit scholarly literature.

Methodology
We evaluated 150 open-access research papers from OpenAlex, Crossref, and DOAJ using precision, recall, and false positive rate metrics. "Transparent disclosure of exclusions and non-accessible licensed databases is critical for credible similarity reports."

References
1. Priem, J., Piwowar, H., & Orr, R. (2022). OpenAlex: A fully-open index of scholarly works, authors, venues, institutions, and concepts. arXiv preprint.`,
    },
    ai: {
      title: 'Evaluating Generative AI Discourse Patterns in Contemporary Scientific Writing',
      researcher: 'Dr. Mohammed Rafid',
      text: `In today's rapidly evolving academic landscape, artificial intelligence plays a pivotal role in transforming scientific communication. Furthermore, it is worth noting that automated language systems offer a comprehensive overview of multidisciplinary literature. Moreover, these technologies foster innovation and enable seamless integration of complex findings across global institutions.

In conclusion, understanding the multifaceted impact of intelligent writing assistants is of paramount importance for university governance. Consequently, stakeholders must establish ethical frameworks that serve as a testament to scholarly accountability.

By contrast, in our laboratory benchmark (Table 3, n = 94 manuscripts, SD = 1.18, p < 0.01), we observed noisy formatting errors, uneven sentence rhythms, and domain-specific abbreviations that strongly differentiated empirical human drafts from synthetic essays.`,
    },
  },
};
