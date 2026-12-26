# کارخانهٔ ویدیوهای کوتاهِ «دور: هلندی» (`@dour_nl`) — راهنمای مشترک Antigravity + Claude

این پوشه سیستم تولید، رندر و انتشارِ ویدیوهای کوتاهِ عمودی (`۹:۱۶`) آموزش زبان هلندی برای کانال **`@dour_nl`** است.

## قواعد اجباری پیش از ساخت هر ویدیوی تازه
1. اول [`LEARNINGS.md`](./LEARNINGS.md) را بخوان (آخرین یافته‌های واقعی از آمار و کامنت‌های مخاطبان).
2. سپس [`STYLE_BIBLE.md`](./STYLE_BIBLE.md) را بخوان (قانون عدم‌تکرار در ۴ بُعد: سبک، پالت ۴ رنگ سانزو وادا، فونت، و صدا/سینستزیا + آزمون مفهومِ ۶ سؤالی با حداقل نمرهٔ ۹ از ۱۲).
3. از [`YOUTUBE_OS.md`](./YOUTUBE_OS.md) پیروی کن (اول آموزش واقعیِ هلندی مبتنی بر `data/decks/nl.json` و `src/engine/trainingWheels/languages/nl.ts`، بعد معرفیِ نرمِ اپ «دور: زبان» فقط در ۵–۷ ثانیهٔ آخر).

## دستور رندر ویدیو (`720x1280` H.264/AAC)
1. فایل قسمت را در `youtube/episodes/<slug>.json` بساز.
2. ۴ تصویر `۹:۱۶` بدون متن (`zero text`) را در `youtube/media/<slug>/s1.jpg..s4.jpg` قرار بده.
3. اجرا کن:
   ```bash
   node youtube/render_short.mjs <slug>
   ```
   خروجی در `youtube/film/<slug>.mp4` آماده می‌شود.

## انتشار در `@dour_nl` از طریق Zapier
- **شناسهٔ اتصال اختصاصی (`connection_id`):** `0294d78b-6c12-828e-8a09-5cae916560fa`
- **Channel ID:** `UCwCsc2pSS2CIpwQBL5_UDnQ`
- همیشه `connection_id` را صریح بفرست تا با کانال پیش‌فرض دانش‌سرا (`@daneshsara_ir`) تداخل نکند.
