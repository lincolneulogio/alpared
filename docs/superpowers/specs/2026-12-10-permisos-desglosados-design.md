# Permisos desglosados — Diseño

## Intención

Dar al SUPERADMIN control efectivo sobre qué áreas operativas puede consultar o modificar cada ADMIN. Hoy la configuración es un booleano por módulo y junta pedidos, pagos, envíos, estadísticas, contenido, banners, FAQ y valoraciones.

## Objetivos y límites

- Mantener los roles fijos CUSTOMER, ADMIN y SUPERADMIN.
- Mantener SUPERADMIN con control total y las tareas de personal, configuración general, roles y auditoría reservadas a SUPERADMIN.
- Configurar ADMIN por área y acción, y validar los permisos en el servidor en páginas, APIs y subidas de archivos.
- Desglosar Catálogo, Categorías, Pedidos, Pagos, Envíos, Estadísticas, Clientes, Proveedores, Consultas, Campañas, Newsletter, Contenido, Banners, FAQ, Valoraciones, Finanzas y Notificaciones.
- Migrar la configuración persistida actual conservando para cada función el permiso antiguo que la cubría.
- CUSTOMER no recibe permisos del panel.

## Enfoque

1. Extender los booleanos actuales con capacidades explícitas de lectura y acciones operativas. Conserva una matriz pequeña, pero deja pagos, envíos y CMS atados a grupos amplios.
2. Reemplazar módulos por capacidades específicas, separar permisos de lectura y escritura y mapear cada acción sensible a una capacidad de servidor. Este es el enfoque elegido para permitir controlar vistas y mutaciones de forma independiente.
3. Crear roles personalizados por persona. Se descarta porque cambia la asignación de roles y el modelo de administración, fuera de la necesidad de configurar el rol ADMIN.

## Restricciones y decisiones

- La lista de capacidades será un registro tipado único, con grupo, etiqueta, descripción y valor inicial, reutilizado por la interfaz, navegación y servidor.
- La tabla existente `admin_module_permissions` se reutilizará como almacenamiento clave/booleano para evitar reconstruir datos; una migración traducirá todas las claves antiguas antes de eliminar las filas anteriores.
- Acceso a páginas y endpoints se comprueba con permiso o SUPERADMIN. Los permisos múltiples requeridos para una lectura compartida se expresan explícitamente como OR.
- Las acciones de conciliación de tarjeta, acceso a personal, configuración general, roles y auditoría continúan reservadas a SUPERADMIN.
- `Mi perfil` será accesible a cualquier ADMIN o SUPERADMIN activo, independientemente de sus permisos funcionales.
- La UI tendrá grupos operativos compactos, descripciones, controles por capacidad y estados fijos/solo lectura para CUSTOMER y SUPERADMIN. El guardado conservará la transacción y auditoría actuales.

## Pendiente para implementación

Inventariar cada endpoint, página y endpoint de UploadThing, asignar la capacidad mínima, migrar la configuración persistida, reconstruir la matriz y comprobar tipos y formato.
