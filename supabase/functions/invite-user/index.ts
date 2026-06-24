import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, jsonHeaders } from '../_shared/cors.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const SITE_URL = Deno.env.get('SITE_URL') ?? ''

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

    const { email, full_name, phone, address, role, store_name } = await req.json()
    if (!email || !full_name || !role) {
      return new Response(JSON.stringify({ error: 'missing required fields' }), { status: 400, headers: jsonHeaders })
    }

    const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

    const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${SITE_URL}/reset-password`,
      data: { full_name },
    })
    if (inviteError) {
      return new Response(JSON.stringify({ error: inviteError.message }), { status: 400, headers: jsonHeaders })
    }

    const { error: profileError } = await adminClient.from('profiles').upsert({
      id: invited.user.id,
      email,
      full_name,
      phone: phone ?? null,
      address: address ?? null,
      role,
      store_name: store_name ?? null,
    })
    if (profileError) {
      return new Response(JSON.stringify({ error: profileError.message }), { status: 400, headers: jsonHeaders })
    }

    return new Response(JSON.stringify({ ok: true }), { headers: jsonHeaders })
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'unknown error' }), { status: 500, headers: jsonHeaders })
  }
})
