---
title: "Đặt tên cho từng phần dữ liệu bằng struct"
description: "Chuyển cặp số khó hiểu thành một bản ghi buổi học, thêm phương thức đọc và cập nhật."
chapter: 4
order: 1
---
Bạn đặt hẹn học Rust 30 phút, nghỉ một lát ở phút 25 rồi làm thêm bài tập 10 phút. Màn hình chúc mừng hiện “Còn 0 phút”. Nhưng báo cáo cuối tuần **chỉ cộng 30 phút**. Năm phút biến đi đâu?

Hãy sửa kiểu dữ liệu của cuốn nhật ký trước khi sửa màn hình. Bí quyết là xác định con số nào là sự kiện đã xảy ra, con số nào chỉ là cách nhìn về sự kiện đó.

## Từ một danh sách sang một kiểu có tên

Nếu ai đó đưa cho bạn `("Mượn dữ liệu", 25, 30)`, bạn có nhớ 25 là mục tiêu hay số phút đã học không? Kể cả khi hai người viết hai hàm theo hai quy ước ngược nhau, cả hai hàm vẫn có thể nhận cùng kiểu `(String, u32, u32)`. Đó là một lỗi về ý nghĩa mà chương trình vẫn chạy.

Trong bản dưới đây, thử đoán **ba số** trước khi chạy: số phút còn thiếu sau lượt thứ nhất, tổng phút sau lượt thứ hai, số phút còn thiếu sau lượt thứ hai. Thay `src/main.rs` của dự án nháp rồi chạy `cargo run --quiet`.

```rust
struct BuoiHoc {
    chu_de: String,
    muc_tieu: u32,
    da_hoc: u32,
}

impl BuoiHoc {
    fn moi(chu_de: String, muc_tieu: u32) -> Self {
        Self { chu_de, muc_tieu, da_hoc: 0 }
    }

    fn ghi_nhan(&mut self, phut: u32) {
        self.da_hoc += phut;
    }

    fn con_lai(&self) -> u32 {
        self.muc_tieu.saturating_sub(self.da_hoc)
    }
}

fn main() {
    let mut buoi = BuoiHoc::moi(String::from("Mượn dữ liệu"), 30);
    buoi.ghi_nhan(25);
    println!("{}: còn {} phút", buoi.chu_de, buoi.con_lai());
    buoi.ghi_nhan(10);
    println!("Đã học {}, còn {}", buoi.da_hoc, buoi.con_lai());
}
```

```text
Mượn dữ liệu: còn 5 phút
Đã học 35, còn 0
```

`struct` định nghĩa một kiểu bản ghi. Phần giữa hai dấu ngoặc nhọn liệt kê những trường **cùng có mặt** trong mỗi giá trị kiểu đó. Một buổi học có chủ đề, mục tiêu và số phút đã ghi nhận. Định nghĩa kiểu không hề tự tạo buổi học. Chỉ khi gọi `BuoiHoc::moi(...)` trong `main` ta mới tạo một giá trị cụ thể.

Khối `impl BuoiHoc` gắn các thao tác với kiểu vừa tạo. Đọc phần tạo bản ghi theo cách dài: `Self` viết hoa ở đây chính là `BuoiHoc`; `chu_de` viết một lần thay cho `chu_de: chu_de`. Bên trái dấu hai chấm là tên trường, bên phải là giá trị dùng để khởi tạo trường. Số 0 cho `da_hoc` thể hiện một quyết định: buổi mới bắt đầu khi bộ đếm còn trống.

## Tua chậm hai lần bấm nút

Nếu bạn đang nhìn vào dữ liệu lúc chương trình dừng giữa các lệnh, dưới đây là ba trạng thái cần thấy. Cột cuối tính **khi hỏi**, không có ô nhớ riêng trong bản ghi.

| Thời điểm | `muc_tieu` | `da_hoc` | `con_lai()` |
| --- | ---: | ---: | ---: |
| Vừa tạo | 30 | 0 | 30 |
| Sau `ghi_nhan(25)` | 30 | 25 | 5 |
| Sau `ghi_nhan(10)` | 30 | 35 | 0 |

Tại sao không lưu luôn `con_lai`? Hãy tưởng tượng người dùng thay mục tiêu từ 30 thành 45 sau khi học 35 phút. Nếu lưu sẵn “còn 0”, ta phải nhớ cập nhật cả hai nơi. Chỉ cần một nút quên làm việc này là ứng dụng tự mâu thuẫn. Tính lại từ hai con số đang có sẽ cho đúng 10.

Thử thêm hai dòng ở cuối `main`: `buoi.muc_tieu = 45;` và `println!("Mới: {}", buoi.con_lai());`. Lần này hãy chạy, rồi trả mã về như cũ. Bạn có thể sửa trực tiếp trường trong cùng mô-đun. Một phương thức có tên hay không tự bắt buộc người khác dùng nó. Khi học mô-đun, ta sẽ có thêm cách giới hạn đường cập nhật dữ liệu.

Chữ `saturating_sub` rất đáng dừng lại. 30 trừ 35 sẽ âm, không thể lưu dưới dạng `u32`. Với yêu cầu “còn thiếu bao nhiêu”, câu trả lời nhỏ nhất là 0. Ta chặn **phần còn thiếu**, không chặn tổng thời gian thực. Nếu trong `ghi_nhan` bạn lại lưu giá trị nhỏ hơn giữa 35 và 30, đó chính là cách tạo ra lỗi đầu bài.

## Đọc quyền truy cập ngay trên chữ ký

Hãy che thân các hàm, chỉ nhìn phần tham số. Bạn có thể dự đoán điều gì vẫn sử dụng được sau mỗi lời gọi?

| Chữ ký rút gọn | Quyền đã trao | Sau khi gọi |
| --- | --- | --- |
| `moi(chu_de: String, muc_tieu: u32)` | Nhận quyền sở hữu tên, sao chép số | Bản ghi mới giữ tên. |
| `ghi_nhan(&mut self, phut: u32)` | Mượn độc quyền bản ghi | Vẫn dùng được buổi học đã sửa. |
| `con_lai(&self)` | Mượn chung bản ghi | Vẫn đọc được chữ và các số. |

`self` viết thường chỉ giá trị đang nhận lời gọi. `buoi.ghi_nhan(25)` có thể viết thành `BuoiHoc::ghi_nhan(&mut buoi, 25)`. Tương tự, `buoi.con_lai()` tương đương `BuoiHoc::con_lai(&buoi)` trong ví dụ này. Cú pháp dấu chấm cho phép Rust tự mượn theo cách phương thức yêu cầu. Còn `moi` không có `self` vì lúc gọi chưa có buổi nào để nhận thao tác. Đó là một hàm gắn với kiểu, tên `moi` do ta tự chọn.

**Thí nghiệm lỗi:** bỏ `mut` khỏi `let mut buoi` rồi chạy `cargo check`. Bạn sẽ thấy trình biên dịch chỉ ra rằng không thể mượn để sửa một biến không khai báo cho phép thay đổi, thường là `E0596`. Khôi phục `mut`. Từ khóa này thuộc về biến `buoi`, không cần viết `mut` trước từng tên trường.

## Bài tập

Chức năng tiếp theo cần nhãn “đã đạt” và thống kê số phút vượt mục tiêu. Viết hai phương thức chỉ đọc `da_dat` và `vuot`. Với mục tiêu 30, hãy kiểm chứng các mốc 29, 30, 31. Một yêu cầu nữa: không cho bộ đếm quay vòng khi cộng quá khả năng lưu của `u32`; nếu từ chối lần cộng, giữ dữ liệu cũ.

<details>
<summary>Gợi ý 1: kiểm tra điểm vừa chạm và điểm vừa vượt</summary>

So sánh đúng bằng 30 sẽ cho kết quả sai ngay phút 31. Phút vượt bằng 0 ở cả 29 và 30 nên cũng không thể dùng riêng nó để xác định đã đạt.

</details>

<details>
<summary>Gợi ý 2: tính thử rồi mới ghi</summary>

`checked_add` cho `Some(tong)` hoặc `None`. Dùng `if let Some(tong) = ...` để đi vào nhánh cập nhật chỉ khi phép tính thành công. Ta sẽ mổ xẻ cú pháp này ở bài 4.3.

</details>

<details>
<summary>Lời giải độc lập: phân biệt “đã ghi” với “đã đạt”</summary>

```rust
struct BuoiHoc {
    chu_de: String,
    muc_tieu: u32,
    da_hoc: u32,
}

impl BuoiHoc {
    fn da_dat(&self) -> bool {
        self.da_hoc >= self.muc_tieu
    }

    fn vuot(&self) -> u32 {
        self.da_hoc.saturating_sub(self.muc_tieu)
    }

    fn thu_ghi(&mut self, phut: u32) -> bool {
        if let Some(tong) = self.da_hoc.checked_add(phut) {
            self.da_hoc = tong;
            true
        } else {
            false
        }
    }
}

fn main() {
    let mut b = BuoiHoc {
        chu_de: String::from("Rust"),
        muc_tieu: 30,
        da_hoc: 0,
    };
    for them in [29, 1, 1] {
        assert!(b.thu_ghi(them));
        println!("{} {}: {}, vượt {}", b.chu_de, b.da_hoc, b.da_dat(), b.vuot());
    }
    assert!(!b.thu_ghi(u32::MAX));
    assert_eq!(b.da_hoc, 31);
}
```

```text
Rust 29: false, vượt 0
Rust 30: true, vượt 0
Rust 31: true, vượt 1
```

`thu_ghi` trả `true` cả ở phút 29: số phút được ghi thành công, dù chưa đạt mục tiêu. Cặp kiểm tra cuối cố tình gửi một khoảng quá lớn và đảm bảo không làm hỏng lịch sử. Đây là kiểm tra khả năng biểu diễn, chưa kiểm tra thời lượng thực tế của một ngày.

</details>

Đọc thêm [cú pháp phương thức trong Rust](https://doc.rust-lang.org/book/ch05-03-method-syntax.html).
