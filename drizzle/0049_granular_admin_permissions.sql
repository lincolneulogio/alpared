BEGIN;

WITH legacy_permissions (legacy_key, permission_key) AS (
  VALUES
    ('dashboard', 'dashboard.view'),
    ('products', 'catalog.products.view'),
    ('products', 'catalog.products.create'),
    ('products', 'catalog.products.update'),
    ('products', 'catalog.products.delete'),
    ('categories', 'catalog.categories.view'),
    ('categories', 'catalog.categories.create'),
    ('categories', 'catalog.categories.update'),
    ('categories', 'catalog.categories.delete'),
    ('orders', 'orders.view'),
    ('orders', 'orders.update'),
    ('orders', 'orders.sourcing'),
    ('orders', 'payments.view'),
    ('orders', 'payments.update'),
    ('orders', 'payments.receipts'),
    ('orders', 'shipping.view'),
    ('orders', 'shipping.update'),
    ('orders', 'analytics.view'),
    ('clients', 'clients.view'),
    ('clients', 'clients.update'),
    ('suppliers', 'suppliers.view'),
    ('suppliers', 'suppliers.create'),
    ('suppliers', 'suppliers.update'),
    ('suppliers', 'suppliers.delete'),
    ('leads', 'leads.view'),
    ('leads', 'leads.update'),
    ('leads', 'campaigns.view'),
    ('leads', 'campaigns.create'),
    ('leads', 'campaigns.update'),
    ('leads', 'campaigns.delete'),
    ('leads', 'campaigns.send'),
    ('leads', 'newsletter.view'),
    ('leads', 'newsletter.update'),
    ('site', 'site.content.view'),
    ('site', 'site.content.update'),
    ('site', 'site.banners.view'),
    ('site', 'site.banners.update'),
    ('site', 'site.faq.view'),
    ('site', 'site.faq.update'),
    ('site', 'site.reviews.view'),
    ('site', 'site.reviews.update'),
    ('finance', 'finance.view'),
    ('finance', 'finance.update'),
    ('notifications', 'notifications.view'),
    ('notifications', 'notifications.update')
)
INSERT INTO admin_module_permissions (module, staff_access, updated_at)
SELECT legacy_permissions.permission_key, previous.staff_access, previous.updated_at
FROM legacy_permissions
JOIN admin_module_permissions AS previous ON previous.module = legacy_permissions.legacy_key
ON CONFLICT (module) DO UPDATE
SET staff_access = EXCLUDED.staff_access,
    updated_at = EXCLUDED.updated_at;

DELETE FROM admin_module_permissions
WHERE module IN ('dashboard', 'products', 'categories', 'orders', 'clients', 'suppliers', 'leads', 'site', 'finance', 'notifications');

COMMIT;
