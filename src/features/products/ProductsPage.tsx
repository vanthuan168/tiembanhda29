import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit2, Package, Plus, Search } from 'lucide-react';
import type { Product } from '@/types/database.types';
import type { ProductFormValues } from '@/utils/validators';
import {
  createProduct,
  getProducts,
  toggleProductStatus,
  updateProduct,
} from '@/features/products/product.service';
import { ProductForm } from '@/features/products/ProductForm';
import { CurrencyDisplay } from '@/components/shared/CurrencyDisplay';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function ProductsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: products = [], isLoading, error } = useQuery({
    queryKey: ['products'],
    queryFn: getProducts,
  });

  const saveMutation = useMutation({
    mutationFn: async (values: ProductFormValues) => {
      if (editingProduct) {
        return updateProduct(editingProduct.id, values);
      }
      return createProduct(values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-summary'] });
      setModalOpen(false);
      setEditingProduct(null);
      setFormError(null);
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : 'Không thể lưu sản phẩm');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      toggleProductStatus(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()),
  );

  const handleOpenCreate = () => {
    setEditingProduct(null);
    setFormError(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (product: Product) => {
    setEditingProduct(product);
    setFormError(null);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">Sản phẩm</h1>
          <p className="mt-1 text-sm text-text-muted">
            Quản lý danh mục sản phẩm, SKU, giá bán và ngưỡng cảnh báo tồn kho.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" />
          <span>Thêm sản phẩm</span>
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-subtle" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên hoặc mã SKU..."
          className="w-full rounded-lg border border-border bg-surface py-2 pr-3 pl-9 text-sm outline-none focus:border-primary"
        />
      </div>

      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          Lỗi tải danh sách sản phẩm: {error instanceof Error ? error.message : 'Không xác định'}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-surface-muted text-xs uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">SKU</th>
                <th className="px-4 py-3 font-semibold">Tên sản phẩm</th>
                <th className="px-4 py-3 font-semibold">Đơn vị</th>
                <th className="px-4 py-3 text-right font-semibold">Giá bán</th>
                <th className="px-4 py-3 text-right font-semibold">Tồn tối thiểu</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-text-muted">
                    Đang tải danh sách sản phẩm...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center">
                    <div className="flex flex-col items-center text-text-muted">
                      <Package className="h-8 w-8 text-text-subtle" />
                      <p className="mt-2 font-medium text-text">Chưa có sản phẩm nào</p>
                      <p className="text-xs">Hãy nhấn &ldquo;Thêm sản phẩm&rdquo; để bắt đầu.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((product) => (
                  <tr key={product.id} className="hover:bg-surface-muted/50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-primary">
                      {product.sku}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-text">{product.name}</p>
                      {product.description && (
                        <p className="text-xs text-text-subtle">{product.description}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-text-muted">{product.unit}</td>
                    <td className="px-4 py-3 text-right font-medium text-text">
                      <CurrencyDisplay amount={Number(product.selling_price)} />
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-text-muted">
                      {product.min_stock}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={product.is_active ? 'Đang bán' : 'Tạm ngưng'}
                        variant={product.is_active ? 'success' : 'default'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(product)}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-text hover:bg-surface-muted"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            toggleMutation.mutate({
                              id: product.id,
                              isActive: !product.is_active,
                            })
                          }
                          className="rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-text-muted hover:bg-surface-muted"
                        >
                          {product.is_active ? 'Tạm ngưng' : 'Mở bán'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ProductForm
        open={modalOpen}
        initialData={editingProduct}
        isSubmitting={saveMutation.isPending}
        errorMessage={formError}
        onClose={() => setModalOpen(false)}
        onSubmit={(values) => saveMutation.mutate(values)}
      />
    </div>
  );
}
