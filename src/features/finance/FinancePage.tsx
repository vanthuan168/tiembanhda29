import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDownLeft, ArrowUpRight, Loader2, Plus, Trash2, Wallet } from 'lucide-react';
import {
  createExpense,
  deleteExpense,
  getAllPayments,
  getExpenses,
} from '@/features/finance/finance.service';
import { PAYMENT_METHOD_LABELS } from '@/features/orders/order-meta';
import { expenseSchema, type ExpenseFormValues } from '@/utils/validators';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { formatDate, formatDateTime } from '@/utils/date';

const EXPENSE_CATEGORIES = [
  'Bao bì & đóng gói',
  'Quảng cáo / Marketing',
  'Vận chuyển ngoài',
  'Nguyên liệu phụ',
  'Điện nước / Mặt bằng',
  'Khác',
];

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function FinancePage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'expenses' | 'payments'>('expenses');
  const [formError, setFormError] = useState<string | null>(null);

  const { data: expenses = [], isLoading: expensesLoading } = useQuery({
    queryKey: ['expenses'],
    queryFn: getExpenses,
  });

  const { data: payments = [], isLoading: paymentsLoading } = useQuery({
    queryKey: ['payments-all'],
    queryFn: getAllPayments,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      category: EXPENSE_CATEGORIES[0],
      amount: 0,
      expense_date: todayIsoDate(),
      description: '',
    },
  });

  const addExpenseMutation = useMutation({
    mutationFn: createExpense,
    onSuccess: () => {
      setFormError(null);
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      reset({
        category: EXPENSE_CATEGORIES[0],
        amount: 0,
        expense_date: todayIsoDate(),
        description: '',
      });
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : 'Không thể thêm chi phí');
    },
  });

  const removeExpenseMutation = useMutation({
    mutationFn: deleteExpense,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
    },
  });

  const totalCollected = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const netCashflow = totalCollected - totalExpenses;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text">Tài chính</h1>
        <p className="mt-1 text-sm text-text-muted">
          Theo dõi dòng tiền thu từ đơn hàng và quản lý chi phí vận hành.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-muted">Tổng thu (Thanh toán)</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-success-soft text-success">
              <ArrowDownLeft className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-success">
            <CurrencyDisplay amount={totalCollected} />
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-muted">Chi phí vận hành</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-danger-soft text-danger">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-danger">
            <CurrencyDisplay amount={totalExpenses} />
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-text-muted">Dòng tiền ròng</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p
            className={`mt-3 text-2xl font-bold ${
              netCashflow >= 0 ? 'text-primary' : 'text-danger'
            }`}
          >
            <CurrencyDisplay amount={netCashflow} />
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('expenses')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'expenses'
              ? 'bg-primary text-primary-foreground'
              : 'text-text-muted hover:bg-surface-muted'
          }`}
        >
          Chi phí vận hành ({expenses.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'payments'
              ? 'bg-primary text-primary-foreground'
              : 'text-text-muted hover:bg-surface-muted'
          }`}
        >
          Lịch sử thu tiền ({payments.length})
        </button>
      </div>

      {activeTab === 'expenses' ? (
        <div className="space-y-6">
          {/* Form thêm chi phí */}
          <form
            onSubmit={handleSubmit((values) => addExpenseMutation.mutate(values))}
            className="rounded-xl border border-border bg-surface p-5"
          >
            <h2 className="text-sm font-semibold text-text">Ghi nhận chi phí mới</h2>
            {formError && (
              <div className="mt-3 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
                {formError}
              </div>
            )}
            <div className="mt-4 grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-text-muted">Danh mục *</label>
                <select
                  {...register('category')}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-text-muted">Số tiền (VND) *</label>
                <input
                  type="number"
                  min={1}
                  step="any"
                  {...register('amount')}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                />
                {errors.amount && (
                  <p className="mt-1 text-xs text-danger">{errors.amount.message}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-text-muted">Ngày chi *</label>
                <input
                  type="date"
                  {...register('expense_date')}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-text-muted">Mô tả</label>
                <input
                  type="text"
                  placeholder="Mua túi zip, chạy ads..."
                  {...register('description')}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="flex items-end sm:col-span-2">
                <button
                  type="submit"
                  disabled={addExpenseMutation.isPending}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                >
                  {addExpenseMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  <span>Thêm chi</span>
                </button>
              </div>
            </div>
          </form>

          {/* Bảng chi phí */}
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-surface-muted text-xs uppercase text-text-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Ngày chi</th>
                    <th className="px-4 py-3 font-semibold">Danh mục</th>
                    <th className="px-4 py-3 font-semibold">Mô tả</th>
                    <th className="px-4 py-3 text-right font-semibold">Số tiền</th>
                    <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {expensesLoading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-text-muted">
                        Đang tải danh sách chi phí...
                      </td>
                    </tr>
                  ) : expenses.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-text-muted">
                        Chưa có khoản chi phí nào.
                      </td>
                    </tr>
                  ) : (
                    expenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-surface-muted/50">
                        <td className="px-4 py-3 text-xs text-text-muted">
                          {formatDate(exp.expense_date)}
                        </td>
                        <td className="px-4 py-3 font-medium text-text">{exp.category}</td>
                        <td className="px-4 py-3 text-text-muted">{exp.description || '—'}</td>
                        <td className="px-4 py-3 text-right font-semibold text-danger">
                          -<CurrencyDisplay amount={Number(exp.amount)} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm('Xóa khoản chi phí này?')) {
                                removeExpenseMutation.mutate(exp.id);
                              }
                            }}
                            className="inline-flex items-center justify-center rounded-lg border border-border p-1.5 text-danger hover:bg-danger-soft"
                            aria-label="Xóa"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-surface-muted text-xs uppercase text-text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Thời gian</th>
                  <th className="px-4 py-3 font-semibold">Đơn hàng</th>
                  <th className="px-4 py-3 font-semibold">Phương thức</th>
                  <th className="px-4 py-3 font-semibold">Ghi chú</th>
                  <th className="px-4 py-3 text-right font-semibold">Số tiền thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paymentsLoading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-text-muted">
                      Đang tải lịch sử thu tiền...
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-text-muted">
                      Chưa có giao dịch thu tiền nào.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id} className="hover:bg-surface-muted/50">
                      <td className="px-4 py-3 text-xs text-text-muted">
                        {formatDateTime(p.payment_date)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                        {p.orders ? (
                          <Link to={`/orders/${p.orders.id}`} className="hover:underline">
                            {p.orders.order_code}
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-3 text-text">
                        {PAYMENT_METHOD_LABELS[p.payment_method]}
                      </td>
                      <td className="px-4 py-3 text-xs text-text-muted">{p.note || '—'}</td>
                      <td className="px-4 py-3 text-right font-semibold text-success">
                        +<CurrencyDisplay amount={Number(p.amount)} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
