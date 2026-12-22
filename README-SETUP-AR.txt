HKing Champions Cup 2027 — خطوات التركيب

1) ارفع جميع الملفات في هذا المجلد إلى جذر مستودع GitHub الذي يستضيف الموقع:
   index.html
   style.css
   app.js
   firebase-config.js
   firestore.rules

2) Firebase Authentication:
   - افتح Firebase Console > Authentication > Sign-in method.
   - فعّل Email/Password.
   - من Users أنشئ مستخدم المشرف بالبريد وكلمة المرور.
   - انسخ UID الخاص بالمستخدم.

3) Firestore:
   - افتح collection باسم settings إن لم تكن موجودة.
   - أنشئ document ID باسم main.
   - أضف:
       adminUid (string) = UID المستخدم الذي نسخته
       activeTournamentId (string) = season-2027-s2
   - لا تغيّر أسماء الحقول.

4) Firestore Rules:
   - افتح Firestore Database > Rules.
   - استبدل القواعد الحالية بمحتوى firestore.rules ثم اضغط Publish.
   - لا تستخدم Test mode في النشر.

5) أنشئ/تحقق من وثيقة البطولة:
   - collection: tournaments
   - document ID: season-2027-s2
   - يمكنك تركها فارغة؛ الموقع ينشئها عند دخول المشرف أول مرة.

6) GitHub Pages:
   - تأكد أن الملفات في جذر الفرع main.
   - انتظر إعادة النشر ثم افتح رابط الموقع.

ملاحظات مهمة:
- Firebase Storage غير مطلوب لهذا الإصدار؛ تنزيل صور PNG يتم داخل المتصفح، ولذلك لا تحتاج لترقية خطة Spark من أجل الصور.
- apiKey الخاص بتطبيق الويب ليس كلمة مرور. حماية البيانات تعتمد على Authentication وقواعد Firestore.
- لا تضع كلمة مرور المشرف داخل ملفات الموقع.
- هذا الإصدار يخزن بيانات اللاعبين والمباريات داخل وثيقة البطولة. إذا كبرت البطولة لاحقاً، يمكن نقلها إلى مجموعات فرعية.
- يمكن للمشرف توليد مواجهات دور الـ16 من أول وثاني كل مجموعة بعد اكتمال ترتيب المجموعات. ترتيب المواجهات: A1 ضد B2، B1 ضد A2، وهكذا.
مباريات ربع النهائي ونصف النهائي والنهائي تُضاف من لوحة المشرف بعد تحديد المتأهلين؛ لا يتم تمرير المتأهلين تلقائياً.
