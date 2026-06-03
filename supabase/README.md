# Guía para la Gestión Manual de la Base de Datos Supabase

Este documento explica el propósito de los archivos en este directorio y cómo puedes limpiar y recrear tu base de datos manualmente usando el editor de SQL de Supabase.

## ¿Qué es la carpeta `migrations`?

La carpeta `supabase/migrations` es donde tu proyecto guarda los cambios a la estructura de tu base de datos a lo largo del tiempo. Cada archivo `.sql` representa un cambio específico (crear una tabla, añadir una columna, crear una función, etc.). Esto funciona como un sistema de control de versiones para tu base de datos, permitiéndote aplicar los cambios de forma ordenada.

### Archivos de Migración Actuales:

-   `20250816100000_setup_billing_v3.sql`: Establece las tablas y funciones principales para el sistema de facturación (planes, suscripciones, créditos de usuario, etc.).
-   `20250816110000_create_handle_payment_rpc.sql`: Crea la función `handle_successful_payment`, que centraliza la lógica para cuando un pago es exitoso.
-   `20250816120000_seed_products.sql`: Inserta los datos iniciales de los productos (los diferentes planes de suscripción) en la tabla `plans`.
-   `20250817120000_create_admin_functions.sql`: Añade funciones que el panel de administración puede usar, como `admin_adjust_credits`.
-   `deduct_credits.sql` y `refund_credits.sql`: Contienen funciones para restar y devolver créditos a los usuarios. Parecen ser parte del mismo sistema de facturación.

---

## Cómo Limpiar y Recrear tu Base de Datos

He creado dos scripts para facilitar este proceso sin necesidad de usar el CLI de Supabase. Debes ejecutarlos en el orden correcto.

### Paso 1: Limpiar la Base de Datos

Este paso borrará **TODO** el contenido de tu base de datos.

1.  Abre el archivo `00_CLEAN_DATABASE.sql`.
2.  Copia todo su contenido.
3.  Ve a tu proyecto en [Supabase](https://app.supabase.io).
4.  En el menú de la izquierda, selecciona el **SQL Editor**.
5.  Pega el código en el editor y haz clic en **"RUN"**.

Después de unos segundos, tu base de datos estará completamente vacía.

### Paso 2: Recrear el Esquema y los Datos Iniciales

Este paso ejecutará todas las migraciones consolidadas para reconstruir la estructura de tablas, funciones y datos iniciales.

1.  Abre el archivo `01_CREATE_SCHEMA.sql`.
2.  Copia todo su contenido.
3.  Vuelve al **SQL Editor** de Supabase.
4.  Pega el código en el editor y haz clic en **"RUN"**.

¡Listo! Con esto, tu base de datos estará limpia y recreada con la última versión de tu esquema.
