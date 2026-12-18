---
title: "Viết hàm có đầu vào và kết quả rõ ràng"
description: "Tách quy tắc tính phí ra khỏi main và dùng if như một biểu thức trả về giá trị."
chapter: 2
order: 3
---
Đơn hàng từ 200.000 đồng được miễn phí vận chuyển. Nếu đặt điều kiện trong từng dòng in, một hôm bạn sẽ sửa ở màn hình này nhưng bỏ quên màn hình khác. Hãy đặt quy tắc vào một **hàm** rồi thử đúng chỗ có nguy cơ sai nhất: đơn hàng vừa bằng ngưỡng.

## Chặn tranh cãi ngay ở mức một đồng

Nếu ai đó nói “trên 200.000 đồng thì miễn phí” và một người khác nói “từ 200.000 đồng”, cả hai chỉ khác nhau **một điểm**. Điểm đó lại là giá trị bạn cần thử đầu tiên. Viết ba thẻ đơn hàng ghi `199_999`, `200_000`, `200_001`. Sắp chúng theo thứ tự và đánh dấu thẻ nào được miễn phí với từng cách nói. Cùng nhìn thẻ ở giữa: từ đó chọn dấu `>=` hay `>`.

| Quy tắc viết ra | 199.999 | 200.000 | 200.001 |
| --- | --- | --- | --- |
| “Từ 200.000 đồng” | thu phí | miễn | miễn |
| “Trên 200.000 đồng” | thu phí | thu phí | miễn |

Để bài này thử được, ta chốt dòng thứ nhất. Hãy để hàm chỉ nhận số tiền và trả phí; nhãn in thuộc `main`. Bạn có thể đổi giao diện mà vẫn chạy cùng một phép thử về phí.

## Một hợp đồng nhỏ

```rust
fn phi_giao_hang(gia_tri: u32) -> u32 {
    if gia_tri >= 200_000 {
        0
    } else {
        20_000
    }
}

fn main() {
    let truoc = phi_giao_hang(199_999);
    let tai = phi_giao_hang(200_000);
    let sau = phi_giao_hang(200_001);
    println!("Phí: {truoc}, {tai}, {sau}");
}
```

```text
Phí: 20000, 0, 0
```

`gia_tri` là tham số, một tên chỉ có ý nghĩa trong hàm. `199_999` là đối số cụ thể truyền vào lần gọi đầu tiên. Phần sau mũi tên `-> u32` cho biết kết quả là số nguyên không dấu. Tên hàm theo quy ước viết thường, ngăn cách từ bằng gạch dưới.

Mỗi lần gọi, chương trình đánh giá điều kiện `gia_tri >= 200_000`. Điều kiện `if` trong Rust phải cho ra `bool`. Số 0 không tự được hiểu là sai. Chỉ nhánh được chọn mới chạy; kết quả của nhánh đó trở thành kết quả của cả biểu thức `if`.

## Dấu chấm phẩy thay đổi điều gì?

Hàm trên không viết `return`. Trong một khối, biểu thức cuối không kèm dấu chấm phẩy có thể cung cấp giá trị của khối. Thử thêm dấu chấm phẩy sau số `0`, rồi chạy `cargo check`.

Nhánh khi ấy kết thúc bằng một câu lệnh và không có biểu thức cuối mang giá trị số. Rust coi kết quả là kiểu đơn vị `()`, khác với `u32` mà hàm cần. Bỏ dấu chấm phẩy vừa thêm để sửa lỗi. Khi muốn kết thúc hàm ngay tại một điểm, có thể dùng `return 0;`. Từ khóa `return` trả kết quả khỏi hàm, không đơn giản là giá trị của khối gần nhất.

## Kiểm chứng quy tắc thay vì chỉ nhìn màn hình

Trong `main`, thử thêm `assert_eq!(phi_giao_hang(200_000), 0);`. Macro này so sánh hai giá trị. Nếu đúng, nó im lặng; nếu sai, chương trình báo thất bại. Đổi `>=` thành `>` và quan sát đúng trường hợp ngưỡng bị hỏng. Sau đó khôi phục mã.

## Truy vết nhánh bằng một ví dụ khác

Nhật ký học nhắc bạn học thêm khi hôm nay chưa đạt 25 phút, nhưng hiện một lời động viên khác nếu mục tiêu đã đạt. Bạn vẫn muốn in số buổi ở vị trí riêng. Trước khi chạy, gạch dưới biểu thức cuối thực sự được dùng trong mỗi nhánh.

```rust
fn loi_nhac(phut: u32) -> &'static str {
    let dat_muc_tieu = phut >= 25;
    if dat_muc_tieu {
        "Đã đạt"
    } else {
        "Học thêm nhé"
    }
}

fn main() {
    for phut in [24, 25, 26] {
        println!("{phut} phút: {}", loi_nhac(phut));
    }
}
```

```text
24 phút: Học thêm nhé
25 phút: Đã đạt
26 phút: Đã đạt
```

Kiểu `&'static str` ở đây mô tả tham chiếu đến một đoạn chữ gắn sẵn trong chương trình, chẳng hạn `"Đã đạt"`. Cứ đọc nó là “một lời nhắc có sẵn”, chưa cần học vòng đời. Thử thay riêng biểu thức cuối trong nhánh `else` bằng `println!("Học thêm nhé");`. Lời gọi đó tự in và cho `()`, không trả giá trị văn bản. Nếu hàm có trách nhiệm **trả lời nhắc**, để hàm trả đoạn chữ và để người gọi quyết định cách in.

### Luyện thứ tự xét điều kiện

Thêm nhánh `"Ngày nghỉ"` khi `phut == 0`, giữ hai nhánh cũ. Đầu ra cần giữ nguyên cho 24, 25 và 26; thêm một dòng `0 phút: Ngày nghỉ` cho mẫu 0. Viết hai phiên bản: kiểm tra `phut == 0` ngay đầu, và kiểm tra `phut == 0` bằng `else if` sau nhánh đạt mục tiêu. Vì sao cả hai có thể hoạt động?

<details>
<summary>Gợi ý: tìm xem hai điều kiện có chồng nhau không</summary>

`0` không thể đồng thời thỏa `phut >= 25`. Vì hai điều kiện không thể cùng đúng, bạn có thể hoán đổi hai nhánh có điều kiện. Ngược lại, nếu quy tắc thứ hai là `phut >= 10`, nó chồng lên vùng `phut >= 25`. Đặt ngưỡng 10 lên trước sẽ che nhánh 25.

</details>

## Bài tập

Thêm mức phí 10.000 đồng cho đơn từ 100.000 đến dưới 200.000. Hãy viết ra kết quả mong muốn ở 99.999, 100.000, 199.999 và 200.000 trước khi sửa.

**Gợi ý.** Xét ngưỡng cao nhất trước, thêm nhánh `else if gia_tri >= 100_000 { 10_000 }` trước `else`. Bốn kết quả lần lượt là 20.000, 10.000, 10.000 và 0. Nếu kiểm tra ngưỡng thấp trước mà không giới hạn phía trên, đơn hàng lớn cũng bị tính phí.

Xem [hàm](https://doc.rust-lang.org/book/ch03-03-how-functions-work.html) và [điều khiển luồng](https://doc.rust-lang.org/book/ch03-05-control-flow.html).
