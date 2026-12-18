---
title: "Bên trong phép cộng đầu tiên"
description: "Theo dấu giá trị từ dữ liệu đầu vào đến thanh ghi, lệnh máy và kết quả trên màn hình."
chapter: 1
order: 1
---

Một app ghi nhật ký luôn cộng thêm **5 phút ôn tập**. Hôm nay, bạn gõ 7 và màn hình hiện 12. Trong bản demo hôm qua, bạn bấm nút mà không nhập gì, màn hình cũng hiện 12. Hai kết quả giống hệt, nhưng nếu người dùng gõ 13 thì chỉ một bản biết hiện 18. Câu hỏi của bài này: **ở thời điểm nào chiếc máy biết số cần cộng với 5?**

Dành khoảng **20 phút**. Bạn sẽ chạy một chương trình nhỏ rồi tự đóng vai CPU. Không cần hiểu cú pháp Rust để làm thí nghiệm; chỉ cần đổi số theo yêu cầu. Nếu chưa cài Rust, làm nhánh trên trình duyệt ngay bên dưới.

Trước khi thử: **CPU** là bộ xử lý trung tâm làm theo các lệnh; **bit** là đơn vị thông tin có giá trị 0 hoặc 1. **Terminal** là cửa sổ bạn có thể gõ lệnh và đọc kết quả dạng chữ.

## 1. Đoán trước khi chạy

Bản đầu chỉ in kết quả mẫu. Bản thứ hai cộng 5 vào số người dùng nhập. Trước khi thử, hãy điền dấu hỏi:

| Cách chạy | Dòng “Mẫu cố định” | Dòng “Từ số bạn nhập” |
| --- | --- | --- |
| không đưa đối số | ? | ? |
| đưa `7` | ? | ? |
| đưa `13` | ? | ? |

*Đối số* là phần chữ bạn gõ sau tên chương trình trong terminal. Ví dụ, ở lệnh `./phut 13`, `13` là một đối số. Nó không sửa tệp mã nguồn.

### Nếu chưa cài Rust: thử trong trình duyệt

Mở [Rust Playground](https://play.rust-lang.org/), để chế độ Stable và chọn edition 2024. Dán **cả khối** dưới đây rồi nhấn **Run**. Trước khi chạy, đoán hai dòng sẽ giống hay khác nhau. Sau đó sửa riêng số `7` ở dòng `let phut = 7;` thành `13` và nhấn **Run** lại.

```rust
fn main() {
    let phut = 7; // Chỉ đổi số 7 ở dòng này cho lần chạy thứ hai.
    println!("Mẫu cố định: {}", 7 + 5);
    println!("Từ số bạn nhập: {}", phut + 5);
}
```

Lượt đầu in `Mẫu cố định: 12` rồi `Từ số bạn nhập: 12`. Lượt hai dòng mẫu vẫn in 12, còn dòng sau in 18. Bạn vừa mô phỏng hai đầu vào để thấy luồng dữ liệu. Playground dựng lại mã mỗi lần nhấn Run, nên thí nghiệm này **chưa cho thấy** một tệp thực thi duy nhất nhận số khác nhau. Bạn có thể chuyển thẳng xuống mục 2 hoặc dùng nhánh terminal để thử điều đó. Hướng dẫn cài Rust có ở chương 2.

### Nếu đã cài Rust: chạy cùng một chương trình ba lần

Nếu trên máy đã có `rustc`, hãy mở trình soạn thảo, lưu đoạn sau vào một thư mục thực hành mới với tên `phut.rs`. Phần đầu chương trình tính kết quả mẫu. Phần còn lại chỉ đọc và xử lý số nếu bạn cung cấp nó.

```rust
use std::{env, process::ExitCode};

fn main() -> ExitCode {
    let mau = 7 + 5;
    println!("Mẫu cố định: {mau}");

    if let Some(chu) = env::args_os().nth(1) {
        // Đọc một số phút trong khoảng 0..=1440. Sai thì báo rõ.
        let Some(phut) = chu.to_str().and_then(|s| s.parse::<i32>().ok()) else {
            eprintln!("Hãy nhập số phút từ 0 đến 1440");
            return ExitCode::FAILURE;
        };
        if !(0..=1440).contains(&phut) {
            eprintln!("Hãy nhập số phút từ 0 đến 1440");
            return ExitCode::FAILURE;
        }

        let tong = phut + 5;
        println!("Từ số bạn nhập: {tong}");
    }
    ExitCode::SUCCESS
}
```

Ở đây, `parse` biến chữ số thành số để làm toán. Bạn chưa cần học `let Some(...)`: cứ đọc khối này như “nếu có đối số thì lấy số hợp lệ hoặc báo lỗi”. `+` là phép cộng; `println!` in kết quả.

Mở terminal ở thư mục chứa `phut.rs`. Các lệnh dưới dành cho Linux hoặc macOS; trong PowerShell dùng `-o phut.exe` và chạy `.\phut.exe` thay cho `./phut`.

```bash
rustc --edition=2024 phut.rs -o phut
./phut
./phut 7
./phut 13
```

Lệnh đầu dựng chương trình **một lần**. Ba lệnh sau đều chạy cùng tệp vừa dựng. Đối chiếu bảng dự đoán với kết quả:

```text
Mẫu cố định: 12

Mẫu cố định: 12
Từ số bạn nhập: 12

Mẫu cố định: 12
Từ số bạn nhập: 18
```

Các dòng trống trong bảng kết quả chỉ để phân cách ba lần chạy.

## 2. Đóng vai lõi CPU với giấy và bút

Tạm gác màn hình. Giả sử chương trình đã đọc chữ `13` từ terminal, đổi thành số 13 và ghi vào một ô mang nhãn `phut`. Đặt hai ô nháp `A` và `B` cạnh tay. Trong mô hình này, chúng là **thanh ghi**: chỗ giữ một lượng dữ liệu nhỏ ngay trong lõi CPU để thao tác nhanh. Ô `tong` ở vùng nhớ bên ngoài lõi, ban đầu chưa ghi. Số dưới đây là thứ tự lệnh giả định, không phải nhịp đồng hồ.

```text
1  ĐỌC A, phut    ; đặt số từ ô phut vào A
2  ĐẶT B, 5       ; mang số 5 có ngay trong lệnh vào B
3  CỘNG A, B      ; cộng hai ô, ghi đè kết quả vào A
4  GHI tong, A    ; chép A vào ô tong
```

Lấy giấy làm một lượt. Ở dòng 3, tự hỏi **thứ gì thay đổi** và **thứ gì giữ nguyên**. So với lời giải:

| Sau lệnh | A | B | Ô `tong` | Việc vừa xong |
| --- | --- | --- | --- | --- |
| 1 | 13 | chưa cần biết | chưa ghi | Đã lấy số người dùng nhập |
| 2 | 13 | 5 | chưa ghi | Đã có đủ hai số hạng |
| 3 | 18 | 5 | chưa ghi | Đã tính trong lõi |
| 4 | 18 | 5 | 18 | Đã lưu ở chỗ định trước |

Ngay sau lệnh 3, số 18 đã có nhưng ô `tong` còn trống. Ngay sau lệnh 4, ô `tong` đã có số nhưng terminal vẫn chưa hiện chữ `18`. Chương trình cần đổi số thành ký tự `1` rồi `8`, ghép câu thông báo và gửi dữ liệu ra luồng đầu ra. **Tính ra, lưu lại và hiển thị là ba việc khác nhau.** Nếu mã tính đúng nhưng in nhầm biến, màn hình vẫn sai.

## 3. Từ một dòng Rust đến lệnh phần cứng

Một lệnh máy thật là một mẫu bit theo quy ước của CPU. Quy ước này gọi là **kiến trúc tập lệnh**. CPU x86-64 và ARM64 đều cộng được, nhưng không nhất thiết dùng cùng cách mã hóa, số thanh ghi hoặc cú pháp để viết lệnh cho người đọc. Bảng trên chỉ là kế hoạch để bạn đóng vai; không phải lệnh mà hai CPU đó chạy được.

Để chạy đúng thứ tự, lõi cần theo dõi vị trí lệnh. Đầu tiên hãy nghĩ “lấy lệnh → giải mã xem phải làm gì → thực hiện”. Ví dụ, nếu lệnh yêu cầu cộng, tầng xử lý số học có thể nhận hai toán hạng và ghi kết quả. Lệnh rẽ nhánh có thể đổi vị trí mà CPU đi tới. Trong ví dụ Rust, việc bạn có đưa đối số hay không làm chương trình chọn hai đường đi khác nhau. CPU hiện đại có thể chồng lấp và sắp lịch nhiều bước; mô hình này mô tả điều chương trình quan sát, **không cho biết mỗi phép cộng mất mấy nhịp**.

Mã Rust đứng trước một lớp nữa: **trình biên dịch** chuyển nó thành dạng máy đích thực thi được. Trình biên dịch có thể giữ số 5 ngay trong lệnh cộng, dùng thanh ghi khác hoặc không tạo ô `tong` trong bộ nhớ. Vì vậy không có quy tắc “một dòng Rust bằng bốn lệnh”. Đích đến là hành vi đúng, chứ không phải tái hiện từng ô trong bảng.

## 4. Điều gì có thể làm trước khi nhận đầu vào?

So sánh hai dòng khi đang dựng chương trình:

| Biểu thức | Có sẵn khi biên dịch | Phải đợi lúc chạy |
| --- | --- | --- |
| `7 + 5` | Cả hai số, có thể dùng ngay 12 | Định dạng và in kết quả |
| `phut + 5` | Chỉ số 5 | Đọc, kiểm tra đầu vào và tính kết quả tương ứng |

Dùng 12 thay cho cả phép tính `7 + 5` là *tính trước biểu thức hằng* (*constant folding*). Dù sau đó máy vẫn phải in “12”, ta không cần buộc CPU cộng hai số tại thời điểm in. Ngược lại, trình biên dịch không biết người dùng gõ 7 hay 13 sau khi tệp thực thi đã được tạo. Nó vẫn tối ưu được phần xử lý động, nhưng không thể thay **mọi** kết quả bằng 12.

Nếu muốn tận mắt thấy dấu vết, lưu khối **tùy chọn** dưới đây thành `hai_phep.rs`. Đây là hai hàm của một thư viện nhỏ, không phải chương trình có `main`. `wrapping_add` nói rõ số học quay vòng ở biên; với số phút bài này dùng, nó vẫn cộng như bình thường.

```rust
pub fn ket_qua_mau() -> i32 {
    7 + 5
}

pub fn ket_qua_tu(phut: i32) -> i32 {
    phut.wrapping_add(5)
}
```

```bash
rustc --edition=2024 --crate-type=lib -O -C link-dead-code --emit=llvm-ir hai_phep.rs -o hai_phep.ll
grep -nE 'define .*ket_qua_|ret i32 12|add i32' hai_phep.ll
```

`.ll` là văn bản mô tả dạng trung gian của trình biên dịch, **chưa phải mã máy**. Bản Rust dùng trong bài cho thấy một hàm có `ret i32 12` (trả thẳng 12), còn hàm kia có `add i32` với một toán hạng là đầu vào. `-C link-dead-code` yêu cầu giữ cả ví dụ chưa có chương trình gọi đến; bỏ tùy chọn ấy có thể làm hai hàm biến mất khỏi tệp để tối ưu. Tên đã mã hóa, thứ tự dòng và kiểu viết có thể thay đổi giữa các bản công cụ. Nếu không có `grep`, mở tệp và tìm `ket_qua_mau`, `ket_qua_tu`. Bỏ qua phần tự chọn này không ảnh hưởng bài tập.

## 5. Bài tập: bắt lỗi bản demo

Sửa chính chương trình `phut.rs` để buổi ôn dài **8 phút** cả trong mẫu và khi nhận đầu vào. Giữ ví dụ mẫu đầu vào 7. Dự đoán `./phut 0` và `./phut 13` trước khi dựng bản mới. Phép thử đạt khi:

- Cả hai lượt đều in `Mẫu cố định: 15`.
- Lượt đưa 0 in thêm `Từ số bạn nhập: 8`. Lượt đưa 13 in thêm `Từ số bạn nhập: 21`.
- Lượt `./phut cam` không in dòng “Từ số bạn nhập”; luồng lỗi báo `Hãy nhập số phút từ 0 đến 1440`.

<details>
<summary>Gợi ý 1: tìm hai chỗ có cùng quy tắc</summary>

Hiện số 5 xuất hiện trong hai phép cộng riêng. Đổi một chỗ sẽ làm một trong hai lộ trình lệch. Sửa cả hai, hoặc đặt `let phut_on = 8;` ngay đầu `main` rồi dùng tên đó ở cả hai phép cộng.

</details>

<details>
<summary>Gợi ý 2: nếu kết quả vẫn như cũ</summary>

Kiểm tra tệp đã lưu, chạy lại lệnh `rustc --edition=2024 phut.rs -o phut`, rồi thử đúng tệp `./phut` trong thư mục đó. Chương trình đã dựng lần trước không tự đọc lại `phut.rs`.

</details>

<details>
<summary>Đối chiếu lời giải và mô hình CPU</summary>

Dùng `let mau = 7 + phut_on;` và `let tong = phut + phut_on;`. Khi thử lượt 13, thanh ghi `A` nhận 13, `B` nhận 8, phép cộng ghi 21 vào `A` trước bước lưu. Với `cam`, kiểm tra đầu vào thất bại nên luồng xử lý rời `main` **trước** phép cộng động. Dòng mẫu vẫn xuất hiện vì nằm trước bước kiểm tra.

</details>

Trước khi chuyển bài, hãy thử giải thích cho người khác bằng một câu: **vì sao phải dựng lại khi đổi 5 thành 8, nhưng không phải dựng lại khi đổi 7 thành 13 trong lệnh chạy?** Bài sau sẽ tháo một lớp nữa: số 13 và chữ “13” thực ra dùng những byte khác nhau như thế nào.
