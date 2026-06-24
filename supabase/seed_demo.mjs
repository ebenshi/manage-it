// Demo seed for local development.
// Creates login-able users (email + password) and sample data so every portal
// has something to show. Safe to re-run: it upserts and ignores "already exists".
//
//   node supabase/seed_demo.mjs
//
// Reads SUPABASE_URL + SERVICE_ROLE_KEY from the environment, falling back to the
// standard local `supabase start` defaults.
import { createClient } from '@supabase/supabase-js'

const URL = process.env.SUPABASE_URL || 'http://127.0.0.1:54321'
const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU'

const admin = createClient(URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const BRANCHES = [
  'פלדמן גני תקווה',
  'פלדמן גבעת שמואל',
  'פלדמן קרית אונו - שלמה המלך',
  'פלדמן קרית אונו - נעמי שמר',
]
const PASSWORD = 'password123'

const USERS = [
  { email: 'admin@feldman.local',   full_name: 'דנה מנהלת',   role: 'admin',    store_name: null },
  { email: 'manager@feldman.local', full_name: 'יוסי אחראי',  role: 'manager',  store_name: BRANCHES[0] },
  { email: 'emp1@feldman.local',    full_name: 'נועה כהן',    role: 'employee', store_name: BRANCHES[0] },
  { email: 'emp2@feldman.local',    full_name: 'איתי לוי',    role: 'employee', store_name: BRANCHES[0] },
]

async function upsertUser(u) {
  // Create the auth user (confirmed so they can sign in immediately).
  const { data, error } = await admin.auth.admin.createUser({
    email: u.email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: u.full_name },
  })
  let userId = data?.user?.id
  if (error) {
    if (!/already.+registered|already.+exists/i.test(error.message)) throw error
    // Already there — look up the id by listing users.
    const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 })
    userId = list.users.find((x) => x.email === u.email)?.id
  }
  // The on_auth_user_created trigger stubs a profile; overwrite it with real fields.
  const { error: pErr } = await admin.from('profiles').upsert({
    id: userId,
    email: u.email,
    full_name: u.full_name,
    role: u.role,
    store_name: u.store_name,
  })
  if (pErr) throw pErr
  console.log(`  ✓ ${u.email}  (${u.role})  -> ${userId}`)
  return userId
}

async function main() {
  console.log('Seeding users...')
  const ids = {}
  for (const u of USERS) ids[u.email] = await upsertUser(u)

  console.log('Seeding shift categories on all branches...')
  const categories = [
    { id: 'cat-morning', label: 'בוקר', start_time: '09:00', end_time: '15:00', applies_to_days: [0, 1, 2, 3, 4, 5] },
    { id: 'cat-evening', label: 'ערב',  start_time: '15:00', end_time: '22:00', applies_to_days: [0, 1, 2, 3, 4] },
  ]
  for (const b of BRANCHES) {
    await admin.from('store_settings').update({ shift_categories: categories }).eq('store_name', b)
  }

  console.log('Seeding revenue (last 14 days, all branches)...')
  const revRows = []
  for (let d = 0; d < 14; d++) {
    const date = new Date()
    date.setDate(date.getDate() - d)
    const iso = date.toISOString().slice(0, 10)
    BRANCHES.forEach((b, i) => {
      revRows.push({
        store_name: b,
        date: iso,
        granularity: 'day',
        amount: Math.round((3000 + Math.random() * 4000) * (1 + i * 0.1)),
      })
    })
  }
  await admin.from('revenue').insert(revRows)

  console.log('Seeding requests...')
  await admin.from('requests').insert([
    { subject: 'מקרר תקול', store_name: BRANCHES[0], type: 'תחזוקה', urgency: 'גבוהה',
      details: 'המקרר במחסן לא מקרר כראוי', status: 'pending', created_by: ids['emp1@feldman.local'] },
    { subject: 'הזמנת סוכריות', store_name: BRANCHES[0], type: 'מלאי', urgency: 'בינונית',
      details: 'נגמרו הסוכריות הצבעוניות', status: 'pending', created_by: ids['emp2@feldman.local'] },
  ])

  console.log('Seeding a price list...')
  const { data: pl } = await admin.from('price_lists')
    .insert({ internal_name: 'מחירון קיץ 2026', store_name: BRANCHES[0], status: 'needs_printing' })
    .select().single()
  if (pl) {
    await admin.from('price_list_items').insert([
      { price_list_id: pl.id, name: 'כדור גלידה',        price: 12, sort_order: 0 },
      { price_list_id: pl.id, name: 'שני כדורים',         price: 20, promo_qty: 2, promo_price: 18, sort_order: 1 },
      { price_list_id: pl.id, name: 'גביע ענק',          price: 32, sort_order: 2 },
      { price_list_id: pl.id, name: 'מילקשייק',           price: 28, sort_order: 3 },
    ])
  }

  console.log('Seeding a promotion...')
  await admin.from('promotions').insert({
    title: '1+1 על מילקשייק', description: 'בימי שלישי בלבד', store_name: BRANCHES[0],
    start_date: new Date().toISOString().slice(0, 10), is_active: true,
  })

  console.log('\nDone. Log in with any of:')
  USERS.forEach((u) => console.log(`  ${u.email}  /  ${PASSWORD}   (${u.role})`))
}

main().catch((e) => { console.error(e); process.exit(1) })
