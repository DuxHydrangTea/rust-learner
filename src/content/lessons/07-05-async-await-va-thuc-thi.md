---
title: "Ghép async và await với bộ thực thi một tác vụ"
description: "Lần theo điểm tạm dừng, hiểu giới hạn của bộ thực thi tối giản và phân biệt chờ I/O với công việc nặng CPU."
chapter: 7
order: 5
---

## Có hai dấu await, liệu có chạy cùng lúc?

Một màn hình nhận số đo sáng và chiều. Kỹ sư đổi cả hai hàm sang `async` và thấy thời gian chờ vẫn dài như cũ. Để điều tra, ta sẽ bỏ đồng hồ đi. Chỉ cần xem **thứ tự các dòng log** để biết hai công việc có cùng tiến triển hay không.

Trước khi xem giải thích, chọn một trong hai chuỗi: `bắt đầu sáng → bắt đầu chiều → xong sáng → xong chiều` hoặc `bắt đầu sáng → xong sáng → bắt đầu chiều → xong chiều`. Đếm xem vòng lặp ngoài phải gọi `poll` mấy lần nếu mỗi nguồn cố ý nhường một lần.

Hãy hình dung bạn yêu cầu số đo sáng, đợi xong rồi mới yêu cầu số đo chiều. Viết hai dòng `.await` liên tiếp diễn đạt đúng trình tự đó. Bản thân cú pháp không tự khiến hai lần đo chồng lên nhau. Muốn nhiều công việc tiến triển đồng thời, phải có cơ chế giữ và thăm dò nhiều future đang chờ.

Để thấy phần việc của bộ thực thi, sau đây là một bản chỉ hỗ trợ **một tác vụ gốc**, dùng hoàn toàn thư viện chuẩn. Chạy với Rust edition 2024. Không dùng nó thay cho runtime phục vụ nhiều kết nối.

## Đánh thức một luồng đang đỗ

```rust
use std::{
    future::{Future, poll_fn},
    sync::Arc,
    task::{Context, Poll, Wake, Waker},
    thread,
};

struct BaoThuc(thread::Thread);
impl Wake for BaoThuc {
    fn wake(self: Arc<Self>) { self.0.unpark(); }
}

fn doi<F: Future>(viec: F) -> F::Output {
    let chuong = Waker::from(Arc::new(BaoThuc(thread::current())));
    let mut cx = Context::from_waker(&chuong);
    let mut f = std::pin::pin!(viec);
    loop {
        match f.as_mut().poll(&mut cx) {
            Poll::Ready(x) => return x,
            Poll::Pending => thread::park(),
        }
    }
}

async fn doc(ten: &str, x: i32) -> i32 {
    println!("Bắt đầu {ten}");
    let mut lan_dau = true;
    poll_fn(|cx| {
        if lan_dau {
            lan_dau = false;
            cx.waker().wake_by_ref();
            Poll::Pending
        } else {
            Poll::Ready(())
        }
    }).await;
    println!("Xong {ten}");
    x
}

fn main() {
    let viec = async {
        let a = doc("sáng", 21).await;
        let b = doc("chiều", 29).await;
        a + b
    };
    println!("Đã tạo future");
    println!("Tổng {}", doi(viec));
}
```

```text
Đã tạo future
Bắt đầu sáng
Xong sáng
Bắt đầu chiều
Xong chiều
Tổng 50
```

`poll_fn` bọc một closure thành future. Ở lượt đầu, closure hẹn lượt sau rồi nhường quyền điều khiển. Khi future con chưa sẵn sàng, `.await` khiến future cha cũng có thể trả `Pending`. Các biến cần dùng sau điểm tạm dừng được giữ trong trạng thái của future, không cần giữ nguyên toàn bộ chuỗi lời gọi như lúc một luồng bị chặn.

## Ba lần thăm dò cho hai lần nhường

Thử đếm thật: chèn `println!("Hỏi tác vụ gốc");` ngay trước `match f.as_mut().poll(&mut cx)` rồi chạy lại `cargo run --quiet`. Trong ví dụ có hai future con, nhưng `doi` chỉ cầm một tác vụ gốc. Vì thế số lần in dòng mới là **ba**, không phải hai hoặc bốn.

| Lượt | Việc xảy ra trong cùng lần gọi | Còn cần nhớ sau khi trả về |
| --- | --- | --- |
| 1 | In “Bắt đầu sáng”, future con báo chuông rồi trả `Pending` | Việc sáng đã đặt `lan_dau = false` |
| 2 | In “Xong sáng”, nhận 21 và **tiếp tục ngay** đến “Bắt đầu chiều”, lại `Pending` | Giữ `a = 21` và trạng thái của việc chiều |
| 3 | In “Xong chiều”, nhận 29, cộng rồi trả `Ready(50)` | Không còn việc phải đợi |

Để nhận ra điểm ngắt thật sự, trong `doc` hãy thay `let mut lan_dau = true;` bằng `let mut lan_dau = false;`. Hai dấu `.await` con bên trong hai lần gọi vẫn có mặt, song công việc đã sẵn sàng ngay. Chương trình chỉ cần **một lần** thăm dò tác vụ gốc. Lưu lại hai nhật ký rồi khôi phục `true` cho bài tập.

Ở đây, không có số đo nào đến từ mạng. `poll_fn` tự nhường để việc đổi trạng thái có thể quan sát được. Một hàm đọc tệp chặn luồng đặt trong `async fn` sẽ vẫn chặn khi chạy đến nó. Một future I/O thật cần phối hợp với cơ chế báo sẵn sàng của hệ điều hành hoặc một lớp chạy tác vụ chặn riêng.

## Tín hiệu đến trước khi ngủ thì sao?

`unpark` cấp một tín hiệu cho luồng chỉ định. Nếu tín hiệu đến trước `park`, lần `park` tiếp theo có thể dùng nó và trở về ngay. Nhiều tín hiệu không nhất thiết được đếm riêng. `park` cũng có thể tự trở về, bởi vậy vòng lặp luôn kiểm tra lại future thay vì kết luận “đã thức là đã xong”.

Bản minh họa giả định không có mã khác cùng sử dụng tín hiệu đỗ của luồng này. Nó không có bộ hẹn giờ, cơ chế theo dõi socket, lịch chạy nhiều tác vụ hay cách cô lập tác vụ chậm. Đưa một phép tính CPU kéo dài vào `poll` sẽ giữ luồng bận, khiến các công việc khác trên cùng luồng không được phục vụ.

## Bài tập: tạo cả hai trước, rồi thử đổi cách thăm dò

Đổi phần trong khối `async` ở `main` thành `let a = doc("sáng", 21); let b = doc("chiều", 29); a.await + b.await`. Hãy thử làm cho dòng “Bắt đầu chiều” xuất hiện trước “Xong sáng” mà kết quả vẫn là 50. Không thêm luồng và không thay đổi hàm `doc`.

<details>
<summary>Gợi ý 1: tạo không có nghĩa là thăm dò</summary>

Chỉ tách phần tạo future ra khỏi `.await` chưa đủ. Toán hạng bên trái `a.await` vẫn phải cho ra giá trị trước khi chương trình thăm dò `b`. Dùng `poll_fn` để tự hỏi cả hai con trong cùng một lượt.

</details>

<details>
<summary>Gợi ý 2: một bên xong trước thì cất câu trả lời ở đâu?</summary>

Hai biến `Option<i32>` giữ kết quả riêng. Chỉ `poll` đứa con nào chưa có đáp án. Khi cả hai biến đều chứa số mới cộng. Dùng chính `Context` của tác vụ cha để chuông con có thể báo về đúng nơi.

</details>

<details>
<summary>Lời giải: thay riêng hàm main, giữ nguyên các hàm phía trên</summary>

```rust
fn main() {
    let mut sang = std::pin::pin!(doc("sáng", 21));
    let mut chieu = std::pin::pin!(doc("chiều", 29));
    let (mut a, mut b) = (None, None);
    let ca_hai = poll_fn(|cx| {
        if a.is_none() {
            if let Poll::Ready(x) = sang.as_mut().poll(cx) {
                a = Some(x);
            }
        }
        if b.is_none() {
            if let Poll::Ready(y) = chieu.as_mut().poll(cx) {
                b = Some(y);
            }
        }
        match (a, b) {
            (Some(x), Some(y)) => Poll::Ready(x + y),
            _ => Poll::Pending,
        }
    });
    println!("Tổng {}", doi(ca_hai));
}
```

Kết quả là `Bắt đầu sáng`, `Bắt đầu chiều`, `Xong sáng`, `Xong chiều` và `Tổng 50`. Lượt thứ nhất khởi động cả hai, lượt thứ hai nhận đủ hai số. Để thử tình huống lệch nhịp, chỉ cho buổi chiều nhường bằng `let mut lan_dau = ten == "chiều";`. Buổi sáng kết thúc ngay trong lượt đầu; biến `a` giữ 21 nên lượt sau không hỏi lại future đã xong.

Đây là đồng thời trên một luồng, không phải hai nhân CPU làm toán song song. Với ứng dụng thật, hãy chọn cơ chế ghép future có sẵn trong thư viện đang dùng thay vì tự duy trì đoạn điều phối này. Nếu thời gian nằm ở khâu tính toán nặng, xem lại cách chia việc ở [bài về luồng](/bai/07-01-luong-va-pham-vi/).

</details>

Đọc thêm: [Future và cú pháp async](https://doc.rust-lang.org/book/ch17-01-futures-and-syntax.html) và [thread::park](https://doc.rust-lang.org/std/thread/fn.park.html).
