---
title: "Mượn để xem, mượn để sửa"
description: "Dùng tham chiếu chung và tham chiếu độc quyền, đọc lỗi xung đột theo lần sử dụng cuối."
chapter: 3
order: 4
---
Trong màn hình sửa nhật ký, bạn muốn bấm “Thêm dấu chấm”, sau đó hiện dòng **“Trước: Rust, sau: Rust.”**. Một cách tưởng như hợp lý là giữ `let truoc = &ban_thao;`, sửa bản thảo rồi in cả hai. Nếu tham chiếu chỉ trỏ tới cùng chuỗi, làm sao nó nhớ được bản cũ?

Ở [bài ownership](/bai/03-03-ownership-move-va-copy/) bạn đã phân biệt việc chuyển quyền sở hữu một `String` với việc sao chép nội dung của nó. Lần này, ta muốn nhiều hàm có thể xem hoặc sửa văn bản mà người giữ bản thảo không mất quyền sở hữu.

## Hai kiểu quyền truy cập

Đọc chương trình và đếm **ba** lần mượn được viết tường minh trong `main`. Trong đó có lần nào trùng thời gian sử dụng với lần sửa không? Hãy đoán chương trình có biên dịch được không, rồi đặt vào `src/main.rs` của dự án nháp và chạy `cargo run --quiet`.

```rust
fn them_cham(van_ban: &mut String) {
    van_ban.push('.');
}

fn main() {
    let mut ban_thao = String::from("Rust");
    let xem_a = &ban_thao;
    let xem_b = &ban_thao;
    println!("Trước: {xem_a}, {} byte", xem_b.len());

    them_cham(&mut ban_thao);
    println!("Sau: {ban_thao}");
}
```

```text
Trước: Rust, 4 byte
Sau: Rust.
```

`let mut` cho phép thay đổi giá trị của biến. `&mut` ở chỗ gọi hàm trao cho hàm quyền truy cập độc quyền trong lần mượn đó. `&mut String` trong chữ ký cho người đọc biết hàm cần quyền sửa nhưng không đòi sở hữu chuỗi. Gọi xong, chủ sở hữu vẫn là `ban_thao`.

Nếu chỉ muốn xem, dùng `&ban_thao`. Hai tên `xem_a` và `xem_b` không chứa hai bản sao của chữ Rust. Hình dưới minh họa **quan hệ** giữa các giá trị ngay trước lần in đầu tiên, không phải bố trí byte cố định của một bản biên dịch:

```text
xem_a ──┐
        ├──> ban_thao: String ──> [R][u][s][t]
xem_b ──┘
```

`xem_b.len()` đọc độ dài theo byte. Tất cả ký tự ở đây thuộc ASCII, nên số byte cũng bằng số chữ. Gọi `push('.')` thêm một ký tự vào chính chuỗi ấy. Nếu vùng chứa byte đã đầy, thao tác thêm có thể phải chuyển dữ liệu sang vùng lớn hơn. Một lát chuỗi cũ trỏ vào vùng byte ban đầu khi ấy sẽ gặp rắc rối. Bài sau ta sẽ thấy cách tạo lát chuỗi.

Không phải mọi thay đổi đều cấp phát lại. Cũng cần phân biệt `&String` trỏ đến giá trị quản lý chuỗi với lát `&str` trỏ vào phần văn bản của nó. Rust không đợi kiểm tra còn bao nhiêu chỗ trống rồi mới quyết định. Với cùng phần dữ liệu thông thường, quy tắc ở đây là **nhiều lần mượn chung hoặc một lần mượn độc quyền**, trong khoảng thời gian các quyền ấy được dùng.

## Tự tạo một xung đột rồi gỡ

Chèn chính xác dòng `println!("Cũ: {xem_a}");` **sau** `them_cham(&mut ban_thao);`. Lần này chạy `cargo check` thay vì chạy chương trình. Đây là lỗi có chủ ý; chưa có dòng nào được thực thi.

Bạn thường gặp mã `E0502`. Lời chẩn đoán có thể thay đổi theo phiên bản. Hãy đọc theo trình tự sự kiện, không theo thứ tự các mũi tên trên màn hình:

| Mốc | Biểu thức | Vì sao nó liên quan? |
| --- | --- | --- |
| A | `let xem_a = &ban_thao;` | Bắt đầu mượn chung. |
| B | `them_cham(&mut ban_thao);` | Cần mượn độc quyền cùng dữ liệu. |
| C | `println!("Cũ: {xem_a}");` | Chứng minh lần mượn ở A còn phải dùng qua B. |

```text
                    A          B          C
xem_a               ├─────────────────────┤
quyền sửa ở B                  ├─┤
                                ↑ chồng lấp
```

Đừng vội xóa dấu `&` ở A. Nếu đổi thành `let xem_a = ban_thao;`, bạn đã chuyển quyền sở hữu. Những dòng sau dùng `ban_thao` lại gặp lỗi khác. Cũng đừng chỉnh `them_cham` thành nhận `&String`: `push` cần quyền sửa, mà người gọi chỉ cho đọc.

## Vì sao không cần đặt thêm cặp ngoặc?

Quay về bản đầu. `xem_a` vẫn là một tên có thể nhắc đến ở cuối khối `main`. Nhưng nếu không còn lần dùng nào cần đến nó sau `println!` đầu tiên, trình biên dịch có thể kết thúc lần mượn sớm hơn cuối khối. Xóa lần dùng ở C thì xung đột biến mất. Không phải lần in đầu tiên đã “tiêu hủy” tham chiếu; chính những chỗ sẽ dùng nó tiếp mới là điều cần xem.

Một mẹo khi gỡ lỗi: vẽ đường từ chỗ tạo tham chiếu tới lần sử dụng cuối theo đường chạy đang xét. Nếu định mượn để sửa ở giữa, hãy hỏi **mình thực sự cần giữ thông tin gì qua lần sửa này?**

| Giao diện mong muốn | Giữ lại | Công việc phải làm |
| --- | --- | --- |
| Hiện trước rồi sửa, sau đó hiện sau | Không giữ bản cũ | In trước, như chương trình đầu. |
| Hiện độ dài trước và sau trên một dòng | `let cu = ban_thao.len();` | Sao chép một số `usize`. |
| Hiện cả hai văn bản sau khi người dùng xác nhận | `let cu = ban_thao.clone();` | Tạo bản độc lập, sao chép nội dung. |

Thử phương án thứ hai: thay `xem_a`, `xem_b` và lệnh in đầu bằng `let cu = ban_thao.len();`. Giữ lần sửa. Ở cuối in `println!("{cu} -> {}", ban_thao.len());`. Bạn sẽ thấy `4 -> 5`. Một con số giữ lại độ dài cũ, chứ không giữ quyền truy cập dài hạn vào chuỗi. Đó là lý do cách này vẫn đúng khi chuỗi dài hàng nghìn ký tự.

## Bài tập

Làm chức năng xem trước thay đổi. Sau **hai** lần gọi `them_cham`, chỉ in đúng một dòng `Trước: Rust | Sau: Rust.. | Thêm: 2 byte`. Chỉ được tạo tối đa một bản sao nội dung. Không được gõ sẵn số 2 vào câu in. Tự kiểm tra bằng cách bỏ một lần gọi: số byte tăng phải còn 1.

<details>
<summary>Gợi ý 1: có bắt buộc phải giữ bản cũ không?</summary>

Vì lần in duy nhất diễn ra sau cả hai lần sửa, một tham chiếu đến bản thảo không đáp ứng yêu cầu. Hãy tạo bản độc lập trước lần sửa đầu.

</details>

<details>
<summary>Gợi ý 2: hai lần sửa có cần hai biến tham chiếu sống song song?</summary>

Truyền `&mut ban_thao` ngay tại hai chỗ gọi hàm. Hàm không trả tham chiếu ra ngoài nên mỗi lần mượn chỉ cần cho một lời gọi.

</details>

<details>
<summary>Lời giải và thử thách E0499</summary>

```rust
fn them_cham(van_ban: &mut String) {
    van_ban.push('.');
}

fn main() {
    let mut ban_thao = String::from("Rust");
    let cu = ban_thao.clone();
    them_cham(&mut ban_thao);
    them_cham(&mut ban_thao);
    let them = ban_thao.len() - cu.len();
    println!("Trước: {cu} | Sau: {ban_thao} | Thêm: {them} byte");
}
```

```text
Trước: Rust | Sau: Rust.. | Thêm: 2 byte
```

Phép trừ không âm vì hàm chỉ thêm. Nếu cho phép xóa, cần xét riêng trường hợp ngắn đi. Thử đổi `'.'` thành `'…'`: hai lần thêm vẫn là hai ký tự, nhưng tăng **6 byte**. Kiểm chứng trước khi trở lại bản gốc.

Cuối cùng, thay hai lời gọi bằng bốn dòng sau. **Đoạn thay thế này cố ý không biên dịch**:

```text
let a = &mut ban_thao;
let b = &mut ban_thao;
them_cham(a);
them_cham(b);
```

Khi tạo `b`, `a` vẫn sẽ được dùng. Đây là hai lần mượn độc quyền chồng lên nhau, thường báo `E0499`. Di chuyển `them_cham(a);` lên ngay sau dòng khai báo `a` rồi chạy lại. Bạn vẫn thực hiện hai lần thay đổi, nhưng không cần giữ hai quyền sửa cùng lúc.

</details>

Xem thêm [tham chiếu và mượn trong Rust](https://doc.rust-lang.org/book/ch04-02-references-and-borrowing.html).
