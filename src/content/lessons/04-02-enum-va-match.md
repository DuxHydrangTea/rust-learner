---
title: "Trạng thái chỉ được chọn một: enum và match"
description: "Loại bỏ tổ hợp vô lý bằng enum và buộc phần hiển thị xét đủ mọi trường hợp."
chapter: 4
order: 2
---
Ứng dụng đánh dấu một bài vừa **đang học**, vừa **đã hoàn thành**. Cả hai nút “Tiếp tục” và “Ôn lại” đều xuất hiện. Bạn sửa ngay ở giao diện bằng cách ưu tiên nút “Ôn lại”. Nhưng API thống kê vẫn đếm bài này vào cả hai nhóm. Bạn sẽ vá thêm một chỗ, hay đổi cách lưu để tình huống đó không thể xảy ra?

## Bắt quả tang trạng thái thừa

Lấy giấy ghi hai cột `dang_hoc` và `da_xong`. Mỗi cột có hai lựa chọn. Viết ra cả bốn hàng rồi thử đặt tên cho chúng:

| Đang học | Đã xong | Ý nghĩa theo yêu cầu |
| --- | --- | --- |
| Không | Không | Chưa học |
| Có | Không | Đang học |
| Không | Có | Đã xong |
| Có | Có | Không có trạng thái như vậy |

Đây là quy ước của ứng dụng này: mỗi bài có một trạng thái hiện tại duy nhất. Nếu sau này cần ghi nhận cả “đã hoàn thành lần trước” lẫn “đang ôn lại”, có thể ta phải tách lịch sử khỏi hoạt động hiện tại. Đừng loại một tổ hợp chỉ vì nó trông lạ; hãy kiểm tra ý nghĩa trước.

Bây giờ thêm số phút và số điểm. Với bản ghi chứa hai cờ và hai số bắt buộc, một bài chưa học phải mang điểm gì? Ghi 0 lại lẫn với người đã làm bài nhưng được 0. Ta cần một kiểu biết **khi nào** một con số mới có nghĩa.

## Để dữ liệu đi cùng trạng thái

Thử đọc bốn phần tử của `danh_sach` trước khi đọc hàm `nhan`. Có hai bài đều đã xong; bạn đoán giao diện có dùng cùng nhãn không? Thay `src/main.rs` của dự án nháp, chạy `cargo run --quiet` rồi theo dõi nhánh dành cho điểm 4.

```rust
enum TrangThai {
    ChuaHoc,
    DangHoc { phut: u32 },
    DaXong { diem: u8 },
}

fn nhan(trang_thai: &TrangThai) -> String {
    match trang_thai {
        TrangThai::ChuaHoc => String::from("Bắt đầu"),
        TrangThai::DangHoc { phut } => format!("Tiếp tục sau {phut} phút"),
        TrangThai::DaXong { diem } if *diem < 5 => String::from("Nên ôn lại"),
        TrangThai::DaXong { diem } => format!("Đã xong: {diem}/10"),
    }
}

fn main() {
    let danh_sach = [
        TrangThai::ChuaHoc,
        TrangThai::DangHoc { phut: 12 },
        TrangThai::DaXong { diem: 4 },
        TrangThai::DaXong { diem: 8 },
    ];
    for trang_thai in &danh_sach {
        println!("{}", nhan(trang_thai));
    }
}
```

```text
Bắt đầu
Tiếp tục sau 12 phút
Nên ôn lại
Đã xong: 8/10
```

Một giá trị `TrangThai` tại mỗi thời điểm thuộc đúng một **biến thể**. Có thể vẽ mô hình dữ liệu như câu hỏi trắc nghiệm, chỉ khoanh một đáp án:

```text
TrangThai
    ├─ ChuaHoc                   không có dữ liệu kèm theo
    ├─ DangHoc { phut: u32 }     chỉ mở được ô phút
    └─ DaXong  { diem: u8 }      chỉ mở được ô điểm
```

Trong [bài struct](/bai/04-01-struct-va-phuong-thuc/), chủ đề, mục tiêu **và** số phút tồn tại cùng nhau. Ở đây ta chọn chưa học, đang học **hoặc** đã xong. Hai cách tổ chức không loại trừ nhau. Một bản ghi bài học có thể chứa cả tên bài và một trường kiểu `TrangThai`.

Hãy coi sơ đồ là mô hình logic, không phải ảnh chụp RAM. Bạn có thể hình dung có một nhãn cho biết biến thể nào đang có hiệu lực để Rust diễn giải phần dữ liệu đi kèm. Không nên cộng bừa kích thước ba nhánh rồi kết luận đó là số byte của một giá trị; cách bố trí thực tế còn phụ thuộc kiểu, căn chỉnh và biểu diễn trình biên dịch chọn.

## Cách đọc match

Đặt ngón tay ở dòng `match trang_thai` rồi lần lượt xét từng nhánh cho `DaXong { diem: 4 }`:

1. Mẫu `ChuaHoc` không khớp tên biến thể. Đi tiếp.
2. Mẫu `DangHoc { phut }` cũng không khớp. Không có số phút nào để lấy ra ở đây.
3. Mẫu `DaXong { diem }` khớp. Phần `if *diem < 5` kiểm tra thêm điều kiện. Vì 4 nhỏ hơn 5 nên nhánh trả về chuỗi `"Nên ôn lại"`.
4. Nhánh `DaXong` cuối cũng có hình dạng phù hợp, nhưng không chạy nữa. `match` chọn nhánh phù hợp đầu tiên, không cộng dồn.

Với 8 điểm, bước 3 nhận ra đúng biến thể nhưng điều kiện phụ không đạt. Ta sang bước 4. Hãy thêm trường hợp **5 điểm**: nếu yêu cầu là “dưới 5”, kết quả phải là `Đã xong: 5/10`. Đổi nhầm `<` thành `<=` sẽ không bị hai dữ liệu 4 và 8 phát hiện.

Vì `nhan` nhận `&TrangThai`, mẫu này mượn dữ liệu bên trong. Trong nhánh đã xong, `diem` có kiểu `&u8`, nên `*diem` đọc con số mà nó trỏ tới để so sánh với 5. Còn `format!` tự xử lý việc hiển thị tham chiếu cho bạn. Nó tạo `String` thay vì in ngay, nhờ vậy có thể kiểm thử hàm bằng `assert_eq!`.

## Tự thử thêm trạng thái

Ngày thứ hai, người học đề nghị nút “Tạm dừng”. Thêm dòng `TamDung { phut: u32 },` ngay dưới `ChuaHoc,` trong định nghĩa kiểu. **Chưa thêm nhánh hiển thị**. Chạy `cargo check`. Vì chưa tạo phần tử tạm dừng nào, bạn dự đoán trình biên dịch có cho qua không?

Rust thường báo `E0004` ngay ở nơi `match` thiếu trường hợp. Chữ ký của hàm nói rằng nó xử lý **mọi** giá trị `TrangThai`, không chỉ bốn giá trị bạn đang thử trong `main`. Thêm mẫu `TrangThai::TamDung { phut } => format!("Đã tạm dừng ở phút {phut}"),`, rồi thêm một phần tử `TrangThai::TamDung { phut: 7 }` vào mảng để thấy kết quả.

Một cách làm cho lỗi biến mất nhanh là dùng `_ => String::from("Bắt đầu")` ở cuối. Hãy thử nghĩ phiên bản sau bổ sung “đã lưu trữ”. Nếu ứng dụng tự đề nghị bắt đầu lại một bài đã lưu trữ, bạn muốn được trình biên dịch nhắc lúc thêm biến thể hay đợi người dùng phát hiện? Mẫu `_` hữu ích khi mọi trường hợp khác thực sự có chung quy tắc, không phải khi ta chưa kịp quyết định.

## Bài tập: nút nào được phép bấm?

Giữ đủ bốn biến thể. Viết `nut(&TrangThai) -> &'static str` để trả về nhãn cố định. Chưa học thì “Bắt đầu”; đang học thì “Tạm dừng”; tạm dừng thì “Tiếp tục”; đã xong dưới 5 điểm thì “Ôn lại”; từ 5 đến 10 thì “Bài tiếp”. Nếu điểm vượt 10, trả “Kiểm tra điểm”. Xét thêm một buổi tạm dừng ở **0 phút**, không biến nó thành chưa học.

<details>
<summary>Gợi ý 1: lúc nào phải quan tâm dữ liệu đi kèm?</summary>

Nhãn của hai nút giữa chỉ phụ thuộc trạng thái. Dùng `{ .. }` để bỏ qua các trường của biến thể ấy. Không cần bỏ qua những biến thể khác bằng mẫu `_`.

</details>

<details>
<summary>Gợi ý 2: để nhánh rộng nhất ở cuối</summary>

Giữ hai nhánh có điều kiện riêng cho điểm dưới 5 và trên 10. Sau đó dùng một nhánh không có điều kiện cho các điểm còn lại. Các chuỗi chữ cố định có thể được mượn suốt thời gian chạy, ký hiệu `&'static str`.

</details>

<details>
<summary>Lời giải chạy độc lập và phép thử các biên</summary>

```rust
enum TrangThai {
    ChuaHoc,
    DangHoc { phut: u32 },
    TamDung { phut: u32 },
    DaXong { diem: u8 },
}

fn nut(tt: &TrangThai) -> &'static str {
    match tt {
        TrangThai::ChuaHoc => "Bắt đầu",
        TrangThai::DangHoc { .. } => "Tạm dừng",
        TrangThai::TamDung { .. } => "Tiếp tục",
        TrangThai::DaXong { diem } if *diem < 5 => "Ôn lại",
        TrangThai::DaXong { diem } if *diem > 10 => "Kiểm tra điểm",
        TrangThai::DaXong { .. } => "Bài tiếp",
    }
}

fn main() {
    for tt in [
        TrangThai::ChuaHoc,
        TrangThai::DangHoc { phut: 12 },
        TrangThai::TamDung { phut: 0 },
    ] {
        match &tt {
            TrangThai::DangHoc { phut } | TrangThai::TamDung { phut } => {
                println!("{phut} phút: {}", nut(&tt));
            }
            _ => println!("{}", nut(&tt)),
        }
    }
    for diem in [4, 5, 10, 11] {
        println!("{diem}: {}", nut(&TrangThai::DaXong { diem }));
    }
}
```

```text
Bắt đầu
12 phút: Tạm dừng
0 phút: Tiếp tục
4: Ôn lại
5: Bài tiếp
10: Bài tiếp
11: Kiểm tra điểm
```

Dấu `|` ghép hai mẫu đều lấy `phut` cùng kiểu. Trong `main`, nhánh `_` có lý do rõ ràng: các trường hợp còn lại chỉ cần in nhãn, còn quyết định nhãn nào vẫn do `nut` xử lý đầy đủ. Mô hình tránh được hai trạng thái cùng xảy ra nhưng `u8` vẫn cho phép điểm 11. Ở bài 4.4 ta sẽ học cách từ chối giá trị sai ngay chỗ nhập.

</details>

Xem thêm [cấu trúc match](https://doc.rust-lang.org/book/ch06-02-match.html).
