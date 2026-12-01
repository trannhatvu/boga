# Luật chơi Bang!

**Số người:** 4–7 người

Bang! là trò chơi bài nhập vai với vai trò bí mật, nhân vật riêng và
tương tác nhiều người. Mỗi người có một lượng máu, một tay bài và một
vai trò.

Tài liệu này mô tả phiên bản 84 lá đang triển khai trong Boga. Luật
chiến thắng và vai trò được ghi theo quy tắc xác nhận của người chơi.

## Mục tiêu

Có ba phe:

- **Cảnh sát trưởng và Phó cảnh sát:** loại hết Tội phạm và Kẻ phản bội.
- **Tội phạm:** tiêu diệt Cảnh sát trưởng.
- **Kẻ phản bội:** là người sống sót cuối cùng.

## Thành phần vai trò

| Số người | Cảnh sát trưởng | Phó cảnh sát | Tội phạm | Kẻ phản bội |
| ---: | ---: | ---: | ---: | ---: |
| 4 | 1 | 0 | 2 | 1 |
| 5 | 1 | 1 | 2 | 1 |
| 6 | 1 | 1 | 3 | 1 |
| 7 | 1 | 2 | 3 | 1 |

Cảnh sát trưởng mở vai ngay từ đầu. Các vai khác được giữ bí mật cho tới
khi người chơi bị loại hoặc trò chơi kết thúc.

## Chuẩn bị

1. Xáo vai trò theo số người.
2. Mỗi người nhận hai lá nhân vật và chọn một lá.
3. Cảnh sát trưởng cộng thêm 1 máu tối đa.
4. Xáo bộ bài 84 lá bằng bộ sinh số có hạt giống.
5. Mỗi người rút số lá bằng máu tối đa của mình.
6. Cảnh sát trưởng bắt đầu lượt.

## Các nhân vật

- Vulture Sam
- Paul Regret
- Kit Carlson
- Jesse Jones
- Willy the Kid
- Rose Doolan
- Bart Cassidy
- El Gringo
- Slab the Killer
- Suzy Lafayette
- Sid Ketchum
- Pedro Ramirez
- Lucky Duke
- Jourdonnais
- Black Jack
- Calamity Janet

Giao diện giữ tên nhân vật gốc để khớp tên lá bài và bản luật. Khả năng
của nhân vật được xử lý bởi máy chủ.

## Diễn tiến một lượt

### 1. Rút bài

- Rút bình thường: 2 lá.
- Kit Carlson rút 3 lá và giữ 2 lá.
- Jesse Jones có thể rút 1 lá từ bài của người khác.
- Pedro Ramirez lấy lá trên cùng của chồng bỏ trước khi rút thêm.
- Lucky Duke có thể rút hai lá để chọn lá kiểm tra.

Nếu đang mang Nhà tù, người chơi kiểm tra lá cơ trước khi tiếp tục.

Nếu đang mang Thuốc nổ, người chơi kiểm tra lá bích có giá trị 2–9.
Nếu nổ, mất 3 máu và Thuốc nổ bị bỏ; nếu không nổ, Thuốc nổ chuyển sang
người kế tiếp.

### 2. Đánh bài

Trong lượt, người chơi có thể đánh lá hành động, trang bị hoặc lá đặc biệt
nếu lá đó hợp lệ.

- Chỉ được đánh một lá Bang! mỗi lượt trừ khi có Volcanic hoặc nhân vật
  Willy the Kid cho phép.
- Trang bị được đặt trên bàn của người chơi.
- Lá Trượt! chỉ dùng để phản ứng khi bị tấn công.
- Máy chủ xác nhận mục tiêu, tầm bắn và hành động hợp lệ.

### 3. Bỏ bài

Khi kết thúc lượt, người chơi phải bỏ bài tới khi số lá trên tay không vượt
quá máu hiện tại.

## Khoảng cách và tầm súng

Khoảng cách được tính quanh hai hướng trên bàn. Người bị loại không còn
tạo khoảng cách.

- Mustang làm người mang nó cách xa người nhìn hơn.
- Scope hoặc Rose Doolan giúp nhìn người khác gần hơn.
- Khoảng cách cuối cùng không nhỏ hơn 1.
- Vũ khí quy định tầm bắn của người đánh.

Tầm súng:

| Trang bị | Tầm |
| --- | ---: |
| Volcanic | 1 |
| Schofield | 2 |
| Remington | 3 |
| Rev. Carabine | 4 |
| Winchester | 5 |

## Lá bài chính

### Lá tấn công

- **Bang!**: Gây 1 sát thương cho mục tiêu trong tầm.
- **Gatling**: Mọi người khác phải dùng Trượt! hoặc nhận 1 sát thương.
- **Người da đỏ**: Mọi người khác phải dùng Bang! hoặc nhận 1 sát thương.
- **Đấu tay đôi**: Hai người lần lượt dùng Bang! cho tới khi một bên không
  thể hoặc không muốn phản ứng.

### Lá phòng thủ và hồi máu

- **Trượt!**: Né một lá Bang!.
- **Bia**: Hồi 1 máu cho chính người chơi.
- **Thùng**: Kiểm tra lá rút để né đòn.
- **Nhà tù**: Gắn vào người khác; Cảnh sát trưởng không thể bị bỏ tù.
- **Thuốc nổ**: Kiểm tra vào đầu lượt theo chất và giá trị lá.

### Lá hỗ trợ

- **Hoảng loạn**: Lấy một lá từ tay hoặc trang bị của người trong tầm 1.
- **Sét**: Buộc người khác bỏ một lá trên tay hoặc trên bàn.
- **Xe ngựa**: Rút 2 lá.
- **Wells Fargo**: Rút 3 lá.
- **Cửa hàng tổng hợp**: Mở một lượt chọn bài cho mọi người còn sống.
- **Quán rượu**: Hồi 1 máu cho mọi người còn sống.

### Lá trang bị

- Mustang
- Scope
- Appaloosa
- Barrel
- Alijo
- Các vũ khí nêu ở bảng tầm súng

## Kiểm tra Nhà tù và Thuốc nổ

### Nhà tù

Khi đến lượt, rút lá kiểm tra:

- Lá cơ: thoát khỏi Nhà tù và tiếp tục lượt.
- Lá không phải cơ: mất lượt và giữ toàn bộ lá bài trên tay.

### Thuốc nổ

Khi đến lượt, rút lá kiểm tra:

- Nổ nếu lá có chất bích và giá trị 2–9.
- Không nổ thì Thuốc nổ chuyển sang người kế tiếp.

Lucky Duke có thể rút hai lá cho một kiểm tra và chọn một lá.
Jourdonnais có hiệu ứng Thùng nội tại.

## Bộ bài 84 lá

Mỗi lá duy nhất được theo dõi trong một và chỉ một vị trí. Không sao chép,
không mất lá và không thêm lá ngoài bộ 84 lá trong quá trình chuyển trạng
thái.

## Kết thúc trò chơi

Trò chơi kết thúc khi xảy ra một trong hai trường hợp:

1. **Cảnh sát trưởng chết**
   - Tội phạm thắng.
   - Kẻ phản bội thắng nếu hắn là người sống sót cuối cùng.
2. **Tất cả Tội phạm và Kẻ phản bội đều bị loại**
   - Cảnh sát trưởng và Phó cảnh sát thắng.

Nếu Tội phạm đã hết nhưng Kẻ phản bội còn sống, Kẻ phản bội phải đối đầu
với Cảnh sát trưởng và Phó cảnh sát còn sống.

## Một số lưu ý

- Không lộ vai trò của mình quá sớm.
- Theo dõi tầm súng, khoảng cách, máu và trang bị trên bàn.
- Tách rõ lá trên tay, lá trên bàn và lá đã bỏ.
- Chỉ chọn hành động do máy chủ đánh dấu là hợp lệ.
