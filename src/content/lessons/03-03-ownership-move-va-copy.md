---
title: "Ai chịu trách nhiệm dọn bộ nhớ?"
description: "Dự đoán tên nào còn dùng được sau phép gán hoặc lời gọi hàm với Move, Copy và Clone."
chapter: 3
order: 3
---

Bạn gửi ghi chú `"Mượn dữ liệu"` vào nhật ký học rồi lại muốn hiện câu đầu trên màn hình. Trong đời thường, “gửi” có thể nghĩa là cho xem, gửi một bản sao hoặc giao hẳn bản gốc. Nếu tên hàm chỉ là `gui`, làm sao biết xong lời gọi còn dùng bản gốc được không? Hãy để **chữ ký hàm** trả lời, rồi tự làm xuất hiện một lỗi mà Rust chặn trước khi chương trình chạy.

Dành **khoảng 20 phút**. Chuẩn bị dự án Cargo thực hành từ chương 2. Các ví dụ thay toàn bộ `src/main.rs`, đều không tải thư viện bổ sung.

## 1. Đố xem Rust có in hai dòng không

Hàm `gui` chỉ in nội dung để mô phỏng bước chuyển ghi chú vào nhật ký. Nó chưa ghi tệp hay gọi mạng. Vấn đề là người viết hàm cho nó **nhận hẳn một `String`**. Hãy đoán: chạy chương trình có in hai dòng giống nhau, in một dòng rồi mất nội dung, hay không chạy được?

```rust
fn gui(noi_dung: String) {
    println!("Đã gửi: {noi_dung}");
}

fn main() {
    let ban_goc = String::from("Mượn dữ liệu");
    gui(ban_goc);
    println!("Xem lại: {ban_goc}");
}
```

Lần này hãy dùng `cargo check`. Bạn sẽ nhận lỗi `E0382`, thường có cụm `borrow of moved value`. Không có dòng “Đã gửi” nào được in: chương trình chưa qua bước biên dịch. Chỉ sửa một chỗ ngay lúc này: **xóa dòng `println!` cuối của `main`**, rồi chạy `cargo run --quiet`. Bản đó chạy được:

```text
Đã gửi: Mượn dữ liệu
```

Bạn vừa xác nhận rằng `gui` có thể xử lý chuỗi. Lỗi ban đầu xảy ra vì **phần sau lời gọi** tiếp tục đòi dùng tên cũ, không phải do nội dung có tiếng Việt hay do `println!` in hai lần.

## 2. Vẽ quyền dọn dẹp, không vẽ hai vùng byte

Ở bài trước, `String` có một phần quản lý và một vùng đệm. Dùng bút vẽ một mũi tên từ `ban_goc` đến vùng byte của “Mượn dữ liệu”. Khi đi qua `gui(ban_goc)`, đừng nhân đôi hộp byte. Hãy đổi tên phía đầu mũi tên:

```text
trước lời gọi:    main: ban_goc ───────→ [byte UTF-8 của ghi chú]
trong lời gọi:     gui: noi_dung ──────→ [cùng vùng đệm]
sau lời gọi:      đã hủy giá trị của gui; vùng đệm được trả cho bộ cấp phát
```

Đây là **chuyển quyền sở hữu**, hay *move*. Rust không yêu cầu sao chép toàn bộ nội dung chuỗi khi move. Tên `ban_goc` có thể vẫn nằm trong phạm vi cú pháp, nhưng giá trị đã được chuyển nên không thể đọc lại qua tên đó. Khi hàm kết thúc bình thường, giá trị mà nó sở hữu được hủy. Việc trả vùng đệm cho bộ cấp phát cũng không có nghĩa hệ điều hành lập tức lấy từng trang RAM về.

Nếu `ban_goc` và `noi_dung` đều được xem là hai chủ sở hữu độc lập của cùng vùng đệm, chương trình có thể đọc nhầm vùng đã trả hoặc đòi trả cùng vùng hai lần. Thay vì chờ một lỗi khó tái hiện, Rust từ chối đường đi này khi biên dịch. Quy tắc vẫn áp dụng nếu phép chuyển xảy ra qua phép gán `let ban_moi = ban_goc;`: tên mới nhận giá trị, tên cũ không còn đọc được giá trị ấy. Chỗ vật lý mà mã tối ưu lưu con trỏ có thể khác nhau; điều cần bảo toàn là **ai được sử dụng và ai chịu trách nhiệm kết thúc vòng đời**.

## 3. Đọc E0382 theo thứ tự sự kiện

Đặt lại dòng `println!` vừa xóa và chạy lại `cargo check`. Dù ngữ cảnh và định dạng có thể khác theo phiên bản, ba mốc thường hiện rõ. Đừng đọc từ trên xuống như văn bản thông thường; đọc theo cột bên phải:

| Mốc bạn cần tìm | Trong ví dụ | Câu hỏi cần trả lời |
| --- | --- | --- |
| Nơi giá trị xuất hiện | `let ban_goc = String::from(...)` | Kiểu nào đang được sở hữu? |
| Nơi giá trị chuyển đi | `gui(ban_goc)` | Tham số nhận `String` hay `&String`/`&str`? |
| Nơi trình biên dịch cần nó lần nữa | `println!("Xem lại: {ban_goc}")` | Nếu hàm đã nhận hẳn giá trị, lần đọc này lấy từ đâu? |

Chữ *borrow* trong thông báo ở mốc cuối là vì lệnh in chỉ muốn mượn chuỗi để định dạng. Một thao tác chỉ đọc vẫn cần giá trị còn tồn tại. Trình biên dịch có thể gợi ý `clone()` hoặc đổi hàm để mượn, nhưng không biết bạn định cho xem hay giữ luôn bản ghi. Hai cách sửa dưới đây có hành vi và chi phí khác nhau.

## 4. Cách sửa A: chỉ cho xem nội dung

Nếu hàm chỉ in, nó không cần nhận quyền sở hữu. Viết `&str` để nói “tôi cần đọc văn bản”; khi gọi, viết `&ban_goc` để cho mượn. Trong trường hợp này Rust cho phép dùng tham chiếu đến `String` ở vị trí cần `&str`.

```rust
fn gui(noi_dung: &str) {
    println!("Đã gửi: {noi_dung}");
}

fn main() {
    let ban_goc = String::from("Mượn dữ liệu");
    gui(&ban_goc);
    println!("Xem lại: {ban_goc}");
}
```

```text
Đã gửi: Mượn dữ liệu
Xem lại: Mượn dữ liệu
```

Đi theo mũi tên: bản gốc vẫn thuộc `main`; hàm chỉ cầm một lối đọc tạm thời đến dữ liệu đó. Sau khi hàm trả về, `main` có thể đọc lại hoặc chuyển luôn ghi chú cho một nơi khác. Ở đây **không sao chép nội dung vùng đệm**. Việc in vẫn có chi phí định dạng và ghi đầu ra; “mượn không cần bản sao” không có nghĩa cả lời gọi miễn phí.

Vì hàm không sở hữu chuỗi, nó không thể giữ một tham chiếu để dùng vô hạn sau khi dữ liệu gốc đã bị hủy. Trong bài sau, bạn sẽ thấy khi nào người đang sửa và người đang xem có thể làm việc trên cùng ghi chú.

## 5. Cách sửa B: tạo bản độc lập cho nơi nhận

Giả sử bên nhận cần thêm nhãn rồi có thể giữ hẳn bản đã xử lý. Bản gốc vẫn phải nguyên vẹn để bạn sửa riêng. Khi đó, sao chép có chủ đích là hợp lý. Giữ chữ ký nhận `String`; ở lần gọi, đưa `ban_goc.clone()` thay cho bản gốc.

```rust
fn gui(mut noi_dung: String) {
    noi_dung.push_str(" [đã lưu]");
    println!("Đã gửi: {noi_dung}");
}

fn main() {
    let ban_goc = String::from("Mượn dữ liệu");
    gui(ban_goc.clone());
    println!("Xem lại: {ban_goc}");
}
```

```text
Đã gửi: Mượn dữ liệu [đã lưu]
Xem lại: Mượn dữ liệu
```

Với `String`, `clone()` sao chép byte để bản mới có thể sửa độc lập. Với một bản dài hơn, lượng byte phải đọc và chép tăng theo; một chuỗi không rỗng còn cần chỗ chứa bản sao. Trong đoạn mã trên, hàm giữ bản đó đến hết lời gọi; nếu sau này lưu vào một danh sách, nó có thể chuyển tiếp quyền sở hữu vào danh sách. Không suy từ `String::clone()` rằng `clone()` của tất cả các kiểu đều sao chép sâu: vài kiểu chuyển thêm quyền truy cập chung vào cùng một tài nguyên.

**Một lựa chọn nữa.** Nếu bản gốc không cần đọc lại, `gui(ban_goc)` với tham số `String` là thiết kế hợp lệ. Hoặc nếu hàm cần nhận, sửa rồi trả đúng giá trị cho người gọi, cho nó trả `-> String` và dùng `let ban_da_sua = gui(ban_goc);`. Đừng dùng `clone()` chỉ để làm thông báo biến mất nếu bạn chỉ cần xem.

## 6. Vì sao số phút dùng được hai lần?

Trong ví dụ dưới, `u32` là một kiểu `Copy`: truyền giá trị vào một tham số theo giá trị sao chép số, tên cũ vẫn dùng được. Dù Rust cũng ghi chữ “theo giá trị” cho tham số `String` ở ví dụ hỏng, `String` không phải `Copy`.

```rust
fn thong_bao(phut: u32) {
    println!("Ghi nhận: {phut}");
}

fn main() {
    let phut = 7_u32;
    thong_bao(phut);
    println!("Dùng lại: {phut}");
}
```

```text
Ghi nhận: 7
Dùng lại: 7
```

Tách hai câu hỏi khi đọc mã: “Kiểu này có `Copy` không?” và “Hàm cần quyền gì?” Số nhỏ dễ sao chép, nhưng kiểu `Copy` là lựa chọn của kiểu dữ liệu, không phải luật đoán theo kích thước. Một giá trị `String` có phần quản lý tương đối nhỏ nhưng chứa trách nhiệm với vùng đệm, nên không được sao chép ngầm như một số.

## 7. Bài tập: xem trước, gửi, giữ hay bỏ?

Viết lại quy trình sau bằng cùng ghi chú `"Rust"`. Bước xem trước dùng hàm chỉ đọc và không sao chép. Bước gửi nhận và chuẩn bị bản riêng có hậu tố `" + ôn lại"`. Dòng cuối vẫn phải in bản gốc.

```text
Xem trước: Rust
Đã gửi: Rust + ôn lại
Bản gốc: Rust
```

Ghi ra một dự đoán trước khi chạy: nếu bỏ bước cuối vì không còn cần bản gốc, **dòng nào có thể bỏ thao tác sao chép** mà không đổi hai dòng còn lại?

<details>
<summary>Gợi ý 1: mỗi chữ ký phản ánh một công việc</summary>

Viết `fn xem_truoc(noi_dung: &str)` và `fn gui(mut noi_dung: String)`. Hàm xem trước không thêm chữ. Hàm gửi dùng `push_str(" + ôn lại")` ngay trước khi in.

</details>

<details>
<summary>Gợi ý 2: đọc theo thứ tự những lần cần dùng</summary>

Dòng đầu mượn `&ban_goc`. Nếu dòng cuối còn đọc bản gốc, hàm gửi phải nhận một giá trị khác. Phần đọc đầu đã xong khi tới bước gửi; nó không ngăn việc chuyển bản gốc nếu không cần dòng cuối.

</details>

<details>
<summary>Lời giải chạy được</summary>

```rust
fn xem_truoc(noi_dung: &str) {
    println!("Xem trước: {noi_dung}");
}

fn gui(mut noi_dung: String) {
    noi_dung.push_str(" + ôn lại");
    println!("Đã gửi: {noi_dung}");
}

fn main() {
    let ban_goc = String::from("Rust");
    xem_truoc(&ban_goc);
    gui(ban_goc.clone());
    println!("Bản gốc: {ban_goc}");
}
```

Bỏ dòng in cuối và đổi lời gọi thành `gui(ban_goc)` nếu không cần giữ bản gốc nữa. Lần xem trước đã kết thúc, nên Rust chấp nhận chuyển quyền ở lần gọi sau. Hai dòng đầu giữ nguyên kết quả, không cần một vùng đệm thứ hai chỉ để gửi.

</details>

Đọc thêm: [quyền sở hữu trong Rust](https://doc.rust-lang.org/book/ch04-01-what-is-ownership.html).
