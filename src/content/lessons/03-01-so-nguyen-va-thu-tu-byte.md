---
title: "Khi 255 cộng 1 không còn chỗ để ghi"
description: "Chọn cách xử lý tràn số, hiểu usize và chuyển một số nhiều byte sang thứ tự xác định."
chapter: 3
order: 1
---
Nhật ký hôm qua ghi 235 phút. Hôm nay bạn học thêm 30 phút nữa. Phép cộng tay cho 265, nhưng đồng hồ cũ chỉ báo **9 phút**. Nếu hỏng màn hình thì vì sao lần nào nhập lại hai số ấy, nó cũng hiện đúng 9?

Bạn sẽ điều tra hai lỗi mà người dùng đều mô tả là “mất phút”: tính đúng nhưng không đủ chỗ lưu, và lưu đủ nhưng đọc sai thứ tự. Chuẩn bị một dự án Cargo nháp. Với mỗi chương trình độc lập dưới đây, thay nội dung `src/main.rs` rồi chạy `cargo run --quiet`.

## Dự đoán trước khi mở máy tính

Đồng hồ lưu tổng bằng `u8`. Cho chạy ba ngày thử nghiệm, mỗi ngày bắt đầu ở 235 phút. Hãy viết ra điều bạn nghĩ xảy ra khi cộng 19, 20 rồi 21. Thêm một dòng cho trường hợp cộng 30. Đánh dấu dòng đầu tiên mà đáp án của bạn không còn viết được bằng tám bit.

```rust
fn main() {
    let cu = 235_u8;
    for them in [19, 20, 21, 30] {
        let (moi, tran) = cu.overflowing_add(them);
        println!("{cu} + {them} -> {moi}; tràn = {tran}");
    }
}
```

```text
235 + 19 -> 254; tràn = false
235 + 20 -> 255; tràn = false
235 + 21 -> 0; tràn = true
235 + 30 -> 9; tràn = true
```

`overflowing_add` đưa về hai thứ trong một tuple: kết quả đã thu về đủ tám bit và cờ cho biết có tràn hay không. Tên `cu` không bị thay đổi qua vòng lặp. Mỗi lần ta đặt lại cùng một câu hỏi với phần cộng thêm khác nhau, không cộng dồn bốn ngày.

## Kích thước cũng là một quyết định

Cộng từ phải sang trái, nhớ 1 sang cột bên trái như lúc cộng thập phân, chỉ khác là đủ **hai** thì phải nhớ. Tách riêng cột ngoài vùng lưu trữ:

```text
       1110 1011    235 = 128 + 64 + 32 + 8 + 2 + 1
     + 0001 1110     30 = 16 + 8 + 4 + 2
     -----------
     1 0000 1001    265 = 256 + 8 + 1
     ↑ └───────┘
     │  tám bit còn lại: 9
     cột có trọng số 256
```

Vì sao không phải 10? `u8` có **256 giá trị**, trong đó đã tính cả 0. Số lớn nhất là 255 nhưng chu kỳ dài 256. Nếu lần ghi chỉ giữ tám bit thấp thì 265 và 9 để lại cùng mẫu bit. Đọc lại một byte vào hôm sau không thể khôi phục thông tin về lần tràn nếu chẳng ai lưu cờ.

Đây là mô hình tính toán, không phải lời khẳng định CPU nhất thiết dùng một thanh ghi 8 bit hay một lệnh cụ thể. Trình biên dịch có thể dùng thanh ghi rộng hơn hoặc tính sẵn một số biểu thức. Giá trị Rust trả về vẫn phải đúng quy tắc của phép toán bạn chọn.

Một byte cũng không tự nói nó có dấu hay không. `1111 1111` là 255 nếu đọc theo `u8`, nhưng là −1 theo `i8` dùng bù hai. Có thể hình dung bit bên trái của `i8` mang trọng số −128, bảy bit còn lại cộng thành 127. Đổi sang kiểu có dấu cùng độ rộng không giúp đồng hồ đếm được nhiều phút hơn.

## Nói rõ điều gì xảy ra khi tràn

Thiết kế cho bốn khách hàng: máy nhập dữ liệu cần báo lỗi, thanh độ sáng phải dừng ở cực đại, kim quay tròn trên mặt số 256 vạch và sổ ghi thời gian cần tổng thật. Đoán xem mỗi dòng dưới đây phù hợp với ai.

```rust
fn main() {
    let dem = 255_u8;
    println!("Kiểm tra: {:?}", dem.checked_add(1));
    println!("Chặn trên: {}", dem.saturating_add(1));
    println!("Quay vòng: {}", dem.wrapping_add(1));
    println!("Mở rộng: {}", u16::from(dem) + 1);
}
```

```text
Kiểm tra: None
Chặn trên: 255
Quay vòng: 0
Mở rộng: 256
```

| Cách xử lý | Điều giữ lại | Điều có thể mất |
| --- | --- | --- |
| `checked_add` | Biết khi không biểu diễn được kết quả | Không tự đưa ra tổng rộng hơn |
| `saturating_add` | Luôn nằm trong khoảng cho phép | Không biết vượt bao nhiêu |
| `wrapping_add` | Vị trí đúng trong chu kỳ | Số vòng đã quay |
| `u16::from(dem) + 1` | Tổng chính xác trong ví dụ | Kiểu mới cũng có giới hạn |

`None` là tín hiệu không có kết quả trong kiểu cũ. `{:?}` yêu cầu in dạng chẩn đoán. Thử thay 255 bằng 254, quan sát `Some(255)`. Ta sẽ tự xử lý cả hai trường hợp ở [bài về Option](/bai/04-03-option-va-cho-trong/).

Với nhật ký, **mở rộng trước khi cộng**. Cụ thể, nếu `a` và `b` đều là `u8`, `u16::from(a) + u16::from(b)` đạt nhiều nhất 510. Ngược lại, `u16::from(a.wrapping_add(b))` chỉ chuyển kết quả đã mất bit sang chỗ rộng hơn. Mua quyển sổ mới sau khi làm rơi trang đầu không khôi phục được trang đó.

Đừng dựa vào dấu `+` để thử xem máy có tự quay vòng hay không. Khi bật kiểm tra tràn, phép cộng số nguyên bị tràn trong lúc chạy có thể gây `panic`. Cấu hình mặc định của debug và release khác nhau; biểu thức hằng còn có thể bị từ chối lúc biên dịch. Chọn phương thức theo quy tắc của ứng dụng.

## Ký hiệu giống nhau, thứ tự byte khác nhau

Bạn đã nâng tệp lưu trữ lên `u16`, đủ cho 0 đến 65.535. Bỗng một buổi học 30 phút hiện thành 7.680 phút trên máy khác. Lần này không tràn. Hãy xem cách ghi một số thành hai byte:

```rust
fn main() {
    let ma = 0x1234_u16;
    let mang = ma.to_be_bytes();
    println!("Byte cao trước: {mang:?}");
    println!("Byte thấp trước: {:?}", ma.to_le_bytes());
    assert_eq!(u16::from_be_bytes(mang), ma);
}
```

```text
Byte cao trước: [18, 52]
Byte thấp trước: [52, 18]
```

Mỗi cặp chữ số thập lục phân biểu diễn một byte: `0x12` là 18, `0x34` là 52. Đọc đúng thành `18 × 256 + 52 = 4660`. *Big-endian* ghi byte có trọng số lớn trước, *little-endian* ghi byte có trọng số nhỏ trước. Nói “trọng số nhỏ” không có nghĩa giá trị byte đó nhỏ: trong ví dụ này 52 lớn hơn 18. Không đảo các bit trong từng byte.

Vậy `[0, 30]` là 30 nếu byte đầu nhân với 256, nhưng là `30 × 256 = 7680` nếu byte sau nhân với 256. Hai máy không cần giống nhau, chỉ cần cùng áp dụng quy ước của tệp. `usize` tiện cho chỉ số, độ rộng phụ thuộc nền tảng; dùng nó làm độ dài cố định trên đĩa dễ khiến các máy bất đồng ngay cả về số byte phải đọc.

## Bài tập

Viết hàm nhận hai khoảng học kiểu `u8`, trả về hai byte **big-endian** của tổng. Kiểm tra `235 + 30`, `255 + 1` và `0 + 0`. Khi đọc lại phải được 265, 256 và 0. Chọn thêm một ca mà đọc sai thứ tự byte vẫn vô tình đúng.

<details>
<summary>Gợi ý 1: lần tràn có thể xảy ra ở đâu?</summary>

Hãy ghi kiểu bên cạnh từng phép tính. Nếu phép cộng được làm trên `u8`, bước chuyển sang hai byte ở cuối đã quá muộn.

</details>

<details>
<summary>Gợi ý 2: thử một cặp byte khác nhau</summary>

256 có dạng `[1, 0]` theo quy ước của tệp. Trường hợp này đặc biệt hữu ích vì đọc ngược cho 1, vẫn là số phút có vẻ hợp lý.

</details>

<details>
<summary>Lời giải và một ca kiểm thử đánh lừa người viết</summary>

```rust
fn ghi(a: u8, b: u8) -> [u8; 2] {
    let tong = u16::from(a) + u16::from(b);
    tong.to_be_bytes()
}

fn main() {
    for (a, b, dung) in [(235, 30, 265), (255, 1, 256), (0, 0, 0)] {
        let cap = ghi(a, b);
        assert_eq!(u16::from_be_bytes(cap), dung);
        println!("{cap:?} -> {dung}");
    }
    assert_eq!(ghi(255, 1), [1, 0]);
    assert_eq!(u16::from_le_bytes(ghi(255, 2)), 257);
}
```

```text
[1, 9] -> 265
[1, 0] -> 256
[0, 0] -> 0
```

`255 + 2 = 257`, tức `[1, 1]`. Đảo cặp này vẫn đúng. Nếu cả bộ ghi và bộ đọc cùng sai theo một cách, chỉ kiểm tra ghi rồi đọc lại cũng có thể lọt lỗi. Vì thế mới có phép kiểm tra riêng so với `[1, 0]` được tính tay theo đặc tả.

</details>

Tra cứu [các phép toán trên u8](https://doc.rust-lang.org/std/primitive.u8.html) và [kích thước kiểu dữ liệu](https://doc.rust-lang.org/reference/type-layout.html).
