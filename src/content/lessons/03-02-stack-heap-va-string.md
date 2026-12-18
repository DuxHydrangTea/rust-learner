---
title: "Vẽ String trên stack và heap"
description: "Phân biệt thông tin quản lý chuỗi, vùng chứa byte, độ dài đang dùng và sức chứa."
chapter: 3
order: 2
---

Bạn gõ `Rust` vào nhật ký học rồi thêm đúng một chữ `ế`. Trên màn hình, ghi chú dài thêm một chữ. Máy lại vừa nhận **ba byte** mới. Nếu chương trình hết chỗ ghi, tại sao nó không phải di chuyển cả hàm đang chạy? Hãy thử dành chỗ trước cho ghi chú, dùng hết chỗ, rồi xem thao tác nào thực sự buộc sức chứa tăng.

Dành **khoảng 20 phút**. Bạn sẽ phân biệt nội dung chuỗi với bản quản lý của nó, sau đó đặt cả hai vào bức tranh lớn hơn: stack và heap thuộc không gian địa chỉ của tiến trình; RAM và cache là những nơi phần cứng giữ dữ liệu đang cần.

## 1. Dự đoán khi thêm, lấp đầy và xóa

Ghi nhanh ba dự đoán: `"Rustế"` dài 5 hay 7 byte? Khi lấp kín chỗ rồi thêm một byte, sức chứa sẽ giữ nguyên hay tăng? Sau khi xóa nội dung, chương trình còn có thể dùng lại chỗ cũ không?

Trong dự án Cargo thực hành từ chương 2, thay `src/main.rs` bằng ví dụ rồi chạy `cargo run --quiet`. Chương trình chỉ dùng thư viện chuẩn.

```rust
fn dien_kin(ghi_chu: &mut String) {
    let con_trong = ghi_chu.capacity() - ghi_chu.len();
    for _ in 0..con_trong {
        ghi_chu.push('.');
    }
}

fn main() {
    let mut ghi_chu = String::with_capacity(8);
    ghi_chu.push_str("Rust");
    let suc_chua_dau = ghi_chu.capacity();
    println!("Ban đầu: {} byte", ghi_chu.len());

    ghi_chu.push('ế');
    println!("Sau một chữ: {ghi_chu} ({} byte)", ghi_chu.len());
    println!("Vẫn vừa chỗ cũ: {}", ghi_chu.capacity() == suc_chua_dau);

    dien_kin(&mut ghi_chu);
    println!("Đã dùng hết chỗ: {}", ghi_chu.len() == ghi_chu.capacity());
    ghi_chu.push('!');
    let suc_chua_moi = ghi_chu.capacity();
    println!("Sức chứa tăng: {}", suc_chua_moi > suc_chua_dau);

    ghi_chu.clear();
    println!("Sau clear: {} byte", ghi_chu.len());
    println!("Giữ chỗ để dùng lại: {}", ghi_chu.capacity() == suc_chua_moi);
}
```

```text
Ban đầu: 4 byte
Sau một chữ: Rustế (7 byte)
Vẫn vừa chỗ cũ: true
Đã dùng hết chỗ: true
Sức chứa tăng: true
Sau clear: 0 byte
Giữ chỗ để dùng lại: true
```

Ở đây `&mut` chỉ có nghĩa hàm `dien_kin` được dùng tạm ghi chú để sửa nó; hàm trả về thì `main` tiếp tục dùng. Bạn sẽ tự viết và đọc kiểu truy cập đó ở các bài kế tiếp. Còn `_` trong vòng lặp nghĩa là không cần đặt tên cho mỗi lượt.

Bài này in các quan hệ như “sức chứa tăng” thay vì một số đoán trước. `with_capacity(8)` bảo đảm **ít nhất** 8 byte, không yêu cầu đúng 8. Sau lần mở rộng kế tiếp, cũng không nên dựa vào một công thức nhân đôi. Dùng ký hiệu `c` cho sức chứa thực tế ban đầu và `m` cho sức chứa sau khi tăng, bảng theo dõi không còn phụ thuộc các con số tình cờ:

| Dừng ngay sau | Độ dài tính bằng byte | Sức chứa tính bằng byte | Có buộc tăng chỗ không? |
| --- | --- | --- | --- |
| `push_str("Rust")` | 4 | `c ≥ 8` | Không |
| `push('ế')` | 7 | `c` | Không: còn đủ ít nhất 4 byte trước đó |
| `dien_kin(...)` | `c` | `c` | Không: lấp đủ, không lấp thừa |
| `push('!')` | `c + 1` | `m ≥ c + 1` | Có |
| `clear()` | 0 | `m` | Không, chỗ vẫn giữ để dùng lại |

Thử đọc hai cột độ dài và sức chứa bằng đơn vị chung. “Thêm một chữ” ở lượt đầu tốn 3 byte vì `ế` ở đây là một giá trị Unicode được mã hóa thành ba byte UTF-8. `'.'` và `'!'` mỗi giá trị tốn 1 byte. Đó là lý do vòng lặp lấp kín chính xác.

## 2. Vẽ hai chiếc hộp, rồi mô phỏng lời gọi hàm

Một `String` là giá trị sở hữu vùng đệm UTF-8. Bạn có thể hình dung nó quản lý **vị trí, độ dài và sức chứa** mà không cần biết thứ tự các trường trong bộ nhớ. Khi ghi chú là biến cục bộ trong `main`, các thông tin quản lý thường được giữ trong khung của hàm hoặc thanh ghi. Vùng đệm có cấp phát nằm trên heap.

```text
Khi main đang giữ ghi_chu

  Giá trị quản lý ghi_chu           Vùng đệm đã cấp phát
  ┌─────────────────────┐          ┌──────────────────────────┐
  │ vị trí ──────────────┼─────────→│ R  u  s  t  [còn chỗ…]  │
  │ độ dài = 4 byte     │          └──────────────────────────┘
  │ sức chứa ≥ 8 byte   │
  └─────────────────────┘
```

Vẽ lại sau khi thêm `ế`: ở hộp phải thêm ba ô byte, ở hộp trái đổi độ dài từ 4 thành 7. Thử vẽ sau `clear()`. Không vẽ mũi tên biến mất: sức chứa vẫn còn. Cũng đừng tô cả vùng đệm thành byte 0. `clear()` xóa **nội dung logic** của chuỗi; nó không phải cách xóa bí mật khỏi bộ nhớ.

**Stack** (*ngăn xếp*) giúp nghĩ về thứ tự lời gọi. `main` đang dở thì gọi `dien_kin`; lời gọi cần giữ vị trí để quay lại và các trạng thái của riêng nó như `con_trong`. Xong `dien_kin` thì chương trình quay lại dòng sau lời gọi trong `main`. Nếu `dien_kin` còn gọi thêm hàm khác, hàm được gọi sau cùng trở về trước. Vẽ các khung như chồng thẻ: đẩy một thẻ khi gọi, lấy thẻ trên cùng khi quay lại. Trình biên dịch có thể gộp lời gọi, dùng thanh ghi, hoặc xóa hẳn biến đã suy ra; các thẻ là cách theo dấu công việc chứ không phải bản vẽ bắt buộc của mã máy.

**Heap** hỗ trợ các vùng cấp phát có kích thước và vòng đời linh hoạt. Ví dụ, `main` có thể giữ vùng đệm khi gọi hàm khác, rồi mở rộng nó theo lượng chữ đã nhập. Khi sức chứa tăng, bộ cấp phát có thể mở rộng vùng hiện tại nếu có chỗ hoặc cấp vùng mới và chuyển byte sang đó. Thí nghiệm xác nhận **sức chứa** tăng, không cho biết **địa chỉ** đổi. Địa chỉ tình cờ giống hoặc khác giữa hai lượt chạy không chứng minh ngôn ngữ luôn đặt biến ở cùng nơi.

## 3. Địa chỉ ảo, RAM và cache là ba câu hỏi khác nhau

Hãy tưởng tượng bạn mang số phòng 340 tới lễ tân. Số đó có nghĩa trong sơ đồ của **tòa nhà này**. Một khách sạn bên cạnh cũng có số 340 mà không có nghĩa hai người cùng phòng. Tương tự, chương trình dùng **địa chỉ ảo** trong không gian địa chỉ của tiến trình. Cùng một giá trị địa chỉ ở hai tiến trình có thể chỉ tới những vùng vật lý khác nhau; cũng có những vùng được chia sẻ có chủ đích. Hệ điều hành và phần cứng hợp tác theo từng *trang* để kiểm soát địa chỉ hợp lệ, ánh xạ và quyền đọc/ghi.

Trong lúc CPU cần byte nào đó, việc truy cập thường được phục vụ từ cache nếu dữ liệu đã ở gần lõi; nếu thiếu có thể phải xuống các tầng chậm hơn như RAM. Hệ điều hành có thể phải xử lý khi trang chưa sẵn sàng, chẳng hạn nạp dữ liệu từ tệp hoặc cấp trang mới. Đây là một sơ đồ ý niệm, không phải thứ tự mọi truy cập đều đi qua:

```text
Câu hỏi của chương trình: byte đó có địa chỉ ảo nào?
Câu hỏi của hệ điều hành/phần cứng: địa chỉ đó ánh xạ ở đâu?
Câu hỏi trong lúc truy cập: dữ liệu cần có sẵn ở cache hay phải đi xa hơn?
```

Trên máy thông thường, **cả stack và heap đều có địa chỉ ảo**. Chúng không phải tên hai chip khác nhau, và không có quy tắc “stack là cache, heap là RAM”. Một vòng lặp duyệt các byte liền kề của vùng cấp phát trên heap có thể tận dụng cache. Dữ liệu tĩnh của literal như `"Rust"` cũng có thể nằm ở vùng khác. `push_str("Rust")` sao chép các byte đó vào vùng đệm mà ta vừa dành cho ghi chú.

Quan trọng với Rust: **quyền sở hữu không quyết định theo loại nơi ở**. Một `String` bên trong phần tử của `Vec` vẫn sở hữu vùng đệm của nó. Một tham chiếu đến số cục bộ vẫn chỉ được dùng khi số đó còn sống. Bài tiếp theo dùng những quy tắc này để lý giải tại sao chuyển một ghi chú không làm cả vùng byte bị nhân đôi.

## 4. Bài tập: dùng lại ghi chú cho phiên sau

Sửa chương trình để cấp ít nhất 12 byte, thêm `'!'` thay cho `'ế'` và in thêm một dòng sau `clear()`. Dòng mới nối `"Về nhà"` vào chuỗi đã xóa, rồi in độ dài và xem sức chứa có bằng `suc_chua_moi` không.

Mục tiêu: dòng thứ hai in `Sau một chữ: Rust! (5 byte)`; ba phép kiểm tra sức chứa vẫn cho `true`; sau `clear()` vẫn báo 0 byte. Dòng mới phải in `Phiên sau: Về nhà (9 byte), không cần cấp thêm: true`. Hãy giải thích vì sao một bộ nhớ đủ dùng lại có thể giúp tránh cấp phát trong vòng lặp xử lý nhiều ghi chú, nhưng cũng có thể giữ chỗ quá lâu sau một ghi chú rất lớn.

<details>
<summary>Gợi ý 1: đếm theo byte</summary>

Chữ `ề` chiếm 3 byte; `à` chiếm 2. Tính cả dấu cách. Ngay sau `clear()`, độ dài về 0 nhưng `suc_chua_moi` vẫn còn. Bạn không cần tạo một `String` mới.

</details>

<details>
<summary>Gợi ý 2: theo dõi đúng biến</summary>

Chèn `ghi_chu.push_str("Về nhà");` **dưới** hai dòng in sau `clear()`. So sánh sức chứa hiện tại với `suc_chua_moi`, không phải với sức chứa trước lúc lấp đầy.

</details>

<details>
<summary>Đối chiếu lời giải</summary>

```text
V (1) + ề (3) + dấu cách (1) + n (1) + h (1) + à (2) = 9 byte
```

Đặt `let du_cho = ghi_chu.capacity() == suc_chua_moi;` rồi in `println!("Phiên sau: {ghi_chu} ({} byte), không cần cấp thêm: {du_cho}", ghi_chu.len());`. Giữ sức chứa đỡ phải cấp lại với các phiên nhỏ tiếp theo. Nếu có một phiên rất lớn nhưng không bao giờ cần chỗ đó nữa, có thể chủ động bỏ chuỗi cũ hoặc yêu cầu thu hẹp sức chứa khi phù hợp. Chỉ gọi `clear()` không có mục tiêu thu hồi sức chứa.

</details>

Tham khảo: [cách String quản lý vùng đệm](https://doc.rust-lang.org/std/string/struct.String.html) và [tổng quan bộ nhớ ảo trong Linux](https://docs.kernel.org/admin-guide/mm/concepts.html).
