import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, jsonHeaders } from '../_shared/cors.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!
const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY')!
const MODEL = 'claude-sonnet-4-6'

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

    const { data: callerProfile } = await callerClient.from('profiles').select('role, store_name').eq('id', user.id).single()

    const { employees, categories, openDays, availability, weekStart, storeName } = await req.json()

    const isAdmin = callerProfile?.role === 'admin'
    const isOwnBranchManager = callerProfile?.role === 'manager' && callerProfile.store_name === storeName
    if (!isAdmin && !isOwnBranchManager) {
      return new Response(JSON.stringify({ error: 'forbidden' }), { status: 403, headers: jsonHeaders })
    }

    const categoryIds = new Set((categories ?? []).map((c: { id: string }) => c.id))
    const employeeIds = new Set((employees ?? []).map((e: { id: string }) => e.id))
    const closedDays = new Set([0, 1, 2, 3, 4, 5, 6].filter((d) => !openDays?.[d]))

    const availabilityByEmployee: Record<string, Record<string, string>> = {}
    for (const sub of availability ?? []) {
      availabilityByEmployee[sub.employee_id] = sub.availability ?? {}
    }

    const prompt = `אתה עוזר לסידור משמרות לסניף גלידה. בהינתן רשימת עובדים, הזמינות שהגישו, הימים הפתוחים בסניף וקטגוריות המשמרות הקיימות, הצע שיבוץ לכל עובד בכל יום.

עובדים: ${JSON.stringify(employees)}
זמינות שהוגשה (employee_id -> {day: 'available'|'morning'|'evening'|'unavailable'}): ${JSON.stringify(availabilityByEmployee)}
ימים פתוחים (0=ראשון..6=שבת, true=פתוח): ${JSON.stringify(openDays)}
קטגוריות משמרת (id, label, start_time, end_time, applies_to_days): ${JSON.stringify(categories)}
שבוע: ${weekStart}, סניף: ${storeName}

חוקים:
- אל תשבץ עובד ביום שסומן 'unavailable'.
- אל תשבץ אף עובד בימים סגורים.
- עובד שסימן 'morning' משובץ רק לקטגוריה שמתחילה לפני 14:00; עובד שסימן 'evening' משובץ רק לקטגוריה שמתחילה בשעה 14:00 או אחריה.
- כל שיבוץ חייב להשתמש ב-category_id שקיים ברשימת הקטגוריות לעיל.
- נסה לפזר משמרות באופן הוגן בין העובדים.

החזר אך ורק JSON תקני, בלי הסברים ובלי טקסט נוסף, בפורמט הבא:
{"assignments": [{"employee_id": "...", "day": 0, "category_id": "..."}]}`

    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 2000,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    const data = await anthropicRes.json()
    const text = data?.content?.[0]?.text ?? ''
    const jsonMatch = text.match(/\{[\s\S]*\}/)

    let assignments: Array<{ employee_id: string; day: number; category_id: string }> = []
    try {
      const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : text)
      assignments = Array.isArray(parsed.assignments) ? parsed.assignments : []
    } catch {
      assignments = []
    }

    // Never trust the model's output blindly — drop anything that violates a hard constraint.
    const validated = assignments.filter((a) => {
      if (!employeeIds.has(a.employee_id)) return false
      if (typeof a.day !== 'number' || a.day < 0 || a.day > 6) return false
      if (closedDays.has(a.day)) return false
      if (a.category_id !== 'off' && !categoryIds.has(a.category_id)) return false
      const avail = availabilityByEmployee[a.employee_id]?.[a.day]
      if (avail === 'unavailable') return false
      return true
    })

    return new Response(JSON.stringify({ assignments: validated }), { headers: jsonHeaders })
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'unknown error' }), { status: 500, headers: jsonHeaders })
  }
})
