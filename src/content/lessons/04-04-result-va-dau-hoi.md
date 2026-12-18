---
title: "Đọc số phút từ văn bản bằng Result và dấu hỏi"
description: "Phân biệt lỗi định dạng với số vượt giới hạn và hiểu dấu hỏi chuyển lỗi về đâu."
chapter: 4
order: 4
---
Đến dòng thứ 43 của bảng nhập liệu, chương trình hiện “Sai!” rồi dừng. Bạn kéo lên xem: có ô ghi `"hai lăm"`, có ô ghi `"1500"`, có cả ô chỉ chứa dấu cách. Nếu buộc người dùng đoán ô nào sai và tại sao, ta đã vứt bỏ đúng phần thông tin đắt giá nhất khi phân tích dữ liệu.

Ở [bài Option](/bai/04-03-option-va-cho-trong/), không có phiếu là một tình huống bình thường. Bây giờ người dùng **đã nộp phiếu** nhưng ta không thể nhận nó. Việc tiếp theo tùy thuộc vào lý do bị từ chối.

## Đặt tên cho hai lỗi khác nhau

Quy ước nhật ký: nhập số phút nguyên không âm, tối đa 24 × 60 = 1.440 phút. Cho phép khoảng trắng ở hai đầu. Ngày nghỉ được ghi bằng 0. Trước khi chạy, vẽ hai cánh cửa trên giấy:

```text
văn bản ──> có đọc được thành u32? ──> có nằm trong ngày? ──> nhận
                       │                          │
                       └─ lỗi đọc số              └─ quá giới hạn
```

Đẩy lần lượt `" 25 "`, `"hai lăm"`, `"1500"`, `"0"` qua sơ đồ. Khi gặp lỗi thứ nhất, vòng lặp có còn xử lý các ô sau không? Hãy thay `src/main.rs` trong dự án nháp và chạy `cargo run --quiet`.

```rust
enum LoiPhut {
    KhongDocDuocSo,
    QuaMotNgay,
}

fn doc_phut(chu: &str) -> Result<u32, LoiPhut> {
    let phut = chu.trim().parse::<u32>()
        .map_err(|_| LoiPhut::KhongDocDuocSo)?;

    if phut > 1_440 {
        return Err(LoiPhut::QuaMotNgay);
    }
    Ok(phut)
}

fn main() {
    for mau in [" 25 ", "hai lăm", "1500", "0"] {
        match doc_phut(mau) {
            Ok(phut) => println!("Nhận {phut} phút"),
            Err(LoiPhut::KhongDocDuocSo) => println!("Hãy nhập số nguyên không âm"),
            Err(LoiPhut::QuaMotNgay) => println!("Tối đa 1440 phút"),
        }
    }
}
```

```text
Nhận 25 phút
Hãy nhập số nguyên không âm
Tối đa 1440 phút
Nhận 0 phút
```

`Result<u32, LoiPhut>` là lời hứa của `doc_phut`: nếu thành công trả `Ok` chứa số phút; nếu thất bại trả `Err` chứa một lý do thuộc kiểu `LoiPhut`. Hàm này không tự in gì. Cùng dữ liệu lỗi ấy, một giao diện có thể tô đỏ ô nhập, còn công cụ dòng lệnh có thể in số dòng và tiếp tục.

## Theo dấu một đầu vào

Dừng ở biểu thức có dấu hỏi. Tách nó thành những phần nhỏ rồi lần theo cả hai con đường. Với chuỗi `" 25 "`, diễn biến về kiểu và giá trị như sau:

| Bước | Kiểu kết quả | Giá trị đang có |
| --- | --- | --- |
| `chu.trim()` | `&str` | `"25"` |
| `.parse::<u32>()` | `Result<u32, ParseIntError>` | `Ok(25)` |
| `.map_err(...)` | `Result<u32, LoiPhut>` | `Ok(25)` |
| `?` | `u32` nếu đi tiếp | `25` |
| `phut > 1_440` | `bool` | `false` |

`trim` cho một lát mượn bỏ khoảng trắng hai đầu, không sửa nội dung gốc. `::<u32>` nói rõ muốn đọc ra kiểu gì. Cùng chuỗi chữ số có thể được đọc thành nhiều kiểu khác nhau nên phải có đủ thông tin để Rust chọn.

Với `"hai lăm"`, bước đọc số trả `Err` chứa lỗi của thư viện. `map_err` chỉ làm việc nếu kết quả là lỗi. Phần `|_| LoiPhut::KhongDocDuocSo` là một hàm nhỏ nhận lỗi cũ, bỏ qua chi tiết ấy và tạo lỗi mới theo ngôn ngữ của nhật ký. Với `Ok(25)`, hàm nhỏ đó không chạy.

Khi đến dấu `?`, có hai lối. Nếu là `Ok(n)`, lấy `n` cho phần còn lại. Nếu là `Err`, trả lỗi sớm khỏi **hàm đang chứa dấu hỏi**. Trong ví dụ này hai kiểu lỗi đã giống nhau sau `map_err`. Để thấy rõ, bạn có thể thay dòng khai báo `phut` trong `doc_phut` bằng đoạn tương đương sau, rồi so sánh đầu ra:

```text
let phut = match chu.trim().parse::<u32>() {
    Ok(n) => n,
    Err(_) => return Err(LoiPhut::KhongDocDuocSo),
};
```

Cả hai cách đều không tự thử lại, không nhảy ra khỏi `main` và không tự in lỗi. Chính `match doc_phut(mau)` bên ngoài quyết định báo thế nào. Lượt lặp kế tiếp vẫn xử lý `"1500"`. Số này lọt qua cánh cửa thứ nhất, chỉ vướng ở cánh cửa thứ hai.

## Khi nào không nên dùng unwrap?

Nếu thay cả biểu thức đọc số bằng `chu.trim().parse::<u32>().unwrap()`, con đường thành công trông rất gọn. Vấn đề nằm ở đường còn lại: khi gặp `"hai lăm"`, thay vì nhận một giá trị lỗi để xử lý, chương trình ở ví dụ này sẽ `panic` và không đi tới mẫu 1500. Tình huống người dùng gõ nhầm là chuyện phải dự kiến từ trước.

Một cạm bẫy khác: `.ok()` biến `Result` thành `Option`, bỏ phần lý do lỗi. Nếu bạn chỉ cần đếm xem có bao nhiêu ô hợp lệ thì có thể cân nhắc; nếu phải hướng dẫn người dùng sửa một bảng 500 ô, đừng bỏ thông tin quá sớm.

## Bài tập

Hãy sửa hợp đồng cho rõ hơn: một ô trống cần thông báo **“Chưa nhập”** thay vì **“Sai số”**. Với ô không trống, trước tiên thử đọc `u32`. Nếu đọc được nhưng vượt 1.440 thì báo **“Quá một ngày”**. Không coi ô trống như số 0. Viết bảng dự đoán cho `"  "`, `"0"`, `"1440"`, `"1441"`, `"-1"`, `"2 5"`, `"4294967296"` và `" 25 "`. Tại sao số thứ bảy không nhận cùng thông báo với 1441?

<details>
<summary>Gợi ý 1: đặt việc kiểm tra ô trống ở đâu?</summary>

Sau `trim`, chuỗi chỉ có khoảng trắng trở thành chuỗi rỗng. Hãy xét `is_empty()` trước khi gọi `parse`. Nếu để hai trường hợp nhập chữ và bỏ trống chui vào cùng một nhánh lỗi rồi xóa chi tiết, sau đó khó phân biệt chúng.

</details>

<details>
<summary>Gợi ý 2: có hai giới hạn số khác nhau</summary>

`u32::MAX` là 4.294.967.295. Cửa đọc số sẽ từ chối một số vượt khả năng biểu diễn của nó trước cả bước kiểm tra quy tắc một ngày.

</details>

<details>
<summary>Lời giải và cách tự phát hiện lỗi ngay tại biên</summary>

```rust
enum LoiPhut {
    BoTrong,
    SaiSo,
    QuaMotNgay,
}

fn doc_phut(chu: &str) -> Result<u32, LoiPhut> {
    let sach = chu.trim();
    if sach.is_empty() {
        return Err(LoiPhut::BoTrong);
    }
    let n = sach.parse::<u32>().map_err(|_| LoiPhut::SaiSo)?;
    if n > 1_440 {
        return Err(LoiPhut::QuaMotNgay);
    }
    Ok(n)
}

fn main() {
    for mau in ["  ", "0", "1440", "1441", "-1", "2 5", "4294967296", " 25 "] {
        match doc_phut(mau) {
            Ok(n) => println!("Nhận {n}"),
            Err(LoiPhut::BoTrong) => println!("Chưa nhập"),
            Err(LoiPhut::SaiSo) => println!("Sai số"),
            Err(LoiPhut::QuaMotNgay) => println!("Quá một ngày"),
        }
    }
    assert!(matches!(doc_phut("1440"), Ok(1440)));
    assert!(matches!(doc_phut("1441"), Err(LoiPhut::QuaMotNgay)));
}
```

```text
Chưa nhập
Nhận 0
Nhận 1440
Quá một ngày
Sai số
Sai số
Sai số
Nhận 25
```

`matches!` cho biết kết quả có khớp mẫu chỉ định không. Hãy thử thay `>` bằng `>=`: phép kiểm tra mốc 1440 sẽ phát hiện lỗi. Thử bỏ `trim`: ca cuối đổi từ “Nhận 25” sang “Sai số”, còn ô hai dấu cách cũng bị phân loại nhầm.

Lời giải vẫn cố ý gộp số âm, chữ và số quá lớn cho `u32`. Nếu sản phẩm yêu cầu giải thích từng trường hợp, hãy giữ thêm chi tiết của lỗi phân tích thay vì loại nó bằng `|_|`. Việc chọn kiểu lỗi là một phần của thiết kế trải nghiệm người dùng.

</details>

Bài tiếp theo sẽ đặt `?` trong hàm đọc **một dòng** rồi ghép nhiều dòng lại. Khoanh vùng thất bại nhỏ đến đâu chính là cách bạn quyết định phần còn lại của ứng dụng có thể tiếp tục làm gì.

Đọc thêm [xử lý lỗi có thể phục hồi](https://doc.rust-lang.org/book/ch09-02-recoverable-errors-with-result.html) và [các phương thức của Result](https://doc.rust-lang.org/std/result/enum.Result.html).
