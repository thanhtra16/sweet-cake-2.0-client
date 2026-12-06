import { Component, OnInit, Inject, PLATFORM_ID, ChangeDetectorRef } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-admin-order-full',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="sc-shell">
      <div *ngIf="notice" class="sc-toast">
        <span class="sc-toast-dot"></span>
        <span>{{ notice }}</span>
      </div>

      <!-- =========================================================================
           MÀN HÌNH 1: SỔ ĐƠN HÀNG SWEETCAKE (GỌN CỘT + ĐỦ NÚT THAO TÁC NHANH)
           ========================================================================= -->
      <ng-container *ngIf="!selectedOrder">
        <div class="sc-hero">
          <div>
            <div class="sc-eyebrow">
              <span class="sc-eyebrow-badge">✓</span>
              <span>PHÂN HỆ ĐIỀU HÀNH XƯỞNG BÁNH</span>
            </div>
            <h1 class="sc-title">Sổ Đơn Hàng SweetCake</h1>
            <p class="sc-subtitle">
              Theo dõi tiến độ bếp nướng, duyệt đơn, xử lý yêu cầu hủy & đối soát hoàn tiền.
            </p>
          </div>
          <div class="sc-hero-actions">
            <button
              type="button"
              class="btn-sc-outline"
              (click)="loadOrders()"
              [disabled]="loading"
            >
              ↻ Làm mới
            </button>
          </div>
        </div>

        <!-- 4 THẺ KPI CHUẨN FIGMA -->
        <div class="kpi-grid">
          <div
            class="kpi-card kpi-base"
            (click)="setQuickTab('all')"
            [class.active]="quickTab === 'all'"
          >
            <div class="kpi-top">
              <div>
                <div class="kpi-label">TỔNG ĐƠN HỆ THỐNG</div>
                <div class="kpi-val-row">
                  <span class="kpi-num">{{ allOrdersCache.length | number: '2.0-0' }}</span>
                  <span class="kpi-unit">đơn</span>
                </div>
              </div>
              <div class="kpi-icon-box">🧾</div>
            </div>
            <div class="kpi-foot muted">↗ Đồng bộ thời gian thực</div>
          </div>

          <div
            class="kpi-card kpi-brown"
            (click)="setQuickTab('pending')"
            [class.active]="quickTab === 'pending'"
          >
            <div class="kpi-top">
              <div>
                <div class="kpi-label">CHỜ DUYỆT ĐƠN</div>
                <div class="kpi-val-row">
                  <span class="kpi-num">{{ countPendingApproval | number: '2.0-0' }}</span>
                  <span class="kpi-unit">đơn mới</span>
                </div>
              </div>
              <div class="kpi-icon-box brown">📋</div>
            </div>
            <div class="kpi-foot">🕒 Cần duyệt để lập phiếu xưởng</div>
          </div>

          <div
            class="kpi-card kpi-dark"
            (click)="setQuickTab('baking')"
            [class.active]="quickTab === 'baking'"
          >
            <div class="kpi-top">
              <div>
                <div class="kpi-label">ĐANG LÀM BÁNH</div>
                <div class="kpi-val-row">
                  <span class="kpi-num">{{ countBaking | number: '2.0-0' }}</span>
                  <span class="kpi-unit">mẻ bánh</span>
                </div>
              </div>
              <div class="kpi-icon-box dark">♨</div>
            </div>
            <div class="kpi-foot">🔥 Bếp nướng & trang trí đang xử lý</div>
          </div>

          <div
            class="kpi-card kpi-danger"
            (click)="setQuickTab('cancel_req')"
            [class.active]="quickTab === 'cancel_req'"
          >
            <div class="kpi-top">
              <div>
                <div class="kpi-label">
                  YÊU CẦU HỦY / HOÀN <span *ngIf="countCancelOrRefund > 0" class="dot-red"></span>
                </div>
                <div class="kpi-val-row">
                  <span class="kpi-num">{{ countCancelOrRefund | number: '2.0-0' }}</span>
                  <span class="kpi-unit">đơn cần xử lý</span>
                </div>
              </div>
              <div class="kpi-icon-box danger">⚠</div>
            </div>
            <div class="kpi-foot danger-txt">! Duyệt hủy & đối soát hoàn tiền</div>
          </div>
        </div>

        <!-- CARD BỘ LỌC TRA CỨU ĐƠN HÀNG -->
        <div class="sc-card filter-card">
          <div class="filter-head">
            <div class="filter-title"><span>⧩</span> Bộ lọc & Phân loại nhanh</div>
            <div class="quick-tab-pills">
              <button
                type="button"
                class="qt-pill"
                [class.on]="quickTab === 'all'"
                (click)="setQuickTab('all')"
              >
                Tất cả đơn
              </button>
              <button
                type="button"
                class="qt-pill"
                [class.on]="quickTab === 'urgent'"
                (click)="setQuickTab('urgent')"
              >
                ⚡ Cần làm sớm
              </button>
              <button
                type="button"
                class="qt-pill"
                [class.on]="quickTab === 'cancel_req'"
                (click)="setQuickTab('cancel_req')"
              >
                🔔 Có yêu cầu hủy
              </button>
              <button
                type="button"
                class="qt-pill"
                [class.on]="quickTab === 'refund'"
                (click)="setQuickTab('refund')"
              >
                💸 Hoàn tiền / Quá 3 ngày
              </button>
            </div>
          </div>

          <div class="filter-grid-2">
            <div class="f-group">
              <label>TỪ KHÓA TÌM KIẾM</label>
              <div class="f-input-wrap">
                <span class="f-ico">🔍</span>
                <input
                  type="text"
                  [(ngModel)]="keyword"
                  (keyup.enter)="applyClientFilters()"
                  placeholder="Tìm mã đơn, tên khách hàng hoặc SĐT..."
                  class="sc-inp pl-32"
                />
              </div>
            </div>

            <div class="f-group">
              <label>TRẠNG THÁI XỬ LÝ</label>
              <select [(ngModel)]="statusFilter" (change)="applyClientFilters()" class="sc-inp">
                <option value="">Tất cả trạng thái</option>
                <option value="pending_payment">Chờ thanh toán</option>
                <option value="pending_approval">Chờ duyệt</option>
                <option value="accepted">Đã tiếp nhận</option>
                <option value="baking">Đang làm bánh</option>
                <option value="delivering">Đang giao</option>
                <option value="delivered">Đã giao</option>
                <option value="done">Hoàn thành</option>
                <option value="cancelled">Đã hủy</option>
              </select>
            </div>
          </div>

          <div class="filter-footer">
            <div class="filter-active-note">
              <span>ⓘ</span>
              <span
                >Đang hiển thị: <strong>{{ getQuickTabLabel() }}</strong></span
              >
            </div>
            <div class="filter-btns">
              <button type="button" class="btn-sc-soft" (click)="resetFilters()">↻ Đặt lại</button>
              <button type="button" class="btn-sc-primary" (click)="applyClientFilters()">
                🔍 Tìm kiếm
              </button>
            </div>
          </div>
        </div>

        <!-- CARD DANH SÁCH ĐƠN BÁNH -->
        <div class="sc-card table-wrapper-card">
          <div class="table-card-head">
            <div class="tch-left">
              <h2>Danh sách đơn bánh</h2>
              <span class="count-pill">{{ orders.length }} đơn hàng</span>
            </div>
            <div class="tch-right"><span class="live-dot"></span> Tự động đồng bộ dữ liệu</div>
          </div>

          <div *ngIf="loading" class="state-empty">Đang tải danh sách đơn bánh...</div>
          <div *ngIf="!loading && errorMsg" class="state-empty err">
            <p>{{ errorMsg }}</p>
            <button class="btn-sc-primary" (click)="loadOrders()">Thử kết nối lại</button>
          </div>
          <div *ngIf="!loading && !errorMsg && orders.length === 0" class="state-empty">
            Không tìm thấy đơn hàng nào khớp với bộ lọc hiện tại.
          </div>

          <div class="table-scroll" *ngIf="!loading && !errorMsg && orders.length > 0">
            <table class="sc-table">
              <thead>
                <tr>
                  <th>MÃ ĐƠN & SẢN PHẨM</th>
                  <th>KHÁCH HÀNG & SĐT</th>
                  <th>TỔNG TIỀN & HOÀN</th>
                  <th>TRẠNG THÁI & CẢNH BÁO</th>
                  <th style="text-align: right;">THAO TÁC NGHIỆP VỤ</th>
                </tr>
              </thead>
              <tbody>
                <tr *ngFor="let o of orders" [class.row-cancelled]="o.status === 'cancelled'">
                  <td>
                    <span class="order-code" [class.strike]="o.status === 'cancelled'"
                      >#{{ o.code }}</span
                    >
                    <div class="sub-txt">
                      {{ o.items?.[0]?.name || 'Đơn bánh' }} (×{{
                        o.items?.[0]?.qty || o.items?.[0]?.quantity || 1
                      }})
                    </div>
                    <div class="sub-txt cancel-reason-line" *ngIf="o.cancelRequest?.reason">
                      Lý do hủy: <em>"{{ o.cancelRequest.reason }}"</em>
                    </div>
                  </td>

                  <td>
                    <div class="cust-name">{{ o.receiver?.fullName || 'Khách vãng lai' }}</div>
                    <div class="sub-txt">{{ o.receiver?.phone || '—' }}</div>
                  </td>

                  <td>
                    <div class="price-bold">{{ o.total || 0 | number }} đ</div>
                    <div class="sub-txt refund-note" *ngIf="o.refund?.status">
                      Đề xuất hoàn:
                      <strong
                        >{{ o.refund.suggestedAmount ?? o.refund.amount ?? 0 | number }}đ</strong
                      >
                      <span *ngIf="o.refund.status === 'processed'">
                        • Đã hoàn {{ o.refund.amount || 0 | number }}đ</span
                      >
                      <span *ngIf="o.refund.status === 'pending'"> (Chờ hoàn)</span>
                    </div>
                  </td>

                  <td>
                    <span class="status-pill" [ngClass]="'sp-' + o.status">
                      {{ getStatusLabel(o.status) }}
                    </span>
                    <div class="warn-sub urgent" *ngIf="isUrgent(o)">⚡ Cần làm sớm</div>
                    <div class="warn-sub cancel" *ngIf="o.cancelRequest?.status === 'pending'">
                      🔔 Có yêu cầu hủy
                    </div>
                    <div class="warn-sub cancel" *ngIf="isRefundOverdue(o)">
                      ⚠ Quá 3 ngày hoàn tiền
                    </div>
                  </td>

                  <td>
                    <div class="row-actions-wrap">
                      <button type="button" class="act-btn view" (click)="openOrderDetail(o)">
                        👁 Chi tiết / Phiếu / Ảnh
                      </button>

                      <button
                        *ngIf="o.status === 'pending_approval'"
                        type="button"
                        class="act-btn ok"
                        (click)="openAcceptConfirmModal(o)"
                      >
                        ✓ Tiếp nhận
                      </button>

                      <button
                        *ngIf="
                          !['done', 'cancelled'].includes(o.status) &&
                          o.cancelRequest?.status !== 'pending'
                        "
                        type="button"
                        class="act-btn bad"
                        (click)="openRejectModal(o)"
                      >
                        ✕ Từ chối đơn
                      </button>

                      <ng-container *ngIf="o.cancelRequest?.status === 'pending'">
                        <button
                          type="button"
                          class="act-btn warn"
                          (click)="decideCancel(o, 'accepted')"
                        >
                          ✓ Duyệt hủy
                        </button>
                        <button
                          type="button"
                          class="act-btn bad"
                          (click)="openRejectCancelReqModal(o)"
                        >
                          ✕ Từ chối hủy
                        </button>
                      </ng-container>

                      <button
                        *ngIf="!['done', 'cancelled'].includes(o.status)"
                        type="button"
                        class="act-btn neutral"
                        (click)="openSpecialCancelModal(o)"
                      >
                        ⚠ Hủy đặc biệt (100%)
                      </button>

                      <button
                        *ngIf="o.refund?.status === 'pending'"
                        type="button"
                        class="act-btn brown"
                        (click)="openRefundModal(o)"
                      >
                        💸 Xác nhận hoàn tiền
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- BANNER QUY CHUẨN VẬN HÀNH XƯỞNG -->
        <div class="sc-footer-banner">
          <div class="sfb-left">
            <div class="sfb-icon">♨</div>
            <div>
              <strong>Quy chuẩn vận hành xưởng SweetCake</strong>
              <p>
                Mọi thao tác duyệt đơn, hủy đơn, hoàn tiền và lưu vết ảnh bánh thực tế đều được đồng
                bộ tức thì lên bảng điều hành bếp.
              </p>
            </div>
          </div>
          <div class="sfb-pill">
            <span class="dot-brown"></span> Đảm bảo 100% bánh giao đúng cam kết nhiệt độ < 8°C
          </div>
        </div>
      </ng-container>

      <!-- =========================================================================
           MÀN HÌNH 2: CHI TIẾT ĐƠN HÀNG & QUY TRÌNH XỬ LÝ
           ========================================================================= -->
      <ng-container *ngIf="selectedOrder">
        <div class="detail-topbar">
          <div class="dtb-left">
            <button type="button" class="btn-back-list" (click)="backToList()">
              ← Danh sách đơn hàng
            </button>
            <span class="slash">/</span>
            <h1 class="detail-order-title">
              Đơn hàng <span>#{{ selectedOrder.code }}</span>
            </h1>
            <span class="status-pill lg" [ngClass]="'sp-' + selectedOrder.status">
              {{ getStatusLabel(selectedOrder.status) }}
            </span>
          </div>

          <div class="dtb-right">
            <button type="button" class="btn-sc-outline" (click)="openTicketModal()">
              🖨 Phiếu làm bánh
            </button>
          </div>
        </div>

        <!-- BANNER CẢNH BÁO KHI KHÁCH GỬI YÊU CẦU HỦY ĐƠN -->
        <div class="cancel-alert-banner" *ngIf="selectedOrder.cancelRequest?.status === 'pending'">
          <div class="cab-icon">🔔</div>
          <div class="cab-body">
            <div class="cab-title">
              <strong>CẢNH BÁO: Khách hàng gửi yêu cầu hủy đơn hàng</strong>
              <span class="cab-time" *ngIf="selectedOrder.cancelRequest?.requestedAt">
                Gửi lúc {{ selectedOrder.cancelRequest.requestedAt | date: 'HH:mm - dd/MM/yyyy' }}
              </span>
            </div>
            <div class="cab-reason">
              Lý do từ khách hàng:
              <em>"{{ selectedOrder.cancelRequest?.reason || 'Khách hàng yêu cầu hủy đơn' }}"</em>
            </div>
          </div>
        </div>

        <!-- LƯỚI 2 CỘT CHI TIẾT ĐƠN HÀNG -->
        <div class="detail-grid">
          <!-- CỘT TRÁI -->
          <div class="detail-col-main">
            <!-- CARD THÔNG TIN SẢN PHẨM -->
            <div class="sc-card d-card">
              <div class="d-card-head">
                <div class="d-card-title">🎂 THÔNG TIN SẢN PHẨM</div>
                <span class="ticket-tag" *ngIf="ticketInfo?.ticketCode"
                  >Mã phiếu: #{{ ticketInfo.ticketCode }}</span
                >
              </div>

              <div
                class="prod-item-box"
                *ngFor="let item of selectedOrder.items || []; let idx = index"
              >
                <div class="prod-thumb">
                  <img
                    *ngIf="item.image || item.thumbnail"
                    [src]="item.image || item.thumbnail"
                    alt="Ảnh mẫu đặt"
                  />
                  <div *ngIf="!item.image && !item.thumbnail" class="thumb-placeholder">🍰</div>
                  <span class="thumb-badge">Ảnh mẫu đặt</span>
                </div>

                <div class="prod-info">
                  <div class="pi-top">
                    <div>
                      <h3 class="pi-name">{{ item.name }}</h3>
                      <div class="pi-sku">
                        Mã bánh: {{ item.sku || item.productCode || 'SP-0' + (idx + 1) }}
                      </div>
                    </div>
                    <div class="pi-price">
                      <strong
                        >{{
                          item.price || item.unitPrice || selectedOrder.total || 0 | number
                        }}
                        đ</strong
                      >
                      <span>SL: {{ item.qty || item.quantity || 1 | number: '2.0-0' }} chiếc</span>
                    </div>
                  </div>

                  <div class="spec-grid">
                    <div class="spec-cell">
                      <span class="sc-lbl">Kích cỡ:</span>
                      <strong>{{ item.size || item.variant?.size || 'Tiêu chuẩn' }}</strong>
                    </div>
                    <div class="spec-cell">
                      <span class="sc-lbl">Cốt bánh:</span>
                      <strong>{{ item.sponge || item.base || 'Theo công thức chuẩn' }}</strong>
                    </div>
                    <div class="spec-cell">
                      <span class="sc-lbl">Nhân bánh:</span>
                      <strong>{{ item.filling || 'Kem tươi & Mứt trái cây' }}</strong>
                    </div>
                    <div class="spec-cell">
                      <span class="sc-lbl">Độ ngọt:</span>
                      <strong>{{ item.sweetness || 'Tiêu chuẩn (50%)' }}</strong>
                    </div>
                  </div>

                  <div
                    class="cake-message-box"
                    *ngIf="item.message || item.note || selectedOrder.note"
                  >
                    <div class="cmb-lbl">✍ CHỮ VIẾT NẮN NÓT TRÊN MẶT BÁNH:</div>
                    <div class="cmb-text">
                      "{{ item.message || item.note || selectedOrder.note }}"
                    </div>
                  </div>
                </div>
              </div>

              <!-- KHU VỰC MINH CHỨNG ẢNH BÁNH THỰC TẾ TỪ MÁY TÍNH (ĐÃ XÓA MÃ ID) -->
              <div class="proof-photo-bar">
                <div class="ppb-left">
                  <span class="ppb-ico">📷</span>
                  <div>
                    <strong>Minh chứng ảnh bánh thực tế tại xưởng</strong>
                    <div class="sub-txt" *ngIf="photoItems.length > 0">
                      Đã lưu {{ photoItems.length }} ảnh nghiệm thu thực tế
                    </div>
                    <div class="sub-txt" *ngIf="photoItems.length === 0">
                      Hỗ trợ JPG, PNG, WebP (Tối đa 5MB) • Bắt buộc trước khi bàn giao vận chuyển
                    </div>
                  </div>
                </div>
                <div>
                  <input
                    #cakeFileInput
                    type="file"
                    accept="image/*"
                    multiple
                    style="display: none;"
                    (change)="onLocalPhotoSelected($event)"
                  />
                  <button
                    type="button"
                    class="btn-sc-primary sm"
                    (click)="cakeFileInput.click()"
                    [disabled]="uploadingPhoto"
                  >
                    {{ uploadingPhoto ? '⏳ Đang tải ảnh lên...' : '📁 Tải ảnh bánh thực tế' }}
                  </button>
                </div>
              </div>

              <div class="photo-preview-strip" *ngIf="photoItems.length > 0">
                <div class="pps-item" *ngFor="let p of photoItems; let idx = index">
                  <img [src]="p.url" alt="Ảnh bánh thực tế" />
                  <button
                    type="button"
                    class="pps-del"
                    (click)="removePreviewPhoto(idx)"
                    title="Xóa ảnh này"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>

            <!-- CARD XỬ LÝ YÊU CẦU HỦY & HOÀN TIỀN -->
            <div
              class="sc-card d-card cancel-policy-card"
              *ngIf="
                selectedOrder.cancelRequest?.status === 'pending' ||
                selectedOrder.refund?.status === 'pending'
              "
            >
              <div class="d-card-head">
                <div class="d-card-title danger-txt">⚖ XỬ LÝ YÊU CẦU HỦY & ĐỐI SOÁT HOÀN TIỀN</div>
                <span class="badge-policy">Quy chuẩn hoàn tiền SweetCake</span>
              </div>

              <div class="refund-calc-table">
                <div class="rct-row">
                  <span>Giá trị đơn hàng khách đã thanh toán:</span>
                  <strong>{{ selectedOrder.total || 0 | number }} đ</strong>
                </div>
                <div class="rct-row">
                  <span>Mức hoàn đề xuất theo chính sách hiện tại:</span>
                  <strong class="txt-green"
                    >{{
                      selectedOrder.refund?.suggestedAmount ?? selectedOrder.total ?? 0 | number
                    }}
                    đ</strong
                  >
                </div>
              </div>

              <div
                class="cancel-decision-actions"
                *ngIf="selectedOrder.cancelRequest?.status === 'pending'"
              >
                <button
                  type="button"
                  class="btn-sc-primary"
                  (click)="decideCancel(selectedOrder, 'accepted')"
                >
                  ✓ Chấp nhận hủy & Chuyển hoàn tiền
                </button>
                <button
                  type="button"
                  class="btn-sc-outline danger"
                  (click)="openRejectCancelReqModal(selectedOrder)"
                >
                  ✕ Từ chối yêu cầu hủy (Tiếp tục làm bánh)
                </button>
              </div>

              <div
                class="cancel-decision-actions"
                *ngIf="selectedOrder.refund?.status === 'pending'"
              >
                <button
                  type="button"
                  class="btn-sc-primary"
                  (click)="openRefundModal(selectedOrder)"
                >
                  💸 Xác nhận đã hoàn tiền cho khách
                </button>
              </div>
            </div>

            <!-- CARD LỊCH SỬ ĐƠN HÀNG -->
            <div class="sc-card d-card">
              <div class="d-card-head">
                <div class="d-card-title">🕒 LỊCH SỬ ĐƠN HÀNG</div>
                <span class="sub-txt">Mã đơn: #{{ selectedOrder.code }}</span>
              </div>

              <div class="timeline-list">
                <div class="tl-item done">
                  <span class="tl-dot">✓</span>
                  <div class="tl-content">
                    <strong>Khách hàng khởi tạo đơn hàng</strong>
                    <span>{{ selectedOrder.createdAt | date: 'dd/MM/yyyy HH:mm' }}</span>
                  </div>
                </div>

                <div class="tl-item done" *ngIf="selectedOrder.payment?.status === 'paid'">
                  <span class="tl-dot">✓</span>
                  <div class="tl-content">
                    <strong>Thanh toán VietQR / Chuyển khoản thành công</strong>
                    <span>Đã xác nhận giao dịch</span>
                  </div>
                </div>

                <div
                  class="tl-item done"
                  *ngIf="
                    ['accepted', 'baking', 'delivering', 'delivered', 'done'].includes(
                      selectedOrder.status
                    )
                  "
                >
                  <span class="tl-dot">✓</span>
                  <div class="tl-content">
                    <strong>Quản trị viên tiếp nhận & Lập phiếu xưởng</strong>
                    <span>Đồng bộ bảng điều hành bếp</span>
                  </div>
                </div>

                <div class="tl-item active" *ngIf="selectedOrder.status === 'baking'">
                  <span class="tl-dot">♨</span>
                  <div class="tl-content">
                    <strong>Bếp bắt đầu chế biến - Đang làm bánh</strong>
                    <span>Đang thực hiện theo phiếu kỹ thuật</span>
                  </div>
                </div>

                <div class="tl-item warn" *ngIf="selectedOrder.cancelRequest?.status === 'pending'">
                  <span class="tl-dot">!</span>
                  <div class="tl-content">
                    <strong>Khách gửi yêu cầu hủy đơn hàng</strong>
                    <span>Lý do: {{ selectedOrder.cancelRequest?.reason }}</span>
                  </div>
                </div>

                <div class="tl-item danger" *ngIf="selectedOrder.status === 'cancelled'">
                  <span class="tl-dot">✕</span>
                  <div class="tl-content">
                    <strong>Đơn hàng đã hủy</strong>
                    <span>{{ selectedOrder.cancellation?.reason || 'Đã đóng đơn hàng' }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- CỘT PHẢI -->
          <div class="detail-col-side">
            <!-- CARD THÔNG TIN KHÁCH HÀNG & ĐỊA CHỈ -->
            <div class="sc-card d-card">
              <div class="d-card-head">
                <div class="d-card-title">👤 THÔNG TIN KHÁCH HÀNG</div>
              </div>

              <div class="cust-profile">
                <div class="cust-name-lg">
                  {{ selectedOrder.receiver?.fullName || 'Khách hàng' }}
                </div>
                <div class="cust-phone">
                  📞 {{ selectedOrder.receiver?.phone || 'Chưa cập nhật SĐT' }}
                </div>
              </div>

              <div
                class="delivery-box"
                *ngIf="selectedOrder.receiver?.address || selectedOrder.branchName"
              >
                <div class="db-badge">📍 ĐỊA CHỈ / ĐIỂM NHẬN</div>
                <div class="db-addr">
                  {{ selectedOrder.receiver?.address || selectedOrder.branchName }}
                </div>
              </div>
            </div>

            <!-- CARD CHI TIẾT THANH TOÁN -->
            <div class="sc-card d-card">
              <div class="d-card-head">
                <div class="d-card-title">💳 CHI TIẾT THANH TOÁN</div>
                <span class="paid-tag" [class.unpaid]="selectedOrder.payment?.status !== 'paid'">
                  {{
                    selectedOrder.payment?.status === 'paid' ? '✓ Đã thanh toán' : 'Chờ thanh toán'
                  }}
                </span>
              </div>

              <div class="pay-rows">
                <div class="pr-line">
                  <span>Tạm tính sản phẩm</span>
                  <strong
                    >{{ selectedOrder.subtotal || selectedOrder.total || 0 | number }} đ</strong
                  >
                </div>
                <div class="pr-line" *ngIf="selectedOrder.shippingFee">
                  <span>Phí vận chuyển xe lạnh</span>
                  <strong>+{{ selectedOrder.shippingFee | number }} đ</strong>
                </div>
                <div class="pr-line discount" *ngIf="selectedOrder.discount">
                  <span>Giảm giá Voucher</span>
                  <strong>-{{ selectedOrder.discount | number }} đ</strong>
                </div>
                <div class="pr-total">
                  <span>TỔNG CỘNG ĐƠN HÀNG</span>
                  <strong>{{ selectedOrder.total || 0 | number }} đ</strong>
                </div>
              </div>
            </div>

            <!-- CARD TIẾN TRÌNH ĐƠN HÀNG & NÚT ĐIỀU CHUYỂN -->
            <div class="sc-card d-card">
              <div class="d-card-head">
                <div class="d-card-title">⚡ TIẾN TRÌNH ĐƠN HÀNG</div>
              </div>

              <div class="step-track">
                <div
                  class="st-node"
                  [class.done]="getStepIndex(selectedOrder.status) >= 1"
                  [class.curr]="getStepIndex(selectedOrder.status) === 1"
                >
                  <span>1</span>
                  <small>Chờ duyệt</small>
                </div>
                <div class="st-line" [class.done]="getStepIndex(selectedOrder.status) >= 2"></div>
                <div
                  class="st-node"
                  [class.done]="getStepIndex(selectedOrder.status) >= 2"
                  [class.curr]="getStepIndex(selectedOrder.status) === 2"
                >
                  <span>2</span>
                  <small>Tiếp nhận</small>
                </div>
                <div class="st-line" [class.done]="getStepIndex(selectedOrder.status) >= 3"></div>
                <div
                  class="st-node"
                  [class.done]="getStepIndex(selectedOrder.status) >= 3"
                  [class.curr]="getStepIndex(selectedOrder.status) === 3"
                >
                  <span>3</span>
                  <small>Làm bánh</small>
                </div>
                <div class="st-line" [class.done]="getStepIndex(selectedOrder.status) >= 4"></div>
                <div
                  class="st-node"
                  [class.done]="getStepIndex(selectedOrder.status) >= 4"
                  [class.curr]="getStepIndex(selectedOrder.status) === 4"
                >
                  <span>4</span>
                  <small>Đang giao</small>
                </div>
                <div class="st-line" [class.done]="getStepIndex(selectedOrder.status) >= 5"></div>
                <div
                  class="st-node"
                  [class.done]="getStepIndex(selectedOrder.status) >= 5"
                  [class.curr]="getStepIndex(selectedOrder.status) === 5"
                >
                  <span>5</span>
                  <small>Hoàn tất</small>
                </div>
              </div>

              <div
                class="action-stack"
                *ngIf="selectedOrder.refund?.status === 'pending'"
                style="margin-bottom: 12px;"
              >
                <button
                  type="button"
                  class="btn-sc-primary full"
                  (click)="openRefundModal(selectedOrder)"
                >
                  💸 Xác nhận hoàn tiền ({{
                    selectedOrder.refund?.suggestedAmount ?? selectedOrder.total ?? 0 | number
                  }}
                  đ)
                </button>
              </div>

              <div
                class="action-stack"
                *ngIf="!['done', 'cancelled'].includes(selectedOrder.status)"
              >
                <button
                  *ngIf="selectedOrder.status === 'pending_approval'"
                  type="button"
                  class="btn-sc-primary full"
                  (click)="openAcceptConfirmModal(selectedOrder)"
                >
                  ✓ Tiếp nhận đơn hàng & Lập phiếu
                </button>

                <button
                  *ngIf="selectedOrder.status === 'accepted'"
                  type="button"
                  class="btn-sc-primary full"
                  (click)="quickAdvanceStatus('baking')"
                >
                  ♨ Chuyển sang "Đang làm bánh"
                </button>

                <button
                  *ngIf="selectedOrder.status === 'baking'"
                  type="button"
                  class="btn-sc-primary full"
                  (click)="quickAdvanceStatus('delivering')"
                >
                  🚚 Hoàn tất làm bánh & Bàn giao vận chuyển
                </button>

                <button
                  *ngIf="selectedOrder.status === 'delivering'"
                  type="button"
                  class="btn-sc-primary full"
                  (click)="quickAdvanceStatus('delivered')"
                >
                  ✓ Xác nhận "Đã giao khách"
                </button>

                <button
                  *ngIf="selectedOrder.status === 'delivered'"
                  type="button"
                  class="btn-sc-primary full"
                  (click)="quickAdvanceStatus('done')"
                >
                  ★ Hoàn thành đơn hàng
                </button>

                <div class="manual-status-box">
                  <label>Hoặc điều chỉnh trạng thái trực tiếp:</label>
                  <div class="row-flex">
                    <select [(ngModel)]="nextStatus" class="sc-inp flex-1">
                      <option value="pending_approval">Chờ duyệt</option>
                      <option value="accepted">Đã tiếp nhận</option>
                      <option value="baking">Đang làm bánh</option>
                      <option value="delivering">Đang giao</option>
                      <option value="delivered">Đã giao</option>
                      <option value="done">Hoàn thành</option>
                    </select>
                    <button type="button" class="btn-sc-soft" (click)="changeStatus()">
                      Cập nhật
                    </button>
                  </div>
                </div>

                <div class="danger-zone-btns">
                  <button
                    *ngIf="selectedOrder.cancelRequest?.status !== 'pending'"
                    type="button"
                    class="btn-sc-danger-outline full"
                    (click)="openRejectModal(selectedOrder)"
                  >
                    ✕ Từ chối / Hủy đơn hàng
                  </button>

                  <button
                    type="button"
                    class="btn-sc-soft full"
                    (click)="openSpecialCancelModal(selectedOrder)"
                  >
                    ⚠ Hủy đặc biệt từ xưởng (Hoàn 100%)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ng-container>

      <!-- =========================================================================
           POP-UP 1: XÁC NHẬN TIẾP NHẬN ĐƠN HÀNG
           ========================================================================= -->
      <div class="modal-bg" *ngIf="acceptConfirmOrder" (click)="acceptConfirmOrder = null">
        <div class="modal-box md" (click)="$event.stopPropagation()">
          <div class="modal-top-stripe brown"></div>
          <button class="x-close" (click)="acceptConfirmOrder = null">✕</button>

          <div class="modal-title-row">
            <div class="m-badge-icon brown">✓</div>
            <h2>
              Xác nhận tiếp nhận đơn hàng <span>#{{ acceptConfirmOrder.code }}</span>
            </h2>
          </div>

          <div class="modal-info-cream">
            Hệ thống sẽ chuyển đơn sang trạng thái <strong>[Đã tiếp nhận]</strong>, đồng thời tự
            động kích hoạt tính năng <strong>[Lập phiếu làm bánh]</strong> gửi trực tiếp về bảng
            điều hành xưởng bánh.
          </div>

          <div class="modal-section-lbl">SƠ ĐỒ TIẾN TRÌNH TRẠNG THÁI ĐƠN HÀNG:</div>
          <div class="popup-stepper">
            <div class="ps-item done"><span>✓</span><small>Chờ TT</small></div>
            <div class="ps-line done"></div>
            <div class="ps-item done"><span>✓</span><small>Chờ duyệt</small></div>
            <div class="ps-line active"></div>
            <div class="ps-item active"><span>3</span><small>[Đã tiếp nhận]</small></div>
            <div class="ps-line"></div>
            <div class="ps-item"><span>4</span><small>Đang làm bánh</small></div>
            <div class="ps-line"></div>
            <div class="ps-item"><span>5</span><small>Đã xong</small></div>
          </div>

          <div class="modal-foot">
            <button type="button" class="btn-sc-soft" (click)="acceptConfirmOrder = null">
              Hủy bỏ
            </button>
            <button type="button" class="btn-sc-primary" (click)="confirmAcceptOrder()">
              ✓ Xác nhận tiếp nhận
            </button>
          </div>
        </div>
      </div>

      <!-- =========================================================================
           POP-UP 2: TỪ CHỐI ĐƠN HÀNG & HOÀN TIỀN
           ========================================================================= -->
      <div class="modal-bg" *ngIf="rejectTargetOrder" (click)="closeActionModal()">
        <div class="modal-box md" (click)="$event.stopPropagation()">
          <div class="modal-top-stripe danger"></div>
          <button class="x-close" (click)="closeActionModal()">✕</button>

          <div class="modal-title-row">
            <div class="m-badge-icon danger">⊘</div>
            <h2>
              Từ chối tiếp nhận đơn hàng <span>#{{ rejectTargetOrder.code }}</span>
            </h2>
          </div>

          <div class="modal-alert-red">
            <strong>⚠ Tác động tự động khi từ chối đơn:</strong>
            <p>
              Chuyển đơn sang <strong>[Đã hủy]</strong>, tự động tạo bản ghi hoàn tiền
              <ng-container *ngIf="rejectTargetOrder.payment?.status === 'paid'"
                >({{ rejectTargetOrder.total || 0 | number }}đ)</ng-container
              >
              và giải phóng khung giờ nhận bánh trên hệ thống đặt hàng.
            </p>
          </div>

          <div class="sec-field">
            <div class="sf-head">
              <label>Nguyên nhân phát sinh</label>
            </div>
            <div class="cause-two-cols">
              <label class="cause-opt" [class.on]="rejectCause === 'shop_fault'">
                <input
                  type="radio"
                  name="rejectCause"
                  value="shop_fault"
                  [(ngModel)]="rejectCause"
                />
                <div>
                  <strong>Lỗi / Quá tải từ xưởng</strong>
                  <small>Hoàn 100% nếu đã thanh toán</small>
                </div>
              </label>
              <label class="cause-opt" [class.on]="rejectCause === 'customer_fault'">
                <input
                  type="radio"
                  name="rejectCause"
                  value="customer_fault"
                  [(ngModel)]="rejectCause"
                />
                <div>
                  <strong>Sai thông tin / Khách hủy</strong>
                  <small>Tính hoàn tiền theo quy chế</small>
                </div>
              </label>
            </div>
          </div>

          <div class="sec-field">
            <div class="sf-head">
              <label>Lý do từ chối đơn hàng</label>
              <span class="req-italic">* Bắt buộc nhập</span>
            </div>
            <textarea
              rows="3"
              [(ngModel)]="rejectReasonInput"
              class="sc-inp full"
              placeholder="Xưởng bánh đã quá tải khung giờ, không đủ điều kiện hoàn thành bánh tươi đạt chuẩn chất lượng SweetCake..."
            ></textarea>

            <div class="quick-presets">
              <span>Gợi ý nhanh:</span>
              <button
                type="button"
                *ngFor="let p of rejectPresetReasons"
                class="qp-chip"
                [class.on]="rejectReasonInput === p"
                (click)="rejectReasonInput = p"
              >
                {{ p }}
              </button>
            </div>
          </div>

          <div class="refund-preview-box">
            <div class="rpb-line">
              <span>Khách đã trả:</span>
              <strong
                >{{
                  (rejectTargetOrder.payment?.status === 'paid' ? rejectTargetOrder.total || 0 : 0)
                    | number
                }}
                đ</strong
              >
            </div>
            <div class="rpb-line highlight">
              <span>Số tiền hoàn dự kiến (100%):</span>
              <strong
                >{{
                  (rejectTargetOrder.payment?.status === 'paid' ? rejectTargetOrder.total || 0 : 0)
                    | number
                }}
                đ</strong
              >
            </div>
            <div class="rpb-line">
              <span>Thời gian hoàn trả:</span>
              <span class="txt-green">Tức thì / Đối soát VietQR</span>
            </div>
          </div>

          <div *ngIf="actionModalError" class="err-line">{{ actionModalError }}</div>

          <div class="modal-foot">
            <button
              type="button"
              class="btn-sc-soft"
              (click)="closeActionModal()"
              [disabled]="actionSubmitting"
            >
              Quay lại
            </button>
            <button
              type="button"
              class="btn-sc-danger"
              (click)="submitRejectOrder()"
              [disabled]="actionSubmitting"
            >
              {{ actionSubmitting ? 'Đang xử lý...' : '✕ Xác nhận từ chối đơn & Hoàn tiền' }}
            </button>
          </div>
        </div>
      </div>

      <!-- =========================================================================
           POP-UP 3: PHIẾU LÀM BÁNH / PRODUCTION TICKET (CHUẨN BIỂU MẪU XƯỞNG BẾP)
           ========================================================================= -->
      <div
        class="modal-bg"
        *ngIf="ticketModalOpen && selectedOrder"
        (click)="ticketModalOpen = false"
      >
        <div class="modal-box lg ticket-sheet" (click)="$event.stopPropagation()">
          <button class="x-close" (click)="ticketModalOpen = false">✕</button>

          <!-- Quốc hiệu / Tiêu đề xưởng -->
          <div class="ticket-header">
            <div class="th-left">
              <div class="th-icon">🎂</div>
              <div>
                <div class="th-brand">SWEETCAKE ARTISAN BAKERY • XƯỞNG SẢN XUẤT</div>
                <h2>PHIẾU LÀM BÁNH (PRODUCTION TICKET)</h2>
                <p>LƯU HÀNH NỘI BỘ XƯỞNG BẾP • TUÂN THỦ NGHIÊM NGẶT THÔNG SỐ KỸ THUẬT</p>
              </div>
            </div>
            <div class="th-badge-col">
              <span
                class="ticket-status-chip"
                [class.cancelled]="ticketInfo?.isCancelled || selectedOrder.status === 'cancelled'"
              >
                {{
                  ticketInfo?.isCancelled || selectedOrder.status === 'cancelled'
                    ? '✕ ĐƠN ĐÃ HỦY'
                    : '✓ ĐÃ LỆNH SẢN XUẤT'
                }}
              </span>
              <small *ngIf="ticketInfo?.productionTicket?.createdAt">
                Lập lúc: {{ ticketInfo.productionTicket.createdAt | date: 'HH:mm dd/MM/yyyy' }}
              </small>
            </div>
          </div>

          <!-- Bảng thông tin giao nhận & khung giờ bếp -->
          <div class="ticket-info-grid">
            <div class="tig-cell">
              <span>MÃ ĐƠN HÀNG</span>
              <strong>#{{ ticketInfo?.code || selectedOrder.code }}</strong>
            </div>
            <div class="tig-cell">
              <span>NGÀY & KHUNG GIỜ NHẬN</span>
              <strong>
                {{ ticketInfo?.receiveDate || selectedOrder.receiveDate | date: 'dd/MM/yyyy' }}
                <ng-container *ngIf="ticketInfo?.slotLabel || selectedOrder.slotLabel">
                  ({{ ticketInfo?.slotLabel || selectedOrder.slotLabel }})
                </ng-container>
              </strong>
            </div>
            <div class="tig-cell">
              <span>KHÁCH NHẬN BÁNH</span>
              <strong>{{
                ticketInfo?.receiver?.fullName || selectedOrder.receiver?.fullName || 'Khách hàng'
              }}</strong>
            </div>
            <div class="tig-cell">
              <span>SỐ ĐIỆN THOẠI</span>
              <strong>{{
                ticketInfo?.receiver?.phone || selectedOrder.receiver?.phone || '—'
              }}</strong>
            </div>
          </div>

          <!-- Ghi chú chung của đơn hàng nếu có -->
          <div class="ticket-order-note" *ngIf="ticketInfo?.note || selectedOrder.note">
            <span>📌 GHI CHÚ ĐƠN HÀNG TỪ KHÁCH:</span>
            <strong>{{ ticketInfo?.note || selectedOrder.note }}</strong>
          </div>

          <!-- Danh sách chi tiết từng chiếc bánh cần làm -->
          <div class="ticket-items-list">
            <div
              class="ti-card"
              *ngFor="let item of ticketInfo?.items || selectedOrder.items || []; let i = index"
            >
              <div class="ti-head">
                <div class="ti-title">
                  <span class="ti-num">#{{ i + 1 }}</span>
                  <strong>{{ item.name || item.productId?.name }}</strong>
                </div>
                <span class="ti-qty-badge"
                  >Số lượng: {{ item.qty || item.quantity || 1 | number: '2.0-0' }} cái</span
                >
              </div>

              <div class="ti-specs">
                <div>
                  <span>Kích thước</span
                  ><strong>{{ item.size || item.variant?.size || '18 cm' }}</strong>
                </div>
                <div>
                  <span>Độ ngọt</span><strong>{{ item.sweetness || 'Tiêu chuẩn (50%)' }}</strong>
                </div>
                <div>
                  <span>Cốt bánh</span
                  ><strong>{{ item.sponge || item.base || 'Bông lan tươi' }}</strong>
                </div>
                <div>
                  <span>Nhân & Kem</span><strong>{{ item.filling || 'Kem tươi Signature' }}</strong>
                </div>
              </div>

              <div class="ti-lettering" *ngIf="item.message || item.note">
                <small>✍ NỘI DUNG VIẾT CHỮ TRÊN MẶT BÁNH</small>
                <div class="tl-script">"{{ item.message || item.note }}"</div>
              </div>
            </div>
          </div>

          <!-- Khu vực ký xác nhận quy trình bếp (hiển thị đẹp cả trên màn hình và khi in) -->
          <div class="ticket-sign-grid">
            <div class="ts-box">
              <span>1. BẾP NƯỚNG CỐT BÁNH</span>
              <div class="ts-line">Ký & Ghi giờ ra lò</div>
            </div>
            <div class="ts-box">
              <span>2. TRANG TRÍ & VIẾT CHỮ</span>
              <div class="ts-line">Ký & Kiểm tra mẫu</div>
            </div>
            <div class="ts-box">
              <span>3. QC NGHIỆM THU (< 8°C)</span>
              <div class="ts-line">Chụp ảnh & Đóng hộp</div>
            </div>
          </div>

          <div class="modal-foot">
            <button type="button" class="btn-sc-soft" (click)="ticketModalOpen = false">
              Đóng
            </button>
            <button type="button" class="btn-sc-outline" (click)="printTicketNow()">
              🖨 In phiếu làm bánh (Ctrl + P)
            </button>
            <button
              *ngIf="selectedOrder.status === 'accepted'"
              type="button"
              class="btn-sc-primary"
              (click)="ticketModalOpen = false; quickAdvanceStatus('baking')"
            >
              ♨ Chuyển sang Đang làm bánh
            </button>
          </div>
        </div>
      </div>

      <!-- =========================================================================
           POP-UP 4: XÁC NHẬN HOÀN TIỀN THEO CHÍNH SÁCH
           ========================================================================= -->
      <div class="modal-bg" *ngIf="refundOrder" (click)="refundOrder = null">
        <div class="modal-box md" (click)="$event.stopPropagation()">
          <div class="modal-top-stripe brown"></div>
          <button class="x-close" (click)="refundOrder = null">✕</button>

          <div class="modal-title-row">
            <div class="m-badge-icon brown">💸</div>
            <h2>
              Xác nhận hoàn tiền đơn <span>#{{ refundOrder.code }}</span>
            </h2>
          </div>

          <div class="refund-preview-box">
            <div class="rpb-line">
              <span>Tổng đơn khách đã thanh toán:</span>
              <strong>{{ refundOrder.total || 0 | number }} đ</strong>
            </div>
            <div class="rpb-line highlight">
              <span>Mức đề xuất theo chính sách:</span>
              <strong class="txt-green"
                >{{ refundOrder.refund?.suggestedAmount ?? 0 | number }} đ</strong
              >
            </div>
          </div>

          <div
            *ngIf="isRefundOverdue(refundOrder)"
            class="modal-alert-red"
            style="margin-top: 10px;"
          >
            <strong>⚠ Cảnh báo quá hạn:</strong> Đơn này đã quá 3 ngày chờ hoàn tiền, vui lòng xác
            nhận chuyển khoản ngay!
          </div>

          <div class="sec-field">
            <label>Số tiền hoàn thực tế cho khách (VNĐ)</label>
            <input
              type="number"
              [(ngModel)]="refundAmountInput"
              min="0"
              [max]="refundOrder.total"
              class="sc-inp full"
            />
          </div>

          <div
            class="sec-field"
            *ngIf="refundAmountInput !== (refundOrder.refund?.suggestedAmount ?? 0)"
          >
            <label
              >Lý do điều chỉnh số tiền hoàn
              <span class="req-italic">* Bắt buộc khi khác mức đề xuất</span></label
            >
            <input
              type="text"
              [(ngModel)]="refundAdjustReason"
              placeholder="VD: Hỗ trợ khách hàng thân thiết / trừ chi phí nguyên liệu đã chuẩn bị..."
              class="sc-inp full"
            />
          </div>

          <div class="modal-foot">
            <button type="button" class="btn-sc-soft" (click)="refundOrder = null">Hủy</button>
            <button type="button" class="btn-sc-primary" (click)="submitConfirmRefund()">
              ✓ Xác nhận đã hoàn tiền
            </button>
          </div>
        </div>
      </div>

      <!-- =========================================================================
           POP-UP 5: TỪ CHỐI YÊU CẦU HỦY CỦA KHÁCH HÀNG
           ========================================================================= -->
      <div class="modal-bg" *ngIf="rejectCancelReqOrder" (click)="closeActionModal()">
        <div class="modal-box md" (click)="$event.stopPropagation()">
          <div class="modal-top-stripe brown"></div>
          <button class="x-close" (click)="closeActionModal()">✕</button>

          <div class="modal-title-row">
            <div class="m-badge-icon brown">✕</div>
            <h2>
              Từ chối yêu cầu hủy đơn <span>#{{ rejectCancelReqOrder.code }}</span>
            </h2>
          </div>

          <div class="modal-info-cream">
            Khách yêu cầu hủy với lý do:
            <strong>"{{ rejectCancelReqOrder.cancelRequest?.reason || 'Yêu cầu hủy đơn' }}"</strong
            >. Nếu từ chối, đơn hàng sẽ tiếp tục được sản xuất theo lịch hẹn.
          </div>

          <div class="sec-field">
            <div class="sf-head">
              <label>Lý do từ chối yêu cầu hủy gửi cho khách</label>
              <span class="req-italic">* Bắt buộc nhập</span>
            </div>
            <div class="quick-presets" style="margin-bottom: 8px;">
              <button
                type="button"
                class="qp-chip"
                (click)="
                  decisionReasonInput =
                    'Bánh đã phủ kem và trang trí hoàn tất, xưởng không thể thu hồi nguyên liệu.'
                "
              >
                Bánh đã hoàn tất trang trí
              </button>
              <button
                type="button"
                class="qp-chip"
                (click)="decisionReasonInput = 'Đơn hàng đã bàn giao cho đội ngũ giao xe lạnh.'"
              >
                Đơn đã giao shipper
              </button>
            </div>
            <textarea
              rows="3"
              [(ngModel)]="decisionReasonInput"
              class="sc-inp full"
              placeholder="Nhập lý do giải thích cho khách hàng..."
            ></textarea>
          </div>

          <div *ngIf="actionModalError" class="err-line">{{ actionModalError }}</div>

          <div class="modal-foot">
            <button
              type="button"
              class="btn-sc-soft"
              (click)="closeActionModal()"
              [disabled]="actionSubmitting"
            >
              Quay lại
            </button>
            <button
              type="button"
              class="btn-sc-primary"
              (click)="submitRejectCancelReq()"
              [disabled]="actionSubmitting"
            >
              {{ actionSubmitting ? 'Đang gửi...' : 'Xác nhận từ chối yêu cầu hủy' }}
            </button>
          </div>
        </div>
      </div>

      <!-- =========================================================================
           POP-UP 6: HỦY ĐẶC BIỆT TỪ PHÍA XƯỞNG (HOÀN 100%)
           ========================================================================= -->
      <div class="modal-bg" *ngIf="specialCancelOrderTarget" (click)="closeActionModal()">
        <div class="modal-box md" (click)="$event.stopPropagation()">
          <div class="modal-top-stripe danger"></div>
          <button class="x-close" (click)="closeActionModal()">✕</button>

          <div class="modal-title-row">
            <div class="m-badge-icon danger">⚠</div>
            <h2>
              Hủy đặc biệt đơn hàng <span>#{{ specialCancelOrderTarget.code }}</span>
            </h2>
          </div>

          <div class="modal-alert-red">
            <strong>Hủy do sự cố từ xưởng (Hoàn 100%):</strong> Hệ thống sẽ hủy đơn ngay lập tức và
            tạo đề xuất hoàn
            <strong>{{ specialCancelOrderTarget.total || 0 | number }} đ</strong> nếu khách đã thanh
            toán.
          </div>

          <div class="sec-field">
            <label>Lý do hủy đặc biệt <span class="req-italic">* Bắt buộc nhập</span></label>
            <textarea
              rows="3"
              [(ngModel)]="specialCancelReasonInput"
              class="sc-inp full"
              placeholder="VD: Sự cố bảo quản lạnh / nguyên liệu tươi không đạt chuẩn..."
            ></textarea>
          </div>

          <div *ngIf="actionModalError" class="err-line">{{ actionModalError }}</div>

          <div class="modal-foot">
            <button
              type="button"
              class="btn-sc-soft"
              (click)="closeActionModal()"
              [disabled]="actionSubmitting"
            >
              Quay lại
            </button>
            <button
              type="button"
              class="btn-sc-danger"
              (click)="submitSpecialCancel()"
              [disabled]="actionSubmitting"
            >
              {{ actionSubmitting ? 'Đang xử lý...' : 'Xác nhận hủy & Hoàn 100%' }}
            </button>
          </div>
        </div>
      </div>

      <!-- =========================================================================
           POP-UP 7: CẬP NHẬT TRẠNG THÁI THÀNH CÔNG
           ========================================================================= -->
      <div class="modal-bg" *ngIf="successPopupData" (click)="successPopupData = null">
        <div class="modal-box sm center" (click)="$event.stopPropagation()">
          <button class="x-close" (click)="successPopupData = null">✕</button>
          <div class="success-circle">✓</div>
          <h2 class="success-serif">Cập nhật trạng thái thành công!</h2>
          <p class="success-sub">
            Đơn hàng <strong>#{{ successPopupData.code }}</strong> đã chuyển sang
            <span class="status-pill sp-done">• {{ successPopupData.statusLabel }}</span>
          </p>

          <div class="success-summary-box">
            <p>
              Hệ thống đã đồng bộ trạng thái lên bảng điều hành xưởng bánh và cập nhật thông tin
              theo dõi cho khách hàng.
            </p>
            <div class="ssb-line">
              <span>Sản phẩm:</span><strong>{{ successPopupData.productName }}</strong>
            </div>
            <div class="ssb-line">
              <span>Trạng thái:</span
              ><strong class="txt-brown">{{ successPopupData.statusLabel }}</strong>
            </div>
            <div class="ssb-line">
              <span>Thời gian:</span><strong>{{ successPopupData.time }}</strong>
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; margin-top: 18px;">
            <button type="button" class="btn-sc-dark" (click)="successPopupData = null">
              Tiếp tục xử lý →
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        font-family: 'DM Sans', 'Inter', sans-serif;
        color: #2d1b10;
      }
      .sc-shell {
        max-width: 1280px;
        margin: 0 auto;
        padding-bottom: 56px;
      }

      .sc-toast {
        position: fixed;
        top: 20px;
        right: 24px;
        z-index: 3500;
        background: #2d1b10;
        color: #fff;
        padding: 11px 18px;
        border-radius: 12px;
        font-size: 13px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 10px;
        box-shadow: 0 12px 30px rgba(45, 27, 16, 0.25);
      }
      .sc-toast-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #4ade80;
      }

      .sc-hero {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 22px;
      }
      .sc-eyebrow {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #8c6239;
        margin-bottom: 6px;
      }
      .sc-eyebrow-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: #efe4d8;
        color: #5c3a21;
        font-size: 10px;
      }
      .sc-title {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 32px;
        font-weight: 700;
        margin: 0;
        color: #2d1b10;
        line-height: 1.15;
      }
      .sc-subtitle {
        font-size: 14px;
        color: #7d6b5d;
        margin: 6px 0 0;
      }

      .btn-sc-primary {
        border: none;
        background: #5c3a21;
        color: #fff;
        height: 40px;
        padding: 0 18px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        transition: all 0.15s;
        box-shadow: 0 4px 12px rgba(92, 58, 33, 0.18);
      }
      .btn-sc-primary:hover {
        background: #442916;
        transform: translateY(-1px);
      }
      .btn-sc-primary.sm {
        height: 34px;
        padding: 0 13px;
        font-size: 12px;
      }
      .btn-sc-dark {
        border: none;
        background: #2d1b10;
        color: #fff;
        height: 42px;
        padding: 0 20px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
      }
      .btn-sc-outline {
        border: 1px solid #dfd3c7;
        background: #fff;
        color: #3d2314;
        height: 40px;
        padding: 0 16px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .btn-sc-outline:hover {
        background: #faf6f2;
      }
      .btn-sc-outline.sm {
        height: 34px;
        padding: 0 12px;
        font-size: 12px;
      }
      .btn-sc-outline.danger {
        color: #b91c1c;
        border-color: #fecaca;
        background: #fff5f5;
      }
      .btn-sc-soft {
        border: 1px solid #eae0d5;
        background: #f8f3ee;
        color: #4a2c18;
        height: 40px;
        padding: 0 15px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .btn-sc-soft:hover {
        background: #f1e8df;
      }
      .btn-sc-danger {
        border: none;
        background: #991b1b;
        color: #fff;
        height: 40px;
        padding: 0 18px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      .btn-sc-danger-outline {
        border: 1px solid #fca5a5;
        background: #fff1f0;
        color: #b91c1c;
        height: 38px;
        padding: 0 14px;
        border-radius: 10px;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .full {
        width: 100%;
      }

      .kpi-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 16px;
        margin-bottom: 20px;
      }
      .kpi-card {
        background: #fff;
        border: 1px solid #ece3da;
        border-radius: 16px;
        padding: 18px 20px;
        cursor: pointer;
        transition: all 0.16s ease;
        box-shadow: 0 4px 16px rgba(45, 27, 16, 0.03);
        border-bottom-width: 3px;
      }
      .kpi-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 22px rgba(45, 27, 16, 0.06);
      }
      .kpi-card.active {
        background: #fcf9f5;
      }
      .kpi-base {
        border-bottom-color: #e5d9cd;
      }
      .kpi-brown {
        border-bottom-color: #8c6239;
      }
      .kpi-dark {
        border-bottom-color: #4a2c18;
      }
      .kpi-danger {
        border-bottom-color: #dc2626;
      }
      .kpi-top {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
      }
      .kpi-label {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.06em;
        color: #8c7564;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .dot-red {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #dc2626;
        display: inline-block;
      }
      .kpi-val-row {
        display: flex;
        align-items: baseline;
        gap: 6px;
        margin-top: 8px;
      }
      .kpi-num {
        font-family: 'Playfair Display', Georgia, serif;
        font-size: 32px;
        font-weight: 700;
        color: #2d1b10;
        line-height: 1;
      }
      .kpi-unit {
        font-size: 13px;
        color: #7d6b5d;
        font-weight: 500;
      }
      .kpi-icon-box {
        width: 42px;
        height: 42px;
        border-radius: 12px;
        background: #f7f1eb;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
      }
      .kpi-icon-box.danger {
        background: #fee2e2;
        color: #dc2626;
      }
      .kpi-foot {
        margin-top: 12px;
        font-size: 12px;
        color: #6b584c;
        font-weight: 500;
      }
      .kpi-foot.danger-txt {
        color: #b91c1c;
      }

      .sc-card {
        background: #fff;
        border: 1px solid #ece3da;
        border-radius: 18px;
        box-shadow: 0 4px 20px rgba(45, 27, 16, 0.035);
        margin-bottom: 20px;
      }
      .filter-card {
        padding: 20px 22px;
      }
      .filter-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        margin-bottom: 16px;
      }
      .filter-title {
        font-size: 15px;
        font-weight: 700;
        color: #2d1b10;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .quick-tab-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
      }
      .qt-pill {
        border: 1px solid #e2d6ca;
        background: #faf7f4;
        color: #4a2c18;
        padding: 6px 13px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.15s;
      }
      .qt-pill.on {
        background: #2d1b10;
        color: #fff;
        border-color: #2d1b10;
      }
      .filter-grid-2 {
        display: grid;
        grid-template-columns: 1.6fr 1fr;
        gap: 14px;
      }
      .f-group label {
        display: block;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.05em;
        color: #8c7564;
        margin-bottom: 6px;
      }
      .f-input-wrap {
        position: relative;
      }
      .f-ico {
        position: absolute;
        left: 11px;
        top: 50%;
        transform: translateY(-50%);
        font-size: 13px;
        color: #8c7564;
      }
      .sc-inp {
        width: 100%;
        box-sizing: border-box;
        height: 40px;
        border: 1px solid #e2d6ca;
        border-radius: 10px;
        padding: 0 12px;
        font-size: 13px;
        background: #faf7f4;
        color: #2d1b10;
        font-family: inherit;
        outline: none;
      }
      textarea.sc-inp {
        height: auto;
        padding: 10px 12px;
        resize: vertical;
      }
      .sc-inp.pl-32 {
        padding-left: 34px;
      }
      .sc-inp:focus {
        border-color: #7d562d;
        background: #fff;
      }
      .filter-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
        margin-top: 16px;
        padding-top: 14px;
        border-top: 1px solid #f3ece4;
      }
      .filter-active-note {
        font-size: 12.5px;
        color: #7d6b5d;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .filter-btns {
        display: flex;
        gap: 8px;
      }

      /* Table Card */
      .table-wrapper-card {
        overflow: hidden;
      }
      .table-card-head {
        padding: 18px 22px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid #f0e8df;
      }
      .tch-left {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .tch-left h2 {
        font-family: 'Playfair Display', serif;
        font-size: 20px;
        margin: 0;
        color: #2d1b10;
      }
      .count-pill {
        background: #f5ebe0;
        color: #6b4423;
        font-size: 12px;
        font-weight: 700;
        padding: 3px 10px;
        border-radius: 20px;
      }
      .tch-right {
        font-size: 12px;
        color: #7d6b5d;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .live-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #5c3a21;
        display: inline-block;
      }

      .table-scroll {
        overflow-x: auto;
      }
      .sc-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .sc-table th {
        background: #faf7f4;
        color: #8c7564;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.05em;
        padding: 12px 16px;
        text-align: left;
        border-bottom: 1px solid #efe7de;
        white-space: nowrap;
      }
      .sc-table td {
        padding: 15px 16px;
        border-bottom: 1px solid #f5efe8;
        vertical-align: middle;
      }
      .sc-table tbody tr:hover td {
        background: #fcf9f6;
      }
      .row-cancelled td {
        opacity: 0.75;
      }
      .order-code {
        font-weight: 700;
        color: #6b4423;
        font-size: 13.5px;
      }
      .order-code.strike {
        text-decoration: line-through;
        color: #9ca3af;
      }
      .cust-name {
        font-weight: 700;
        color: #2d1b10;
      }
      .sub-txt {
        font-size: 11.5px;
        color: #8c7564;
        margin-top: 2px;
      }
      .cancel-reason-line {
        color: #b91c1c;
        max-width: 260px;
      }
      .price-bold {
        font-weight: 700;
        color: #2d1b10;
        font-size: 13.5px;
      }
      .refund-note {
        color: #15803d;
        font-weight: 600;
      }

      .status-pill {
        display: inline-flex;
        align-items: center;
        padding: 4px 11px;
        border-radius: 20px;
        font-size: 11.5px;
        font-weight: 700;
        background: #f5ece3;
        color: #6b4423;
        white-space: nowrap;
      }
      .status-pill.lg {
        padding: 5px 14px;
        font-size: 12.5px;
      }
      .sp-pending_payment,
      .sp-pending_approval {
        background: #fef3c7;
        color: #b45309;
      }
      .sp-accepted,
      .sp-baking {
        background: #fde8d7;
        color: #9a3412;
      }
      .sp-delivering {
        background: #e0f2fe;
        color: #0369a1;
      }
      .sp-delivered,
      .sp-done {
        background: #dcfce7;
        color: #15803d;
      }
      .sp-cancelled {
        background: #fee2e2;
        color: #b91c1c;
      }

      .warn-sub {
        font-size: 11px;
        font-weight: 700;
        margin-top: 4px;
      }
      .warn-sub.urgent {
        color: #d97706;
      }
      .warn-sub.cancel {
        color: #dc2626;
      }

      .row-actions-wrap {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        justify-content: flex-end;
        max-width: 340px;
        margin-left: auto;
      }
      .act-btn {
        border: 1px solid #dfd3c7;
        background: #fff;
        color: #3d2314;
        padding: 5px 10px;
        border-radius: 8px;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.14s;
      }
      .act-btn:hover {
        transform: translateY(-1px);
      }
      .act-btn.view {
        background: #faf7f4;
        border-color: #dcd0c4;
      }
      .act-btn.view:hover {
        background: #5c3a21;
        color: #fff;
        border-color: #5c3a21;
      }
      .act-btn.ok {
        background: #dcfce7;
        color: #15803d;
        border-color: #bbf7d0;
      }
      .act-btn.bad {
        background: #fee2e2;
        color: #b91c1c;
        border-color: #fecaca;
      }
      .act-btn.warn {
        background: #fef3c7;
        color: #b45309;
        border-color: #fde68a;
      }
      .act-btn.neutral {
        background: #f5ece3;
        color: #5c3a21;
        border-color: #e5d5c5;
      }
      .act-btn.brown {
        background: #5c3a21;
        color: #fff;
        border-color: #5c3a21;
      }

      .state-empty {
        padding: 44px 20px;
        text-align: center;
        color: #7d6b5d;
        font-size: 14px;
      }
      .state-empty.err {
        color: #b91c1c;
      }

      .sc-footer-banner {
        background: #f8f1ea;
        border: 1px solid #eadfd3;
        border-radius: 16px;
        padding: 16px 20px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        flex-wrap: wrap;
      }
      .sfb-left {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .sfb-icon {
        width: 40px;
        height: 40px;
        border-radius: 12px;
        background: #efe0d1;
        color: #6b4423;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        flex-shrink: 0;
      }
      .sfb-left strong {
        display: block;
        font-size: 13.5px;
        color: #2d1b10;
      }
      .sfb-left p {
        margin: 2px 0 0;
        font-size: 12px;
        color: #7d6b5d;
      }
      .sfb-pill {
        background: #fff;
        border: 1px solid #e5d9cd;
        padding: 7px 14px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        color: #4a2c18;
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .dot-brown {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #6b4423;
      }

      /* Detail View */
      .detail-topbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 18px;
      }
      .dtb-left {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .btn-back-list {
        border: none;
        background: transparent;
        color: #6b4423;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
        padding: 4px 0;
      }
      .btn-back-list:hover {
        text-decoration: underline;
      }
      .slash {
        color: #c4b5a6;
      }
      .detail-order-title {
        font-family: 'Playfair Display', serif;
        font-size: 24px;
        margin: 0;
        color: #2d1b10;
      }
      .detail-order-title span {
        color: #8c6239;
      }

      .cancel-alert-banner {
        background: #fff8f6;
        border: 1px solid #fecaca;
        border-left: 4px solid #991b1b;
        border-radius: 14px;
        padding: 14px 18px;
        display: flex;
        align-items: flex-start;
        gap: 14px;
        margin-bottom: 18px;
      }
      .cab-icon {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: #991b1b;
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .cab-title {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
        font-size: 13.5px;
        color: #7f1d1d;
      }
      .cab-time {
        background: #7f1d1d;
        color: #fff;
        font-size: 11px;
        padding: 2px 8px;
        border-radius: 6px;
      }
      .cab-reason {
        font-size: 13px;
        color: #4a2c18;
        margin-top: 4px;
      }

      .detail-grid {
        display: grid;
        grid-template-columns: 1.55fr 1fr;
        gap: 20px;
        align-items: start;
      }
      .d-card {
        padding: 20px 22px;
      }
      .d-card-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
        margin-bottom: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid #f3ece4;
      }
      .d-card-title {
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.06em;
        color: #4a2c18;
      }
      .ticket-tag {
        background: #f5ece3;
        color: #6b4423;
        font-size: 11.5px;
        font-weight: 700;
        padding: 3px 10px;
        border-radius: 8px;
      }

      .prod-item-box {
        display: flex;
        gap: 16px;
        padding-bottom: 16px;
        margin-bottom: 16px;
        border-bottom: 1px dashed #eae0d5;
      }
      .prod-item-box:last-of-type {
        border-bottom: none;
        margin-bottom: 0;
      }
      .prod-thumb {
        position: relative;
        width: 112px;
        height: 112px;
        border-radius: 14px;
        overflow: hidden;
        background: #f7f1eb;
        flex-shrink: 0;
        border: 1px solid #eadfd3;
      }
      .prod-thumb img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .thumb-placeholder {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 36px;
      }
      .thumb-badge {
        position: absolute;
        bottom: 6px;
        left: 6px;
        background: rgba(45, 27, 16, 0.78);
        color: #fff;
        font-size: 10px;
        padding: 2px 7px;
        border-radius: 6px;
      }
      .prod-info {
        flex: 1;
      }
      .pi-top {
        display: flex;
        justify-content: space-between;
        gap: 12px;
      }
      .pi-name {
        font-family: 'Playfair Display', serif;
        font-size: 18px;
        margin: 0;
        color: #2d1b10;
      }
      .pi-sku {
        font-size: 11.5px;
        color: #8c7564;
        margin-top: 2px;
      }
      .pi-price {
        text-align: right;
      }
      .pi-price strong {
        display: block;
        font-size: 16px;
        color: #2d1b10;
      }
      .pi-price span {
        font-size: 11.5px;
        color: #8c7564;
      }

      .spec-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px 16px;
        margin-top: 12px;
        background: #faf7f4;
        padding: 10px 14px;
        border-radius: 12px;
      }
      .spec-cell {
        font-size: 12.5px;
        display: flex;
        justify-content: space-between;
        gap: 8px;
      }
      .sc-lbl {
        color: #8c7564;
      }

      .cake-message-box {
        margin-top: 12px;
        background: #fdf6ee;
        border: 1px solid #f0dfc8;
        border-radius: 12px;
        padding: 10px 14px;
      }
      .cmb-lbl {
        font-size: 10.5px;
        font-weight: 700;
        color: #8c6239;
      }
      .cmb-text {
        font-family: 'Playfair Display', serif;
        font-style: italic;
        font-size: 15px;
        font-weight: 700;
        color: #3d2314;
        margin-top: 3px;
      }

      .proof-photo-bar {
        margin-top: 16px;
        background: #faf7f4;
        border: 1px solid #eae0d5;
        border-radius: 12px;
        padding: 12px 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        flex-wrap: wrap;
      }
      .ppb-left {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .ppb-ico {
        font-size: 20px;
      }
      .photo-preview-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 12px;
        align-items: center;
      }
      .pps-item {
        position: relative;
        width: 88px;
        height: 88px;
        border-radius: 12px;
        overflow: hidden;
        border: 1px solid #dfd3c7;
      }
      .pps-item img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .pps-del {
        position: absolute;
        top: 4px;
        right: 4px;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        border: none;
        background: rgba(45, 27, 16, 0.8);
        color: #fff;
        font-size: 11px;
        cursor: pointer;
      }
      .row-flex {
        display: flex;
        gap: 8px;
      }
      .flex-1 {
        flex: 1;
      }

      .cancel-policy-card {
        border-color: #fecaca;
        background: #fffdfc;
      }
      .danger-txt {
        color: #991b1b;
      }
      .badge-policy {
        background: #fee2e2;
        color: #991b1b;
        font-size: 11px;
        font-weight: 700;
        padding: 3px 10px;
        border-radius: 20px;
      }
      .refund-calc-table {
        background: #faf7f4;
        border-radius: 12px;
        padding: 12px 16px;
        margin-bottom: 14px;
      }
      .rct-row {
        display: flex;
        justify-content: space-between;
        padding: 5px 0;
        font-size: 13px;
      }
      .txt-green {
        color: #15803d;
      }
      .txt-brown {
        color: #6b4423;
      }
      .cancel-decision-actions {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }

      .timeline-list {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .tl-item {
        display: flex;
        align-items: flex-start;
        gap: 12px;
      }
      .tl-dot {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: #dcfce7;
        color: #15803d;
        font-size: 11px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        margin-top: 1px;
      }
      .tl-item.active .tl-dot {
        background: #fef3c7;
        color: #b45309;
      }
      .tl-item.warn .tl-dot,
      .tl-item.danger .tl-dot {
        background: #fee2e2;
        color: #b91c1c;
      }
      .tl-content {
        flex: 1;
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 10px;
        flex-wrap: wrap;
        font-size: 13px;
      }
      .tl-content span {
        font-size: 11.5px;
        color: #8c7564;
      }

      .cust-name-lg {
        font-size: 16px;
        font-weight: 700;
        color: #2d1b10;
      }
      .cust-phone {
        font-size: 13px;
        color: #6b584c;
        margin-top: 3px;
      }
      .delivery-box {
        margin-top: 14px;
        background: #faf7f4;
        border-radius: 12px;
        padding: 12px 14px;
      }
      .db-badge {
        font-size: 10.5px;
        font-weight: 800;
        color: #8c6239;
        letter-spacing: 0.04em;
      }
      .db-addr {
        font-size: 13px;
        font-weight: 600;
        color: #2d1b10;
        margin-top: 4px;
        line-height: 1.45;
      }

      .paid-tag {
        background: #dcfce7;
        color: #15803d;
        font-size: 11px;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 20px;
      }
      .paid-tag.unpaid {
        background: #fef3c7;
        color: #b45309;
      }
      .pay-rows {
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 13px;
      }
      .pr-line {
        display: flex;
        justify-content: space-between;
        color: #5e4b3e;
      }
      .pr-line.discount strong {
        color: #15803d;
      }
      .pr-total {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        padding-top: 10px;
        margin-top: 4px;
        border-top: 1px dashed #e5d9cd;
      }
      .pr-total span {
        font-size: 11.5px;
        font-weight: 800;
        color: #4a2c18;
      }
      .pr-total strong {
        font-family: 'Playfair Display', serif;
        font-size: 20px;
        color: #2d1b10;
      }

      .step-track {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 18px;
      }
      .st-node {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
      }
      .st-node span {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        background: #efe7de;
        color: #8c7564;
        font-size: 11.5px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .st-node.done span {
        background: #6b4423;
        color: #fff;
      }
      .st-node.curr span {
        box-shadow: 0 0 0 4px #efe0d1;
        background: #4a2c18;
        color: #fff;
      }
      .st-node small {
        font-size: 10px;
        color: #7d6b5d;
        font-weight: 600;
      }
      .st-line {
        flex: 1;
        height: 2px;
        background: #efe7de;
        margin: 0 4px 14px;
      }
      .st-line.done {
        background: #6b4423;
      }

      .action-stack {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .manual-status-box {
        margin-top: 6px;
        padding-top: 12px;
        border-top: 1px solid #f3ece4;
      }
      .manual-status-box label {
        display: block;
        font-size: 11.5px;
        color: #7d6b5d;
        margin-bottom: 6px;
      }
      .danger-zone-btns {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 6px;
        padding-top: 12px;
        border-top: 1px solid #f3ece4;
      }

      /* Modals */
      .modal-bg {
        position: fixed;
        inset: 0;
        background: rgba(28, 17, 10, 0.55);
        backdrop-filter: blur(3px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 3000;
        padding: 16px;
      }
      .modal-box {
        position: relative;
        background: #fff;
        border-radius: 20px;
        width: 100%;
        padding: 26px 28px;
        max-height: 90vh;
        overflow-y: auto;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.25);
      }
      .modal-box.sm {
        max-width: 440px;
      }
      .modal-box.md {
        max-width: 560px;
      }
      .modal-box.lg {
        max-width: 720px;
      }
      .modal-box.center {
        text-align: center;
      }
      .modal-top-stripe {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 6px;
        border-radius: 20px 20px 0 0;
      }
      .modal-top-stripe.brown {
        background: #6b4423;
      }
      .modal-top-stripe.danger {
        background: #991b1b;
      }
      .x-close {
        position: absolute;
        top: 16px;
        right: 18px;
        border: none;
        background: transparent;
        font-size: 18px;
        color: #8c7564;
        cursor: pointer;
      }

      .modal-title-row {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;
      }
      .modal-title-row h2 {
        font-family: 'Playfair Display', serif;
        font-size: 21px;
        margin: 0;
        color: #2d1b10;
      }
      .modal-title-row h2 span {
        color: #8c6239;
      }
      .m-badge-icon {
        width: 40px;
        height: 40px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        font-weight: 700;
        flex-shrink: 0;
      }
      .m-badge-icon.brown {
        background: #f5ece3;
        color: #6b4423;
      }
      .m-badge-icon.danger {
        background: #fee2e2;
        color: #991b1b;
      }

      .modal-info-cream {
        background: #faf6f2;
        border: 1px solid #eae0d5;
        border-radius: 12px;
        padding: 14px 16px;
        font-size: 13px;
        line-height: 1.55;
        color: #3d2314;
      }
      .modal-alert-red {
        background: #fff5f5;
        border: 1px solid #fecaca;
        border-radius: 12px;
        padding: 12px 16px;
        font-size: 12.5px;
        color: #7f1d1d;
        line-height: 1.5;
      }
      .modal-alert-red p {
        margin: 4px 0 0;
      }

      .modal-section-lbl {
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.05em;
        color: #6b4423;
        margin: 18px 0 12px;
      }
      .popup-stepper {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 18px;
      }
      .ps-item {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 5px;
      }
      .ps-item span {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: #efe7de;
        color: #8c7564;
        font-size: 12px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .ps-item.done span {
        background: #dcfce7;
        color: #15803d;
      }
      .ps-item.active span {
        background: #5c3a21;
        color: #fff;
        box-shadow: 0 0 0 4px #efe0d1;
      }
      .ps-item small {
        font-size: 11px;
        color: #7d6b5d;
      }
      .ps-item.active small {
        font-weight: 700;
        color: #2d1b10;
      }
      .ps-line {
        flex: 1;
        height: 2px;
        background: #efe7de;
        margin: 0 4px 16px;
      }
      .ps-line.done {
        background: #86efac;
      }
      .ps-line.active {
        background: #5c3a21;
      }

      .sec-field {
        margin-top: 14px;
      }
      .sf-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 6px;
      }
      .sf-head label,
      .sec-field > label {
        display: block;
        font-size: 12.5px;
        font-weight: 700;
        color: #2d1b10;
        margin-bottom: 6px;
      }
      .req-italic {
        font-size: 11px;
        font-style: italic;
        color: #991b1b;
      }

      .cause-two-cols {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .cause-opt {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        padding: 10px 12px;
        border: 1px solid #e5d9cd;
        border-radius: 10px;
        background: #faf7f4;
        cursor: pointer;
      }
      .cause-opt.on {
        border-color: #6b4423;
        background: #fdf7f0;
      }
      .cause-opt strong {
        display: block;
        font-size: 12px;
      }
      .cause-opt small {
        display: block;
        font-size: 11px;
        color: #7d6b5d;
      }

      .quick-presets {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
        margin-top: 8px;
        font-size: 11.5px;
        color: #7d6b5d;
      }
      .qp-chip {
        border: 1px solid #e2d6ca;
        background: #faf7f4;
        color: #4a2c18;
        padding: 4px 10px;
        border-radius: 16px;
        font-size: 11px;
        cursor: pointer;
      }
      .qp-chip.on,
      .qp-chip:hover {
        background: #efe4d8;
        border-color: #8c6239;
        font-weight: 600;
      }

      .refund-preview-box {
        margin-top: 14px;
        background: #faf7f4;
        border: 1px solid #eae0d5;
        border-radius: 12px;
        padding: 12px 16px;
      }
      .rpb-line {
        display: flex;
        justify-content: space-between;
        font-size: 12.5px;
        padding: 4px 0;
        color: #5e4b3e;
      }
      .rpb-line.highlight {
        font-size: 13.5px;
        color: #991b1b;
        padding-top: 8px;
        margin-top: 4px;
        border-top: 1px dashed #e2d6ca;
      }

      .err-line {
        color: #b91c1c;
        font-size: 12px;
        font-weight: 600;
        margin-top: 10px;
      }
      .modal-foot {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 20px;
        padding-top: 14px;
        border-top: 1px solid #f0e8df;
        flex-wrap: wrap;
      }

      .ticket-header {
        display: flex;
        align-items: center;
        gap: 14px;
        margin-bottom: 14px;
      }
      .ticket-sheet {
        border-top: 6px solid #5c3a21;
      }
      .ticket-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 14px;
        margin-bottom: 16px;
        padding-bottom: 14px;
        border-bottom: 2px dashed #e5d9cd;
      }
      .th-left {
        display: flex;
        align-items: center;
        gap: 14px;
      }
      .th-brand {
        font-size: 10.5px;
        font-weight: 800;
        letter-spacing: 0.08em;
        color: #8c6239;
        margin-bottom: 2px;
      }
      .th-badge-col {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 4px;
        padding-right: 24px;
      }
      .ticket-status-chip {
        background: #dcfce7;
        color: #15803d;
        font-size: 11px;
        font-weight: 800;
        padding: 4px 10px;
        border-radius: 20px;
      }
      .ticket-status-chip.cancelled {
        background: #fee2e2;
        color: #b91c1c;
      }
      .th-badge-col small {
        font-size: 11px;
        color: #7d6b5d;
      }

      .ticket-info-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 10px;
        background: #faf7f4;
        border: 1px solid #eadfd3;
        padding: 12px 14px;
        border-radius: 12px;
        margin-bottom: 14px;
      }
      .tig-cell span {
        display: block;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.05em;
        color: #8c7564;
        margin-bottom: 3px;
      }
      .tig-cell strong {
        font-size: 13px;
        color: #2d1b10;
      }

      .ticket-order-note {
        background: #fffbeb;
        border: 1px solid #fde68a;
        border-radius: 10px;
        padding: 9px 14px;
        font-size: 12.5px;
        color: #78350f;
        margin-bottom: 14px;
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .ticket-order-note span {
        font-weight: 700;
      }

      .ticket-sign-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
        margin-top: 16px;
        padding-top: 14px;
        border-top: 1px dashed #dfd3c7;
      }
      .ts-box {
        border: 1px dashed #d6c7b8;
        background: #fcf9f5;
        border-radius: 10px;
        padding: 10px 12px;
        text-align: center;
      }
      .ts-box span {
        display: block;
        font-size: 10.5px;
        font-weight: 800;
        color: #5c3a21;
        margin-bottom: 24px;
      }
      .ts-line {
        border-top: 1px dotted #b8a594;
        padding-top: 4px;
        font-size: 11px;
        color: #8c7564;
      }
      .th-icon {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: #f5ece3;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 22px;
      }
      .ticket-header h2 {
        font-family: 'Playfair Display', serif;
        font-size: 20px;
        margin: 0;
      }
      .ticket-header p {
        margin: 2px 0 0;
        font-size: 11px;
        color: #8c7564;
        letter-spacing: 0.04em;
      }
      .ticket-meta-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 14px;
        align-items: center;
        background: #faf7f4;
        padding: 10px 14px;
        border-radius: 10px;
        font-size: 12.5px;
        margin-bottom: 14px;
      }
      .ti-card {
        border: 1px solid #eadfd3;
        border-radius: 14px;
        padding: 14px 16px;
        margin-bottom: 12px;
      }
      .ti-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;
      }
      .ti-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 15px;
      }
      .ti-num {
        background: #5c3a21;
        color: #fff;
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 6px;
      }
      .ti-qty-badge {
        background: #f5ece3;
        color: #5c3a21;
        font-size: 11.5px;
        font-weight: 700;
        padding: 3px 10px;
        border-radius: 8px;
      }
      .ti-specs {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 8px;
        background: #faf7f4;
        padding: 10px;
        border-radius: 10px;
      }
      .ti-specs span {
        display: block;
        font-size: 10.5px;
        color: #8c7564;
      }
      .ti-specs strong {
        font-size: 12.5px;
        color: #2d1b10;
      }
      .ti-lettering {
        margin-top: 10px;
        background: #fdf6ee;
        border: 1px solid #f0dfc8;
        padding: 10px 14px;
        border-radius: 10px;
        text-align: center;
      }
      .ti-lettering small {
        display: block;
        font-size: 10px;
        font-weight: 700;
        color: #8c6239;
      }
      .tl-script {
        font-family: 'Playfair Display', serif;
        font-style: italic;
        font-size: 16px;
        font-weight: 700;
        margin-top: 3px;
      }
      .ticket-api-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 8px;
      }
      .ticket-json {
        background: #faf7f4;
        padding: 10px;
        border-radius: 8px;
        font-size: 11px;
        max-height: 140px;
        overflow: auto;
        margin-top: 8px;
      }

      .success-circle {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: #fde8d7;
        color: #6b4423;
        font-size: 24px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 14px;
      }
      .success-serif {
        font-family: 'Playfair Display', serif;
        font-size: 23px;
        margin: 0 0 8px;
      }
      .success-sub {
        font-size: 13px;
        color: #6b584c;
        margin: 0 0 16px;
      }
      .success-summary-box {
        background: #faf6f2;
        border: 1px solid #eae0d5;
        border-radius: 14px;
        padding: 14px 16px;
        text-align: left;
        font-size: 12.5px;
        color: #5e4b3e;
      }
      .success-summary-box p {
        margin: 0 0 10px;
        padding-bottom: 10px;
        border-bottom: 1px solid #eae0d5;
        line-height: 1.5;
      }
      .ssb-line {
        display: flex;
        justify-content: space-between;
        padding: 3px 0;
      }

      @media print {
        body * {
          visibility: hidden !important;
        }
        .modal-box.lg,
        .modal-box.lg * {
          visibility: visible !important;
        }
        .modal-bg {
          position: static !important;
          background: #fff !important;
          padding: 0 !important;
        }
        .modal-box.lg {
          position: fixed !important;
          left: 0 !important;
          top: 0 !important;
          width: 100% !important;
          max-width: 100% !important;
          box-shadow: none !important;
          border: none !important;
          padding: 12px !important;
        }
        .modal-foot,
        .x-close,
        .ticket-api-actions {
          display: none !important;
        }
      }

      @media (max-width: 1024px) {
        .kpi-grid {
          grid-template-columns: repeat(2, 1fr);
        }
        .detail-grid {
          grid-template-columns: 1fr;
        }
      }
      @media (max-width: 640px) {
        .kpi-grid,
        .filter-grid-2,
        .cause-two-cols,
        .ti-specs {
          grid-template-columns: 1fr;
        }
      }
    `,
  ],
})
export class AdminOrderFullComponent implements OnInit {
  private adminBase = 'http://localhost:3000/api/admin/orders';
  private imagesBase = 'http://localhost:3000/api/images';

  quickTab: 'all' | 'pending' | 'baking' | 'urgent' | 'cancel_req' | 'refund' = 'all';
  keyword = '';
  statusFilter = '';

  allOrdersCache: any[] = [];
  orders: any[] = [];
  loading = false;
  errorMsg = '';
  notice = '';

  selectedOrder: any = null;
  nextStatus = 'baking';
  statusReason = '';
  uploadingPhoto = false;
  photoItems: { id: string; url: string }[] = [];
  ticketInfo: any = null;

  acceptConfirmOrder: any = null;
  ticketModalOpen = false;
  successPopupData: {
    code: string;
    statusLabel: string;
    productName: string;
    time: string;
  } | null = null;

  refundOrder: any = null;
  refundAmountInput = 0;
  refundAdjustReason = '';

  rejectTargetOrder: any = null;
  rejectCause: 'shop_fault' | 'customer_fault' = 'shop_fault';
  rejectReasonInput = '';
  rejectPresetReasons = [
    'Khung giờ giao đã kín lịch làm bánh tươi',
    'Hết nguyên liệu đặc thù cho mẫu bánh này',
    'Không liên hệ được số điện thoại người nhận',
    'Địa chỉ giao hàng nằm ngoài phạm vi xe lạnh',
  ];

  rejectCancelReqOrder: any = null;
  decisionReasonInput = '';

  specialCancelOrderTarget: any = null;
  specialCancelReasonInput = '';

  actionSubmitting = false;
  actionModalError = '';

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadOrders();
    }
  }

  private getAuthHeaders(): Record<string, string> {
    if (!isPlatformBrowser(this.platformId)) return {};
    const token =
      localStorage.getItem('token') ||
      localStorage.getItem('accessToken') ||
      localStorage.getItem('adminToken') ||
      '';
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  get countPendingApproval(): number {
    return this.allOrdersCache.filter((o) => o.status === 'pending_approval').length;
  }

  get countBaking(): number {
    return this.allOrdersCache.filter((o) => ['accepted', 'baking'].includes(o.status)).length;
  }

  get countCancelOrRefund(): number {
    return this.allOrdersCache.filter(
      (o) => o.cancelRequest?.status === 'pending' || o.refund?.status === 'pending',
    ).length;
  }

  getQuickTabLabel(): string {
    const map: Record<string, string> = {
      all: 'Tất cả đơn hàng',
      pending: 'Chờ duyệt đơn',
      baking: 'Đang làm bánh',
      urgent: 'Cần làm sớm',
      cancel_req: 'Có yêu cầu hủy',
      refund: 'Hoàn tiền / Quá 3 ngày',
    };
    return map[this.quickTab] || 'Tất cả đơn hàng';
  }

  setQuickTab(tab: 'all' | 'pending' | 'baking' | 'urgent' | 'cancel_req' | 'refund') {
    this.quickTab = tab;
    this.applyClientFilters();
  }

  resetFilters() {
    this.quickTab = 'all';
    this.keyword = '';
    this.statusFilter = '';
    this.applyClientFilters();
  }

  loadOrders() {
    this.loading = true;
    this.errorMsg = '';

    this.http
      .get(this.adminBase, { params: { limit: 100 }, headers: this.getAuthHeaders() })
      .subscribe({
        next: (res: any) => {
          const list = res.items || res.orders || res.data || (Array.isArray(res) ? res : []);
          this.allOrdersCache = list;
          this.applyClientFilters();
          if (this.selectedOrder) {
            const fresh = list.find((x: any) => x._id === this.selectedOrder._id);
            if (fresh) {
              const keptPhotoIds =
                Array.isArray(fresh.photoIds) && fresh.photoIds.length > 0
                  ? fresh.photoIds
                  : this.selectedOrder.photoIds || [];
              this.selectedOrder = { ...fresh, photoIds: keptPhotoIds };
            }
          }
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          this.loading = false;
          this.errorMsg = err.error?.message || 'Không tải được danh sách đơn Admin.';
          this.cdr.detectChanges();
        },
      });
  }

  applyClientFilters() {
    let list = [...this.allOrdersCache];

    if (this.quickTab === 'pending') {
      list = list.filter((o) => o.status === 'pending_approval');
    } else if (this.quickTab === 'baking') {
      list = list.filter((o) => ['accepted', 'baking'].includes(o.status));
    } else if (this.quickTab === 'urgent') {
      list = list.filter((o) => this.isUrgent(o));
    } else if (this.quickTab === 'cancel_req') {
      list = list.filter((o) => o.cancelRequest?.status === 'pending');
    } else if (this.quickTab === 'refund') {
      list = list.filter((o) => o.refund?.status === 'pending' || o.refund?.status === 'processed');
    }

    if (this.statusFilter) {
      list = list.filter((o) => o.status === this.statusFilter);
    }

    if (this.keyword.trim()) {
      const kw = this.keyword.trim().toLowerCase();
      list = list.filter(
        (o) =>
          (o.code || '').toLowerCase().includes(kw) ||
          (o.receiver?.fullName || '').toLowerCase().includes(kw) ||
          (o.receiver?.phone || '').toLowerCase().includes(kw),
      );
    }

    this.orders = list;
  }

  isUrgent(o: any): boolean {
    if (!o?.receiveDate || ['done', 'cancelled'].includes(o.status)) return false;
    const diffHours = (new Date(o.receiveDate).getTime() - Date.now()) / (1000 * 60 * 60);
    return diffHours <= 24;
  }

  isRefundOverdue(o: any): boolean {
    if (typeof o?.isRefundOverdue === 'boolean') return o.isRefundOverdue;
    if (o?.refund?.status !== 'pending') return false;
    const baseTime = new Date(
      o.refund?.dueAt || o.cancellation?.at || o.updatedAt || Date.now(),
    ).getTime();
    return o.refund?.dueAt
      ? Date.now() > baseTime
      : (Date.now() - baseTime) / (1000 * 60 * 60 * 24) > 3;
  }

  getStepIndex(status: string): number {
    const map: Record<string, number> = {
      pending_payment: 1,
      pending_approval: 1,
      accepted: 2,
      baking: 3,
      delivering: 4,
      delivered: 5,
      done: 5,
    };
    return map[status] || 1;
  }

  openOrderDetail(o: any) {
    this.selectedOrder = o;
    this.nextStatus = o.status || 'baking';
    this.statusReason = '';
    const existingIds: string[] = Array.isArray(o.photoIds) ? o.photoIds : [];
    this.photoItems = existingIds.map((id: string) => ({
      id,
      url: `this.imagesBase/{id}`,
    }));
    this.ticketInfo = null;
  }

  backToList() {
    this.selectedOrder = null;
  }

  // ==================== TẢI ẢNH THỰC TẾ TỪ MÁY TÍNH (POST /api/images -> PUT /photos) ====================

  private extractUploadedIds(res: any): string[] {
    if (!res) return [];
    const found: string[] = [];
    const scan = (val: any) => {
      if (!val) return;
      if (typeof val === 'string') {
        const m = val.match(/[0-9a-fA-F]{24}/);
        if (m) found.push(m[0]);
        return;
      }
      if (Array.isArray(val)) {
        val.forEach(scan);
        return;
      }
      if (typeof val === 'object') {
        if (val._id) scan(String(val._id));
        else if (val.id) scan(String(val.id));
        else if (val.fileId) scan(String(val.fileId));
        else if (val.imageId) scan(String(val.imageId));
        else Object.values(val).forEach(scan);
      }
    };
    scan(res);
    return Array.from(new Set(found));
  }

  private readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  }

  onLocalPhotoSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0 || !this.selectedOrder?._id) return;

    const files = Array.from(input.files);
    this.uploadingPhoto = true;

    const formData = new FormData();
    formData.append('purpose', 'cake');
    formData.append('orderId', this.selectedOrder._id);
    files.forEach((f) => formData.append('images', f));

    this.http.post(this.imagesBase, formData, { headers: this.getAuthHeaders() }).subscribe({
      next: async (res: any) => {
        const newIds = this.extractUploadedIds(res);
        if (newIds.length === 0) {
          this.uploadingPhoto = false;
          alert('Đã tải ảnh lên nhưng server không trả về mã ảnh hợp lệ.');
          input.value = '';
          this.cdr.detectChanges();
          return;
        }

        const dataUrls = await Promise.all(files.map((f) => this.readFileAsDataUrl(f)));
        const appended = newIds.map((id, idx) => ({
          id,
          url: dataUrls[idx] || `this.imagesBase/{id}`,
        }));

        const nextItems = [...this.photoItems];
        appended.forEach((item) => {
          if (!nextItems.some((x) => x.id === item.id)) {
            nextItems.push(item);
          }
        });

        this.photoItems = nextItems;
        this.syncPhotosToOrder(nextItems.map((x) => x.id));
        input.value = '';
      },
      error: (err: any) => {
        this.uploadingPhoto = false;
        alert(err.error?.message || 'Không tải được file ảnh lên server.');
        input.value = '';
        this.cdr.detectChanges();
      },
    });
  }

  removePreviewPhoto(index: number) {
    const nextItems = this.photoItems.filter((_, i) => i !== index);
    this.photoItems = nextItems;
    this.syncPhotosToOrder(nextItems.map((x) => x.id));
  }

  private syncPhotosToOrder(photoIds: string[]) {
    if (!this.selectedOrder?._id) return;
    this.http
      .put(
        `this.adminBase/{this.selectedOrder._id}/photos`,
        { photoIds },
        { headers: this.getAuthHeaders() },
      )
      .subscribe({
        next: (res: any) => {
          this.uploadingPhoto = false;
          const savedIds = Array.isArray(res?.photoIds) ? res.photoIds : photoIds;
          this.selectedOrder = { ...this.selectedOrder, photoIds: savedIds };
          this.doneMsg(
            savedIds.length > 0
              ? `Đã lưu ${savedIds.length} ảnh nghiệm thu.`
              : 'Đã xóa ảnh nghiệm thu.',
          );
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          this.uploadingPhoto = false;
          alert(err.error?.message || 'Lỗi lưu ảnh vào đơn hàng');
          this.cdr.detectChanges();
        },
      });
  }

  printTicketNow() {
    if (!this.selectedOrder?._id) return;
    const current = this.selectedOrder;

    const finishWithSuccessPopup = () => {
      this.ticketModalOpen = false;
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      this.successPopupData = {
        code: current.code,
        statusLabel: 'Đã in phiếu • Đang làm bánh',
        productName: current.items?.[0]?.name || 'Đơn bánh SweetCake',
        time: `hh:{mm} Hôm nay`,
      };
      this.cdr.detectChanges();
    };

    // Nếu đơn chưa ở trạng thái 'baking', tự động lập phiếu + chuyển trạng thái sang 'baking'
    if (['pending_approval', 'accepted'].includes(current.status)) {
      this.http
        .post(
          `this.adminBase/{current._id}/production-ticket`,
          {},
          { headers: this.getAuthHeaders() },
        )
        .subscribe({
          next: (res: any) => {
            this.ticketInfo = res;
            this.advanceToBakingAfterPrint(current, finishWithSuccessPopup);
          },
          error: () => {
            // Bỏ qua nếu phiếu đã lập trước đó
            this.advanceToBakingAfterPrint(current, finishWithSuccessPopup);
          },
        });
    } else {
      finishWithSuccessPopup();
    }
  }

  private advanceToBakingAfterPrint(current: any, onDone: () => void) {
    this.http
      .patch(
        `this.adminBase/{current._id}/status`,
        {
          nextStatus: 'baking',
          reason: 'Đã in phiếu làm bánh và chuyển bếp sản xuất',
        },
        { headers: this.getAuthHeaders() },
      )
      .subscribe({
        next: (res: any) => {
          const finalSt = res?.status || 'baking';
          this.selectedOrder = { ...this.selectedOrder, status: finalSt };
          this.loadOrders();
          onDone();
        },
        error: (err: any) => {
          alert(err.error?.message || 'Không thể chuyển đơn sang trạng thái Đang làm bánh.');
        },
      });
  }

  // ==================== TIẾP NHẬN ĐƠN HÀNG ====================

  openAcceptConfirmModal(o: any) {
    this.acceptConfirmOrder = o;
  }

  confirmAcceptOrder() {
    if (!this.acceptConfirmOrder?._id) return;
    const target = this.acceptConfirmOrder;
    this.http
      .post(`this.adminBase/{target._id}/accept`, {}, { headers: this.getAuthHeaders() })
      .subscribe({
        next: () => {
          this.acceptConfirmOrder = null;
          this.showSuccessModal(target, 'Đã tiếp nhận');
          this.loadOrders();
        },
        error: (err: any) => alert(err.error?.message || 'Không thể tiếp nhận đơn'),
      });
  }

  // ==================== MODAL TỪ CHỐI / HỦY ĐƠN ====================

  openRejectModal(o: any) {
    this.rejectTargetOrder = o;
    this.rejectCause = 'shop_fault';
    this.rejectReasonInput = '';
    this.actionModalError = '';
  }

  submitRejectOrder() {
    if (!this.rejectReasonInput.trim()) {
      this.actionModalError = 'Vui lòng chọn hoặc nhập lý do từ chối đơn hàng.';
      return;
    }

    this.actionSubmitting = true;
    this.actionModalError = '';

    this.http
      .post(
        `this.adminBase/{this.rejectTargetOrder._id}/reject`,
        {
          reason: this.rejectReasonInput.trim(),
          cause: this.rejectCause,
        },
        { headers: this.getAuthHeaders() },
      )
      .subscribe({
        next: (updatedOrder: any) => {
          this.actionSubmitting = false;
          const code = this.rejectTargetOrder.code;
          this.rejectTargetOrder = null;
          this.doneMsg(`Đã từ chối / hủy đơn #${code}`);
          this.loadOrders();
          if (updatedOrder?.refund?.status === 'pending') {
            this.openRefundModal(updatedOrder);
          }
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          this.actionSubmitting = false;
          this.actionModalError = err.error?.message || 'Không thể từ chối đơn hàng.';
          this.cdr.detectChanges();
        },
      });
  }

  // ==================== DUYỆT / TỪ CHỐI YÊU CẦU HỦY ====================

  decideCancel(o: any, decision: 'accepted' | 'rejected') {
    this.http
      .post(
        `this.adminBase/{o._id}/cancel-request/decision`,
        {
          decision,
          decisionReason: '',
        },
        { headers: this.getAuthHeaders() },
      )
      .subscribe({
        next: (updatedOrder: any) => {
          this.doneMsg(`Đã duyệt hủy đơn #${o.code}`);
          this.loadOrders();
          if (updatedOrder?.refund?.status === 'pending') {
            this.openRefundModal(updatedOrder);
          }
        },
        error: (err: any) => alert(err.error?.message || 'Lỗi xử lý yêu cầu hủy'),
      });
  }

  openRejectCancelReqModal(o: any) {
    this.rejectCancelReqOrder = o;
    this.decisionReasonInput = '';
    this.actionModalError = '';
  }

  submitRejectCancelReq() {
    if (!this.decisionReasonInput.trim()) {
      this.actionModalError = 'Vui lòng nhập lý do từ chối yêu cầu hủy của khách.';
      return;
    }

    this.actionSubmitting = true;
    this.actionModalError = '';

    this.http
      .post(
        `this.adminBase/{this.rejectCancelReqOrder._id}/cancel-request/decision`,
        {
          decision: 'rejected',
          decisionReason: this.decisionReasonInput.trim(),
        },
        { headers: this.getAuthHeaders() },
      )
      .subscribe({
        next: () => {
          this.actionSubmitting = false;
          const code = this.rejectCancelReqOrder.code;
          this.rejectCancelReqOrder = null;
          this.doneMsg(`Đã từ chối yêu cầu hủy đơn #${code}`);
          this.loadOrders();
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          this.actionSubmitting = false;
          this.actionModalError = err.error?.message || 'Lỗi xử lý từ chối yêu cầu hủy.';
          this.cdr.detectChanges();
        },
      });
  }

  // ==================== HỦY ĐẶC BIỆT (HOÀN 100%) ====================

  openSpecialCancelModal(o: any) {
    this.specialCancelOrderTarget = o;
    this.specialCancelReasonInput = '';
    this.actionModalError = '';
  }

  submitSpecialCancel() {
    if (!this.specialCancelReasonInput.trim()) {
      this.actionModalError = 'Vui lòng nhập lý do hủy đặc biệt từ phía cửa hàng.';
      return;
    }

    this.actionSubmitting = true;
    this.actionModalError = '';

    this.http
      .post(
        `this.adminBase/{this.specialCancelOrderTarget._id}/special-cancel`,
        {
          reason: this.specialCancelReasonInput.trim(),
          cause: 'shop_fault',
        },
        { headers: this.getAuthHeaders() },
      )
      .subscribe({
        next: (updatedOrder: any) => {
          this.actionSubmitting = false;
          const code = this.specialCancelOrderTarget.code;
          this.specialCancelOrderTarget = null;
          this.doneMsg(`Đã hủy đặc biệt (hoàn 100%) #${code}`);
          this.loadOrders();
          if (updatedOrder?.refund?.status === 'pending') {
            this.openRefundModal(updatedOrder);
          }
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          this.actionSubmitting = false;
          this.actionModalError = err.error?.message || 'Lỗi hủy đặc biệt.';
          this.cdr.detectChanges();
        },
      });
  }

  closeActionModal() {
    if (this.actionSubmitting) return;
    this.rejectTargetOrder = null;
    this.rejectCancelReqOrder = null;
    this.specialCancelOrderTarget = null;
    this.actionModalError = '';
  }

  // ==================== HOÀN TIỀN & PHIẾU LÀM BÁNH ====================

  openRefundModal(o: any) {
    this.refundOrder = o;
    this.refundAmountInput = o.refund?.suggestedAmount ?? o.refund?.amount ?? o.total ?? 0;
    this.refundAdjustReason = '';
  }

  submitConfirmRefund() {
    if (!this.refundOrder?._id) return;
    const suggested = this.refundOrder.refund?.suggestedAmount ?? 0;
    if (Number(this.refundAmountInput) !== Number(suggested) && !this.refundAdjustReason.trim()) {
      alert('Vui lòng nhập lý do điều chỉnh khi số tiền hoàn khác với mức đề xuất.');
      return;
    }

    this.http
      .post(
        `this.adminBase/{this.refundOrder._id}/refund/confirm`,
        {
          amount: Number(this.refundAmountInput),
          adjustReason: this.refundAdjustReason.trim(),
        },
        { headers: this.getAuthHeaders() },
      )
      .subscribe({
        next: () => {
          this.doneMsg(
            `Đã xác nhận hoàn Number(this.refundAmountInput).toLocaleString()đchođơn#{this.refundOrder.code}`,
          );
          this.refundOrder = null;
          this.loadOrders();
        },
        error: (err: any) => alert(err.error?.message || 'Lỗi xác nhận hoàn tiền'),
      });
  }

  quickAdvanceStatus(targetStatus: string) {
    this.nextStatus = targetStatus;
    this.changeStatus();
  }

  changeStatus() {
    if (!this.selectedOrder?._id) return;
    const current = this.selectedOrder;

    const runStatusPatch = () => {
      this.http
        .patch(
          `this.adminBase/{current._id}/status`,
          {
            nextStatus: this.nextStatus,
            reason: this.statusReason.trim(),
          },
          { headers: this.getAuthHeaders() },
        )
        .subscribe({
          next: (res: any) => {
            const finalSt = res.status || this.nextStatus;
            this.selectedOrder = { ...this.selectedOrder, status: finalSt };
            this.loadOrders();

            if (finalSt === 'baking') {
              this.doneMsg(`Đã chuyển đơn #${current.code} sang Đang làm bánh & lập phiếu xưởng.`);
              this.openTicketModal();
            } else {
              this.showSuccessModal(current, this.getStatusLabel(finalSt));
            }
            this.cdr.detectChanges();
          },
          error: (err: any) => alert(err.error?.message || 'Không thể đổi trạng thái'),
        });
    };

    if (this.nextStatus === 'baking') {
      this.http
        .post(
          `this.adminBase/{current._id}/production-ticket`,
          {},
          { headers: this.getAuthHeaders() },
        )
        .subscribe({
          next: (res: any) => {
            this.ticketInfo = res;
            runStatusPatch();
          },
          error: () => {
            // Nếu phiếu đã được tạo trước đó thì bỏ qua lỗi và chuyển trạng thái luôn
            runStatusPatch();
          },
        });
    } else {
      runStatusPatch();
    }
  }

  openTicketModal() {
    this.ticketModalOpen = true;
    this.viewTicket();
  }

  createTicket() {
    if (!this.selectedOrder?._id) return;
    this.http
      .post(
        `this.adminBase/{this.selectedOrder._id}/production-ticket`,
        {},
        { headers: this.getAuthHeaders() },
      )
      .subscribe({
        next: (res: any) => {
          this.ticketInfo = res;
          this.doneMsg('Đã lập phiếu làm bánh.');
        },
        error: (err: any) => alert(err.error?.message || 'Lỗi lập phiếu'),
      });
  }

  viewTicket() {
    if (!this.selectedOrder?._id) return;
    this.http
      .get(`this.adminBase/{this.selectedOrder._id}/production-ticket`, {
        headers: this.getAuthHeaders(),
      })
      .subscribe({
        next: (res: any) => {
          this.ticketInfo = res;
        },
        error: () => {
          /* Chưa lập phiếu trên server thì hiển thị bản xem trước từ dữ liệu đơn */
        },
      });
  }

  private showSuccessModal(order: any, statusLabel: string) {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    this.successPopupData = {
      code: order.code,
      statusLabel,
      productName: order.items?.[0]?.name || 'Đơn bánh SweetCake',
      time: `hh:{mm} Hôm nay`,
    };
  }

  private doneMsg(msg: string) {
    this.notice = msg;
    setTimeout(() => {
      this.notice = '';
      this.cdr.detectChanges();
    }, 3500);
  }

  getStatusLabel(s: string): string {
    const m: Record<string, string> = {
      pending_payment: 'Chờ thanh toán',
      pending_approval: 'Chờ duyệt',
      accepted: 'Đã tiếp nhận',
      baking: 'Đang làm bánh',
      delivering: 'Đang giao',
      delivered: 'Đã giao',
      done: 'Hoàn thành',
      cancelled: 'Đã hủy',
    };
    return m[s] || s;
  }
}
