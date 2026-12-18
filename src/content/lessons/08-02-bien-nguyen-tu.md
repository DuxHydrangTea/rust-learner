---
title: "Atomic: phép tăng nào thật sự không bị mất?"
description: "Phân tích một lịch xen kẽ, chọn fetch_add cho bộ đếm độc lập và hiểu điều Relaxed không hứa."
chapter: 8
order: 2
---

## Hai người cùng ghi lên một bảng

Bảng đang ghi 7. Hai luồng đều đọc được 7, mỗi luồng cộng 1 rồi ghi lại 8. Đúng ra ta muốn 9. Điều đáng chú ý là tình huống này **vẫn có thể xảy ra** nếu mỗi lần đọc và ghi riêng lẻ đều là thao tác nguyên tử.

Trong bài này, ta cần đúng một bộ đếm tổng số mẫu. Không có trường dữ liệu nào khác phải được công bố cùng nó. Điều kiện đó quyết định liệu `Ordering::Relaxed` có đủ hay không.

## Tái hiện một lần mất mẫu, không cần gặp may

Nếu chỉ chạy hai luồng thật nhanh hàng nghìn lần, bạn có thể chẳng bao giờ nhìn thấy lỗi trên máy mình. Hãy thay sự may rủi bằng một điểm hẹn `Barrier`: người đến trước đợi người thứ hai. Đặt điểm hẹn **sau khi đọc, trước khi ghi** để chủ ý tạo ra tình huống khó. Dùng `SeqCst` cho cả hai thao tác, tức chọn thứ tự mạnh ngay từ đầu.

Trước khi chạy, ghi ra hai đáp án: mỗi luồng lấy giá trị nào vào biến riêng `cu`? Sau khi cùng rời điểm hẹn, lệnh ghi thứ hai có thấy kết quả phép cộng của lần ghi thứ nhất không?

```rust
use std::{
    sync::{Barrier, atomic::{AtomicUsize, Ordering::SeqCst}},
    thread,
};

fn main() {
    let dem = AtomicUsize::new(7);
    let hen = Barrier::new(2);
    thread::scope(|s| {
        for _ in 0..2 {
            s.spawn(|| {
                let cu = dem.load(SeqCst);
                hen.wait();
                dem.store(cu + 1, SeqCst);
            });
        }
    });
    println!("Sau hai lần ghi: {}", dem.load(SeqCst));
}
```

Lưu thành `src/main.rs` của dự án nháp và chạy `cargo run --quiet`. Đầu ra là `Sau hai lần ghi: 8`. Cả hai phép ghi đều thực hiện, nhưng cùng dùng một ảnh chụp cũ. Biến `cu` là số nguyên riêng của từng luồng, không phải một cửa sổ tự cập nhật theo `dem`. Tăng số người chờ của `Barrier` lên 3 mà chỉ có hai luồng gọi `wait` sẽ làm bài thử đứng yên; đừng dùng cách đó để “đồng bộ kỹ hơn”.

Bây giờ sửa chính ba dòng trong closure thành `hen.wait();` và `dem.fetch_add(1, SeqCst);`. Điểm hẹn vẫn phóng hai người cùng lúc về phía bộ đếm. Hãy chạy lại. Tại sao lần này kết quả là 9 dù chẳng có gì quy định ai thắng?

## Một thao tác đọc, sửa, ghi

```rust
use std::sync::atomic::{AtomicUsize, Ordering};
use std::thread;

fn main() {
    let dem = AtomicUsize::new(0);
    thread::scope(|s| {
        for _ in 0..4 {
            s.spawn(|| {
                for _ in 0..1_000 {
                    dem.fetch_add(1, Ordering::Relaxed);
                }
            });
        }
    });
    println!("Tổng: {}", dem.load(Ordering::Relaxed));
}
```

```text
Tổng: 4000
```

Bốn luồng cùng mượn một biến đếm. `fetch_add` là **một** phép cập nhật nguyên tử trên chính biến đó. Nó trả về giá trị *trước* lần tăng nếu ta cần dùng. Cuối phạm vi, các luồng đều đã kết thúc nên luồng chính mới đọc kết quả cuối cùng. Chương trình giả định đích hỗ trợ thao tác nguyên tử cỡ con trỏ, như các máy tính để bàn thông dụng.

## Vì sao thay bằng load rồi store lại sai?

Hãy xét một thứ tự hợp lệ nếu hai luồng đều chạy `load` rồi `store(cũ + 1)`:

| Bước | Luồng A | Luồng B | Giá trị |
| --- | --- | --- | --- |
| 1 | đọc 7 | | 7 |
| 2 | | đọc 7 | 7 |
| 3 | ghi 8 | | 8 |
| 4 | | ghi 8 | 8 |

Tăng mức sắp thứ tự của từng phép riêng lên `SeqCst` vẫn không gộp hai bước thành một. Đây là lỗi logic do xen kẽ thao tác, không phải một data race từ việc truy cập vùng nhớ không nguyên tử.

## Thứ tự và chi phí

`Relaxed` vẫn bảo đảm tính nguyên tử của phép cập nhật, nhưng không dùng được như một lời cam kết rằng dữ liệu **khác** đã sẵn sàng cho luồng đọc. Nếu bạn cần bàn giao cả một kết quả cùng tín hiệu “xong”, một kênh truyền hoặc một khóa có thể dễ kiểm chứng hơn. Với giao thức nguyên tử tự thiết kế, phải lập luận cụ thể về quan hệ giữa thao tác công bố và thao tác quan sát, chẳng hạn Release và Acquire tương ứng.

Các lõi CPU thường có bộ nhớ đệm riêng. Nhiều luồng liên tục ghi vào cùng một vị trí có thể tạo chi phí đồng bộ giữa các bộ đệm. Không có `Mutex` không đồng nghĩa với không có tranh chấp. `fetch_add` còn quay vòng khi tràn số, nên quy tắc nghiệp vụ cần giới hạn hoặc xử lý riêng.

## Hai hóa đơn cho cùng một con số

Hãy hình dung quầy phát số thứ tự: đọc xong mới viết lại như trước sẽ phát hai vé 7. Với `fetch_add`, một người nhận giá trị cũ 7, người còn lại nhận 8. Ta không đoán được ai nhận số nào; điều cần chứng minh là hai vé khác nhau khi chưa quay vòng. Mỗi phép cập nhật trên bộ đếm có một vị trí riêng trong thứ tự thay đổi của nó. Đây là một cam kết về kết quả quan sát được, không nhất thiết là một lệnh CPU duy nhất trên mọi kiến trúc.

Một người có vé 8 có quyền khẳng định “người lấy vé 7 đã xử lý xong mẫu” không? Không. Phát vé và làm xong công việc là hai sự kiện riêng. Ngay cả một bộ đếm chính xác cũng có thể đo sai nghiệp vụ nếu ta đặt lệnh tăng sai chỗ. Với số mẫu *xử lý thành công*, tăng sau bước kiểm tra và ghi nhận kết quả.

## Bài tập: giảm số lần cập nhật

Bốn lô, mỗi lô chứa 1.000 mẫu được đánh số 0–999. Cứ đến số chia hết cho 10 thì dữ liệu không hợp lệ, kể cả số 0. Chỉ đếm mẫu hợp lệ. Yêu cầu: 3.600 mẫu, đúng bốn lần cập nhật chung và không dùng khóa. Trong lúc chạy, một người đọc có thể thấy tổng 1.350 được không?

<details>
<summary>Gợi ý: kiểm tra quy tắc trên dãy ngắn</summary>

Với các số từ 0 đến 9 chỉ có số 0 bị loại. Một lô 1.000 số gồm 100 nhóm như vậy. Mỗi luồng tự lọc rồi dùng `count()` trước khi ghi vào biến chung.

</details>

<details>
<summary>Lời giải: kết quả cuối và những gì màn hình có thể thấy</summary>

```rust
use std::{sync::atomic::{AtomicUsize, Ordering::Relaxed}, thread};

fn main() {
    let dem = AtomicUsize::new(0);
    thread::scope(|s| {
        for _ in 0..4 {
            s.spawn(|| {
                let dat = (0..1_000).filter(|i| i % 10 != 0).count();
                dem.fetch_add(dat, Relaxed);
            });
        }
    });
    assert_eq!(dem.load(Relaxed), 3_600);
    println!("Hợp lệ: {}", dem.load(Relaxed));
}
```

Bạn cần thấy `Hợp lệ: 3600`. Mỗi cập nhật cộng 900, nên 1.350 không thể là giá trị của biến trong ví dụ này. Quan sát viên có thể bỏ qua một số mốc và không nhìn thấy tiến triển trong phần lớn thời gian xử lý lô. Nếu bảng hiển thị cần mịn hơn, thử gom 100 mẫu mỗi lần và tính lại số lần tranh chấp.

Nếu chỉ quan tâm tổng cuối, vẫn còn cách đơn giản hơn: trả `dat` qua `join` và cộng ở luồng chính. Trước khi chọn mức sắp thứ tự cho atomic, hãy tự hỏi có cần cập nhật chung trong khi chạy hay không.

</details>

Đọc thêm: [AtomicUsize](https://doc.rust-lang.org/std/sync/atomic/struct.AtomicUsize.html) và [Ordering](https://doc.rust-lang.org/std/sync/atomic/enum.Ordering.html).
