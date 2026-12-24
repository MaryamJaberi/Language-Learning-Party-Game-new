# دور: زبان — بازی دورهمی یادگیری زبان

یک گوشی، چند نفر، یک زبان تازه. بازیکن‌ها دور هم می‌نشینند، گوشی دست‌به‌دست می‌چرخد و هر کس باید واژه یا جملهٔ روی صفحه را به زبانِ هدف بگوید یا حدس بزند. اول بازی است، بعد درس.

نسخهٔ زنده: https://maryamjaberi.github.io/Language-Learning-Party-Game/

## چه دارد

- بازی گروهی ۴، ۶ یا ۸ نفره با یک گوشی، و حالت تک‌نفره و دوئل
- 38 زبان در فهرست زبان‌ها (۱۷ زبان با بانک تمرین کامل)، با سطح‌بندی CEFR (از A0 تا C2، با سطح‌های میانی مثل A1+)
- کارت چالش و شمارندهٔ زنجیرهٔ پاسخ درست (فقط نمایشی، بدون امتیاز اضافه)
- آزمون تعیین سطح، مأموریت‌های روزانه و دیکشنری تصویری
- اتاق گروهی و دوئل آنلاین
- مرور واژه‌های اشتباه با جعبهٔ لایتنر و موتور سختیِ تطبیقی
- کار بدون اینترنت پس از اولین اجرا (PWA) و بستهٔ اندروید

## اجرا

```bash
npm install
npm run dev      # اجرای محلی
npm run build    # ساخت نسخهٔ نهایی
```

مربی هوش مصنوعی به سرور و کلید نیاز دارد؛ نسخهٔ گیت‌هاب بدون آن هم بازی می‌شود.

## تست‌ها

```bash
npm test             # ۶۴ فایل تست واحد و مسیر کاربر (vitest)
npm run test:rules   # قاعده‌های پایگاه‌داده؛ شبیه‌ساز Firestore باید روشن باشد
```

نتیجهٔ آخرین اجرا، تست‌های ردشده و تست‌های دستیِ انجام‌نشده: [STATUS.md](STATUS.md#known-bugs).

## Project docs (مستندات پروژه)

| سند | چه چیزی در آن است |
|---|---|
| [STATUS.md](STATUS.md) | وضعیت امروز با شمارش، بررسی‌شده با کد (انگلیسی) |
| [GOALS.md](GOALS.md) | هدف‌ها — تأییدشده (۴ دسامبر ۲۰۲۶) |
| [ROADMAP.md](ROADMAP.md) | نقشهٔ راه: مایل‌استون‌ها و کارها با تخمین ساعت کار |
| [docs/project-brief.fa.md](docs/project-brief.fa.md) | معرفی پروژه، تصمیم‌های قطعی، منتظر مریم |
| [docs/card-image-logic.md](docs/card-image-logic.md) | منطق تصویر کارت‌ها |
| [docs/learning-aids-log.md](docs/learning-aids-log.md) | یافته‌های علمی چرخ‌های کمکی |
| [docs/STATE_MACHINES.md](docs/STATE_MACHINES.md) | نقشهٔ ماشین‌های حالت (ناوبری و جریان بازی) |
| [docs/claude-code-prompt.md](docs/claude-code-prompt.md) | پرامپت شروع برای Claude Code |
| [AGENTS.md](AGENTS.md) | قاعده‌های همهٔ ابزارهای هوش مصنوعی |
| [CHANGELOG.md](CHANGELOG.md) | تغییرهای هر نسخه (انگلیسی) |
| [ARCHITECTURE_NOTES.md](ARCHITECTURE_NOTES.md) | معماری محتوا، تصویر، ضدتکرار و به‌روزرسانی اجباری (انگلیسی) |
| [content-drop/README.md](content-drop/README.md) | افزودن کارت و تصویر بدون تغییر کد (انگلیسی) |
| [redirect/README.md](redirect/README.md) | هدایت نشانی قدیمی `-new` (انگلیسی) |
| [PARTNERS.md](PARTNERS.md) | نقش‌های همکاری: بازبین بومی و میزبان آزمایش بازی |
| [public/privacy.html](public/privacy.html) | سیاست حریم خصوصی منتشرشده |
| [i18n/README.md](i18n/README.md) | چندزبانگی رابط |
| [android-studio-project/GOOGLE_PLAY_UPLOAD_GUIDE.md](android-studio-project/GOOGLE_PLAY_UPLOAD_GUIDE.md) | ساخت و انتشار نسخهٔ گوگل‌پلی |
| [data/card-images/README.md](data/card-images/README.md) · [scripts/card-images/README.md](scripts/card-images/README.md) · [assets-src/canva-base/README.md](assets-src/canva-base/README.md) | تصاویر کارت با Canva |

## امنیت

[SECURITY.md](SECURITY.md) را ببینید. هیچ کلید یا رمزی وارد مخزن نمی‌شود.

---

## دربارهٔ این پروژه (فارسی)

<div dir="rtl" align="right">

دور: زبان — بازی مهمانی چندنفرهٔ یادگیری زبان، با چرخ‌های کمکی دیداری و دیکشنری تصویری.

هدف، وضعیت امروز، تصمیم‌های قطعی، قدم بعدی و کارهای منتظر: [`docs/project-brief.fa.md`](docs/project-brief.fa.md)

</div>
