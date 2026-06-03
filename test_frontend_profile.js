/**
 * Script de Test del Frontend para verificar creación de perfiles
 * 
 * INSTRUCCIONES:
 * 1. Abre la consola del navegador (F12)
 * 2. Copia y pega este código
 * 3. Revisa los resultados
 */

// Importar supabase desde el código
const testUserProfile = async () => {
    try {
        console.log('🔍 Iniciando diagnóstico de creación de usuarios...\n');

        // Obtener el cliente de Supabase (asegúrate de que esté disponible)
        const { supabase } = await import('/src/lib/supabase.js');

        // 1. Verificar usuario actual
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError) {
            console.error('❌ Error al obtener usuario:', authError);
            return;
        }

        if (!user) {
            console.warn('⚠️ No hay usuario logueado');
            return;
        }

        console.log('✅ Usuario actual:', {
            id: user.id,
            email: user.email,
            created_at: user.created_at
        });

        // 2. Verificar si tiene perfil
        const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

        if (profileError) {
            console.error('❌ ERROR: El usuario NO tiene perfil en la tabla profiles');
            console.error('Detalles del error:', profileError);
            console.log('\n📋 PRÓXIMOS PASOS:');
            console.log('1. Ejecuta el script SQL de reparación en Supabase:');
            console.log('   /home/hugo/Escritorio/colo/oceanicLabBack/debug_user_creation.sql');
            console.log('2. O ejecuta manualmente:');
            console.log(`   INSERT INTO public.profiles (id, email) VALUES ('${user.id}', '${user.email}');`);
            return;
        }

        console.log('✅ Perfil encontrado:', profile);
        console.log('\n💰 Créditos:');
        console.log('   - Comprados:', profile.purchased_credits);
        console.log('   - Suscripción:', profile.subscription_credits);
        console.log('   - TOTAL:', profile.purchased_credits + profile.subscription_credits);

        // 3. Verificar free generations
        const { data: freeGens, error: freeError } = await supabase
            .from('free_generations')
            .select('*')
            .eq('user_id', user.id)
            .single();

        if (freeError) {
            console.warn('⚠️ No tiene registro en free_generations:', freeError);
        } else {
            console.log('✅ Free generations:', freeGens);
        }

        // 4. Verificar trigger (indirectamente probando crear usuario)
        console.log('\n🔍 Para verificar si el trigger funciona:');
        console.log('1. Crea un nuevo usuario de prueba desde el UI');
        console.log('2. Ejecuta de nuevo este script con el nuevo usuario logueado');

        // 5. Test de consulta RPC para verificar permisos
        try {
            const { data: credits, error: rpcError } = await supabase
                .rpc('get_my_free_generation_count');

            if (rpcError) {
                console.warn('⚠️ Error al llamar RPC get_my_free_generation_count:', rpcError);
            } else {
                console.log('✅ RPC funcional. Free generations count:', credits);
            }
        } catch (e) {
            console.warn('⚠️ RPC no disponible o error:', e.message);
        }

        console.log('\n✅ DIAGNÓSTICO COMPLETO');

    } catch (error) {
        console.error('❌ Error en el test:', error);
    }
};

// Ejecutar test
testUserProfile();
