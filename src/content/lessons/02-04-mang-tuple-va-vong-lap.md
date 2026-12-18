---
title: "Xử lý nhiều giá trị bằng mảng, tuple và vòng lặp"
description: "Lần theo từng lượt lặp, chọn dạng dữ liệu phù hợp và nhận ra lỗi lệch một phần tử."
chapter: 2
order: 4
---
Cảm biến ghi bốn mức nhiệt: 27, 31, 30 và 29 độ. Bạn muốn biết ngày nào nóng từ 30 độ trở lên, cùng tổng số ngày nóng. Hãy đếm trên giấy trước: phải lấy cả 31 lẫn 30. Hai con số giống vai trò, nhưng số thứ tự ngày và nhiệt độ lại là hai loại thông tin khác nhau.

## Kẻ bảng trước khi mở trình soạn thảo

Đặt bốn thẻ theo hàng: 27, 31, 30, 29. Viết chỉ số 0–3 phía trên, số thứ tự ngày 1–4 phía dưới. Ngay cả khi bỏ qua thẻ 27, thẻ 31 vẫn là ngày 2. Nếu một đoạn chương trình lọc trước rồi mới đánh lại số thứ tự, nó có thể báo ngày 1 và 2 thay vì ngày 2 và 3. Trong mã đầu tiên, bạn sẽ **đính chỉ số vào lúc duyệt dãy gốc**, trước khi quyết định có in không.

Trước khi chạy, đặt hai dấu kiểm: số đếm của lượt đầu phải vẫn bằng 0; lượt thấy đúng 30 phải được tính. Bạn đã có hai điểm để so sánh với bảng truy vết, không phải nhìn mọi thao tác một lúc.

## Dữ liệu cùng loại và dữ liệu đi thành cặp

```rust
fn main() {
    let nhiet_do: [i32; 4] = [27, 31, 30, 29];
    let mut so_ngay_nong = 0;

    for (chi_so, do_c) in nhiet_do.into_iter().enumerate() {
        if do_c >= 30 {
            println!("Ngày {}: {do_c} °C", chi_so + 1);
            so_ngay_nong += 1;
        }
    }

    let tom_tat = (nhiet_do.len(), so_ngay_nong);
    let (so_ngay, so_nong) = tom_tat;
    println!("Có {so_nong}/{so_ngay} ngày nóng");
}
```

```text
Ngày 2: 31 °C
Ngày 3: 30 °C
Có 2/4 ngày nóng
```

`[i32; 4]` là mảng có đúng bốn số nguyên có dấu, dùng được cả khi nhiệt độ âm. Độ dài là một phần của kiểu. `nhiet_do[0]` lấy 27. Chỉ số cuối ở đây là 3, không phải 4. Khi chỉ số đến từ dữ liệu bên ngoài, ưu tiên `get` để nhận biết trường hợp không có phần tử, như sẽ thấy với `Option`.

Tuple, chẳng hạn `(nhiet_do.len(), so_ngay_nong)`, gom các giá trị theo vị trí và cho phép từng vị trí có kiểu khác nhau. Mẫu `let (a, b) = ...` tách chúng thành hai tên.

## Bóc từng lượt lặp

`into_iter()` tạo cách lấy từng giá trị của mảng. Với mảng số nguyên nhỏ ở đây, mảng có thể được sao chép nên sau vòng lặp vẫn dùng được. Đừng mặc định điều đó đúng với mọi kiểu. `enumerate()` ghép thêm chỉ số bắt đầu từ 0; `for` tách từng cặp để dùng.

| Chỉ số | Nhiệt độ | Số ngày nóng sau lượt |
| --- | --- | --- |
| 0 | 27 | 0 |
| 1 | 31 | 1 |
| 2 | 30 | 2 |
| 3 | 29 | 2 |

Khi chỉ cần đếm số lượt, `for i in 0..4` tạo 0, 1, 2, 3; `0..=4` còn có 4. Khi lặp đến lúc một điều kiện không còn đúng, cân nhắc `while`. Với `loop`, bạn phải tự đặt điều kiện thoát như `break` nếu muốn dừng.

## Lỗi chỉ số: vì sao vòng lặp đúng ba lượt rồi một lượt sai?

Thử đọc khối sau mà chưa chạy. Mảng gồm ba số. Phạm vi `0..=nhiet_do.len()` bao gồm **cả** độ dài; ở lần cuối `i` bằng 3. Bạn chờ thấy ba dòng rồi lỗi, một ô rỗng hay số 0?

```rust
fn main() {
    let nhiet_do = [27, 31, 30];
    for i in 0..=nhiet_do.len() {
        println!("Ngày {}: {}", i + 1, nhiet_do[i]);
    }
}
```

Chạy trong dự án thử. Bản trên in ba mức nhiệt rồi phát sinh lỗi truy cập ngoài phạm vi lúc chạy. Nó được viết để hỏng. Không có phần tử giả ở cuối mảng. Dừng ở chỉ số 2 bằng `0..nhiet_do.len()` là cách sửa tối thiểu; hoặc tránh tự tính giới hạn:

```rust
fn main() {
    let nhiet_do = [27, 31, 30];
    for (i, do_c) in nhiet_do.into_iter().enumerate() {
        println!("Ngày {}: {do_c}", i + 1);
    }
}
```

```text
Ngày 1: 27
Ngày 2: 31
Ngày 3: 30
```

Tại sao bản dùng `for` thứ hai dễ giữ đúng hơn? `enumerate` chỉ gắn số vào những phần tử thật sự có. Nếu ngày mai bạn đổi dữ liệu thành năm ngày, điều kiện dừng theo dãy, không theo một con số lẻ loi phải nhớ sửa. Khi chỉ số đến từ người dùng và thật sự cần chọn đúng một ngày, lát cắt và `get` ở các chương sau sẽ giúp trả lời rõ “có hay không”.

### Nâng cấp: ngày nào tăng nhiệt so với hôm trước?

Với `[27, 31, 30, 29, 30]`, viết một vòng `for i in 1..nhiet_do.len()`. Giữ các cặp chỉ số liền nhau; không được so ngày đầu tiên với “ngày 0” theo tên hiển thị. Mục tiêu chỉ in:

```text
Ngày 2 tăng: 27 -> 31
Ngày 5 tăng: 29 -> 30
```

<details>
<summary>Gợi ý và đường biên cần nhớ</summary>

`i = 1` tương ứng ngày 2, chỉ số hôm trước là `i - 1 = 0`. So sánh `nhiet_do[i] > nhiet_do[i - 1]`. Chỉ in khi đúng và dùng `i + 1` làm nhãn. Nếu bắt đầu ở `i = 0`, phép trừ sẽ đưa bạn ra trước dãy (chỉ số có kiểu `usize`, không biểu diễn được số âm). Đổi thử tuần thành toàn các mức nhiệt bằng nhau; lần này không dòng nào được in.

</details>

## Bài tập

Đổi mảng thành `[-2, 0, 4, -1]` và tìm ngày có nhiệt độ dưới 0. Dự đoán kết quả trước khi sửa điều kiện và các nhãn in.

**Đối chiếu.** Dùng `do_c < 0`, kết quả là ngày 1 và 4. Nếu bạn thấy ngày 0 và 3, phép lọc đã đúng nhưng nhãn hiển thị chưa chuyển từ chỉ số sang số thứ tự.
