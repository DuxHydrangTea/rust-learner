---
title: "Vì sao struct chứa 7 byte dữ liệu lại chiếm 12 byte?"
description: "Đo kích thước, căn chỉnh, khoảng đệm và tách bố cục trong RAM khỏi định dạng tệp nhị phân."
chapter: 8
order: 1
---

## Một triệu bản ghi và một câu hỏi về RAM

Mỗi mẫu có mã loại `u8`, thời điểm `u32` và nhiệt độ `i16`. Cộng bằng tay: 1 + 4 + 2 = 7 byte. Nếu bạn dành đúng 7 triệu byte cho một triệu phần tử trong bộ nhớ thì có thể thiếu. Hãy tìm hiểu byte còn lại đến từ đâu và khi nào có quyền dựa vào con số đo được.

Sau bài này bạn sẽ dùng được `size_of`, `align_of` và `offset_of!`, đồng thời biết vì sao không nên ghi thẳng vùng nhớ của một struct ra tệp.

**Thử tính trước:** cầm giấy kẻ ô, đánh số 0 đến 15. Giả sử trường 4 byte phải bắt đầu ở bội số của 4, trường 2 byte ở bội số của 2. Trường 1 byte đứng đầu. Bạn sẽ đặt đồng hồ `giay` ở ô 1 hay 4? Ô số mấy là nơi sớm nhất có thể bắt đầu bản ghi thứ hai mà đồng hồ của nó vẫn căn đúng? Đừng chỉ tính tới ô cuối của bản ghi đầu tiên.

## Đo trên máy của bạn

Dùng dự án Cargo nháp, thay `src/main.rs` rồi chạy `cargo run --quiet`. Mã này đo hai cách bố trí trong cùng lần chạy. Hãy đối chiếu hai số in được với hình vừa vẽ *trước* khi xem bảng phân tích.

```rust
use std::mem::{size_of, align_of, offset_of};

#[repr(C)]
struct Mau {
    loai: u8,
    giay: u32,
    do_c: i16,
}

#[repr(C)]
struct Gon {
    giay: u32,
    do_c: i16,
    loai: u8,
}

fn main() {
    println!("Mau: {} byte, căn {}", size_of::<Mau>(), align_of::<Mau>());
    println!("Offset: {}, {}, {}",
        offset_of!(Mau, loai), offset_of!(Mau, giay), offset_of!(Mau, do_c));
    println!("Gon: {} byte", size_of::<Gon>());
    let mut wire = [0_u8; 7];
    wire[0] = 2;
    wire[1..5].copy_from_slice(&60_u32.to_le_bytes());
    wire[5..7].copy_from_slice(&(-3_i16).to_le_bytes());
    println!("{wire:?}");
}
```

Kết quả điển hình trên x86-64 Linux, nơi `u32` căn theo 4 byte và `i16` theo 2 byte:

```text
Mau: 12 byte, căn 4
Offset: 0, 4, 8
Gon: 8 byte
[2, 60, 0, 0, 0, 253, 255]
```

## Vẽ lại từng vị trí

Với `Mau` trên máy vừa mô tả, nếu coi đầu struct là vị trí 0:

| Vị trí byte | Công dụng |
| --- | --- |
| 0 | `loai` |
| 1–3 | Khoảng đệm để `giay` bắt đầu ở bội số của 4 |
| 4–7 | `giay` |
| 8–9 | `do_c` |
| 10–11 | Khoảng đệm cuối để phần tử kế tiếp cũng căn đúng |

`size_of` tính cả khoảng đệm cuối. Trong mảng, phần tử tiếp theo nằm cách phần tử trước đúng khoảng này. Đặt trường cần căn chỉnh lớn lên trước giúp `Gon` chỉ cần một byte đệm cuối trên máy đang xét. Với một triệu phần tử, hai bố cục chênh nhau 4 triệu byte, chưa tính bộ nhớ quản lý của cấu trúc chứa.

Ở đây ta dùng `#[repr(C)]` để minh họa thứ tự trường và quy tắc căn chỉnh kiểu C của đích biên dịch. Với biểu diễn Rust mặc định, trình biên dịch có quyền sắp xếp lại các trường. Ngay cả `repr(C)` cũng không ấn định mọi nền tảng phải có cùng cách căn chỉnh hay thứ tự byte.

## Vì sao thêm đệm ở cuối nếu chẳng còn trường nào?

Căn chỉnh là ràng buộc lên **địa chỉ bắt đầu**, không phải yêu cầu mọi byte của một giá trị đều nằm ở bội số của 4. Lấy mô hình địa chỉ giả sử đầu mảng là 1000. Trường `giay` đầu tiên ở 1004, được căn đúng. Nếu bước sang bản ghi kế tiếp ngay sau 10 byte sử dụng và đệm giữa, `giay` thứ hai sẽ ở 1014. Chia 4 dư 2. Chọn bước nhảy 12 đưa nó tới 1016, chia hết cho 4.

```text
Mau[0]  1000: L . . .  G G G G  T T . .
Mau[1]  1012: L . . .  G G G G  T T . .
Gon[0]  1000: G G G G  T T L .
Gon[1]  1008: G G G G  T T L .
```

`L` là loại, `G` là một byte của giây, `T` là một byte của nhiệt độ. Hai cặp dòng mô tả **hai cách bố trí thay thế nhau**, không phải hai mảng cùng chiếm một vùng. Cách nhìn này cũng cho thấy tại sao một tập dữ liệu có thể vừa hơn trong bộ nhớ đệm sau khi sắp xếp lại trường. Thao tác thật có nhanh lên không lại phụ thuộc đường truy cập và CPU; đó là việc của bài đo hiệu năng.

Bây giờ thêm `println!("{}", size_of::<[Mau; 10]>());` vào cuối `main`. Trên máy đã cho ra 12, bạn phải thấy 120. Nếu thay bằng `size_of::<Vec<Mau>>()`, phép đo không trả lời câu hỏi “mười phần tử chiếm bao nhiêu”: nó chỉ đo chính giá trị quản lý vector, không đi theo con trỏ đến chỗ chứa các phần tử. Kích thước dữ liệu có thể lưu mà chưa phải cấp phát lại còn phụ thuộc `capacity()`.

Một cạm bẫy khác là nghĩ “CPU nào cũng đọc được 4 byte ở mọi nơi, cứ bỏ hết đệm”. Cách phần cứng xử lý truy cập lệch khác nhau giữa các đích. Dù một CPU có thể đọc lệch, Rust vẫn đặt ra quy tắc căn chỉnh cho tham chiếu. Ở đây không cần sửa luật của kiểu để đạt tệp 7 byte. Hãy định nghĩa chính xác từng byte của **tệp**.

## Dữ liệu lưu trữ là một hợp đồng riêng

Bảy byte ở `wire` là thiết kế giao thức: mã loại, bốn byte giây theo little-endian rồi hai byte nhiệt độ có dấu. Ta điền từng vùng một cách tường minh. Khoảng đệm trong RAM không phải trường dữ liệu, có thể chưa được khởi tạo và không nên được đọc như một phần bản ghi.

## Bài tập: đồng hồ chạy được 256 giây thì trông như thế nào?

Thử viết bộ giải mã đúng **một** bản ghi. Với `[2, 0, 1, 0, 0, 253, 255]`, bạn cần lấy được loại 2, giây 256, nhiệt độ −3. Đầu vào 6 hoặc 8 byte phải trả `None`, không được bỏ qua byte dư hay làm chương trình dừng bất ngờ.

<details>
<summary>Gợi ý 1: kiểm tra độ dài đúng một lần</summary>

Dùng `let b: &[u8; 7] = du_lieu.try_into().ok()?;`. Kiểu đích buộc phải có đúng bảy byte. Dấu `?` trả sớm khi chuyển đổi thất bại. Sau bước này, các chỉ số từ 0 tới 6 đều hợp lệ.

</details>

<details>
<summary>Gợi ý 2: byte đầu là phần nhỏ nhất</summary>

Theo little-endian, hai byte `[0, 1]` ở đầu phần thời gian mang giá trị `0 × 1 + 1 × 256`. Đừng tự ghép số âm bằng vài phép cộng thiếu quy tắc dấu; dùng `i16::from_le_bytes`.

</details>

<details>
<summary>Lời giải chạy độc lập</summary>

```rust
fn doc(du_lieu: &[u8]) -> Option<(u8, u32, i16)> {
    let b: &[u8; 7] = du_lieu.try_into().ok()?;
    let giay = u32::from_le_bytes([b[1], b[2], b[3], b[4]]);
    let do_c = i16::from_le_bytes([b[5], b[6]]);
    Some((b[0], giay, do_c))
}

fn main() {
    let b = [2, 0, 1, 0, 0, 253, 255];
    assert_eq!(doc(&b), Some((2, 256, -3)));
    assert_eq!(doc(&b[..6]), None);
    assert_eq!(doc(&[0; 8]), None);
    println!("{:?}", doc(&b));
}
```

Đầu ra `Some((2, 256, -3))`. Thử đổi riêng `u32::from_le_bytes` thành `u32::from_be_bytes`. Kiểm tra đầu tiên sẽ phát hiện 65.536 thay vì 256. Nếu chỉ thử với thời điểm 0 thì hai cách giải mã đều cho 0, vô tình che lỗi giao thức. Chọn ca kiểm thử chứa các byte **khác nhau** là bài học có thể dùng lại cho cả chương trình đọc tệp khác.

</details>

Đọc thêm: [Type Layout, Rust Reference](https://doc.rust-lang.org/reference/type-layout.html).
