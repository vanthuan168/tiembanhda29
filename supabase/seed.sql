-- ============================================
-- BÁNH ĐA 29 MANAGER – SEED DATA
-- Replace '5c515f1e-d5a1-4b3d-aa98-2bd1cf47fc09' with your actual
-- Supabase Auth user UUID before running.
-- ============================================

insert into public.profiles (
  id,
  full_name,
  role
)
values (
  '5c515f1e-d5a1-4b3d-aa98-2bd1cf47fc09',
  'Bánh Đa 29 Admin',
  'admin'
);

insert into public.store_settings (
  owner_id,
  store_name,
  currency,
  low_stock_threshold
)
values (
  '5c515f1e-d5a1-4b3d-aa98-2bd1cf47fc09',
  'Bánh Đa 29',
  'VND',
  10
);

insert into public.products (
  owner_id,
  sku,
  name,
  unit,
  selling_price,
  min_stock
)
values (
  '5c515f1e-d5a1-4b3d-aa98-2bd1cf47fc09',
  'BD001',
  'Bánh đa rim mắm chà bông',
  'box',
  0,
  10
);
