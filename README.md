# Một mùa Noel, có cậu.

Thiệp mời Giáng Sinh 2026 với React, Vite, Canvas 2D giả lập chiều sâu 3D và Firestore. Cây xoay cùng đèn/quả châu, tuyết nhiều lớp, hiệu ứng xác nhận, chuông tổng hợp bằng Web Audio (tắt mặc định), và màn hình lịch sử.

## Nhạc nền: Để Dành Cho Em — dangrangto

Dùng audio native, không hiển thị video, khung nhạc hoặc nút bật/tắt. Trang thử phát ngay lúc mở với âm lượng 28%, phát lặp. Nếu trình duyệt chặn autoplay có tiếng, lần chạm/bấm/phím đầu tiên sẽ thử phát lại; không có cách đảm bảo autoplay có tiếng trên mọi thiết bị.

Đã tích hợp file người dùng cung cấp tại `public/music/de-danh-cho-em.mp3` (khoảng 4,9 MB). `src/config/music.js` dùng `src: 'music/de-danh-cho-em.mp3'`. Vite tự sao chép file vào `dist/music/` khi build; cần đưa file trong `public/music/` lên Git cùng code để GitHub Pages có nhạc. Đường dẫn tương đối hỗ trợ Pages đặt trong thư mục repo. Không còn nhúng YouTube hoặc tải YouTube SDK. Để thay nhạc, thay file và chỉnh `src/config/music.js` theo tên tương ứng.

Component `src/components/BackgroundMusic.jsx` xử lý autoplay, fallback tương tác, âm lượng, lặp và dừng khi gỡ component. Lỗi nguồn được ghi vào console; không thêm hộp thoại/nút âm nhạc lên thiệp. Chuông chọn ngày chỉ bật sau khi nhạc thực sự phát.

## Chạy localhost

```powershell
npm install
npm run dev
```

Mở http://localhost:5173. Nếu cổng bận, xem URL mới trong terminal. Có thể mở từ điện thoại cùng Wi-Fi bằng địa chỉ Network hiện trong terminal (cần Windows Firewall cho phép cổng 5173).

`npm run build` tạo `dist/`; `npm run preview` xem bản build. Không cần Cloud Functions, Firebase Hosting, Storage hoặc bật thanh toán. Firestore có hạn mức miễn phí; đây không phải cam kết sử dụng không giới hạn. Không bật billing chỉ để chạy trang này. Xem Usage trong Firebase Console nếu dùng rộng rãi.

## Chỉnh nội dung và mật khẩu

- `src/config/content.js`: lời thư, tên ký, danh sách ngày, năm và invitationId.
- `.env.local`: `VITE_RESULTS_PASSWORD=onalex` (khởi động lại Vite sau khi đổi).
- `src/styles.css`: màu sắc, bố cục và chuyển động.
- `src/components/ChristmasTree.jsx`: số hạt, tốc độ xoay và vị trí quả châu.

Nút ba chấm góc trên bên phải → nhập **onalex** để xem kết quả. Đây chỉ là mật khẩu giao diện theo yêu cầu project vui. Người biết kỹ thuật vẫn có thể đọc cấu hình và dữ liệu được Rules cho phép. Không dùng cho dữ liệu riêng tư. Không tải kết quả trước khi mở khóa giao diện.

## Firebase hiện tại

Project: `onluaquan`. Web app mới: `Noel 2026 Invitation`. `.env.local` đã được tạo trên máy này từ cấu hình Firebase Web. Không chứa private key Admin SDK.

Frontend lưu bằng Firestore REST commit nguyên tử (một yêu cầu cho lựa chọn và lịch sử); modular Firebase SDK chỉ được tải khi mở kết quả trực tiếp. Cấu hình ở `src/config/firebase.js`. `.env.example` là mẫu cho máy khác. Các biến `VITE_*` sẽ xuất hiện trong bản build công khai, kể cả khi inject từ GitHub Secrets. Tuyệt đối không đặt nội dung JSON Admin SDK vào các biến này.

Đường dẫn duy nhất được ứng dụng này ghi:

```text
christmasInvitations2026/mot-mua-noel-co-cau/responses/{visitorId}
christmasInvitations2026/mot-mua-noel-co-cau/history/{eventId}
```

Một batch cập nhật lựa chọn hiện tại, ghi chú tùy chọn (`note`, tối đa 1.000 ký tự) và thêm sự kiện lịch sử với `updatedAt` do máy chủ ghi. Ô ghi chú nằm trên nút xác nhận, có placeholder “có note gì thì ghi đây nèee”. Có thể sửa hoặc để trống rồi gửi lại để xóa ghi chú; màn hình kết quả giữ lịch sử note theo từng lần gửi. Các bản ghi cũ không có field `note` vẫn đọc/lưu bình thường. Chọn lại ngày trên cùng trình duyệt sẽ cập nhật cùng response. Trình duyệt/thiết bị mới tạo response riêng. Màn hình kết quả hiển thị lựa chọn mới nhất toàn bộ thiết bị và 50 sự kiện gần nhất, thời gian Việt Nam. Không thu thập user agent.

Collection cũ `cafe_selections` và Rules của nó được giữ nguyên. Rules mới chỉ thêm phạm vi invitation trên, kiểm tra ngày/năm/field/timestamp, không cho frontend xóa; lịch sử chỉ thêm mới. Rules không xác thực người dùng theo yêu cầu đơn giản hóa của project.

`firestore.rules.snippet` chỉ là phần cần ghép, **không thay thế toàn bộ Rules**. Nếu đổi invitationId hoặc năm, cập nhật snippet tương ứng rồi kiểm tra Rules. Các bản sao lưu Rules trước khi ghép nằm trong `firebase-rules-backup-*.json` trên máy này và được loại khỏi Git.

Script tiện ích tùy chọn, chỉ chạy local:

```powershell
node scripts/setup-firebase.mjs 'D:/duong-dan/adminsdk.json'
# Chỉ khi muốn bổ sung namespace và giữ các match hiện có:
node scripts/setup-firebase.mjs 'D:/duong-dan/adminsdk.json' --apply-rules
```

Script tạo/đọc Web app, ghi cấu hình web vào `.env.local`; private key chỉ được đọc trong bộ nhớ để xác thực Google. Không import script vào frontend. File Admin SDK gốc nằm ngoài dự án; `.gitignore` cũng loại các tên file Admin SDK phổ biến.

## Demo và lỗi mạng

Nếu thiếu cấu hình Web, trang tự chạy demo localStorage và hiện nhãn DEMO. Dữ liệu demo chỉ nằm trên trình duyệt đó. Khi có cấu hình Firebase, lỗi quyền/mất mạng hiển thị rõ; không báo lưu Firebase thành công nếu chưa có xác nhận. Nếu hết thời gian chờ, máy chủ có thể đã nhận yêu cầu trước khi kết nối ngắt; kiểm tra kết quả trước khi gửi lại. Không xếp hàng tự gửi lại khi mất mạng. Bản sao local được ghi sau khi Firebase xác nhận để nhớ ngày đã chọn khi tải lại. Xóa storage hoặc đổi trình duyệt sẽ tạo định danh khác.

Kiểm tra Rules ở Firebase Console → Firestore Database → Rules. Dùng Rules Playground kiểm tra đúng namespace; ngày ngoài 20–24, năm khác 2026, field lạ và thao tác xóa phải bị từ chối. Không chỉnh match `cafe_selections` của web cũ.

## GitHub Pages — sau khi xem localhost

Website đã triển khai tại https://khanhng206.github.io/Noel2026/. Repository: https://github.com/KhanhNg206/Noel2026. Workflow `.github/workflows/deploy.yml` tự build/deploy khi push lên `main` hoặc chạy thủ công. GitHub Pages đã chọn nguồn GitHub Actions; cấu hình Firebase Web được inject qua GitHub Secrets. Các bước dưới đây dùng khi thiết lập lại hoặc chuyển sang repo khác.

1. Đẩy repo lên GitHub, không commit `.env.local`, JSON Admin SDK hay backup Rules.
2. Settings → Pages → Source: GitHub Actions.
3. Settings → Secrets and variables → Actions: thêm `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` từ `.env.local`; `VITE_RESULTS_PASSWORD` tùy chọn (mặc định onalex).
4. Actions → Deploy invitation to GitHub Pages → Run workflow.

`base: './'` hỗ trợ đường dẫn repo Pages. Các lần push lên `main` tiếp theo tự build/deploy. Workflow không deploy Rules Firebase.

## Kiểm tra

```powershell
npm run build
npm audit
```

Kiểm tra trên mobile: chọn đủ năm quả châu, đổi ngày, bật/tắt xoay, đóng modal bằng Escape/nút đóng/chạm nền, nhập mật khẩu sai/đúng. Canvas giảm mật độ hạt trên mobile, giới hạn DPR, ngừng vẽ khi tab ẩn và tôn trọng `prefers-reduced-motion`.

Tham khảo: [Firebase Web setup](https://firebase.google.com/docs/web/setup), [Rules structure](https://firebase.google.com/docs/firestore/security/rules-structure).
