# MoneyFlow – Quản lý thu chi trực tuyến

Ứng dụng HTML/CSS/JavaScript, đăng nhập bằng Supabase Auth và lưu giao dịch trong Supabase Database. GitHub Pages dùng để hosting giao diện.

## A. Tạo dự án Supabase
1. Truy cập https://supabase.com/ và đăng nhập hoặc tạo tài khoản.
2. Chọn **New project**, đặt tên ví dụ `moneyflow`, tạo mật khẩu Database mạnh và chọn region gần Việt Nam (nếu có). Lưu mật khẩu Database ở nơi an toàn.
3. Khi dự án đã sẵn sàng, vào **Project Settings → API** (hoặc **Project Settings → API Keys** tùy giao diện). Sao chép **Project URL** và **anon/public key** hoặc **publishable key**. Không sử dụng `service_role` hoặc secret key.
4. Mở **SQL Editor → New query**, mở file `supabase-setup.sql`, sao chép toàn bộ nội dung và chạy (Run). Script tạo bảng `transactions`, index và các chính sách Row Level Security (RLS).
5. Vào **Authentication → URL Configuration**. Đặt **Site URL** thành URL GitHub Pages của bạn, ví dụ `https://TEN_GITHUB.github.io/TEN_REPOSITORY/`. Thêm chính URL này vào **Redirect URLs**. Nếu chạy thử localhost, thêm `http://127.0.0.1:5500/**` và/hoặc `http://localhost:5500/**`.
6. Vào **Authentication → Providers → Email** và bật Email provider. Có thể bật xác nhận email; nếu bật, người dùng phải xác nhận qua email trước khi đăng nhập. Để thử nghiệm nhanh, có thể tắt Confirm email, nhưng với website thật nên bật.

## B. Cấu hình frontend
1. Mở `supabase-config.js`.
2. Bỏ `window.moneyflowSupabase = null;` và bỏ comment ở 3 dòng bên dưới.
3. Thay `YOUR_PROJECT_REF` bằng Project URL thực tế (hoặc dán nguyên URL được cấp), thay `YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY` bằng anon/public hoặc publishable key. Ví dụ:

```js
const SUPABASE_URL = "https://abcdefgh.supabase.co";
const SUPABASE_ANON_KEY = "eyJ...public-key...";
window.moneyflowSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
```

4. Lưu file. Không đưa `service_role` key, database password hoặc secret key vào JavaScript/GitHub. Anon/publishable key được thiết kế để dùng ở frontend; bảo mật dữ liệu dựa vào RLS.

## C. Chạy thử trên máy
1. Mở thư mục này trong VS Code.
2. Cài extension **Live Server**.
3. Nhấn chuột phải `index.html` → **Open with Live Server**.
4. Đăng ký bằng email và mật khẩu. Nếu xác nhận email đang bật, mở email để xác nhận rồi đăng nhập.
5. Thêm một giao dịch, sau đó mở Supabase **Table Editor → transactions** để kiểm tra.
6. Đăng nhập cùng tài khoản trên thiết bị khác để xác nhận giao dịch đã đồng bộ.

## D. Deploy GitHub Pages
1. Tạo GitHub repository (hoặc mở repository đang dùng).
2. Đưa các file trong thư mục này lên thư mục gốc repository: `index.html`, `style.css`, `app.js`, `supabase-config.js`, `supabase-setup.sql`, `README.md`.
3. Commit và push lên nhánh `main`.
4. Trên GitHub, vào **Settings → Pages**. Ở **Build and deployment**, chọn **Deploy from a branch**, branch `main`, folder `/ (root)`, rồi Save.
5. Đợi GitHub Pages build xong, mở URL dạng `https://TEN_GITHUB.github.io/TEN_REPOSITORY/`.
6. Quay lại Supabase **Authentication → URL Configuration** và chắc chắn URL GitHub Pages chính xác đã nằm trong Site URL và Redirect URLs.
7. Thử đăng ký/đăng nhập và thêm giao dịch trên laptop; sau đó đăng nhập cùng email trên điện thoại.

## E. Lưu ý bảo mật và dữ liệu cũ
- Mỗi giao dịch gắn với `user_id`; RLS chỉ cho phép người dùng đã đăng nhập xem/sửa/xóa dữ liệu có `user_id` của chính họ.
- Frontend chỉ chứa anon/publishable key. Tuyệt đối không đưa `service_role` key vào GitHub hoặc website.
- Supabase Auth dùng email + mật khẩu. Phiên bản đăng nhập username cục bộ cũ không thể dùng nguyên trạng; người dùng cần đăng ký tài khoản bằng email trên Supabase.
- Trên trình duyệt đã dùng MoneyFlow cũ, sau lần đăng nhập Supabase đầu tiên, ứng dụng sẽ hỏi có nhập giao dịch cũ (LocalStorage) vào tài khoản mới không. Hãy xác nhận nếu muốn chuyển dữ liệu. Không xóa dữ liệu trình duyệt cũ cho đến khi kiểm tra dữ liệu đã lên Supabase.
- Nếu bạn đã public mã nguồn, anon/publishable key không phải secret. RLS là bắt buộc. Không tắt RLS.
- Đây là ứng dụng frontend trực tiếp gọi Supabase; không có backend riêng.

## File trong dự án
- `index.html`: giao diện và form đăng nhập.
- `style.css`: giao diện responsive.
- `app.js`: Supabase Auth, CRUD giao dịch, dashboard, báo cáo, Excel.
- `supabase-config.js`: nơi điền Project URL và anon/publishable key.
- `supabase-setup.sql`: schema và RLS policies.
