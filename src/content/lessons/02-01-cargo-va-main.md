---
title: "Cài bộ công cụ và chạy chương trình đầu tiên"
description: "Dùng rustup, rustc và Cargo đúng việc, tạo một dự án riêng và đọc thông báo lỗi đầu tiên."
chapter: 2
order: 1
---
Đích đến của bài này rất cụ thể: chạy một lệnh trong terminal và thấy dòng **Chào bạn, Rust đang chạy!** do chính tệp bạn sửa tạo ra. Nếu chưa thể cài thêm phần mềm, mở [Rust Playground](https://play.rust-lang.org/), chọn Stable, edition 2024 rồi chạy khối Rust bên dưới. Khi có máy tính, hãy làm thêm phần Cargo.

## Bản đồ của một buổi thực hành

Hình dung bạn giữ hai mảnh giấy cạnh nhau: tệp `src/main.rs` ở một bên, terminal ở bên kia. Mỗi lệnh sẽ làm một trong hai việc: hỏi thông tin về công cụ hoặc yêu cầu Cargo làm việc trên dự án **tại vị trí đang đứng**. Hãy dự đoán hai tình huống trước khi làm: `cargo --version` cần `Cargo.toml` không? Và `cargo run` có còn chạy được khi bạn đứng trong thư mục nhà, bên ngoài dự án không?

| Việc bạn muốn | Chỗ cần đứng | Dấu hiệu thành công |
| --- | --- | --- |
| Hỏi phiên bản của Cargo | Thư mục bất kỳ | Một dòng bắt đầu bằng `cargo` kèm phiên bản |
| Cho Cargo chạy dự án mẫu | Thư mục có `Cargo.toml`, hoặc thư mục con của nó | Chương trình in lời chào |
| Sửa câu chào cho lần chạy kế | Sửa và lưu đúng `src/main.rs` | Lần `cargo run` tiếp theo in câu mới |

Trình soạn thảo biết bạn đang mở tệp nào. Cargo không dựa vào tệp đang mở trên màn hình: nó tìm dự án theo thư mục hiện tại hoặc đường dẫn bạn chỉ định. Lỗi “không tìm thấy Cargo.toml” thường giải được bằng `pwd`, trước khi bạn động vào mã.

## Kiểm tra trước khi cài

Trong terminal, chạy từng dòng:

```bash
rustup --version
rustc --version
cargo --version
```

`rustup` quản lý các bộ công cụ; `rustc` dịch mã; `cargo` điều phối dự án, phụ thuộc và các lệnh xây dựng. Nếu đã có `rustc` và `cargo` hỗ trợ edition 2024, bạn có thể tiếp tục dù chúng được cài qua trình quản lý gói của hệ điều hành.

Nếu thiếu, làm theo [hướng dẫn cài Rust chính thức](https://doc.rust-lang.org/book/ch01-01-installation.html) cho đúng hệ điều hành. Mở lại terminal và kiểm tra lần nữa. Khi báo thiếu *linker*, hãy kiểm tra bộ công cụ biên dịch gốc trên máy, chẳng hạn gói `build-essential` trong Ubuntu. Đó là lỗi ở bước liên kết, không phải lỗi dấu câu của Rust.

## Tạo một phòng thí nghiệm riêng

Các lệnh sau dùng Bash. Thư mục `rust_lab` là dự án thực hành riêng, không phải mã nguồn trang giáo trình. Nếu nó đã tồn tại, hãy dùng tên khác và thay tương ứng ở cả hai dòng.

```bash
cd "$HOME"
cargo new --bin --edition 2024 rust_lab
cd rust_lab
ls
```

`Cargo.toml` mô tả gói và edition. `src/main.rs` là điểm bắt đầu của chương trình dòng lệnh. Mở tệp này bằng trình soạn thảo và thay nội dung bằng:

```rust
fn main() {
    println!("Chào bạn, Rust đang chạy!");
}
```

`fn` khai báo hàm; `main` là tên hàm được gọi khi chương trình bắt đầu chạy mã của bạn. Cặp ngoặc nhọn bao một khối lệnh. Dấu `!` trong `println!` cho biết đây là macro. Nó định dạng dữ liệu rồi in kèm xuống dòng. Lưu tệp và chạy trong thư mục chứa `Cargo.toml`:

```bash
cargo check
cargo run --quiet
```

```text
Chào bạn, Rust đang chạy!
```

`cargo check` kiểm tra nhiều lỗi mà chưa dựng bản thực thi cuối cùng. `cargo run` dựng phần cần thiết rồi chạy. `--quiet` giảm thông tin tiến trình của Cargo, không giấu thông báo chương trình in ra.

## Theo dấu một thay đổi từ bàn phím đến màn hình

Giữ bản chào cố định chạy được ở trên. Bây giờ thử viết chương trình có thể nhận tên từ terminal, nhưng **không bắt buộc** người chạy đưa tên. Trước khi bấm chạy, dự đoán đầu ra cho cả hai trường hợp có tên và không tên. Thay `src/main.rs` bằng khối này:

```rust
fn main() {
    let ten = std::env::args()
        .nth(1)
        .unwrap_or_else(|| String::from("bạn"));
    println!("Chào {ten}, Rust đang chạy!");
}
```

```bash
cargo run --quiet
cargo run --quiet -- "Minh Anh"
```

```text
Chào bạn, Rust đang chạy!
Chào Minh Anh, Rust đang chạy!
```

Ở lệnh hai, `--` chia lệnh thành hai phần: mọi thứ trước nó dành cho Cargo, `"Minh Anh"` sau nó được gửi vào chương trình. Dấu nháy giữ cả họ tên làm một đối số. Trong mã, `args()` mở dãy đối số và `nth(1)` lấy mục thứ hai vì mục đầu thường là tên hoặc đường dẫn chương trình. Phần còn lại dùng chữ “bạn” nếu thiếu mục đó. Cách đọc từng phần sẽ rõ ở các chương sau; bài này chỉ cần bạn biết **đâu là tham số của Cargo, đâu là đầu vào từ người dùng**.

Thử chạy `cargo run --quiet -- Minh Anh` mà không có dấu nháy. Dự đoán dựa vào số lượng đối số. Kết quả là `Chào Minh, Rust đang chạy!`, vì `Minh` và `Anh` đã bị shell tách ra. Lỗi này không nên sửa bằng cách cắt hoặc nối cứng tên ở trong chương trình nếu yêu cầu ban đầu là truyền một đối số.

## Dùng thông báo để khoanh vùng lỗi

Thử ba lỗi riêng biệt, sửa lỗi cũ trước khi tạo lỗi mới. Nếu thư mục cha của dự án cũng có `Cargo.toml`, mô phỏng lỗi thứ hai bằng một thư mục tạm trống thay vì thực sự chạy dự án khác.

1. Đổi `ten` bên trong dấu ngoặc nhọn của câu in thành `tne` rồi chạy `cargo check`. Tìm dòng có cụm `cannot find value`. Tên trong chuỗi định dạng cũng phải trùng với biến.
2. Trong shell, chạy `pwd`, chuyển ra khỏi thư mục dự án và chạy `cargo check`. Nếu báo không có `Cargo.toml`, bình tĩnh quay trở lại dự án. Lỗi này xảy ra trước khi Cargo đọc dòng Rust nào.
3. Giữ chương trình chạy được, nhưng quên dấu nháy khi truyền tên hai tiếng. Trình biên dịch không báo lỗi; hãy kiểm tra đầu vào của **lần chạy**.

<details>
<summary>Đối chiếu: không dùng một cách sửa cho cả ba lỗi</summary>

Trường hợp 1 sửa tên trong mã. Trường hợp 2 sửa thư mục làm việc hoặc dùng `--manifest-path` khi biết đường dẫn tệp dự án. Trường hợp 3 sửa cú pháp bao đối số ở shell. Trước khi đổi mã, hỏi “lỗi xuất hiện trước, trong hay sau bước biên dịch?”. Đặt lại tên `ten` và xác minh cả hai lệnh Cargo ở trên in đúng câu chào.

</details>

## Bài tập: tạo lỗi có chủ đích

Trong phòng thí nghiệm, xóa **một** dấu `)` sau chuỗi rồi chạy `cargo check`. Tìm tên tệp, số dòng, dấu mũ chỉ vị trí và từ nói về dấu phân cách. Khôi phục dấu bị thiếu, đổi lời chào rồi chạy lại.

**Đối chiếu.** Khi đọc lỗi, vị trí được chỉ đôi khi là chỗ trình biên dịch lần đầu không thể hiểu tiếp, không hẳn nơi bạn gõ sai. Hãy kiểm tra cả dòng ngay trước đó. Các bài sau mặc định bạn thay toàn bộ `src/main.rs` bằng từng ví dụ hoàn chỉnh và chạy `cargo run --quiet`.
