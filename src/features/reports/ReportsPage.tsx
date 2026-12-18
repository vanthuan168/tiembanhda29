import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingUp } from 'lucide-react';
import { getReportSummary, type ReportRange } from '@/features/reports/reports.service';
import { SALES_CHANNEL_LABELS } from '@/features/orders/order-meta';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { formatVND } from '@/utils/currency';

const RANGE_OPTIONS: { value: ReportRange; label: string }[] = [
  { value: '7d', label: '7 ngày qua' },
  { value: '30d', label: '30 ngày qua' },
  { value: 'month', label: 'Tháng này' },
  { value: 'all', label: 'Tất cả' },
];

export function ReportsPage() {
  const [range, setRange] = useState<ReportRange>('30d');

  const { data, isLoading, error } = useQuery({
    queryKey: ['reports-summary', range],
    queryFn: () => getReportSummary(range),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">Báo cáo kinh doanh</h1>
          <p className="mt-1 text-sm text-text-muted">
            Tính trên các đơn đã xuất kho (Đang giao & Đã giao) theo giá vốn FIFO thực tế.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRange(opt.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                range === opt.value
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-surface text-text-muted hover:bg-surface-muted'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          Lỗi tải báo cáo: {error instanceof Error ? error.message : 'Không xác định'}
        </div>
      )}

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm font-medium text-text-muted">Doanh thu ({data?.orderCount ?? 0} đơn)</p>
          <p className="mt-2 text-2xl font-bold text-text">
            {isLoading ? '...' : <CurrencyDisplay amount={data?.revenue ?? 0} />}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm font-medium text-text-muted">Giá vốn hàng bán (FIFO)</p>
          <p className="mt-2 text-2xl font-bold text-text-muted">
            {isLoading ? '...' : <CurrencyDisplay amount={data?.cogs ?? 0} />}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm font-medium text-text-muted">Lợi nhuận gộp</p>
          <p className="mt-2 text-2xl font-bold text-primary">
            {isLoading ? '...' : <CurrencyDisplay amount={data?.grossProfit ?? 0} />}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <p className="text-sm font-medium text-text-muted">Lợi nhuận ròng</p>
          <p
            className={`mt-2 text-2xl font-bold ${
              (data?.netProfit ?? 0) >= 0 ? 'text-success' : 'text-danger'
            }`}
          >
            {isLoading ? '...' : <CurrencyDisplay amount={data?.netProfit ?? 0} />}
          </p>
          <p className="mt-1 text-xs text-text-subtle">
            Đã trừ ship thực tế & chi phí vận hành (
            <CurrencyDisplay amount={(data?.orderExtraCosts ?? 0) + (data?.operatingExpenses ?? 0)} />
            )
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="mb-4 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-text">Doanh thu & Lợi nhuận gộp theo ngày</h2>
        </div>

        {!data || data.dailySeries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-text-muted">
            <BarChart3 className="h-8 w-8 text-text-subtle" />
            <p className="mt-2 text-sm">Chưa có dữ liệu đơn đã xuất kho trong khoảng thời gian này.</p>
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dce6de" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip formatter={(value) => formatVND(Number(value))} />
                <Legend />
                <Bar dataKey="revenue" name="Doanh thu" fill="#15803d" radius={[4, 4, 0, 0]} />
                <Bar dataKey="grossProfit" name="Lợi nhuận gộp" fill="#0f766e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Hiệu quả theo kênh bán */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold text-text">Doanh thu theo kênh bán</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted text-xs uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Kênh bán</th>
                <th className="px-4 py-3 text-right font-semibold">Số đơn</th>
                <th className="px-4 py-3 text-right font-semibold">Doanh thu</th>
                <th className="px-4 py-3 text-right font-semibold">Tỷ trọng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {!data || data.byChannel.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-text-muted">
                    Chưa có dữ liệu kênh bán.
                  </td>
                </tr>
              ) : (
                data.byChannel.map((row) => {
                  const pct = data.revenue > 0 ? Math.round((row.revenue / data.revenue) * 100) : 0;
                  return (
                    <tr key={row.channel}>
                      <td className="px-4 py-3 font-medium text-text">
                        {SALES_CHANNEL_LABELS[row.channel]}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-text-muted">
                        {row.orderCount}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-text">
                        <CurrencyDisplay amount={row.revenue} />
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-primary">{pct}%</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
