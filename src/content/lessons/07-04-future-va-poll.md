---
title: "Future hoạt động ra sao trước khi có runtime?"
description: "Tự quan sát Pending, Ready và Waker để hiểu vì sao gọi hàm async chưa thực sự chạy phần thân."
chapter: 7
order: 4
---

## Phiếu hẹn thay vì một luồng mới

Bạn giao yêu cầu tra cứu, nhận lại một phiếu hẹn. Phiếu chưa phải kết quả, cũng không tự tạo thêm nhân viên. Một `Future` biểu diễn công việc có thể cho kết quả về sau. Khi gọi `async fn`, Rust tạo future; phần thân của hàm chưa bắt đầu chạy chỉ vì bạn vừa gọi nó.

Hôm nay ta dựng một future chỉ biết nhường lượt đúng một lần để thấy việc chuyển trạng thái bằng mắt. Đây là mô hình giảng giải, không phải ví dụ về chờ mạng thực.

## Một phòng chờ với hai kiểu thông báo

Hình dung trạm đo nhắn “tôi đã có thể trả lời câu hỏi mới” thay vì gửi thẳng số đo. Khi đó hệ thống có ba vai:

| Vai | Trong chương trình | Điều không nên ngộ nhận |
| --- | --- | --- |
| Người biết trạng thái | `Future` | Không tự chạy chỉ vì đã tạo |
| Người thử hỏi | Bộ thực thi gọi `poll` | Không cần hỏi liên tục khi chưa sẵn sàng |
| Chuông báo | `Waker` | Đánh thức tác vụ, không chuyển số đo và không cam kết hoàn tất |

Đừng hiểu mô hình đó theo nghĩa mọi công việc đều chết đứng trong lúc chờ. Một thiết bị hoặc hệ điều hành có thể tiếp tục làm việc sau khi được yêu cầu. Phần Rust bên trong future không chạy tiếp giữa hai lần được thăm dò. Khi có tín hiệu, chính bên điều phối quyết định thời điểm gọi lại `poll`.

**Dự đoán:** với mã bên dưới, hãy viết xuống ba dòng đầu ra, kể cả thứ tự. Tại sao chuông có thể reo ngay trong lần hỏi đầu tiên, trước cả khi người hỏi ghi lại câu trả lời? Để thử, dùng một dự án Cargo nháp với edition 2024, thay `src/main.rs` rồi chạy `cargo run --quiet`.

## Tự thăm dò hai lần

```rust
use std::{
    future::Future,
    pin::Pin,
    sync::Arc,
    task::{Context, Poll, Wake, Waker},
};

struct Chuong;
impl Wake for Chuong {
    fn wake(self: Arc<Self>) { println!("Xin một lượt mới"); }
}

struct Nhuong(bool);
impl Future for Nhuong {
    type Output = u32;
    fn poll(mut self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<u32> {
        if self.0 {
            Poll::Ready(42)
        } else {
            self.0 = true;
            cx.waker().wake_by_ref();
            Poll::Pending
        }
    }
}

fn main() {
    let chuong = Waker::from(Arc::new(Chuong));
    let mut cx = Context::from_waker(&chuong);
    let mut viec = Box::pin(Nhuong(false));
    println!("Lần 1: {:?}", viec.as_mut().poll(&mut cx));
    println!("Lần 2: {:?}", viec.as_mut().poll(&mut cx));
}
```

```text
Xin một lượt mới
Lần 1: Pending
Lần 2: Ready(42)
```

Ở lượt đầu, `Nhuong` đổi cờ, báo cho bên điều phối biết có thể lên lịch một lượt mới, rồi trả `Pending`. `println!` chỉ in kết quả sau khi biểu thức đối số đã được tính, nên tiếng chuông xuất hiện trước dòng “Lần 1”. Ở lượt tiếp theo cờ đã bật, future trả `Ready(42)`. Không gọi `poll` lại sau khi nhận `Ready`: giao diện không bảo đảm lần gọi tiếp sẽ trả cùng kết quả.

## Bốn thành phần trong chữ ký

- `Future::Output` là kiểu kết quả cuối cùng.
- `Poll` cho biết đã có kết quả hay cần trả quyền điều khiển.
- `Context` mang `Waker` của tác vụ. Một nguồn sự kiện thật có thể giữ bản sao waker mới nhất và đánh thức khi dữ liệu đến.
- `Pin<&mut Self>` cho phép làm việc với future cần địa chỉ ổn định. `Nhuong` chỉ chứa `bool`, tự thỏa `Unpin` nên ta sửa cờ trực tiếp. Không phải mọi future đều cho làm như vậy.

`Box::pin` dùng heap để giữ giá trị ở chỗ ổn định; cũng có thể ghim trên ngăn xếp bằng `std::pin::pin!`. Ghim không đồng nghĩa với bất biến nội dung hay tự động tạo luồng.

## Bóc tách một lần gọi dài

Đọc từ bên trái sang phải: `viec.as_mut()` tạo một lần mượn đã ghim, `poll(&mut cx)` dùng lần mượn ấy để hỏi tiếp, sau đó `println!` mới định dạng giá trị trả về. Hai lần gọi dùng **cùng** một `Nhuong` chứ không bắt đầu hai lần. Thử đổi cách vẽ nó từ một hàm thành một máy chuyển trạng thái:

```text
Nhuong(false)
    │ poll: đặt cờ true, gọi wake_by_ref(), trả Pending
    ↓
Nhuong(true)
    │ poll: trả Ready(42)
    ↓
Đã xong: bên gọi không được dựa vào việc poll lại
```

Nếu thay `Box::pin(Nhuong(false))` bằng `Box::pin(Nhuong(true))`, hãy xóa dòng gọi lần 2 trước khi chạy: lần 1 đã ra `Ready(42)` và không có tiếng chuông. Cùng một chữ ký `poll` nhưng đôi khi câu trả lời có sẵn ngay từ đầu. Đây là chi tiết sẽ giải thích vì sao một dòng `.await` không nhất thiết tạm dừng chương trình.

## Bài tập: vì sao chuông là cần thiết?

Thử xóa riêng dòng `cx.waker().wake_by_ref();` trong ví dụ đầu và chạy lại hai lượt như cũ. Bạn có thể thấy cảnh báo tham số `cx` không dùng. Nếu lần 2 vẫn cho ra 42, vậy có nên bỏ hẳn chuông để tiết kiệm công việc?

<details>
<summary>Gợi ý: ai đã viết lệnh thăm dò thứ hai?</summary>

`main` gọi tay đúng hai lần, kể cả khi chuông không báo. Ta cần một thí nghiệm trong đó lần thăm dò sau phụ thuộc vào tín hiệu và không có vòng chờ vô hạn nếu tín hiệu bị quên.

</details>

<details>
<summary>Lời giải: mô phỏng một hàng đợi chỉ có một tác vụ</summary>

Chạy chương trình độc lập dưới đây. `co_lich` được đặt thành `true` để cấp lượt đầu. Mỗi lần đọc và xóa cờ, chỉ thăm dò nếu vừa có một lượt đã đăng ký. Dùng một biến chia sẻ an toàn để thỏa yêu cầu của `Wake`; bài về nguyên tử sẽ giải thích kỹ hơn. Đây là mô hình đồng bộ một luồng, không phải một bộ thực thi tổng quát.

```rust
use std::{
    future::{Future, poll_fn},
    sync::{Arc, atomic::{AtomicBool, Ordering::SeqCst}},
    task::{Context, Poll, Wake, Waker},
};

struct Chuong(AtomicBool);
impl Wake for Chuong {
    fn wake(self: Arc<Self>) { self.0.store(true, SeqCst); }
}

fn thu(bao: bool) {
    let co_lich = Arc::new(Chuong(AtomicBool::new(true)));
    let w = Waker::from(Arc::clone(&co_lich));
    let mut cx = Context::from_waker(&w);
    let mut luot = 0;
    let mut f = std::pin::pin!(poll_fn(|cx| {
        luot += 1;
        if luot == 1 {
            if bao { cx.waker().wake_by_ref(); }
            Poll::Pending
        } else {
            Poll::Ready(42)
        }
    }));
    while co_lich.0.swap(false, SeqCst) {
        if let Poll::Ready(x) = f.as_mut().poll(&mut cx) {
            println!("Nhận: {x}");
            return;
        }
    }
    println!("Chưa có lịch gọi lại");
}

fn main() { thu(false); thu(true); }
```

Kết quả lần lượt là `Chưa có lịch gọi lại` và `Nhận: 42`. Nhánh `false` cố tình minh họa thiếu sót: đã trả `Pending` dù không hề thu xếp cách đánh thức. Nhánh `true` báo trước khi trả về nên cờ đã sẵn sàng cho vòng sau. Nếu chưa có sự kiện bên ngoài mà cứ tự đánh thức mãi, bộ thực thi có thể quay vòng làm nóng CPU thay vì đợi. Khi chờ I/O thật, cần đăng ký waker phù hợp với lần thăm dò mới nhất và tránh bỏ lỡ tín hiệu lúc chuyển sang trạng thái chờ.

</details>

Đọc thêm: [Hợp đồng của Future::poll](https://doc.rust-lang.org/std/future/trait.Future.html) và [Wake](https://doc.rust-lang.org/std/task/trait.Wake.html).
