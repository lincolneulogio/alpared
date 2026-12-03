CREATE TABLE "site_banners" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"location" text NOT NULL,
	"image" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_config" (
	"id" text PRIMARY KEY NOT NULL,
	"settings" jsonb NOT NULL,
	"content" jsonb NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_faqs" (
	"id" text PRIMARY KEY NOT NULL,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
INSERT INTO "site_config" ("id", "settings", "content") VALUES (
	'default',
	'{"storeName":"AlpaRed · Fundo Huagrash","whatsapp":"51963852741","email":"contacto@alpared.pe","address":"Los Andes de Pucará, Huayllay, Cerro de Pasco","shippingNational":25,"freeShippingThreshold":500,"freePickupNote":"Recojo gratis en fundo, coordinar por WhatsApp","announcement":"Envío gratis desde S/ 500","yapeNumber":"963 852 741","yapeHolder":"AlpaRed SAC","bcpAccount":"193-45678901-2-34","paymentInstructions":"Envía tu comprobante por WhatsApp para confirmar tu pedido.","paymentMethods":{"yape":true,"transferencia":true,"efectivo":true},"mailAlerts":{"orders":true,"payments":true,"stock":false},"notificationEmail":"notificaciones@alpared.pe"}'::jsonb,
	'{"heroTitle":"Productos andinos con valor para el futuro","heroSubtitle":"Ovinos, camélidos, lana y fibra de alta calidad desde el Fundo Huagrash.","heroImage":"/images/auth-hero.jpg","announcement":"Envío gratis desde S/ 500","featuredIds":["alpaca-huacaya","ovino-corriedale","vellon-alpaca","hilo-alpaca"],"history":"En el Fundo Huagrash, trabajamos con respeto por la tierra, nuestros animales y nuestras tradiciones.","mission":"Producir ovinos, camélidos, lana y fibra de alta calidad para un futuro sostenible.","contactEmail":"contacto@alpared.pe","contactPhone":"+51 963 852 741","facebook":"https://facebook.com/alpared","instagram":"https://instagram.com/alpared","tiktok":"https://tiktok.com/@alpared","terms":"Compra directa del Fundo Huagrash. Coordinamos envíos a todo el Perú y recojo gratuito en fundo.","privacy":"Tus datos solo se usan para procesar tus pedidos. No compartimos tu información con terceros.","shippingInfo":"Envío nacional S/ 25 (3-7 días hábiles). Recojo en fundo gratis coordinando por WhatsApp."}'::jsonb
);
--> statement-breakpoint
INSERT INTO "site_faqs" ("id", "question", "answer", "active", "sort_order") VALUES
	('f1', '¿Hacen envíos a todo el Perú?', 'Sí, coordinamos el envío según tu ubicación. El recojo en fundo es gratis.', true, 1),
	('f2', '¿Los animales cuentan con certificación?', 'Sí, todo el plantel cuenta con certificación sanitaria SENASA y guía de movilización.', true, 2),
	('f3', '¿Venden fibra al por mayor?', 'Sí, desde 1 kg al por menor y lotes de 10 kg a más al por mayor.', true, 3),
	('f4', '¿Qué métodos de pago aceptan?', 'Yape, transferencia bancaria y pago en efectivo contra entrega.', false, 4);
--> statement-breakpoint
INSERT INTO "site_banners" ("id", "name", "location", "image", "sort_order", "active") VALUES
	('b1', 'Hero principal', 'Inicio', '/images/auth-hero.jpg', 1, true),
	('b2', 'Catálogo de productos', 'Catálogo', '/images/auth-hero.jpg', 2, true),
	('b3', 'Visita el fundo', 'Contacto', '/images/auth-hero.jpg', 3, false);
