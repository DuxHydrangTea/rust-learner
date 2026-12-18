---
title: "Trait: định nghĩa thế nào là một cảnh báo"
description: "Tách quy tắc của từng loại cảm biến khỏi hàm in báo cáo bằng trait, impl Trait và dyn Trait."
chapter: 5
order: 2
---

## Hai con số, hai cách hiểu

Nhiệt độ 35 °C có thể quá cao, còn pin 35% lại chưa cần sạc. Một hàm tổng quát nhận `T` bất kỳ không biết ngưỡng nào đúng. Ép mọi phép đo thành số nguyên còn làm mất đơn vị. Ta cần một giao diện trả lời câu hỏi: **mẫu này có đáng báo động không?**

Kết thúc bài, bạn có thể chọn giữa truyền một kiểu cụ thể và tập hợp nhiều kiểu qua một trait, đồng thời chỉ ra chi phí của lựa chọn đó.

## Cho dữ liệu tự trả lời

**Dự đoán trước.** Cả nhiệt độ lẫn pin đều mang số 35. Ghi cách mỗi mẫu tự trả lời câu hỏi “có bất thường không?”. Sau đó đoán chương trình in hai hay ba dòng: một mẫu có được đưa qua hai đường gọi khác nhau không?

```rust
trait CanhBao {
    fn bat_thuong(&self) -> bool;

    fn nhan(&self) -> &'static str {
        if self.bat_thuong() { "kiểm tra" } else { "ổn" }
    }
}

struct NhietDo(i16);
struct Pin(u8);

impl CanhBao for NhietDo {
    fn bat_thuong(&self) -> bool { self.0 >= 35 }
}

impl CanhBao for Pin {
    fn bat_thuong(&self) -> bool { self.0 < 15 }
}

fn in_mot(mau: &impl CanhBao) {
    println!("{}", mau.nhan());
}

fn main() {
    let nong = NhietDo(35);
    let pin = Pin(35);
    in_mot(&nong);
    let bang: [&dyn CanhBao; 2] = [&nong, &pin];
    for mau in bang {
        println!("{}", mau.nhan());
    }
}
```

```text
kiểm tra
kiểm tra
ổn
```

Trong hai kiểu tuple struct, `.0` truy cập trường đầu tiên. Hai cách cài đặt `bat_thuong` khác nhau, còn `nhan` có sẵn phần thân mặc định. Chuỗi trả về là chuỗi cố định trong chương trình nên có thể ghi `&'static str`. Điều đó không bắt cảm biến phải tồn tại suốt chương trình.

## Một giao diện, hai cách gọi

Với `&impl CanhBao`, mỗi lần gọi chọn một kiểu đã biết khi biên dịch. Ở đây có thể viết tương đương `fn in_mot<T: CanhBao>(mau: &T)`. Dạng dùng tên `T` còn giúp ràng buộc hai đối số phải cùng kiểu nếu cả hai đều dùng `&T`.

Mảng không thể chứa trực tiếp cả `NhietDo` lẫn `Pin`. Nhưng có thể chứa các tham chiếu cùng kiểu `&dyn CanhBao`. Hình dung mỗi tham chiếu này mang địa chỉ dữ liệu và thông tin tìm đúng bảng phương thức (vtable). Khi chưa biết kiểu thực, lời gọi đi qua bảng đó. Không cần cấp phát heap chỉ vì dùng `&dyn`.

Đừng đồng nhất trait với một danh sách hàm có thể luôn gọi qua `dyn`. Chẳng hạn, phương thức tổng quát theo một kiểu tùy ý thường phải được tách riêng bằng ràng buộc `Self: Sized` để giữ khả năng dùng trait object. Bài này chỉ dùng các phương thức nhận `&self` và trả về kiểu xác định.

## Phòng thực hành · 20–25 phút: thêm một loại thước đo

Bạn muốn bảng kiểm của trạm nhận một số đo độ ẩm, với khoảng bình thường gồm cả 40% và 70%. Người phụ trách đề nghị thêm tham số kiểu thứ hai cho hàm in. Có cách nào để hàm in không biết trạm có bao nhiêu loại cảm biến không?

### Tách điểm chọn kiểu khỏi phép so sánh

Theo dấu mẫu nhiệt độ `NhietDo(35)` qua hai đường gọi:

1. `in_mot(&nong)` cho trình biên dịch biết ngay kiểu gốc là `NhietDo`. Phương thức mặc định gọi kiểm tra của kiểu đó.
2. `let bang: [&dyn CanhBao; 2]` đặt yêu cầu cùng một kiểu tham chiếu lên cả hai phần tử. Từng giá trị được nhìn qua giao diện `CanhBao`, nên lời gọi tìm đúng phương thức dù vòng lặp không biết kiểu cụ thể.
3. Cùng số 35 nhưng mẫu pin chọn phép so sánh `< 15`. Trình bày chung không làm sai nghĩa đơn vị.

Để thấy khác biệt, đổi tạm `let bang: [&dyn CanhBao; 2] = [&nong, &pin];` thành `let bang = [&nong, &pin];` rồi chạy `cargo check`. Đọc dòng `expected` và `found` trong chẩn đoán: trình biên dịch đang cần một kiểu phần tử cho cả mảng, không phải phàn nàn rằng một kiểu chưa cài trait. Đưa lại kiểu rõ ràng cho mảng để sửa, không cần cấp phát lại dữ liệu.

### Tự mở rộng và tự chấm

Thêm `DoAm(u8)` và một hàm `dem_canh_bao` nhận một lát cắt các tham chiếu trait. Trước khi viết, dự đoán bốn kết quả tại 39, 40, 70 và 71. Với `DoAm(39)`, `NhietDo(35)` và `Pin(35)` trong một bảng, hàm phải cho 2. Với bảng rỗng, kết quả phải là 0. Không sao chép từng kiểu thành nhánh trong hàm đếm.

<details>
<summary>Gợi ý 1: viết quy tắc khoảng một lần</summary>

Kiểm tra một giá trị nằm trong khoảng bao gồm hai đầu bằng `(40..=70).contains(&x)`. Giá trị đáng cảnh báo là phần bù của tập đó.

</details>

<details>
<summary>Gợi ý 2: dùng đúng lớp thông tin</summary>

Hàm đếm chỉ cần `bat_thuong()`. Đếm theo chuỗi “kiểm tra” khiến việc sửa nội dung hiển thị làm hỏng quy tắc nghiệp vụ.

</details>

<details>
<summary>Lời giải: giữ trait, thêm kiểu và phép đếm</summary>

Đoạn sau là một chương trình đầy đủ với phiên bản rút gọn của trait ở trên:

```rust
trait CanhBao {
    fn bat_thuong(&self) -> bool;
}
struct DoAm(u8);
struct NhietDo(i16);
struct Pin(u8);

impl CanhBao for DoAm {
    fn bat_thuong(&self) -> bool { !(40..=70).contains(&self.0) }
}
impl CanhBao for NhietDo {
    fn bat_thuong(&self) -> bool { self.0 >= 35 }
}
impl CanhBao for Pin {
    fn bat_thuong(&self) -> bool { self.0 < 15 }
}

fn dem_canh_bao(mau: &[&dyn CanhBao]) -> usize {
    mau.iter().filter(|m| m.bat_thuong()).count()
}

fn main() {
    for (x, canh_bao) in [(39, true), (40, false), (70, false), (71, true)] {
        assert_eq!(DoAm(x).bat_thuong(), canh_bao);
    }
    assert_eq!(dem_canh_bao(&[&DoAm(39), &NhietDo(35), &Pin(35)]), 2);
    assert_eq!(dem_canh_bao(&[]), 0);
}
```

Một `enum` duy nhất cũng có thể diễn đạt bài này gọn nếu tập kiểu đo chỉ có ba phần tử cố định và bạn cần `match` cho từng loại. Với trait, thêm loại mẫu không làm đổi hàm đếm; cái giá là mỗi kiểu cần một `impl`, và mỗi lượt gọi qua `dyn` có thể phải đi qua bảng phương thức. Chọn theo hướng mở rộng thật sự, không theo việc cú pháp nào mới hơn.

</details>

Đọc thêm: [Traits trong The Rust Book](https://doc.rust-lang.org/book/ch10-02-traits.html) và [trait objects](https://doc.rust-lang.org/book/ch18-02-trait-objects.html).
