# Análisis de Base de Datos - Oceanic Lab

## Estado Actual de las Migraciones

### Migraciones Existentes:
1. **00_initial_schema.sql** - Schema inicial sin dependencias de auth
2. **01_auth_dependencies.sql** - Tablas y funciones que dependen de auth.users
3. **02_job_cron.sql** - Configuración de trabajos cron
4. **03_add_veo_3_1_models.sql** - Modelos Veo 3.1
5. **04_simplify_library.sql** - Simplificación de librería
6. **05_update_cron_job.sql** - Actualización de trabajos cron
7. **06_storage_and_expiration_logic.sql** - Lógica de almacenamiento y expiración
8. **modes.sql** - (archivo suelto, no numerado)

### Nueva Migración:
- **07_new_front_schema.sql** - Función `get_my_profile()` para newFront

---

## Análisis del newFront

### Arquitectura del newFront:
- **Autenticación**: Directa con Supabase Auth (sin API backend)
- **Operaciones**: A través de API Backend (api-service)
- **Caché Local**: IndexedDB con Dexie.js
- **Realtime**: Supabase Realtime para actualizaciones de tareas

### Interacciones Directas con Supabase:

#### 1. **Autenticación** (`useSupabaseAuthListener.js`)
```javascript
// Llama a: supabase.rpc('get_my_profile')
// Espera: Objeto con estructura de User
```

#### 2. **Modelos de IA** (`useModelsStore.js`)
```javascript
// Llama a: supabase.from('ai_models').select('*').eq('is_active', true)
// Estado: ✅ FUNCIONA - Tabla existe con RLS
```

#### 3. **Planes** (`usePlansStore.js`)
```javascript
// Llama a: supabase.from('plans').select('*')
// Estado: ✅ FUNCIONA - Tabla existe con RLS
```

#### 4. **Storage** (`storage.js`)
```javascript
// Llama a: supabase.rpc('get_user_storage_usage')
// Estado: ✅ FUNCIONA - Función existe en 06_storage_and_expiration_logic.sql
```

#### 5. **Realtime** (`useRealtimeTaskUpdater.js`)
```javascript
// Usa: supabase.channel(`realtime-user-${user.id}`)
// Escucha: broadcast events 'task-update'
// Estado: ⚠️ REQUIERE CONFIGURACIÓN EN BACKEND
```

---

## Estructura de Datos Esperada por newFront

### Objeto `User` (según DESIGN_GUIDE.md):
```javascript
{
  id: "user-uuid-from-supabase",
  email: "usuario@email.com",
  credits: 500,                    // Total de créditos disponibles
  plan_type: "free",               // "free", "monthly", "annual"
  has_paid_storage: false          // boolean
}
```

### Objeto `User` Extendido (según código real):
```javascript
{
  id: UUID,
  email: string,
  credits: number,                 // purchased_credits + subscription_credits
  purchased_credits: number,       // Créditos comprados
  subscription_credits: number,    // Créditos de suscripción
  subscription_credits_expires_at: timestamp,
  storage_limit_gb: number,
  storage_used_bytes: number,
  plan_type: string,              // plan_id o 'free'
  has_paid_storage: boolean,      // storage_limit_gb > 0
  subscription: {                 // null si no tiene suscripción activa
    plan_id: string,
    plan_name: string,
    status: string,
    billing_interval: string,
    current_period_end: timestamp
  }
}
```

---

## Schema Actual de la Base de Datos

### Tabla `profiles`:
```sql
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    purchased_credits INTEGER NOT NULL DEFAULT 0,
    subscription_credits INTEGER NOT NULL DEFAULT 0,
    subscription_credits_expires_at TIMESTAMPTZ,
    storage_limit_gb NUMERIC(10, 2) NOT NULL DEFAULT 0,
    storage_used_bytes BIGINT NOT NULL DEFAULT 0,
    paddle_customer_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Tabla `subscriptions`:
```sql
CREATE TABLE public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    plan_id TEXT NOT NULL REFERENCES public.plans(id),
    status public.subscription_status NOT NULL,
    billing_interval TEXT NOT NULL,
    current_period_end TIMESTAMPTZ NOT NULL,
    provider TEXT,
    provider_subscription_id TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);
```

---

## Problemas Identificados y Soluciones

### ❌ Problema 1: Función `get_my_profile()` no existe
**Error**: `POST https://aksafzgylkllcjvxxkre.supabase.co/rest/v1/rpc/get_my_profile 404 (Not Found)`

**Causa**: La función no estaba definida en las migraciones anteriores.

**Solución**: ✅ Creada en `07_new_front_schema.sql`

### ⚠️ Problema 2: RLS en tabla `profiles`
**Estado**: Existe política de SELECT para usuarios autenticados
```sql
CREATE POLICY "Users can view their own profile" 
ON public.profiles FOR SELECT TO authenticated 
USING (auth.uid() = id);
```

**Acción**: ✅ No requiere cambios

### ⚠️ Problema 3: Permisos de GRANT
**Estado**: Existe GRANT SELECT en profiles
```sql
GRANT SELECT ON public.profiles TO authenticated;
```

**Acción**: ✅ No requiere cambios

---

## Recomendaciones

### 1. **NO recrear la base de datos desde cero**
**Razón**: 
- Las migraciones actuales están bien estructuradas
- Están numeradas secuencialmente
- Separan correctamente las dependencias de auth
- Ya tienen datos de seed (planes, modelos)

**Acción**: Continuar con migraciones incrementales

### 2. **Aplicar la migración 07**
```bash
# En Supabase Dashboard > SQL Editor
# Ejecutar el contenido de: 07_new_front_schema.sql
```

### 3. **Verificar el trigger `handle_new_user`**
Asegurarse de que crea el perfil automáticamente al registrarse:
```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  INSERT INTO public.free_generations (user_id, generation_count)
  VALUES (new.id, 0);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**Estado**: ✅ Existe en `01_auth_dependencies.sql`

### 4. **Archivo `modes.sql`**
Este archivo no está numerado y puede causar confusión.

**Acción Recomendada**: 
- Renombrar a `08_modes.sql` si es necesario
- O eliminar si ya está incluido en otras migraciones

---

## Próximos Pasos

1. ✅ Ejecutar `07_new_front_schema.sql` en Supabase
2. 🔄 Probar el login en newFront
3. 🔄 Verificar que `get_my_profile()` devuelve los datos correctos
4. 🔄 Revisar que los créditos se muestran correctamente
5. 🔄 Validar que el realtime funciona (requiere configuración en backend)

---

## Comandos para Aplicar la Migración

### Opción 1: Supabase Dashboard
1. Ir a: https://supabase.com/dashboard/project/[PROJECT_ID]/sql
2. Copiar el contenido de `07_new_front_schema.sql`
3. Ejecutar

### Opción 2: Supabase CLI (si está configurado)
```bash
supabase db push
```

### Opción 3: SQL directo
```bash
psql -h [HOST] -U postgres -d postgres -f supabase/migrations/07_new_front_schema.sql
```
