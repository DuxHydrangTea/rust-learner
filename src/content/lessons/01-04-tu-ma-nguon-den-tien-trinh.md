---
title: "Từ tệp main.rs đến chương trình đang chạy"
description: "Phân biệt mã nguồn, trình biên dịch, tệp thực thi và tiến trình trước khi đụng đến Cargo."
chapter: 1
order: 4
---
Bạn gửi cho một người bạn tệp `main.rs`. Bạn ấy nhấp hai lần và trình soạn thảo mở ra. Không có gì hỏng cả. Phần mở rộng `.rs` thường chỉ một tệp **mã nguồn Rust**. Muốn CPU thực hiện công việc, ta cần tạo và chạy một chương trình phù hợp với máy đích.

## Cốt truyện có hai bản in khác nhau

Một nhóm làm bài kiểm tra gửi nhau cùng tệp `phut.rs`. Linh sửa lời chào trong tệp nhưng mở lại chương trình, màn hình vẫn in lời cũ. Mỹ cũng mở tệp đó, nhưng trình soạn thảo chỉ hiện chữ. Ba thứ đang bị gọi chung là “chương trình”: tệp để sửa, tệp mà hệ điều hành có thể khởi chạy, và công việc đang thực sự diễn ra. Hãy tìm xem mỗi người vừa chạm phải thứ nào.

Nếu chưa có Rust, tưởng tượng bạn là nhà in. Thẻ “bản nguồn” chứa `Phiên 1`. Tạo một thẻ “bản thực thi” với cùng dòng. Sau đó sửa **chỉ thẻ nguồn** thành `Phiên 2`. Khi có người yêu cầu chạy, đọc dòng từ thẻ “bản thực thi”. Nó chưa đổi, nên bạn buộc phải đọc phiên 1. Bạn đổi thẻ thực thi ở bước dựng bản mới, không ở bước chạy.

Khi đã có Rust, hãy thử thật trong **thư mục mới** để không ghi đè tệp cũ. Lưu đoạn sau với tên `chao.rs`:

```rust
fn main() {
    println!("Phiên 1");
}
```

```bash
rustc --edition=2024 chao.rs -o chao
./chao
```

Khối Bash dành cho Linux hoặc macOS. Với PowerShell, thêm `.exe` sau tên đầu ra rồi chạy `.\chao.exe`. Sửa “Phiên 1” thành “Phiên 2” trong mã nguồn, lưu tệp, rồi chạy **riêng** lệnh `./chao` trước. Sau đó mới chạy lại cả hai dòng trên. Thứ tự bạn phải quan sát được là:

| Việc vừa làm | Giá trị in ra | Lý do |
| --- | --- | --- |
| Dựng bản đầu và chạy | Phiên 1 | Bản dựng đọc mã nguồn cũ |
| Chỉ sửa nguồn rồi chạy | Phiên 1 | Tệp thực thi vẫn là bản đầu |
| Dựng lại rồi chạy | Phiên 2 | Tệp thực thi mới chứa yêu cầu mới |

Biết cách tách lỗi này giúp bạn không phải đọc lại cả chương trình chỉ vì thấy đầu ra cũ. Trước tiên kiểm tra mình vừa **dựng đúng nguồn** và **chạy đúng tệp** hay chưa.

## Vẽ hai đường biên

```text
Khi dựng chương trình:
mã nguồn → kiểm tra và biên dịch → liên kết → tệp thực thi

Khi dùng chương trình:
tệp thực thi → hệ điều hành tạo tiến trình → chạy → kết thúc
```

Trình biên dịch Rust mang tên `rustc`. Nó phân tích cú pháp, suy luận và kiểm tra kiểu, kiểm tra nhiều quy tắc an toàn bộ nhớ rồi sinh mã cho đích đã chọn. Bước *liên kết* ghép các phần cần thiết để tạo tệp thực thi; một số thư viện có thể được nạp khi chạy. Cargo là công cụ điều phối các bước đó cho dự án, cùng với việc quản lý thư viện phụ thuộc.

Một máy có thể biên dịch cho máy khác nếu có đúng bộ công cụ đích. Nhưng tệp thực thi Linux x86-64 không tự nhiên trở thành chương trình macOS ARM64 khi bạn đổi tên. Tập lệnh CPU, định dạng tệp, hệ điều hành và các thư viện đều có thể ảnh hưởng.

## Chương trình là công thức, tiến trình là một lần nấu

Hãy hình dung một chương trình đếm từ. Mở hai cửa sổ dòng lệnh, một bên đếm bài báo, một bên đếm thư. Hai lần chạy có thể cùng xuất phát từ một tệp thực thi, nhưng là hai *tiến trình* với trạng thái, số đếm và không gian địa chỉ riêng. Chúng vẫn có thể chia sẻ có chủ ý một tệp kết quả. Vì vậy không gian nhớ riêng không ngăn hai chương trình cùng ghi đè tệp.

Mỗi tiến trình có ít nhất một luồng thực thi khi bắt đầu chạy mã của nó. Hệ điều hành phân chia thời gian CPU giữa các luồng có thể chạy. Ngay cả máy chỉ có một lõi cũng có thể làm bạn thấy nhiều công việc cùng tiến triển vì nó luân phiên giữa chúng.

## Tự chẩn đoán theo thời điểm

| Dấu hiệu | Bắt đầu kiểm tra |
| --- | --- |
| Trình biên dịch chỉ vào dấu ngoặc còn thiếu | Cú pháp trong tệp nguồn |
| Mã biên dịch được nhưng không mở được tệp đầu vào | Đường dẫn, thư mục hiện tại, quyền đọc khi chạy |
| Chương trình chạy đến cuối nhưng đếm sai | Quy tắc đếm và dữ liệu thử |

**Dễ nhầm:** biên dịch thành công không có nghĩa kết quả đúng. Ngược lại, sửa mã nguồn rồi chạy trực tiếp một tệp thực thi cũ chưa chắc đã áp dụng bản sửa.

## Phân biệt một tệp và hai lần chạy

Để một chương trình tự nói khi nào nó bắt đầu và kết thúc, thử bản ngắn này trong cùng thư mục. `sleep` chờ khoảng thời gian đã cho; đó không phải phép đo tốc độ CPU. Hệ điều hành có thể trả quyền chạy muộn hơn thời gian tối thiểu.

```rust
use std::{env, process, thread, time::Duration};

fn main() {
    let nhan = env::args().nth(1).unwrap_or_else(|| String::from("không tên"));
    let pid = process::id();
    println!("Bắt đầu {nhan}, PID {pid}");
    thread::sleep(Duration::from_secs(3));
    println!("Kết thúc {nhan}, PID {pid}");
}
```

Lưu thành `phien.rs`, dựng `rustc --edition=2024 phien.rs -o phien`. Chạy `./phien sang` trong một cửa sổ và `./phien chieu` trong cửa sổ khác cùng lúc. Nếu chỉ có một cửa sổ Bash, thử `./phien sang & ./phien chieu & wait`. `&` chạy mỗi lệnh ở nền và `wait` chờ cả hai; trong dòng này, chỉ dùng ở thư mục thực hành và cửa sổ riêng.

<details>
<summary>Điều phải thấy, điều không nên đoán</summary>

Có hai cặp “Bắt đầu”/“Kết thúc”. Mỗi cặp giữ cùng nhãn và cùng PID; các tiến trình sống đồng thời có PID khác nhau trong cùng không gian PID của hệ điều hành. Thứ tự hai dòng bắt đầu **không bị quy định** bởi ví dụ. Cùng tệp thực thi nhưng mỗi lần gọi nhận đối số riêng. Bạn có thể thấy hệ điều hành dùng lại PID nếu thực hiện ở các thời điểm khác nhau; PID không phải một mã bất biến cho tệp.

</details>

## Bài tập

Bạn chạy bộ đếm hai lần. Lần đầu in 12, lần hai in 7. Có thể kết luận tệp thực thi đã thay đổi không? Nếu cả hai đếm cùng một tệp mà vẫn khác thì kiểm tra gì?

**Gợi ý.** Hai đầu vào khác nhau đã đủ để ra hai kết quả. Khi đầu vào tưởng như giống nhau, hãy đối chiếu đường dẫn đầy đủ, nội dung tại thời điểm chạy, tham số và phiên bản chương trình. Ở bài sau, bạn sẽ tự kiểm tra thư mục hiện tại thay vì đoán.

Đọc thêm: [cách chạy một chương trình Rust đầu tiên](https://doc.rust-lang.org/book/ch01-02-hello-world.html).
