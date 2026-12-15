# CSMatching (مطابقة العملاء الميدانية)

مشروع بسيط لمساعدة **القائم بالمطابقة** على:
- تسجيل الدخول
- البحث عن العملاء المسموح له بهم حسب `Warehouse Group`
- عرض بيانات العميل من Google Sheet (ملف قاعدة العملاء - قراءة فقط)
- تسجيل المطابقة (مع حساب الفرق وحالة المطابقة تلقائيًا)
- حفظ **سجل جديد لكل مطابقة** في ملف Google Sheet جديد خاص بالتطبيق

## المكونات
- واجهة ويب ثابتة: GitHub Pages (`index.html`, `css/`, `js/`)
- Google Sheets (مفصولان):
  - ملف قاعدة العملاء (موجود وكبير): قراءة فقط
  - ملف التطبيق الجديد: `Users` + `Match_Log`
- API: Google Apps Script Web App (`apps-script/Code.gs`)

## القرار المعماري (المهم)
لتجنب إثقال ملف قاعدة العملاء (الذي يحتوي حركات وبيانات كبيرة):
- **لا يتم الكتابة** في ملف قاعدة العملاء
- يتم إنشاء **ملف شيت جديد للتطبيق** لتخزين:
  - `Users`
  - `Match_Log`
- السكربت يقرأ العملاء من ملف قاعدة العملاء، ويكتب السجلات في ملف التطبيق

## ملفات Google Sheets

### 1) ملف قاعدة العملاء (موجود - قراءة فقط)
- رابط الملف:
  https://docs.google.com/spreadsheets/d/1U5mxsJIKZ_eVMlEgSZQBuBNJUEH7zX4Z/edit?gid=836823289#gid=836823289
- تبويب العملاء: `قاعده عملاء الشركه`

### 2) ملف التطبيق الجديد (مقترح: `CSMatching_App`)
تبويبات مطلوبة:
- `Users`
- `Match_Log`

#### أعمدة مقترحة لتبويب `Users`
- `username`
- `password` (MVP)
- `display_name`
- `warehouse_groups` (مثال: `WH1,WH2`)
- `is_active` (TRUE/FALSE)
- `role` (مثل `matcher`)
- `last_login_at` (اختياري)

> يمكن تشغيل الدالة `setupSheets()` من Apps Script لإنشاء `Users` و `Match_Log` داخل ملف التطبيق.

## قواعد العمل المعتمدة
- `Balance` = مديونية العميل بالسيستم
- الفرق = `مديونية العميل بالسيستم - رصيد الشركة لدى دفاتر العميل`
- حالة المطابقة = `مطابق` إذا كان `-1 < الفرق < 1` وإلا `غير مطابق`
- يتم حفظ سجل جديد لكل مطابقة
- لا يتم تعديل بيانات ملف قاعدة العملاء

## إعداد Google Apps Script (الوضع الموصى به)
### الخطوة 1: إنشاء ملف شيت جديد للتطبيق
- أنشئ ملف Google Sheet جديد (مثلاً: `CSMatching_App`)

### الخطوة 2: ربط Apps Script بملف التطبيق الجديد
1. افتح ملف التطبيق الجديد.
2. من القائمة: `Extensions` > `Apps Script`
3. أنشئ ملف سكربت وضع فيه محتوى `apps-script/Code.gs` من هذا المشروع.

### الخطوة 3: ضبط إعدادات الكود
في أعلى `Code.gs`:
- `CUSTOMERS_SPREADSHEET_ID` = ID ملف قاعدة العملاء الحالي
- `CUSTOMERS_SHEET_NAME` = `قاعده عملاء الشركه`
- `APP_SPREADSHEET_ID` = اتركه فارغًا `""` إذا كان السكربت مربوطًا (Bound) بملف التطبيق الجديد (موصى به)

### الخطوة 4: إعداد Script Properties (للأدمن فقط)
في مشروع Apps Script:
- `Project Settings` > `Script properties`
- أضف:
  - `ADMIN_PASSWORD` = (كلمة مرور الأدمن)

### الخطوة 5: تجهيز التبويبات
- شغّل `setupSheets()` مرة واحدة لإنشاء:
  - `Users`
  - `Match_Log`

### الخطوة 6: إضافة مستخدم دخول للموقع
أضف صفًا في تبويب `Users` (هذا هو حساب دخول الموقع، وليس ADMIN_PASSWORD):
- `username,password,display_name,warehouse_groups,is_active,role`

مثال:
`ahmed,123456,أحمد محمد,"WH1,WH2",TRUE,matcher`

### الخطوة 7: النشر
1. `Deploy` > `New deployment` (أول مرة) أو `Manage deployments` > `Edit` > `New version`
2. النوع: `Web app`
3. Execute as: `Me`
4. Who has access: حسب الاحتياج
5. انسخ رابط `/exec`

## ربط الواجهة بالـ API
افتح الملف `js/api.js` وضع رابط الـ Web App في:
```js
const API_BASE_URL = "https://script.google.com/macros/s/.../exec";
```

## التشغيل محليًا (للتجربة)
```powershell
cd D:\CSMatching
python -m http.server 8080
```
ثم افتح:
`http://localhost:8080`

## ملاحظات أمان مهمة
- بيانات المديونيات حساسة. يفضل تقييد الوصول للملف والمستخدمين.
- `ADMIN_PASSWORD` (في Script Properties) ليس حساب دخول الموقع.
- حسابات دخول الموقع تكون في تبويب `Users` بملف التطبيق.
- ملف قاعدة العملاء يُستخدم للقراءة فقط.

## ملفات المشروع
- `docs/TASKS.md` خطة التنفيذ والمتطلبات
- `index.html` واجهة النظام
- `css/styles.css` التنسيق
- `js/api.js` إعدادات واستدعاءات API
- `js/app.js` منطق الواجهة
- `apps-script/Code.gs` سكربت Google Apps Script
