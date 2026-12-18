---
title: "Thực hành terminal: đường dẫn, luồng vào và luồng ra"
description: "Làm một thí nghiệm an toàn với Bash để hiểu thư mục hiện tại, đường ống và lỗi."
chapter: 1
order: 5
---
Khung cửa sổ nhận chữ gọi là *terminal*. Chương trình đọc lệnh và quyết định chạy gì gọi là *shell*. Bài này dùng Bash trên Linux, không cần cài Rust. Nếu đang ở Windows, bạn có thể làm trên môi trường Linux trong WSL. Cú pháp của PowerShell có một số điểm khác.

## Đố trước: kết quả nào nên được tính?

Hãy tưởng tượng một chương trình xuất tên ba loại trái cây, đồng thời cảnh báo “thiếu giá”. Bạn nối nó qua bộ đếm dòng để đếm mặt hàng. Nếu bộ đếm cho 4, nghe có vẻ đúng với số dòng trên màn hình, nhưng sai với số mặt hàng. Trong bài này bạn sẽ tách [đầu ra chuẩn và luồng lỗi](https://www.gnu.org/software/bash/manual/html_node/Redirections.html) để dùng đúng dữ liệu. Cuối bài bạn có thể quay lại hai lần lưu tệp, nhìn vào đường dẫn và giải thích vì sao hai lệnh tưởng giống nhau đọc hai tệp khác nhau.

## Xác định mình đang ở đâu

Mở terminal và chạy từng dòng. Không gõ thêm ký hiệu dấu nhắc như `$`.

```bash
pwd
ls
printf '%s\n' "$HOME"
```

`pwd` cho biết thư mục hiện tại. `ls` liệt kê những tên thông thường bên trong. `$HOME` là biến mà shell thay bằng đường dẫn thư mục nhà của bạn. Dấu ngoặc kép giúp giữ cả đường dẫn thành một đối số, kể cả khi nó có dấu cách.

Đường dẫn bắt đầu bằng `/` là tuyệt đối trên Linux. Đường dẫn như `src/main.rs` tính từ thư mục hiện tại. `.` nghĩa là thư mục này; `..` là thư mục cha. Lệnh `cd` thay đổi nơi shell đang đứng, không di chuyển tệp.

## Tạo dữ liệu thử mà không ghi đè tệp cũ

Khối sau chỉ chuyển thư mục khi tạo được thư mục tạm mới. Nếu có lỗi, dừng tại đó. Chạy tiếp những lệnh sau trong cùng cửa sổ.

```bash
lab=$(mktemp -d) && cd "$lab" && pwd
```

Kiểm tra `pwd` đã in đường dẫn tạm mới, rồi thử:

```bash
printf 'cam\nxoai\nle\n' > trai-cay.txt
cat trai-cay.txt
wc -l < trai-cay.txt
```

`printf` tạo ba dòng và `>` chuyển đầu ra vào tệp. `cat` in lại tệp. `<` chuyển nội dung tệp vào đầu vào chuẩn của `wc`. Kết quả cuối là `3`. Cẩn thận: `>` có thể xóa nội dung cũ của tệp đích nếu tệp đó đã tồn tại.

## Bỏ tệp trung gian

```bash
printf 'cam\nxoai\nle\n' | wc -l
printf 'cam\nxoai\nle' | wc -l
```

Ống `|` nối đầu ra chuẩn của chương trình bên trái với đầu vào chuẩn của chương trình bên phải. Kết quả là `3` rồi `2`. Vì sao mất một quả? `wc -l` đếm dấu xuống dòng, không đếm tên quả. Chuỗi thứ hai kết thúc ngay sau `le`, thiếu dấu xuống dòng cuối.

Ngoài luồng vào và luồng ra, chương trình thường có **luồng báo lỗi** riêng. Khi một lệnh báo không tìm thấy tệp, thông báo lỗi thường vẫn hiện trên màn hình dù đầu ra đã nối sang lệnh khác. Rust dùng `println!` cho kết quả thông thường và `eprintln!` cho chẩn đoán.

## Thực hành: chuyển cảnh báo vào một hộp khác

Trong thư mục tạm đã tạo, dùng cặp lệnh giả làm một chương trình: lệnh đầu in dữ liệu, lệnh thứ hai in chẩn đoán. Dấu ngoặc nhọn gom chúng để cùng nối vào `wc`. Dấu chấm phẩy trước `}` là một phần cú pháp Bash. `>&2` chuyển phần in của lệnh thứ hai sang luồng lỗi chuẩn (số 2).

```bash
{ printf 'cam\nxoai\nle\n'; printf 'Thieu gia\n' >&2; } | wc -l
```

Trước khi chạy, ghi số bạn chờ: 3 hoặc 4. Sau đó thử cất cảnh báo vào tệp mới thay vì để nó đi ra terminal:

```bash
{ printf 'cam\nxoai\nle\n'; printf 'Thieu gia\n' >&2; } 2> canh-bao.txt | wc -l
cat canh-bao.txt
```

| Kênh | Lượt đầu | Lượt thứ hai |
| --- | --- | --- |
| Tên ba quả | Qua ống tới `wc` | Qua ống tới `wc` |
| Dòng cảnh báo | Terminal, không qua ống | Tệp `canh-bao.txt` |
| Con số `wc` in | 3 | 3 |

Ở lượt đầu, thứ tự cảnh báo và con số có thể khác giữa các môi trường; đừng lấy vị trí trên màn hình để đoán chúng thuộc cùng luồng. Nếu muốn **cố ý** đếm tất cả, chuyển cả luồng lỗi vào luồng chuẩn bằng `2>&1` ngay trước dấu ống. Lúc đó kết quả là 4. Đó là phép kiểm tra bạn thật sự đã gộp hai loại dữ liệu, không phải cách phù hợp khi chương trình nhận bên kia chỉ hiểu định dạng tên quả.

## Thử đọc đúng tệp từ sai thư mục

Bạn đang trong thư mục tạm và đã tạo `trai-cay.txt`. Tạo một thư mục con, đi vào đó, rồi chuyển tệp từ thư mục cha qua `wc`:

```bash
mkdir buoi-sau && cd buoi-sau
pwd
wc -l < ../trai-cay.txt
```

Chỉ tiếp tục nếu dòng đầu thành công. Bây giờ đoán `wc -l < trai-cay.txt` sẽ cho 3, 0 hay báo lỗi. Giải thích bằng cách chỉ vào **thư mục hiện tại**, không chỉ nói “thiếu tệp”.

<details>
<summary>Đáp án: điểm xuất phát của đường dẫn là điều thay đổi</summary>

Ở thư mục `buoi-sau` không có tệp cùng tên, nên shell không mở được đầu vào chuẩn; `wc` không nhận một tệp rỗng để in 0. `../trai-cay.txt` lùi một cấp rồi tìm tên, nên cho 3. Gõ `cd ..` trở lại thư mục chứa tệp gốc, `wc -l < trai-cay.txt` cũng sẽ cho 3. Dùng `pwd` để xác nhận sự khác nhau.

</details>

## Tự kiểm tra

Dự đoán `printf 'a\n\nb\n' | wc -l` rồi chạy thử. Hoàn tất thì gõ `cd "$HOME"` để về nhà.

**Đối chiếu.** Kết quả là 3 vì dòng trống cũng kết thúc bằng dấu xuống dòng. Khi kiểm thử chương trình đọc dữ liệu, hãy chuẩn bị cả dòng trống và dòng cuối thiếu ký tự xuống dòng.

Tra cứu: [chuyển hướng trong Bash](https://www.gnu.org/software/bash/manual/html_node/Redirections.html).
