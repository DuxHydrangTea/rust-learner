# Sổ tay Rust

Giáo trình tiếng Việt cho người chưa học kiến trúc máy tính. Bắt đầu bằng một phép cộng trong CPU, sau đó viết chương trình Rust, vẽ đường đi của dữ liệu, đọc lỗi trình biên dịch và xây công cụ dòng lệnh.

## Chạy trên máy

Dùng Node.js **24.16+** và npm. Để chạy ví dụ Rust, học theo hướng dẫn Cargo ở bài 02.01. Không cần cài Rust để chạy website.

```sh
cd ~/Projects/rust-learner
npm ci
npm run db:local
npm run dev -- --host 127.0.0.1
```

Mở địa chỉ Astro in ra. Thường là `http://127.0.0.1:4321/`; nếu cổng bận, Astro chọn cổng kế tiếp. Dự án chỉ cần D1 cục bộ trong `.wrangler/` và **không cần đăng nhập Cloudflare** để phát triển. Với bản web đang chạy nền, dùng `npx astro dev status` để xem địa chỉ; `npx astro dev stop` để dừng riêng máy chủ của dự án.

Bấm **Bắt đầu học**, thử giải bài trước khi xem đáp án, rồi **Đánh dấu đã học**. Trang chủ chọn bài chưa hoàn thành đầu tiên. Nhấn **Ctrl+K** (Mac: **⌘K**) để tìm tên, mô tả, thuật ngữ Anh – Việt hoặc số bài, không cần gõ dấu. Mục **Thuật ngữ** liên kết tới các giải thích chi tiết hơn.

## Chương trình học

| Chương | Nội dung thực hành |
|---|---|
| 01 · Máy tính từ bên trong | Lần theo thanh ghi, giải mã byte, phân biệt RAM và ổ đĩa, chạy lệnh. |
| 02 · Những dòng Rust đầu tiên | Dùng Cargo, biến, hàm, biểu thức và vòng lặp để thống kê thời gian học. |
| 03 · Dữ liệu và quyền sở hữu | Quan sát tràn số, stack và heap, move, copy, mượn dữ liệu và UTF-8. |
| 04 · Mô hình dữ liệu và xử lý lỗi | Thiết kế struct, enum, Option, Result và đọc nhật ký học theo dòng. |
| 05 · Thiết kế mã dùng lại | Viết hàm tổng quát, trait, lifetime, closure và iterator. |
| 06 · Từ thư viện tới công cụ CLI | Chia mô-đun, viết kiểm thử, đọc dữ liệu có đệm và trả lỗi có ngữ cảnh. |
| 07 · Đồng thời và bất đồng bộ | Luồng, kênh, Arc, Mutex, Future và bộ thực thi. |
| 08 · Rust ở tầng hệ thống | Bố trí bộ nhớ, giới hạn của mã an toàn, đo hiệu năng và dự án tổng hợp. |

## Thêm hoặc sửa bài

- **Nội dung** nằm ở `src/content/lessons/CC-BB-ten-bai.md`. `CC` là chương, `BB` là số thứ tự trong chương, cả hai đều có hai chữ số. Ví dụ `02-06-mo-rong-bai-tap.md`:

```md
---
title: "Mở rộng bài tập"
description: "Thử thêm một ca biên cho chương trình thống kê."
chapter: 2
order: 6
---

## Tình huống

Nếu đầu vào rỗng thì sao?
```

- **Tên và mô tả chương** ở `src/data/chapters.json`. Mã chương và số bài bắt đầu từ 1, liên tiếp; mỗi chương hiện cần ít nhất 5 bài. Thêm mục tra cứu ở `src/pages/thuat-ngu.astro` khi cần. Các mốc thời lượng là ước tính, chưa tính thời gian làm bài tập.
- **Tạo lại mục lục D1** với `npm run db:seed` sau khi thêm bài hoặc sửa thông tin. Lệnh tạo `scripts/seed.sql` từ Markdown và chạy UPSERT cục bộ. Không sửa tệp SQL sinh tự động. Seed lại giữ tiến độ. Đổi tên hoặc xóa tệp làm thay đổi ID: viết migration riêng để chuyển liên kết với `progress` trước, vì seed không tự xóa bản ghi cũ.
- **Xuất bản nội dung** cần build lại: các trang học là HTML tĩnh do Astro tạo, không đọc nội dung Markdown từ D1 lúc người học truy cập. D1 lưu `chapters`, `lessons` và `progress`. API động `/api/progress` kiểm tra ID bài và lưu tiến độ. Nếu D1 chưa sẵn sàng, vẫn đọc được bài, nhưng không thể lưu.
- **Quyền riêng tư**: trình duyệt nhận một cookie mã ngẫu nhiên HttpOnly, SameSite=Lax, tồn tại 365 ngày, bật Secure trên HTTPS. D1 lưu mã băm của mã này, ID các bài đã học và thời điểm đánh dấu. Không có tài khoản hoặc đồng bộ giữa thiết bị. Xóa cookie, đổi tên miền hoặc đổi giữa localhost và 127.0.0.1 sẽ cho ra hồ sơ khác, không tự xóa các bản ghi cũ. Trước khi công khai trên diện rộng, cân nhắc giới hạn tần suất API và chính sách dọn tiến độ cũ.

## Kiểm thử

```sh
npm test
npm run check
npm run build
npx wrangler deploy --dry-run
```

Khi dev server đang chạy, thay cổng bằng cổng thực tế:

```sh
npm run smoke -- http://127.0.0.1:4322
node scripts/seed.progress.mjs http://127.0.0.1:4322
```

Lệnh đầu đọc trang chủ, thuật ngữ, tất cả bài và API. Lệnh sau tạo hồ sơ thử độc lập, ghi và bỏ đánh dấu rồi kiểm tra cách ly. Cả hai chỉ nhận địa chỉ loopback.

## Đưa lên Cloudflare Workers + D1

Dự án cố định Astro 7, `@astrojs/cloudflare` 14 và Wrangler 4 bằng lockfile. Adapter 15 đổi công cụ cấu hình; không tự nâng cấp riêng adapter khi chưa chuyển cấu hình. Không upload riêng `dist/client`: API tiến độ cần mã Worker trong `dist/server`.

**Bản đang chạy:** [rust-learner.fakernguyen5831.workers.dev](https://rust-learner.fakernguyen5831.workers.dev). Worker và D1 đều mang tên `rust-learner`; API dùng binding `DB`. Hiện `wrangler.jsonc` đã trỏ `database_id` đến D1 này. `preview_database_id` toàn số 0 dành cho môi trường cục bộ, tách khỏi production. Hai môi trường không chia sẻ tiến độ.

### Cập nhật bản đang chạy

Dùng đúng tài khoản Cloudflare đã triển khai. Nếu phiên đăng nhập hết hạn, chạy `npx wrangler login` và xác nhận trong trình duyệt. Không tạo thêm D1 cho các lần cập nhật.

```sh
npx wrangler whoami
npm test
npm run check
npm run db:generate
npx wrangler d1 migrations apply DB --remote
npx wrangler d1 execute DB --remote --file=scripts/seed.sql
npm run deploy
```

`npm run deploy` build lại rồi chạy Wrangler. Mở URL được in ra, đánh dấu một bài, tải lại để xác nhận trạng thái còn nguyên, rồi bỏ dấu thử. Không chép dữ liệu học local lên server.

### Dựng bản riêng ở tài khoản khác

1. Chọn tên Worker và tên D1 chưa được dùng; dùng `npx wrangler deployments list --name <tên-Worker>` và `npx wrangler d1 list` để kiểm tra trước.
2. Chạy `npx wrangler d1 create <tên-D1> --update-config=false`. Dùng UUID vừa nhận cho `database_id` trong `wrangler.jsonc`; cập nhật `name` và `database_name`. Giữ binding là `DB` và `preview_database_id` cho local.
3. Chạy các bước trong mục cập nhật trên với cấu hình mới. Không dùng lại D1 của ứng dụng khác. UUID không phải khóa API; không đưa token hoặc tệp `.dev.vars` vào Git.

Tài liệu gốc: [Astro và Cloudflare](https://docs.astro.build/en/guides/integrations-guide/cloudflare/), [Cloudflare D1](https://developers.cloudflare.com/d1/get-started/), [The Rust Programming Language](https://doc.rust-lang.org/book/), [thư viện chuẩn Rust](https://doc.rust-lang.org/std/).
