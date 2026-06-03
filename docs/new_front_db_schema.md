# Propuesta de Esquema de Base de Datos para `newFront`

Este documento detalla el esquema de base de datos propuesto para la aplicación `newFront`, basado en un análisis del código fuente y las migraciones existentes. El objetivo es crear una base de datos limpia, segura y optimizada.

## Resumen de Entidades

-   **`profiles`**: Almacena los datos de cada usuario, como sus créditos y cuota de almacenamiento.
-   **`subscriptions`**: Gestiona la relación entre usuarios y planes.
-   **`plans`**: Catálogo de los planes de suscripción disponibles.
-   **`tasks`**: Tabla central que registra todo el contenido generado por los usuarios (imágenes, videos, etc.). Actúa como el "historial" o "librería" del usuario.
-   **`ai_models`**: Catálogo de los modelos de IA que la aplicación puede utilizar.

---

## 1. Tabla `profiles`

Almacena datos de usuario que no pertenecen a la tabla `auth.users`.

### Esquema
```sql
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    purchased_credits INTEGER NOT NULL DEFAULT 0,
    subscription_credits INTEGER NOT NULL DEFAULT 0,
    subscription_credits_expires_at TIMESTAMPTZ,
    storage_limit_gb NUMERIC(10, 2) NOT NULL DEFAULT 5, -- Default de 5GB
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Políticas de Seguridad (RLS)
-   **Habilitar RLS:** `ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;`
-   **Política de Acceso:** Los usuarios solo pueden ver su propio perfil. El acceso de escritura se maneja a través de funciones `SECURITY DEFINER` para garantizar la integridad de los créditos y otros campos sensibles.
    ```sql
    CREATE POLICY "Users can view their own profile" 
    ON public.profiles FOR SELECT 
    TO authenticated USING (auth.uid() = id);
    ```

### Funciones Asociadas
-   **`handle_new_user()` (Trigger):** Se ejecuta cuando un nuevo usuario se registra en `auth.users` y crea su registro correspondiente en `profiles`.
    ```sql
    CREATE OR REPLACE FUNCTION public.handle_new_user()
    RETURNS TRIGGER AS $$
    BEGIN
      INSERT INTO public.profiles (id, email)
      VALUES (new.id, new.email);
      RETURN new;
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER;
    
    -- El trigger
    CREATE TRIGGER on_auth_user_created
      AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
    ```
-   **`get_my_profile()` (RPC):** Función segura para que el frontend obtenga los datos del perfil del usuario. **Esta función es crucial para evitar el problema de "cuelgue" de la consulta original.**
    ```sql
    CREATE OR REPLACE FUNCTION public.get_my_profile()
    RETURNS SETOF public.profiles AS $$
    BEGIN
      RETURN QUERY SELECT * FROM public.profiles WHERE id = auth.uid();
    END;
    $$ LANGUAGE plpgsql STABLE SECURITY DEFINER;
    ```

---

## 2. Tabla `tasks`

Actúa como el historial de generaciones del usuario y es la fuente de verdad para el cálculo de almacenamiento.

### Esquema
```sql
CREATE TYPE public.task_status AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');

CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    status public.task_status NOT NULL DEFAULT 'PENDING',
    task_type TEXT NOT NULL, -- ej: 'image_generation', 'video_generation'
    task_data JSONB,         -- prompt, modelo, parámetros, etc.
    results JSONB,           -- URLs de los resultados, metadata, etc.
    cost INTEGER NOT NULL DEFAULT 0,
    error_message TEXT,
    file_size_bytes BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Políticas de Seguridad (RLS)
-   **Habilitar RLS:** `ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;`
-   **Política de Acceso:** Los usuarios solo pueden ver, crear y modificar sus propias tareas.
    ```sql
    CREATE POLICY "Users can manage their own tasks" 
    ON public.tasks FOR ALL
    TO authenticated USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
    ```

### Funciones Asociadas
-   **`get_user_storage_usage()` (RPC):** Calcula el almacenamiento total usado por un usuario sumando el `file_size_bytes` de todas sus tareas.
    ```sql
    CREATE OR REPLACE FUNCTION public.get_user_storage_usage()
    RETURNS TABLE(used_bytes BIGINT, total_bytes BIGINT)
    LANGUAGE plpgsql STABLE SECURITY DEFINER AS $$
    BEGIN
        RETURN QUERY
        SELECT
            (SELECT COALESCE(SUM(t.file_size_bytes), 0) FROM public.tasks t WHERE t.user_id = auth.uid()) AS used_bytes,
            (p.storage_limit_gb * 1024 * 1024 * 1024)::BIGINT AS total_bytes
        FROM public.profiles p
        WHERE p.id = auth.uid();
    END;
    $$;
    ```

---

## 3. Tablas `plans` y `subscriptions`

Gestionan los planes de suscripción y qué usuario está suscrito a qué plan.

### Esquema `plans`
```sql
CREATE TABLE IF NOT EXISTS public.plans (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    price_monthly NUMERIC(10, 2) NOT NULL,
    credits_monthly INTEGER NOT NULL,
    storage_gb INTEGER NOT NULL,
    active BOOLEAN NOT NULL DEFAULT true
);
```

### Esquema `subscriptions`
```sql
CREATE TYPE public.subscription_status AS ENUM ('pending', 'active', 'cancelled', 'past_due');

CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plan_id TEXT NOT NULL REFERENCES public.plans(id),
    status public.subscription_status NOT NULL,
    current_period_end TIMESTAMPTZ NOT NULL,
    provider TEXT, -- ej: 'stripe', 'paddle'
    provider_subscription_id TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Políticas de Seguridad (RLS)
-   **`plans`:** Es una tabla pública, todos pueden leer los planes activos.
    ```sql
    ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Allow public read access to active plans" 
    ON public.plans FOR SELECT 
    TO authenticated, anon USING (active = true);
    ```
-   **`subscriptions`:** Los usuarios solo pueden ver sus propias suscripciones.
    ```sql
    ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Users can view their own subscriptions" 
    ON public.subscriptions FOR SELECT
    TO authenticated USING (auth.uid() = user_id);
    ```

---

## 4. Tabla `ai_models`

Catálogo de modelos de IA disponibles para usar en las tareas.

### Esquema
```sql
CREATE TABLE IF NOT EXISTS public.ai_models (
    id TEXT PRIMARY KEY,
    family TEXT NOT NULL,
    display_name TEXT NOT NULL,
    cost INTEGER NOT NULL DEFAULT 0,
    provider TEXT NOT NULL DEFAULT 'google',
    parameters JSONB,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Políticas de Seguridad (RLS)
-   Es una tabla pública, todos pueden leer los modelos activos.
    ```sql
    ALTER TABLE public.ai_models ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Allow public read access to active AI models" 
    ON public.ai_models FOR SELECT 
    TO authenticated, anon USING (is_active = true);
    ```

---

## Resumen de Permisos Finales

```sql
-- Dar permisos de LECTURA a usuarios autenticados y anónimos donde corresponda
GRANT SELECT ON public.plans TO authenticated, anon;
GRANT SELECT ON public.ai_models TO authenticated, anon;

-- Dar permisos de LECTURA a usuarios autenticados para sus propios datos
GRANT SELECT ON public.profiles TO authenticated;
GRANT SELECT ON public.tasks TO authenticated;
GRANT SELECT ON public.subscriptions TO authenticated;

-- Dar permisos de ESCRITURA a usuarios autenticados para las tablas que gestionan
GRANT INSERT, UPDATE, DELETE ON public.tasks TO authenticated;

-- Permisos para ejecutar las funciones RPC
GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_storage_usage() TO authenticated;
```
