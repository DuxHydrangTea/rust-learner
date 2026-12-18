---
title: "Arc và Mutex: bảo vệ một thay đổi trọn vẹn"
description: "Hiểu hai vai trò riêng của chia sẻ quyền sở hữu và khóa, rồi tránh tách một giao dịch thành hai lần khóa."
chapter: 7
order: 3
---

## Một bảng thống kê được nhiều luồng cập nhật

Màn hình hiển thị hai lần đo 10 °C, 20 °C, tức trung bình 15 °C. Một lô mới gồm 30 °C và 40 °C vừa về. Màn hình nháy **50 °C** rồi trở lại 25 °C. Không một mẫu nào quá 40 °C. Đừng vội tìm lỗi ở cảm biến: thử tự tạo ra con số 50 bằng cách cộng đúng mà chia nhầm.

Có hai trường `so_mau` và `tong`. Nếu một luồng thêm vào tổng rồi nhả khóa trước khi tăng số mẫu, người đọc có thể tính trung bình từ hai thời điểm khác nhau. Dữ liệu có thể không gặp tranh chấp bộ nhớ mà nghiệp vụ vẫn sai.

Mục tiêu của bài là đặt khóa quanh **toàn bộ thay đổi cần nhất quán**. Bạn cũng sẽ biết khi nào không cần dùng `Arc` hoặc thậm chí không cần dùng khóa nào cả.

## Điều tra trước khi sửa

Tạm giữ lời giải sau cánh cửa dưới đây. Trên giấy, kẻ hai cột số mẫu và tổng. Ban đầu là `(2, 30)`. Hãy thử thêm lô mới bằng hai phép gán riêng và đặt một lần đọc xen giữa chúng.

<details>
<summary>Khoảnh khắc nào cho ra 50 °C?</summary>

| Lúc | Thao tác | Cặp số hiển thị | Trung bình |
| --- | --- | --- | --- |
| A | Đã xử lý lô một | (2, 30) | 15 |
| B | Cộng tổng lô hai, nhả khóa | (2, 100) | **50** |
| C | Màn hình khóa, đọc cả hai trường | (2, 100) | **50** |
| D | Tăng số mẫu thêm 2 | (4, 100) | 25 |

Đổi thứ tự, tăng số mẫu trước, có cứu được không? Bạn nhận `30 / 4 = 7,5`. Vẫn nằm ngoài khoảng 10–40, và vẫn sai. Thứ tự hai câu lệnh không thay thế được việc cập nhật chúng thành một khối không lộ trạng thái dở dang.

</details>

Quy tắc không được phá ở các điểm quan sát gọi là **bất biến**. Ở đây, tổng và số lượng phải mô tả *chính cùng một tập mẫu*. Người xem cũng có phần trách nhiệm: nếu đọc tổng trong lần khóa thứ nhất rồi đọc số mẫu trong lần khóa thứ hai, một lô mới vẫn có thể chen giữa.

Thay mã trong chương trình Cargo nháp bằng ví dụ sau. Trước `cargo run --quiet`, thử đánh dấu điểm bắt đầu và kết thúc của quyền truy cập riêng vào `Bang`. Đoán xem câu lệnh `join` khóa bảng hay chỉ đợi công việc hoàn tất.

## Bộ đếm dùng chung

```rust
use std::sync::{Arc, Mutex};
use std::thread;

#[derive(Default)]
struct Bang {
    so_mau: u64,
    tong: i64,
}

fn main() {
    let bang = Arc::new(Mutex::new(Bang::default()));
    let mut viec = Vec::new();
    for lo in [[10_i16, 20], [30, 40], [50, 60]] {
        let chia_se = Arc::clone(&bang);
        viec.push(thread::spawn(move || {
            let tong_lo: i64 = lo.into_iter().map(i64::from).sum();
            let mut g = chia_se.lock().expect("khóa bị nhiễm lỗi");
            g.so_mau += 2;
            g.tong += tong_lo;
        }));
    }
    for v in viec { v.join().unwrap(); }
    let g = bang.lock().unwrap();
    println!("{} mẫu, tổng {}", g.so_mau, g.tong);
}
```

```text
6 mẫu, tổng 210
```

`Arc` đếm số chủ sở hữu bằng thao tác nguyên tử phù hợp để dùng giữa luồng. `Arc::clone` tạo thêm quyền sở hữu chung, không chép toàn bộ `Bang`. `Mutex` kiểm soát việc truy cập nội dung bằng một khóa loại trừ lẫn nhau. `lock` thành công trả về một đối tượng giữ khóa (guard). Guard ra khỏi phạm vi sẽ tự nhả khóa.

`Arc` một mình không biến kiểu dữ liệu bất kỳ thành an toàn khi dùng giữa luồng. `Send` cho biết có thể chuyển quyền sở hữu kiểu đó sang luồng khác; `Sync` cho biết có thể chia sẻ tham chiếu bất biến giữa các luồng một cách an toàn. Trình biên dịch kiểm tra các ràng buộc ấy cho tổ hợp kiểu thực tế.

## Thời gian giữ khóa quan trọng hơn số dòng mã

Từng luồng tính tổng lô **trước** khi khóa. Trong vùng khóa, nó chỉ cập nhật hai trường gần nhau. Giả sử chuyển thao tác đọc tệp hoặc in cả nghìn dòng vào sau `lock()`, những luồng khác phải xếp hàng dù không cần dùng tệp đó.

Nếu một luồng hoảng loạn khi đang giữ khóa, `Mutex` chuẩn có thể báo trạng thái poisoned ở lần khóa sau. Đây là tín hiệu cần xem xét bất biến, không phải cơ chế phục hồi tự động. Ví dụ dừng bằng `expect`. Muốn tiếp tục, phải có chiến lược kiểm tra hoặc xây lại trạng thái.

## Phòng gỡ lỗi: lấy ảnh chụp thay vì giữ cả chìa khóa

Tưởng tượng bạn phải in báo cáo qua một máy in chậm. Nếu biến `g` vẫn còn sống lúc in thì mọi luồng khác phải đợi. Dùng khối nhỏ để sao chép đúng hai số cần thiết rồi nhả khóa trước khi định dạng. Trong ví dụ gốc, thay hai dòng cuối trong `main` bằng đoạn này:

```rust
let (n, t) = {
    let g = bang.lock().unwrap();
    (g.so_mau, g.tong)
}; // g bị huỷ tại đây
if n != 0 {
    println!("Trung bình: {:.1}", t as f64 / n as f64);
}
```

Bạn sẽ thấy `Trung bình: 35.0` cho sáu số. Di chuyển nguyên khối chụp và in lên ngay trước vòng `join`. Bây giờ có thể chưa có lô nào, có thể cả ba đã xong, hoặc có thể chỉ lô cuối hoàn tất. Với dữ liệu nhỏ hiện tại, mọi trung bình được in phải nằm giữa 10 và 60. Kiểm tra khoảng là một cách tìm lỗi, **không chứng minh** cặp số nhất quán: 50 sai trong bảng ban đầu nhưng lại nằm trong khoảng rộng này.

Hãy nhìn từ góc độ chi phí. Khi có ba luồng, `Arc` trả lời “ai giữ cho bảng còn sống?”, `Mutex` trả lời “ai đang có quyền truy cập bên trong?”, còn `join` trả lời “công việc nào đã hoàn tất?”. Nếu không cần chia sẻ kết quả trung gian, liệu ta có thể bỏ hai công cụ đầu?

## Bài tập: bỏ hẳn khóa

Đổi chương trình để mỗi luồng trả về cặp số thống kê, chỉ cộng ở luồng chính. Một lô có thể dài bất kỳ, thậm chí rỗng. Dãy `[10, 20]`, `[]`, `[30, 40, 50, 60]` vẫn phải in `6 mẫu, tổng 210`.

<details>
<summary>Gợi ý: con số 2 đang ẩn giả định nào?</summary>

Không phải lô nào cũng có hai mẫu. Đọc `lo.len()` trước khi dùng hết `lo`. Giữ các tay cầm công việc vào `Vec` và chỉ gọi `join` trong vòng lặp thứ hai để các luồng có cơ hội cùng tiến triển.

</details>

<details>
<summary>Lời giải và một đánh đổi nghiệp vụ</summary>

```rust
use std::thread;

fn main() {
    let mut viec = Vec::new();
    for lo in [vec![10_i16, 20], vec![], vec![30, 40, 50, 60]] {
        viec.push(thread::spawn(move || {
            let n = lo.len();
            let t: i64 = lo.into_iter().map(i64::from).sum();
            (n, t)
        }));
    }
    let (mut dem, mut tong) = (0_usize, 0_i64);
    for v in viec {
        let (n, t) = v.join().unwrap();
        dem += n;
        tong += t;
    }
    assert_eq!((dem, tong), (6, 210));
    println!("{dem} mẫu, tổng {tong}");
}
```

Bản này không cần khóa, nhưng nếu công việc đầu tiên chậm thì vòng `join` chưa cập nhật số liệu của các lô sau dù chúng đã xong. Với bảng theo dõi trực tiếp, có thể để các luồng gửi từng cặp qua kênh và để một bên nhận giữ toàn bộ trạng thái. Nếu vẫn muốn chia sẻ bảng trong `thread::scope`, có thể mượn `&Mutex<Bang>` mà không cần `Arc`.

</details>

Đọc thêm: [Arc](https://doc.rust-lang.org/std/sync/struct.Arc.html) và [Mutex](https://doc.rust-lang.org/std/sync/struct.Mutex.html).
