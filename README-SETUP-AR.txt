HKing Firebase Release — تعليمات التركيب

مهم: هذه حزمة تطبيق كاملة بديلة. ارفع الملفات إلى جذر مستودع GitHub مع استبدال index.html وapp.js وstyle.css وإضافة بقية الملفات. احتفظ بنسخة احتياطية من النسخة الحالية قبل الاستبدال.

1) أنشئ مشروعاً في https://console.firebase.google.com/
2) Project settings > General > Your apps > Web app، أنشئ تطبيق Web وانسخ إعدادات firebaseConfig إلى firebase-config.js (استبدل القيم الوهمية فقط).
3) Authentication > Get started > Sign-in method: فعّل Email/Password.
4) Authentication > Users > Add user: أنشئ حساب بريدك وكلمة مرورك. لا ترسل كلمة المرور لأحد.
5) Firestore Database > Create database. اختر وضع Production.
6) Firestore > Rules: الصق محتوى firestore.rules وانشره.
7) Storage > Get started، ثم Rules: الصق storage.rules وانشرها.
8) بعد إنشاء حساب المشرف، افتح Authentication > Users وانسخ User UID الخاص بحسابك.
9) Firestore > Data: أنشئ collection باسم settings، ثم document ID اسمه main، وأضف field:
   adminUid (string) = ألصق UID الخاص بك.
   activeTournamentId (string) = season-2027-s2
10) Firestore > Data: أنشئ collection tournaments، document ID season-2027-s2. الحقول:
   name (string) = كأس الأبطال 2027
   season (string) = الموسم الثاني
   year (number) = 2027
   players (array) = []
   matches (array) = []
11) في Firebase Authentication > Settings > Authorized domains، أضف celkimi.github.io إذا لم يكن موجوداً.
12) افتح GitHub Pages بعد نشر الملفات.

الأمان:
- لا تضع كلمة المرور أو Service Account JSON في GitHub.
- لا تضع Firebase Admin SDK أو مفاتيح الخدمة داخل ملفات الواجهة.
- Firestore Rules تقرأ adminUid من settings/main، ولا تمنح الكتابة إلا لحساب UID المطابق.
- لا تسمح بإنشاء مستخدمين جدد من التطبيق؛ الحساب ينشأ يدوياً من Firebase Console.
- قراءة بيانات البطولة والأرشيف عامة، والكتابة للمشرف فقط.
- Storage Rules تستخدم تكامل Firestore للوصول إلى adminUid؛ تأكد من تفعيل ربط Firebase Storage مع Firestore كما تطلبه Firebase عند النشر.

حدود هذه النسخة:
- واجهة تسجيل دخول المشرف واستعادة كلمة المرور حقيقية عبر Firebase Authentication.
- بيانات البطولة واللاعبين والأرشيف تحفظ في Firestore.
- شجرة البطولة تعرض هيكل الأدوار، لكنها لا تحسب التأهل أو نتائج الذهاب والإياب تلقائياً بعد.
- استوديو الصور ينشئ PNG من البيانات المتاحة حالياً؛ جدول المباريات يستخدم النص اليدوي.
- إدارة نتائج المباريات التفصيلية، الأهداف، الشهادات، الصور المرفوعة، والأفاتارات تحتاج ربط واجهاتها التالية ببيانات Firestore.
- قبل استبدال ملفات النسخة الحالية، احتفظ بنسخة محلية منها.
