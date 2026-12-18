---
title: "Chia chương trình theo điều có thể thay đổi"
description: "Tách quy tắc kiểm tra mẫu khỏi giao diện dòng lệnh, dùng module và quyền truy cập để giữ dữ liệu hợp lệ."
chapter: 6
order: 1
---

## Một lỗi xuất hiện ở hai màn hình

Giả sử trạm chỉ chấp nhận nhiệt độ trong khoảng −50 đến 80 °C. Màn hình nhập tay kiểm tra đúng, còn công cụ đọc tệp lại lưu cả số 900. Nếu chép điều kiện sang nơi thứ hai, lần đổi cảm biến kế tiếp bạn lại phải nhớ sửa cả hai.

Ta muốn một kiểu `Mau` chỉ có thể tạo từ số hợp lệ. Quy tắc này gọi là **bất biến**: điều các phần còn lại được phép tin về một giá trị đã tạo thành công. Kết thúc bài, bạn sẽ biết chọn phần nào công khai và phần nào nên giữ kín trong module.

## Đặt cánh cửa vào đúng chỗ

Thử trước trong cùng một `src/main.rs`:

**Dự đoán trước.** Đánh dấu các chỗ sẽ từ chối −51 và 81. Đoán xem người viết `main` có quyền gọi `Mau(81)` trực tiếp không, kể cả khi nhìn thấy định nghĩa trong cùng tệp.

```rust
mod cam_bien {
    #[derive(Debug, PartialEq)]
    pub struct Mau(i16);

    impl Mau {
        pub fn moi(do_c: i16) -> Option<Self> {
            if (-50..=80).contains(&do_c) {
                Some(Self(do_c))
            } else {
                None
            }
        }

        pub fn do_c(&self) -> i16 { self.0 }
    }
}

use cam_bien::Mau;

fn main() {
    for x in [-51, -50, 80, 81] {
        match Mau::moi(x) {
            Some(mau) => println!("{} °C", mau.do_c()),
            None => println!("Bỏ {x}"),
        }
    }
}
```

```text
Bỏ -51
-50 °C
80 °C
Bỏ 81
```

`pub struct Mau(i16)` công khai tên kiểu trong phạm vi module có thể truy cập, nhưng trường `i16` không có `pub`. Bên ngoài `cam_bien` không thể tự gọi `Mau(900)` hay sửa `mau.0`. Bên trong module, ta vẫn phải tự bảo đảm mọi hàm tạo đều tuân thủ ràng buộc.

## Từ một tệp đến một thư viện

Hãy thực hiện lần lượt và chạy `cargo check` sau mỗi lần đổi cấu trúc:

1. Đưa phần **bên trong** cặp ngoặc của `mod cam_bien` vào `src/cam_bien.rs`. Trong `main.rs` thay toàn bộ khối cũ bằng `mod cam_bien;`. Không lồng thêm một module trùng tên.
2. Nếu muốn nhiều chương trình dùng chung, tạo `src/lib.rs` chứa `pub mod cam_bien;` rồi bỏ dòng `mod cam_bien;` ở `main.rs`.
3. Giả sử tên package là `so-do`, chương trình nhập kiểu bằng `use so_do::cam_bien::Mau;`. Dấu gạch ngang trong tên package trở thành gạch dưới trong tên crate mặc định dùng ở mã Rust.

Một package do Cargo quản lý có thể chứa crate thư viện và một hoặc nhiều crate thực thi. `use` chỉ giúp gọi tên ngắn hơn; nó không đọc lại tệp hay tự vượt qua quyền riêng tư. Muốn chỉ mã trong cùng crate dùng một hàm, cân nhắc `pub(crate)` thay vì `pub`.

## Phòng thực hành · 20–25 phút: thêm nhánh sửa mẫu mà không mở cửa sau

Giao diện nhật ký nhận phản hồi: số 42 đúng ra phải là 24. Người dùng cần sửa mẫu, nhưng thao tác sửa không được lén đưa số ngoài ngưỡng vào báo cáo. Ta muốn kiểm tra cả việc **cập nhật hợp lệ** lẫn việc **giữ nguyên bản ghi khi cập nhật bị từ chối**.

### Xem chẩn đoán thay cho phỏng đoán

Trong bản đầu, thử thêm `let sai = Mau(900);` vào `main` và chạy `cargo check`. Trình biên dịch thường chỉ rằng không thể khởi tạo tuple struct có trường riêng tư từ chỗ gọi. Phần khai báo `pub` trước tên kiểu vẫn giữ vai trò của nó: `Mau::moi(9)` và việc ghi tên kiểu `Mau` trong chữ ký công khai có thể tồn tại. Quyền truy cập tên kiểu và quyền truy cập trường không phải cùng một thứ.

| Hành động từ phía giao diện | Cần gì? | Có thể đi qua đâu? |
| --- | --- | --- |
| Tạo mẫu | Số được kiểm tra | `Mau::moi` |
| Đọc nhiệt độ | Nhìn giá trị, không sửa | `do_c()` |
| Sửa nhiệt độ | Kiểm tra trước rồi mới gán | Thêm phương thức vào module |
| Tạo mẫu có số 900 | Vi phạm hợp đồng | Không có đường công khai |

### Tự triển khai `sua`

Chọn kiểu báo thành công/thất bại phù hợp, rồi thử theo chuỗi thao tác: tạo 42; sửa thành 24; cố sửa thành 900; đọc lại vẫn ra 24. Thử thêm cả −50, 80. Phương thức không được lặp một điều kiện ngưỡng riêng nếu bạn có thể tái sử dụng hàm tạo.

<details>
<summary>Gợi ý 1: không chạm dữ liệu cũ trước khi biết dữ liệu mới hợp lệ</summary>

Gọi lại `moi` để có một `Option<Mau>`. Tách điểm quyết định khỏi phép gán. Đề nghị trả về một lỗi có kiểu nếu sau này cần thêm nguyên nhân từ chối.

</details>

<details>
<summary>Gợi ý 2: hoàn tất hoặc giữ nguyên</summary>

Trong nhánh hợp lệ có thể thay cả `self` bằng một mẫu mới. Trong nhánh sai, trả về sớm; đừng thử “sửa về mặc định”.

</details>

<details>
<summary>Lời giải với phép thử thao tác sửa</summary>

```rust
mod cam_bien {
    #[derive(Debug, PartialEq, Eq)]
    pub struct NgoaiNguong;
    pub struct Mau(i16);

    impl Mau {
        pub fn moi(x: i16) -> Option<Self> {
            (-50..=80).contains(&x).then_some(Self(x))
        }

        pub fn sua(&mut self, x: i16) -> Result<(), NgoaiNguong> {
            let da_kiem = Self::moi(x).ok_or(NgoaiNguong)?;
            *self = da_kiem;
            Ok(())
        }

        pub fn do_c(&self) -> i16 { self.0 }
    }
}

use cam_bien::{Mau, NgoaiNguong};

fn main() {
    let mut mau = Mau::moi(42).unwrap();
    assert_eq!(mau.sua(24), Ok(()));
    assert_eq!(mau.do_c(), 24);
    assert_eq!(mau.sua(900), Err(NgoaiNguong));
    assert_eq!(mau.do_c(), 24);
    assert!(mau.sua(-50).is_ok());
    assert!(mau.sua(80).is_ok());
}
```

`then_some` tạo giá trị ứng viên rồi chỉ bọc nó khi điều kiện đúng. Ở đây việc tạo struct chỉ có một số nguyên nên rẻ và không gây tác dụng phụ; nếu xây giá trị tốn tài nguyên, `then(|| ...)` đánh giá closure khi cần. Giá trị `Mau` bất hợp lệ tạm thời không được phát ra ngoài. Nếu module có nhiều thao tác nội bộ hơn, dùng `if` như ví dụ đầu làm ranh giới này dễ nhìn: chỉ tạo `Self` ở nhánh đúng.

</details>

Đọc thêm: [Modules, phạm vi và quyền riêng tư](https://doc.rust-lang.org/book/ch07-02-defining-modules-to-control-scope-and-privacy.html).
