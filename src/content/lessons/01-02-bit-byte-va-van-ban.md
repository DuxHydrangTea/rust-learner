---
title: "Một byte có thể là số 65 hoặc chữ A"
description: "Đọc nhị phân, đổi qua hệ mười sáu và phân biệt dữ liệu số với văn bản UTF-8."
chapter: 1
order: 2
---
Tin nhắn ghi `65` và ứng dụng đếm được 65 lượt xem. Cả hai đều hiện hai chữ số, nhưng lưu chúng có cần số byte như nhau? Chưa thể trả lời nếu chưa biết cách biểu diễn. Ta sẽ xây dựng câu trả lời với đúng tám ô vuông.

## Thí nghiệm: hai chữ số chiếm hai ô, còn số đó có thể chỉ chiếm một

Đặt cược trước: ba dòng lệnh sau cho ba kết quả khác nhau hay có hai dòng trùng nhau? Chạy trong Bash trên Linux hoặc macOS; không tạo tệp và không cần Rust. Nếu chưa quen terminal, đọc như một thí nghiệm mẫu rồi quay lại chạy sau bài 1.05.

```bash
printf '%s' '65' | od -An -tx1
printf '\101' | od -An -tx1
printf '%s' 'A' | od -An -tx1
```

`printf` đưa dữ liệu ra, dấu `|` chuyển dữ liệu đó cho `od`, còn `-An -tx1` bảo `od` in từng byte dưới dạng hai chữ số hệ mười sáu, không kèm cột vị trí. `printf '%s'` không tự thêm dấu xuống dòng. Kết quả, bỏ qua khoảng trắng đầu dòng:

```text
36 35
41
41
```

Dòng một gửi hai chữ số mà người nhìn thấy. Trong dòng hai, dấu gạch ngược báo cho `printf` đọc mã *hệ tám* `101`, tức `1 × 64 + 0 × 8 + 1 = 65`, rồi gửi đúng một byte. Dòng ba gửi chữ A; quy tắc UTF-8 cho chữ A cũng đúng byte ấy. **Không nhìn vào byte để đoán mục đích của nó.** Tìm xem bên gửi và bên nhận đã đồng ý biểu diễn dữ liệu ra sao.

Thử tách đường đi ở mỗi lệnh thành ba cột: thứ bạn gõ, thứ được gửi qua ống, thứ bạn thấy in. Ở lệnh đầu, thứ bạn thấy là `36 35`, nhưng một chương trình ở ngay phía sau `printf` sẽ nhận byte của `65`. Chính `od` làm việc trình bày sang hệ mười sáu; nó không biến hai chữ số đầu vào thành số 65.

## Đọc từ phải qua trái

Một *bit* nhận một trong hai giá trị 0 hoặc 1. Trong Rust, một *byte* gồm 8 bit. Muốn đọc một byte như số nguyên không âm, đánh trọng số từ phải sang trái, bắt đầu bằng 1 và nhân đôi mỗi lần dịch sang trái.

```text
Trọng số   128  64  32  16   8   4   2   1
Bit          0   1   0   0   0   0   0   1
Đóng góp     0  64   0   0   0   0   0   1
```

Cộng các vị trí bật: `64 + 1 = 65`. Có hai cách chọn cho mỗi ô, tổng cộng `2⁸ = 256` mẫu. Tính cả số 0, mẫu lớn nhất cho số không dấu là 255. Trong Rust kiểu đó tên `u8`: *unsigned* và 8 bit.

## Rút gọn bằng hệ mười sáu

Chia `01000001` thành `0100` và `0001`. Mỗi nửa gồm 4 bit, có 16 cách, viết gọn bằng các ký hiệu `0` đến `9` rồi `A` đến `F`. Hai nhóm trên lần lượt là 4 và 1; viết `0x41`. Tiền tố `0x` báo hệ mười sáu. Đây vẫn là `4 × 16 + 1 = 65`, không phải số bốn mươi mốt.

## Khi nào 65 có nghĩa là A?

Trình đọc văn bản dùng quy tắc mã hóa. Với UTF-8, chữ `A` ứng với byte `0x41`. Còn văn bản `65` gồm hai ký tự, `6` và `5`, mỗi ký tự có mã riêng.

| Thứ cần lưu | Quy ước | Byte theo hệ mười sáu |
| --- | --- | --- |
| số 65 | số nguyên `u8` | `41` |
| chữ A | UTF-8 | `41` |
| hai chữ số 65 | UTF-8 | `36 35` |
| chữ ế dạng dựng sẵn | UTF-8 | `E1 BA BF` |

Cùng một mẫu bit có thể có nhiều ý nghĩa, tùy quy ước. Ngược lại, chữ bạn nhìn như một ký tự có thể dài vài byte. Trong Rust, đếm byte của một chuỗi tiếng Việt không cho bạn số ký tự nhìn thấy.

## Một náo động nhỏ do byte xuống dòng

Đổi lệnh đầu thành `printf '%s\n' '65' | od -An -tx1`. Hãy đoán byte mới nằm ở đầu hay cuối dãy, rồi thử. Nó xuất hiện ở cuối dưới dạng `0a`. Rust có thể đọc `"65\n"` như một dòng văn bản, nhưng đoạn chứa ký tự xuống dòng không giống chuỗi `"65"`. Vì vậy các ví dụ đọc số thường bỏ khoảng trắng ở hai đầu **trước** khi chuyển thành số.

Thêm một phép thử: `printf '%s' 'ế' | od -An -tx1`. Nếu chữ được dán ở dạng dựng sẵn như trong khối ví dụ, bạn thấy `e1 ba bf`. Sửa thành `e` và chạy lại: chỉ còn `65`. Lần này `65` là số hệ mười sáu mà `od` đang dùng để biểu diễn byte của chữ e, không phải số 65 hệ mười nói ở đầu bài. Khi viết một bài kiểm thử, hãy ghi cả **đơn vị** lẫn **quy ước**: “byte `0x65`” ít mơ hồ hơn “mã 65”.

### Luyện thêm: tự làm thẻ hai mặt

Mặt trước ghi `0101 1010`. Mặt sau ghi giá trị đọc theo hệ mười, hệ mười sáu, rồi chữ cái tương ứng nếu `0x41` là A và bảng chữ cái viết hoa đi liên tiếp. Đổi bài với một người khác hoặc tự che mặt trước để giải ngược.

<details>
<summary>Gợi ý và lời giải</summary>

Nhóm đầu `0101` là 5, nhóm sau `1010` là 10, dùng ký hiệu A. Mẫu byte là `0x5A`, có giá trị số `5 × 16 + 10 = 90`. Hiệu `0x5A - 0x41` là 25, nên nó là chữ thứ 26: Z. Để xác minh bằng terminal mà chưa rành mã thoát, dùng `printf '%s' 'Z' | od -An -tx1` và so sánh với `5a`.

</details>

## Thử làm bộ giải mã

Viết `0011 0001` ra giấy. Đọc nó như số không dấu, rồi đọc như UTF-8, biết byte `0x30` ứng với chữ số `0` và các chữ số theo thứ tự liên tiếp.

**Đối chiếu.** `32 + 16 + 1 = 49`; `0x31` là chữ `1`. Nếu nhập `1` từ bàn phím, muốn cộng một đơn vị để ra 2 thì cần chuyển văn bản thành số trước. Chương 4 sẽ dùng đúng thao tác này để phát hiện dữ liệu sai.

Xem thêm [cách Rust biểu diễn kiểu số và văn bản](https://doc.rust-lang.org/book/ch03-02-data-types.html).
