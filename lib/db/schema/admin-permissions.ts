import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const adminModulePermissions = pgTable("admin_module_permissions", {
  module: text("module").primaryKey(),
  staffAccess: boolean("staff_access").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
