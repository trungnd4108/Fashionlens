# PromoLens Fashion Analytics — Final Handoff

## Định vị sản phẩm

PromoLens là hệ thống hỗ trợ quyết định cho shop quần áo và thương hiệu thời trang quy mô nhỏ/vừa. Sản phẩm không đánh giá thực phẩm, y tế hoặc các ngành có điều kiện an toàn chuyên biệt.

**Slogan:** `From Data to Action.`

Nhóm người dùng phù hợp:

- Boutique/D2C thời trang có khoảng 20–5.000 SKU.
- Shop bán đa kênh nhưng chưa có BI analyst hoặc đội tài chính riêng.
- Agency vận hành nhiều gian hàng thời trang.
- Đội merchandising cần theo dõi collection, mùa vụ, markdown, hoàn hàng và vốn tồn kho.

## Chức năng đã hoàn thiện

- Landing page, bảng giá, dark/light mode và đăng nhập Pro Demo.
- Upload CSV; xử lý hoàn toàn trong trình duyệt.
- **Data Viewer** xem trực tiếp tối đa 250 dòng và toàn bộ cột CSV ngay trong app.
- Dashboard KPI, biểu đồ Net Sales + Contribution Margin có tooltip phân rã chi phí.
- **SKU Decision Board** thay ma trận danh mục cũ.
- Products dạng card/table, tìm kiếm, bộ lọc và upload ảnh JPG/PNG/WebP cho từng SKU.
- **Action Inbox** có badge chưa đọc, danh sách phát hiện và drill-through tới Insight Center.
- Insight Center hiển thị quan sát, policy được kích hoạt, hành động có điều kiện và mức bằng chứng.
- What-if dùng unit economics, price elasticity, demand/seasonality lift, return rate và giới hạn tồn kho; trả sensitivity range.
- Decision Brief có thể in/lưu PDF.
- Bộ icon duotone, motion system, chart animation, card stagger và notification drawer.
- Font nội dung tối thiểu 12px; dropdown dark mode có màu nền/chữ tách biệt.

## Cơ sở KPI và analytics

### KPI tài chính

- `Net Sales = Gross Sales − Discounts − Refunds`.
- `Contribution Profit = Net Sales − COGS − platform/payment fees − ads/affiliate − shipping subsidy − packaging − variable costs`.
- `Contribution Margin = Contribution Profit / Net Sales`.

### KPI retail/fashion

- `Sell-through = Net Units Sold / (Beginning Inventory + Receipts)`.
- `Weeks of Supply = Ending Inventory / Average Weekly Net Units Sold`.
- `GMROI = Rolling Gross Margin / Average Inventory at Cost`.
- `Return Rate = Units Returned / Units Sold`; khoảng tin cậy 95% theo Wilson.
- Demand momentum dùng trung bình có trọng số của tối đa ba thay đổi kỳ gần nhất.
- Season phase dùng trường `season` do shop cung cấp (`CORE`, `SS`, `FW`, `TET`); PromoLens không tự áp mùa giống nhau cho mọi shop.

### Policy Phát triển / Duy trì / Đẩy bán / Xả tồn / Xem xét dừng

PromoLens không dùng một ngưỡng phần trăm cố định cho mọi shop. Luồng quyết định gồm:

1. **Safety gates:** tối thiểu 3 kỳ, contribution âm nhiều kỳ, dữ liệu thiếu hoặc cỡ mẫu quá nhỏ.
2. **So sánh nội bộ:** SKU được đối chiếu với median và Median Absolute Deviation của danh mục hiện tại.
3. **Fashion context:** weeks of supply, sell-through, season phase và demand momentum.
4. **Return uncertainty:** dùng upper bound của Wilson interval, không chỉ nhìn tỷ lệ hoàn điểm.
5. **Priority score:** 40% profit quality, 25% momentum, 20% inventory efficiency, 15% return control; nhân mức bằng chứng. Đây là policy có thể cấu hình, không phải xác suất khuyến nghị đúng.

Mỗi sản phẩm hiển thị `statusReason`, evidence và điều kiện đánh giá lại. “Xem xét dừng” là tín hiệu thẩm tra, không phải kết luận sản phẩm không phù hợp với thị trường.

### Data Health

Điểm Data Health kiểm tra:

- Completeness của cột bắt buộc.
- Validity: số âm, hoàn lớn hơn bán, discount + refund vượt gross revenue, tồn âm.
- Uniqueness: dòng trùng hoàn toàn.
- History coverage: tối đa ở 12 kỳ.
- Cost coverage: phí sàn/thanh toán, ads, affiliate, shipping, packaging và chi phí biến đổi.

## Logic What-if

What-if có hai phần:

- **Deterministic:** contribution/unit, contribution margin, break-even price, maximum safe discount.
- **Sensitivity:** `Q1 = Q0 × (P1/P0)^ε × (1 + demand/seasonality lift)` rồi giới hạn bởi tồn khả dụng.

Nếu SKU có ít nhất 6 quan sát, giá thay đổi đủ lớn và hồi quy log-log đạt `R² ≥ 0,2`, PromoLens dùng elasticity ước lượng (giới hạn −3 đến −0,1). Nếu không, dùng prior chỉnh được `−1,2` và hiển thị range với `ε = −0,8…−1,8`. Ads chỉ là chi phí khi chưa có dữ liệu hiệu chỉnh uplift; PromoLens không giả định ads chắc chắn làm tăng cầu.

Không gọi kết quả này là dự báo. Tên đúng là **mô phỏng kịch bản/sensitivity analysis**.

## Nguồn phương pháp

- Oracle Retail metric definitions: sell-through, weeks of supply, inventory metrics: <https://docs.oracle.com/cd/E69213_01/pdf/1602/html/user_guide/metrics_list_apx.htm>
- OpenStax Managerial Accounting: contribution margin và break-even: <https://openstax.org/books/principles-managerial-accounting/pages/3-1-explain-contribution-margin-and-calculate-contribution-margin-per-unit-contribution-margin-ratio-and-total-contribution-margin>
- Wilson interval evaluation: <https://www.tandfonline.com/doi/full/10.1080/09296174.2013.799918>
- Forecasting: Principles and Practice, time-series validation và seasonality: <https://otexts.com/fpp3/>
- Caro & Gallien, clearance pricing optimization for Zara: <https://www.anderson.ucla.edu/faculty_pages/felipe.caro/papers/pdf_FC15.pdf>
- NIST robust statistics/MAD: <https://tf.nist.gov/general/pdf/2220.pdf>

## CSV demo mới

`public/may-boutique-fashion-data.csv` và `public/promolens-demo-data.csv` chứa cùng bộ demo:

- Shop: Mây Boutique.
- 96 dòng, 8 SKU, 12 kỳ từ 09/2025 đến 08/2026.
- Có brand, category, collection, season, launch date, color, size range, channel, region.
- Có tồn đầu, nhập trong kỳ, tồn cuối, giá trị tồn theo giá vốn.
- Có gross revenue, discount, refund, COGS, platform/payment fee, ads, affiliate, shipping subsidy, packaging và variable costs.
- Dữ liệu tạo ra các trạng thái Phát triển, Duy trì, Xả tồn và Xem xét dừng để demo logic.

Có thể tái tạo file bằng `npm run generate:demo`.

## Cột CSV

Bắt buộc:

- `month`, `sku`, `gross_revenue`, `cogs`, `units_sold`, `ending_inventory`.

Khuyến nghị:

- `product_name`, `brand`, `category`, `collection`, `season`, `launch_date`, `image_url`.
- `beginning_inventory`, `units_received`, `ending_inventory_cost`.
- `units_returned`, `discount_amount`, `refund_amount`.
- `platform_fee`, `payment_fee`, `ad_cost`, `affiliate_cost`, `shipping_subsidy`, `packaging_cost`, `variable_costs`.
- `color_family`, `size_range`, `channel`, `store_region`, `lead_time_days`, `promotion_flag`.

## Chạy và deploy

Yêu cầu Node.js 22.x.

```bash
npm install
npm run generate:demo
npm test
npm run lint
npm run build
npm run dev
```

Vercel có thể import repository GitHub trực tiếp và tự nhận diện Next.js. Không cần database, API key hoặc environment variable.

## Giới hạn thương mại hiện tại

- Đăng nhập là Pro Demo phía frontend, chưa phải tài khoản thật.
- Ảnh upload tồn tại trong phiên trình duyệt; muốn đồng bộ đa thiết bị cần object storage/backend.
- Chưa có workspace thật, RBAC, audit log, billing hoặc connector Shopee/TikTok Shop.
- Elasticity từ dữ liệu quan sát có thể bị nhiễu bởi promotion, mùa vụ và stockout; phải xem R² và dùng sensitivity range.
- Cần backtest theo từng shop trước khi dùng policy để tự động hóa quyết định.
