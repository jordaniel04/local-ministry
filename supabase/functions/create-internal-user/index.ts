import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const allowedRoles = new Set(['operator', 'viewer'])
const allowedModules = new Set(['attendance', 'formation', 'people', 'ministries', 'reports'])

function response(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return response({ error: 'Método no permitido' }, 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEY')
  if (!supabaseUrl || !serviceKey) return response({ error: 'La función no está configurada' }, 500)

  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) return response({ error: 'Sesión requerida' }, 401)

  const adminClient = createClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } })
  const token = authHeader.slice('Bearer '.length)
  const { data: caller, error: callerError } = await adminClient.auth.getUser(token)
  if (callerError || !caller.user) return response({ error: 'Sesión inválida' }, 401)

  const { data: callerProfile } = await adminClient.from('profiles').select('role').eq('id', caller.user.id).maybeSingle()
  if (callerProfile?.role !== 'admin') return response({ error: 'Solo un administrador puede crear usuarios' }, 403)

  let payload: { email?: string; password?: string; fullName?: string; role?: string; writableModules?: string[] }
  try { payload = await request.json() } catch { return response({ error: 'JSON inválido' }, 400) }

  const email = payload.email?.trim().toLowerCase()
  const password = payload.password
  const fullName = payload.fullName?.trim()
  const role = payload.role ?? 'viewer'
  const writableModules = payload.writableModules ?? []
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) return response({ error: 'Correo inválido' }, 400)
  if (!password || password.length < 8) return response({ error: 'La contraseña debe tener al menos 8 caracteres' }, 400)
  if (!fullName) return response({ error: 'El nombre es obligatorio' }, 400)
  if (!allowedRoles.has(role)) return response({ error: 'Rol inválido' }, 400)
  if (role === 'viewer' && writableModules.length) return response({ error: 'Consulta no puede tener permisos de escritura' }, 400)
  if (writableModules.some((module) => !allowedModules.has(module))) return response({ error: 'Módulo inválido' }, 400)

  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  })
  if (createError || !created.user) return response({ error: createError?.message ?? 'No se pudo crear la cuenta' }, 400)

  const userId = created.user.id
  const { error: profileError } = await adminClient.from('profiles').upsert({ id: userId, full_name: fullName, role }, { onConflict: 'id' })
  if (profileError) {
    await adminClient.auth.admin.deleteUser(userId)
    return response({ error: 'No se pudo guardar el perfil' }, 500)
  }

  if (writableModules.length) {
    const { error: permissionsError } = await adminClient.from('profile_module_permissions').upsert(
      writableModules.map((module_key) => ({ profile_id: userId, module_key, can_write: true })),
      { onConflict: 'profile_id,module_key' },
    )
    if (permissionsError) {
      await adminClient.auth.admin.deleteUser(userId)
      return response({ error: 'No se pudieron guardar los permisos' }, 500)
    }
  }

  return response({ id: userId, email, role, fullName })
})
