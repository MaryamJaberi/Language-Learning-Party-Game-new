# قواعد مشترک برای همهٔ ابزارها (Antigravity، Google AI Studio، Claude)

این فایل را هر ابزار هوش مصنوعی که روی «دور: زبان» کار می‌کند باید اول بخواند.

## یک مخزن اصلی

- مخزن اصلی و منبع حقیقت: `MaryamJaberi/Language-Learning-Party-Game-new`، شاخهٔ `main`.
- Google AI Studio مخزن جداگانهٔ خودش را دارد: `MaryamJaberi/Language-Learning-Party-Game-studio`. گردش‌کار `.github/workflows/aistudio-sync.yml` آن را هر ۳۰ دقیقه با مخزن اصلی همگام می‌کند:
  تغییر AI Studio → PR با شاخهٔ `from-aistudio` در مخزن اصلی؛ و `main` مخزن اصلی → `main` مخزن AI Studio.
- تاریخچهٔ مخزن AI Studio هرگز با مخزن اصلی ادغام نمی‌شود (کلید امضای قدیمی در آن است)؛ فقط محتوا جابه‌جا می‌شود. روی مخزن AI Studio مستقیم کار نکن.
- Antigravity و Claude مستقیم روی مخزن اصلی کار می‌کنند.

## روش کار

1. پیش از شروع، آخرین `main` را بگیر (`git pull`).
2. برای هر کار یک شاخهٔ تازه بساز (`feature/...` یا `fix/...`)، نه کار مستقیم روی `main`.
3. پیش از push: `npm run build` باید بدون خطا تمام شود و `npm test` نباید تست ردشدهٔ تازه‌ای اضافه کند.
4. تغییر را با Pull Request به `main` بفرست. merge را مریم انجام می‌دهد.
5. فایلی را بدون پرسیدن پاک نکن.

## داده‌ها

- داده‌های خام بازی در پوشهٔ گوگل‌درایو پروژه است؛ دادهٔ تمیزشده در پوشهٔ `data/` و فایل‌های `*Data.ts` می‌نشیند.
- محتوای تازه نباید چیزی را که در فایل‌های سطح‌بندی‌شدهٔ A1 تا C1 هست تکرار کند.
- سطح‌ها بر اساس CEFR هستند، از جمله سطح‌های میانی مثل A1+.

## امنیت

- هیچ کلید، توکن یا رمزی وارد مخزن نمی‌شود (`.env` در `.gitignore` است). جزئیات در [SECURITY.md](SECURITY.md).

## زبان

- متن‌های رابط کاربری و توضیح‌های PR برای مریم به فارسی نوشته شوند.

## چرخهٔ شرکتیِ مشترک (Antigravity ↔ Claude)

- **دروازهٔ بی‌باگ بودن (CI):** روی هر PR به `main` گردش‌کار `.github/workflows/ci-quality-gate.yml` به‌صورت خودکار `tsc --noEmit`، `node scripts/audit-content-gaps.mjs --check`، `vitest run` و `npm run build` را اجرا می‌کند.
- **صف کمبود محتوا و عکس داستان‌ها:** اجرای `node scripts/audit-content-gaps.mjs` دو فایل مشترک را به‌روز می‌کند:
  - `data/content-gaps.json`: کمبودهای دیتابیس به تفکیک سطح CEFR و پوشش تصویر.
  - `data/card-images/story-briefs.json`: بریف‌های آمادهٔ Canva برای تصویرسازی داستان‌های کوتاه (`story_*.webp`). به محض افزودن تصویر به `public/data/card-images/` و `manifest.json`، نمایشگر داستان (`ShortStoriesView.tsx`) آن را خودکار نشان می‌دهد.
- **کاوش دنیای واقعی:** گزارش‌ها و پیشنهادهای اسلنگ/موقعیت/UX در `docs/explorer-inbox.md` ثبت می‌شوند؛ محتواهای تأییدشده با تست خودکار به اپ اضافه می‌شوند.
- **تله‌متری و بازخورد کاربران:** سرویس `src/services/telemetryService.ts` رفتار کاربر و خطاها را در وب و اندروید (گوگل‌پلی، کافه‌بازار، مایکت) در کالکشن‌های `telemetry_events` و `product_feedback` ثبت می‌کند و در پنل ادمین پروفایل قابل مشاهده است.
- **قانون صفر کردن موجودی باگ (Zero-Bug Inventory):** سرویس `src/services/bugInventoryService.ts` کرش‌های React، خطاهای chunk، خطاهای JS و خطاهای WebView اندروید را با اثرانگشت یکتا در `bug_reports` جمع می‌کند و در پنل ادمین (`AdminInsightsPanel.tsx`) به‌عنوان «موجودی باگ باز» نمایش می‌دهد. پیش از هر انتشار/آپدیت تازه، موجودی باگ باز باید بررسی، رفع و به **۰** رسانده شود.

