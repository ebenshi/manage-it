import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, jsonHeaders } from '../_shared/cors.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const callerClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    })

    const { data: { user } } = await callerClient.auth.getUser()
    if (!user) {
      return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: jsonHeaders })
    }

    const { data: callerProfile } = await callerClient.from('profiles').select('role').eq('id', user.id).single()
    if (callerProfile?.role !== 'admin') {
      return new Response(JSON.stringify({ error: 'forbidden' }), { status: 403, headers: jsonHeaders })
    }

    const { id } = await req.json()
    if (!id) {
      return new Response(JSON.stringify({ error: 'missing id' }), { status: 400, headers: jsonHeaders })
    }
    if (id === user.id) {
      return new Response(JSON.stringify({ error: 'cannot delete your own account' }), { status: 400, headers: jsonHeaders })
    }

    const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)
    const { error: deleteAuthError } = await adminClient.auth.admin.deleteUser(id)
    if (deleteAuthError) {
      return new Response(JSON.stringify({ error: deleteAuthError.message }), { status: 400, headers: jsonHeaders })
    }
    // Redundant with the profiles.id -> auth.users(id) on delete cascade, kept for clarity/defensiveness.
    await adminClient.from('profiles').delete().eq('id', id)

    return new Response(JSON.stringify({ ok: true }), { headers: jsonHeaders })
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'unknown error' }), { status: 500, headers: jsonHeaders })
  }
})
