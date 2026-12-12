# Farz 1.4.0 — Google Play submission

## ملفات الرفع

- Android App Bundle — android/app/build/outputs/bundle/release/app-release.aab
- Store icon — play-release/icon.png (512 × 512).
- Feature graphic — play-release/feature.png (1024 × 500).
- Privacy page — docs/privacy.html. Review the text and contact details before publishing.
- Screenshots — capture 2–8 current phone screens per listing language, using only media you own or have permission to promote. Suggested screens are Home, a swipe review, duplicate results and the month archive. Avoid earlier screenshots showing private photos or older UI issues.

## العربية

اسم التطبيق: فرز

الوصف المختصر: رتّب صورك بالسحب، وراجع الصور المكررة قبل حذفها.

الوصف الكامل: يساعدك فرز على مراجعة مكتبة الصور والفيديوهات على جهازك. اسحب يمينًا للاحتفاظ بالملف أو يسارًا لإضافته إلى قائمة الحذف. راجع اختيارك قبل التأكيد. يمكنك فرز الصور حسب الشهر، أو بدء جولة عشوائية، أو مقارنة النسخ المتطابقة. يتوفر التطبيق بالعربية والإنجليزية.

ملاحظات الإصدار: فرز الصور بالسحب، وجولات عشوائية، وفحص محلي للصور المكررة، وواجهة بالعربية والإنجليزية.

## English

App name: Farz

Short description: Sort photos with a swipe and review duplicate photos before deletion.

Full description: Review the photos and videos on your device. Swipe right to keep a file or left to add it to the deletion queue. Check your selection before confirming. Browse by month, start a random review, or compare exact duplicate photos. Farz supports Arabic and English.

Release notes: Swipe to review your gallery, find duplicate photos on your device and start random review sessions. Available in Arabic and English.

## دليل الرفع للمرة الأولى

1. أنشئ حساب مطوّر في Google Play Console، واختر نوع الحساب الصحيح، وأكمل رسوم التسجيل والتحقق من الهوية والجهاز كما يظهر في حسابك. جهّز بريد دعم عام تتابعه. [Play Console](https://play.google.com/console/)
2. راجع أمان التوقيع قبل تسجيل أول حزمة. رصد التدقيق كلمات مرور تاريخية في Git. تحقّق ممن امتلك نسخة من المفتاح، وأنشئ مفتاح رفع آمنًا وأعد البناء إذا تأثرت سريته. عند اختيار Play App Signing لأول إصدار، يمكن أن تنشئ Google مفتاح توقيع التطبيق وتحتفظ أنت بمفتاح الرفع. احتفظ بنسخة احتياطية آمنة. لا تضع ملفات المفاتيح أو credentials.json في ملفات المتجر أو تاريخ Git. [توقيع التطبيق](https://developer.android.com/studio/publish/app-signing)
3. راجع ملف docs/privacy.html وانشر صفحة السياسة وحدها على استضافة HTTPS عامة. النسخة مبنية للرابط https://mohamed-faroug.github.io/Farz/privacy.html . إذا كان مستودع Farz مضبوطًا للنشر عبر GitHub Pages من مجلد docs، انشر الملف هناك بعد مراجعة سرية المستودع. لا تحوّل مستودعًا يحوي أسرارًا إلى مستودع عام. يمكن استخدام استضافة منفصلة، مع ضبط EXPO_PUBLIC_FARZ_PRIVACY_URL للرابط الفعلي قبل إعادة البناء. افتح الرابط من خارج حسابك وتأكد من ظهور الصفحة بلغتيها. أدخل الرابط نفسه في Play Console. [متطلبات السياسة](https://support.google.com/googleplay/android-developer/answer/9859455)
4. اختر Create app، وحدد اللغة الافتراضية والاسم ونوع App والسعر المقصود. أكمل الإقرارات. معرّف الحزمة com.farz.app. أنشئ سجلًا واحدًا لهذا التطبيق. [إنشاء التطبيق](https://support.google.com/googleplay/android-developer/answer/9859152)
5. من Main store listing أضف النصوص أعلاه، والأيقونة، والرسم الترويجي، ولقطات الهاتف. أضف ترجمة اللغة الثانية. اختر فئة مناسبة مثل Photography وأدخل بريد الدعم العام. [مواصفات الأصول](https://support.google.com/googleplay/android-developer/answer/9866151)
6. من App content أكمل Privacy policy وData safety وAds وApp access وTarget audience وContent rating وأي إقرارات يعرضها حسابك. راجع السلوك الفعلي والمكتبات ومراسلات الدعم قبل الإرسال. مسار الفرز يعمل محليًا، والمستخدم يختار إرسال الملف عند المشاركة. لم يظهر تسجيل دخول في مسار المراجعة. لتعليمات المراجع، اشرح منح إذن الصور واستخدام مكتبة فيها صور مكررة. [استمارة أمان البيانات](https://support.google.com/googleplay/android-developer/answer/10787469)
7. برّر READ_MEDIA_IMAGES وREAD_MEDIA_VIDEO بوظيفة التطبيق الأساسية. نص مقترح للمراجعة: “Farz is a gallery organizer. Users browse accessible photos and videos by month or album, review random selections and queue individual files for cleanup. Exact duplicate scanning compares photos across the accessible library. The system picker alone cannot enumerate the library for these workflows.” إذا طُلب فيديو توضيحي فسجّل الإذن، وفتح مكتبة تجريبية، ومراجعة صورة وفيديو، وشاشة تأكيد الحذف. القرار يعود لمراجع Google. [سياسة أذونات الوسائط](https://support.google.com/googleplay/android-developer/answer/15800983)
8. بعد حسم التوقيع، افتح Internal testing → Create new release. أكمل إعداد Play App Signing، وارفع AAB، وأضف ملاحظات الإصدار واحفظ المسودة. راجع أخطاء الحزمة والتحذيرات في App bundle explorer. اختر المختبرين ووزّع رابط الانضمام. ثبّت النسخة من المتجر على هاتفك للتأكد من النسخة التي تسلّمها Google. قد يمنع اختلاف التوقيع تثبيتها فوق APK محلي. استخدم جهازًا تجريبيًا أو ملف مستخدم منفصلًا لحماية سجل فرز الحالي.
9. للحساب الشخصي الجديد المشمول بمتطلبات Google، أنشئ Closed test واجمع 12 مختبرًا على الأقل يبقون مشتركين 14 يومًا متصلة، ثم قدّم طلب الوصول إلى الإنتاج وأجب عن نتائج التجربة. Internal testing لا يحتسب وحده لهذا الشرط. [شروط الاختبار](https://support.google.com/googleplay/android-developer/answer/14151465)
10. بعد إتاحة Production، اختر البلدان والتوزيع، وانقل الحزمة المعتمدة من مسار الاختبار أو اخترها من المكتبة، ثم راجع Publishing overview وأرسل الإصدار للمراجعة. لأي حزمة جديدة بعد رفع الكود 1، استخدم versionCode أعلى. الموافقة والنشر وتوقيت الإتاحة تظهر في حسابك.

## موانع النشر الحالية

راجع ملف PRODUCTION_AUDIT.md. تشمل النتائج المفتوحة تاريخ بيانات التوقيع وتنبيهات npm، خصوصًا سلسلة فك ترميز الروابط في Expo Router. تأكد من حقوق توزيع الخطوط والصور. لم تُرسل إقرارات المتجر ولم يتحقق قبول الحزمة أو التثبيت من Google Play.
