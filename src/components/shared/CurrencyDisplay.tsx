import { formatVND } from '@/utils/currency';

interface CurrencyDisplayProps {
  amount: number;
  className?: string;
}

export function CurrencyDisplay({ amount, className = '' }: CurrencyDisplayProps) {
  return <span className={`tabular-nums ${className}`}>{formatVND(amount)}</span>;
}
