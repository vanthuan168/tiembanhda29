import { format, startOfMonth, subDays } from 'date-fns';
import { supabase } from '@/lib/supabase';
import type { Expense, Order, SalesChannel } from '@/types/database.types';

export type ReportRange = '7d' | '30d' | 'month' | 'all';

export interface DailyReportPoint {
  date: string;
  label: string;
  revenue: number;
  grossProfit: number;
}

export interface ChannelReportRow {
  channel: SalesChannel;
  orderCount: number;
  revenue: number;
}

export interface ReportSummary {
  orderCount: number;
  revenue: number;
  cogs: number;
  orderExtraCosts: number;
  operatingExpenses: number;
  grossProfit: number;
  netProfit: number;
  dailySeries: DailyReportPoint[];
  byChannel: ChannelReportRow[];
}

function getStartDate(range: ReportRange): Date | null {
  const now = new Date();
  if (range === '7d') return subDays(now, 6);
  if (range === '30d') return subDays(now, 29);
  if (range === 'month') return startOfMonth(now);
  return null;
}

export async function getReportSummary(range: ReportRange): Promise<ReportSummary> {
  const startDate = getStartDate(range);

  let ordersQuery = supabase
    .from('orders')
    .select('*, order_items(quantity, unit_cost)')
    .in('status', ['shipping', 'delivered'])
    .order('order_date', { ascending: true });

  let expensesQuery = supabase.from('expenses').select('*');

  if (startDate) {
    const startIso = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate(),
    ).toISOString();
    const startDateOnly = format(startDate, 'yyyy-MM-dd');
    ordersQuery = ordersQuery.gte('order_date', startIso);
    expensesQuery = expensesQuery.gte('expense_date', startDateOnly);
  }

  const [ordersRes, expensesRes] = await Promise.all([ordersQuery, expensesQuery]);
  if (ordersRes.error) throw ordersRes.error;
  if (expensesRes.error) throw expensesRes.error;

  const orders = (ordersRes.data ?? []) as Order[];
  const expenses = (expensesRes.data ?? []) as Expense[];

  let revenue = 0;
  let cogs = 0;
  let orderExtraCosts = 0;

  const dailyMap = new Map<string, { revenue: number; grossProfit: number }>();
  const channelMap = new Map<SalesChannel, { orderCount: number; revenue: number }>();

  for (const order of orders) {
    const orderRevenue = Number(order.total_amount);
    const orderCogs = (order.order_items ?? []).reduce(
      (sum, item) => sum + Number(item.unit_cost ?? 0) * item.quantity,
      0,
    );
    const extra = Number(order.actual_shipping_fee) + Number(order.other_cost);
    const orderGross = orderRevenue - orderCogs;

    revenue += orderRevenue;
    cogs += orderCogs;
    orderExtraCosts += extra;

    const dayKey = format(new Date(order.order_date), 'yyyy-MM-dd');
    const prevDay = dailyMap.get(dayKey) ?? { revenue: 0, grossProfit: 0 };
    dailyMap.set(dayKey, {
      revenue: prevDay.revenue + orderRevenue,
      grossProfit: prevDay.grossProfit + orderGross,
    });

    const prevChannel = channelMap.get(order.channel) ?? { orderCount: 0, revenue: 0 };
    channelMap.set(order.channel, {
      orderCount: prevChannel.orderCount + 1,
      revenue: prevChannel.revenue + orderRevenue,
    });
  }

  const operatingExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const grossProfit = revenue - cogs;
  const netProfit = grossProfit - orderExtraCosts - operatingExpenses;

  const dailySeries: DailyReportPoint[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => ({
      date,
      label: format(new Date(date), 'dd/MM'),
      revenue: val.revenue,
      grossProfit: val.grossProfit,
    }));

  const byChannel: ChannelReportRow[] = Array.from(channelMap.entries())
    .map(([channel, val]) => ({
      channel,
      orderCount: val.orderCount,
      revenue: val.revenue,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  return {
    orderCount: orders.length,
    revenue,
    cogs,
    orderExtraCosts,
    operatingExpenses,
    grossProfit,
    netProfit,
    dailySeries,
    byChannel,
  };
}
