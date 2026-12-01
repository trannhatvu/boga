# Tóm tắt luật Rails (bản Europe)

Rails mô phỏng phiên bản đường sắt châu Âu dành cho 2–5 người. Tài liệu này là
tóm tắt luật được triển khai trong ứng dụng. Tài liệu quy tắc chi tiết bằng
tiếng Anh nằm trong [RAILS_RULES_SPEC.md](./RAILS_RULES_SPEC.md).

## Chuẩn bị

- Mỗi người nhận 45 toa tàu và 3 ga; điền điểm bắt đầu tại ô 0.
- Mỗi người nhận 4 thẻ tàu.
- Lật 5 thẻ tàu chung.
- Có 110 thẻ tàu: 8 màu, mỗi màu 12 thẻ, và 14 đầu máy.
- Có 46 vé điểm đến: 40 vé thường và 6 vé dài.
- Mỗi người nhận 1 vé dài và 3 vé thường, giữ ít nhất 2 vé.

Người chơi đầu tiên được chọn ngẫu nhiên bởi bộ sinh số seeded của trò chơi.

## Một lượt

Mỗi người thực hiện đúng một hành động:

1. Rút thẻ tàu.
2. Chiếm một tuyến.
3. Rút vé điểm đến.
4. Xây một ga.

Khi rút thẻ, người chơi có thể rút tối đa hai thẻ từ chồng úp hoặc năm ô thẻ
lật. Một đầu máy đang lật tính như hai lượt rút; lấy nó kết thúc lượt. Không
được lấy đầu máy lật làm thẻ thứ hai.

## Chiếm tuyến

- Trả đúng số thẻ bằng số ô của tuyến.
- Tuyến cùng màu cần thẻ cùng màu; tuyến xám có thể dùng một màu bất kỳ.
- Thẻ đầu máy thay thế thẻ của mọi màu.
- Một tuyến có thể được chiếm nếu còn toa tàu và tuyến không bị tuyến đôi đóng
  bởi người khác.
- Với 2 hoặc 3 người, một tuyến đôi chỉ mở một đường.
- Với 4 hoặc 5 người, cả hai đường tuyến đôi đều có thể sử dụng, nhưng không
  ai được chiếm cả hai đường.
- Phà cần ít nhất số đầu máy bằng số biểu tượng đầu máy trên tuyến.

Tuyến hầm cần lật ba thẻ từ chồng thẻ. Với mỗi thẻ cùng màu đã thanh toán hoặc
đầu máy, người chơi phải trả thêm một thẻ cùng màu hoặc một đầu máy tương ứng.
Người chơi có thể trả thêm chi phí hoặc bỏ lượt chiếm tuyến.

## Vé điểm đến

Rút tối đa ba vé, giữ ít nhất một vé. Vé bị bỏ được đặt dưới chồng vé.

- Vé hoàn thành cộng số điểm ghi trên vé.
- Vé chưa hoàn thành trừ số điểm ghi trên vé.
- Vé và bài trên tay là bí mật; các người chơi chỉ nhìn thấy số lượng công khai.

## Ga

Mỗi thành phố chỉ có thể chứa một ga của người chơi. Chi phí ga:

- Ga thứ nhất: 1 thẻ cùng màu.
- Ga thứ hai: 2 thẻ cùng màu.
- Ga thứ ba: 3 thẻ cùng màu.

Đầu máy thay thế thẻ bất kỳ màu. Ga có thể được xây trước khi tuyến nối tới
thành phố. Khi tính vé, ga cho phép mượn một tuyến của người chơi khác tại
thành phố đó để hoàn thành vé. Tuyến mượn không cộng điểm và không tính vào
đường dài nhất.

## Vòng cuối và điểm

Khi một người còn 2 toa tàu hoặc ít hơn, mọi người, kể cả người đó, có thêm
đúng một lượt cuối.

Sau vòng cuối:

- Vé hoàn thành cộng điểm; vé chưa hoàn thành trừ điểm.
- Mỗi ga chưa dùng cộng 4 điểm.
- Đường liên tục dài nhất cộng 10 điểm; người hoà chia phần thưởng.
- Số vé hoàn thành là tiêu chí hoà tiếp theo, sau đó là ga chưa dùng và phần
  thưởng đường dài nhất.
