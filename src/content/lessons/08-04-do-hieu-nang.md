---
title: "Đo hiệu năng: đừng để vòng lặp đo nhầm thứ"
description: "Thiết kế phép đo có kiểm tra kết quả, phân biệt chi phí cấp phát với tính toán và đọc số liệu thận trọng."
chapter: 8
order: 4
---

## Một tranh luận có thể kiểm tra được

Bạn gửi cho đồng đội ảnh chụp “bản mới 4 ms, bản cũ 6 ms”. Họ hỏi: “4 ms cho *một lô* hay *một lần chạy*? Có tính lúc tạo dữ liệu không? Và bản 4 ms có trả về cùng đáp án không?” Nếu chưa trả lời được, đừng vội đổi mã đang chạy.

Bạn cần tổng bình phương của các số chẵn. Một người muốn lọc vào `Vec` rồi tính, người kia muốn gộp thành một lượt. Nếu chạy hai chương trình khác nhau trên hai tệp khác nhau, bạn đang đo cả tốc độ đọc tệp, thời gian khởi động lẫn cách viết thuật toán.

Đặt câu hỏi hẹp hơn: **khi dữ liệu đã ở trong RAM và chỉ cần một tổng, việc tạo danh sách trung gian ảnh hưởng thế nào trên máy này?** Trước khi so thời gian, cả hai phiên bản phải trả đúng cùng một giá trị.

## Dự đoán đường đi của bốn con số

Lấy mảng `[1, 2, 3, 4]`. Cả hai cách cùng phải cho `2² + 4² = 20`. Trên giấy, đánh một dấu mỗi lần thêm số vào vùng nhớ trung gian. Tạm coi trình biên dịch làm đúng các bước biểu diễn trong mã nguồn; đây là **giả thuyết để kiểm tra**, không phải bản đếm lệnh máy.

| Đang đọc | Cách có `Vec`: giữ lại gì? | Cách một lượt: tổng đến lúc này |
| --- | --- | --- |
| 1 | `[]` | 0 |
| 2 | `[2]` | 4 |
| 3 | `[2]` | 4 |
| 4 | `[2, 4]` | 20 |
| Hết dữ liệu | Duyệt `[2, 4]` để tính 20 | Đã xong |

Với dãy 0 đến 99.999, nếu `Vec` trung gian được tạo đúng như mô tả, nó chứa 50.000 số `u32`, tức 200.000 byte dữ liệu, chưa tính dung lượng dự phòng. Bản một lượt không cần giữ toàn bộ danh sách đó. Hãy ghi giả thuyết của bạn: kiểu nào ít thời gian hơn? Nếu thay tất cả đầu vào bằng số lẻ thì chi phí nào biến mất, chi phí nào còn nguyên?

## Một phép đo thăm dò

Đặt mã dưới vào `src/main.rs` và chạy `cargo run --release --quiet`:

```rust
use std::{hint::black_box, time::{Duration, Instant}};

fn co_dem(a: &[u32]) -> u64 {
    let chan: Vec<u32> = a.iter().copied().filter(|x| x % 2 == 0).collect();
    chan.into_iter().map(|x| u64::from(x).pow(2)).sum()
}

fn truc_tiep(a: &[u32]) -> u64 {
    a.iter().copied().filter(|x| x % 2 == 0)
        .map(|x| u64::from(x).pow(2)).sum()
}

fn do_thu(f: fn(&[u32]) -> u64, a: &[u32]) -> Duration {
    let bat_dau = Instant::now();
    for _ in 0..30 {
        black_box(f(black_box(a)));
    }
    bat_dau.elapsed()
}

fn main() {
    let a: Vec<u32> = (0..100_000).collect();
    assert_eq!(co_dem(&[1, 2, 3, 4]), 20);
    assert_eq!(co_dem(&a), truc_tiep(&a));
    for i in 0..6 {
        let (x, y) = if i % 2 == 0 {
            (do_thu(co_dem, &a), do_thu(truc_tiep, &a))
        } else {
            let y = do_thu(truc_tiep, &a);
            (do_thu(co_dem, &a), y)
        };
        println!("Lượt {i}: có đệm {x:?}, trực tiếp {y:?}");
    }
}
```

Kỳ vọng sáu dòng bắt đầu bằng `Lượt 0` đến `Lượt 5`, mỗi dòng có hai khoảng thời gian cho **30 lần gọi**. Không có số mili giây chuẩn để chép lại. Nếu một dòng hiện 6 ms cho cả lô thì ước lượng trung bình là 0,2 ms mỗi lần ở lượt đó, không phải 6 ms mỗi lần.

## Những yếu tố vừa kiểm soát

- Dữ liệu nguồn được tạo ngoài khoảng đo. Việc tạo `Vec` trong `co_dem` cố ý nằm **trong** khoảng đo, vì đó là chi phí đang cần đánh giá.
- `black_box` cố làm đầu vào và đầu ra khó bị trình tối ưu suy diễn loại bỏ. Đây là hỗ trợ tốt nhất có thể, không phải lời hứa về mã máy sinh ra.
- Hai phiên bản đổi thứ tự qua từng lượt để giảm thiên lệch từ việc luôn chạy trước. Khởi động bộ nhớ đệm, tác vụ nền, nhiệt độ CPU và thay đổi xung nhịp vẫn ảnh hưởng.
- Tổng bình phương chỉ được chứng minh vừa `u64` với bộ dữ liệu đang dùng: ngay cả 100.000 lần cộng một số nhỏ hơn `100000²` vẫn dưới `10¹⁵`. Đầu vào tổng quát cần hợp đồng tràn riêng.

## Từ đo thời gian tới tìm nguyên nhân

Đo thời gian cho biết phiên bản nào đáng xem tiếp; công cụ lập hồ sơ hiệu năng (profiler) giúp tìm nơi tiêu tốn thời gian. Nếu trình biên dịch đã tối ưu tốt cả hai, khác biệt có thể nhỏ. Không suy từ một phép đo rằng mọi iterator luôn nhanh hơn mọi vòng lặp.

## Bài tập: một kết luận từ sáu lượt hay một ngoại lệ?

Chép ra giấy các thời gian sau, đơn vị ms cho **mỗi lô 30 lần**, đây là bộ số giả định để tập đọc, không phải số đo trên máy bạn.

| Lượt | Có đệm | Trực tiếp |
| --- | --- | --- |
| 0 | 6,0 | 4,2 |
| 1 | 6,2 | 4,0 |
| 2 | 5,9 | 4,1 |
| 3 | 6,1 | 27,0 |
| 4 | 6,0 | 3,9 |
| 5 | 5,8 | 4,0 |

Tính trung bình và trung vị cho từng cột. Hai cách kết luận có chọn cùng một bản không? Chạy mã của bạn với 10, 1.000 và 100.000 phần tử bằng cách đổi giới hạn khi tạo `a`. Ghi kèm chế độ biên dịch, đơn vị và số lần gọi mỗi lô. Đừng ép số đo thật phải giống bảng.

<details>
<summary>Gợi ý: sắp xếp rồi lấy giữa</summary>

Với sáu số, trung vị ở đây là trung bình của **số thứ ba và thứ tư sau sắp xếp**. Kiểm tra đơn vị: `1 ms = 1.000 µs = 1.000.000 ns`. Không cộng trực tiếp các con số nếu hậu tố đơn vị khác nhau.

</details>

<details>
<summary>Lời giải: trung vị và trung bình kể hai câu chuyện</summary>

Cột có đệm sắp thành `5,8; 5,9; 6,0; 6,0; 6,1; 6,2`. Trung vị và trung bình đều là 6,0 ms. Cột trực tiếp là `3,9; 4,0; 4,0; 4,1; 4,2; 27,0`. Trung vị là 4,05 ms, trung bình xấp xỉ 7,87 ms. Bản trực tiếp có trung vị thấp hơn nhưng trung bình cao hơn ở đúng bộ số này. Chưa biết vì sao có 27 ms: giữ lại quan sát, đo lại và tìm dấu vết tác vụ nền trước khi kết luận.

Để tính tự động, dùng đoạn độc lập này với dữ liệu đã đổi sang micro giây. Không làm tròn tới mili giây trước khi tính vì hai quan sát sát nhau có thể bị gộp.

```rust
fn bao_cao(mut us: [u64; 6]) {
    us.sort_unstable();
    let tb = us.iter().map(|&x| x as f64).sum::<f64>() / 6.0;
    let tv = (us[2] as f64 + us[3] as f64) / 2.0;
    println!("Trung bình {tb:.2} µs; trung vị {tv:.2} µs");
}

fn main() {
    bao_cao([6000, 6200, 5900, 6100, 6000, 5800]);
    bao_cao([4200, 4000, 4100, 27000, 3900, 4000]);
}
```

Nếu máy bạn chạy lô rất nhỏ quá nhanh để đo ổn định, tăng số lần trong cùng lô cho cả hai bản và ghi lại mẫu số mới. Với sáu quan sát, chưa thể hứa về độ trễ hiếm gặp hay suy ra nguyên nhân của ngoại lệ.

</details>

**Lựa chọn cuối cùng:** người dùng chỉ cần một tổng thì chọn cách đơn giản đáp ứng giới hạn thời gian và bộ nhớ. Nếu họ còn phải xuất danh sách số chẵn hoặc dùng lại nó cho nhiều phép tính, bản có đệm đang làm thêm một việc có ích. Hãy thay đổi cả hai phiên bản để cùng đáp ứng yêu cầu mới rồi mới so lại.

Đọc thêm: [black_box](https://doc.rust-lang.org/std/hint/fn.black_box.html), [Instant](https://doc.rust-lang.org/std/time/struct.Instant.html) và [Cargo profiles](https://doc.rust-lang.org/cargo/reference/profiles.html).
