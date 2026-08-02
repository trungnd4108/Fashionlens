# PromoLens Fashion Analytics

**From Data to Action.**

Decision intelligence cho shop quần áo và thời trang: đọc CSV bán hàng, tính KPI lợi nhuận/tồn kho, tạo Action Inbox, Insight Center, mô phỏng What-if và Decision Brief.

## Chạy local

Yêu cầu Node.js 22.x.

```bash
npm install
npm run generate:demo
npm test
npm run lint
npm run dev
```

Mở <http://localhost:3000>.

## Deploy Vercel

1. Upload toàn bộ nội dung thư mục này vào root của repository GitHub.
2. Vào Vercel → **Add New → Project** → import repository.
3. Giữ cấu hình Next.js mặc định và bấm **Deploy**.

Không cần database, API key hoặc biến môi trường.

## Demo

- Email: `demo@promolens.vn`
- Mật khẩu: `PromoLens2026`
- CSV: `public/may-boutique-fashion-data.csv`

Chi tiết logic, phương pháp, nguồn nghiên cứu và giới hạn thương mại nằm trong `PROMOLENS_WORK_HANDOFF.md`.
