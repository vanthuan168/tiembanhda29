import { Construction } from 'lucide-react';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface PlaceholderPageProps {
  title: string;
  description: string;
  phase: string;
}

export function PlaceholderPage({ title, description, phase }: PlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">{title}</h1>
          <p className="mt-1 text-sm text-text-muted">{description}</p>
        </div>
        <StatusBadge label={phase} variant="info" />
      </div>

      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-strong bg-surface px-6 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          <Construction className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-base font-medium text-text">Tính năng đang được chuẩn bị</h2>
        <p className="mt-1 max-w-md text-sm text-text-muted">
          Màn hình này sẽ được hoàn thiện trong {phase}. Cấu trúc routing và layout đã sẵn sàng.
        </p>
      </div>
    </div>
  );
}
