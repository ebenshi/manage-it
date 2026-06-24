# הגלידות של פלדמן — מערכת ניהול

מערכת ניהול פנימית לרשת "הגלידות של פלדמן" (4 סניפים). כל סניף מנוהל ע"י מנהל סניף; מנהל ראשי (אדמין) רואה ומנהל את כל הסניפים, ועובדים מגישים זמינות ורואים את המשמרות שלהם.

תפקידים:
- **מנהל ראשי (admin)** — סקירה כללית, לוח שבועי לכל הסניפים, רווחים, בקשות, מחירונים, מועדון לקוחות, ניהול עובדים. יכול "לצפות כ-" מנהל סניף/עובד (מצב קריאה בלבד) לצורך בדיקה.
- **מנהל סניף (manager)** — אותם מסכים, מוגבל לסניף שלו בלבד.
- **עובד (employee)** — המשמרות שלו, הגשת זמינות לשבוע הבא, בקשות, תלושי שכר (בקרוב).

## טכנולוגיה

React 19 + Vite + Tailwind v4, עם Supabase (Postgres + Auth + Edge Functions) כצד שרת, ו-Claude (Anthropic) ליצירת תוכן ולסידור משמרות אוטומטי.

## הרצה מהירה (MVP מקומי)

הדרך המהירה ביותר לראות את כל המערכת עובדת מקצה לקצה, כולל התחברות ונתוני דוגמה. דורש **Docker Desktop** מותקן ופועל.

```bash
npm install
npx supabase start          # מקים Postgres + Auth + Edge Functions מקומית (Docker)
npm run seed                # יוצר משתמשי דמו (admin/manager/employee) + נתוני דוגמה
npm run dev                 # http://localhost:5173
```

קובץ `.env` שבריפו כבר מכוון ל-Supabase המקומי (מפתחות ברירת המחדל של `supabase start`). אם המפתחות אצלך שונים, הרץ `npx supabase status` והעתק את `API_URL` ו-`ANON_KEY` ל-`.env`.

### משתמשי דמו

| תפקיד | אימייל | סיסמה |
|-------|--------|-------|
| מנהל ראשי (admin) | `admin@feldman.local` | `password123` |
| מנהל סניף (manager) | `manager@feldman.local` | `password123` |
| עובד (employee) | `emp1@feldman.local` / `emp2@feldman.local` | `password123` |

- **Supabase Studio** (צפייה בנתונים): http://localhost:54323
- **Mailpit** (מיילים מקומיים — הזמנות/איפוס סיסמה): http://localhost:54324

> הערה: `npm run seed` בטוח להרצה חוזרת. לאיפוס מלא של ה-DB: `npx supabase db reset` ואז `npm run seed`.
>
> תכונות ה-AI (סידור משמרות אוטומטי, עוזר מועדון לקוחות) דורשות `ANTHROPIC_API_KEY` אמיתי ב-Edge Functions; שאר המערכת עובדת בלעדיו.

## הרצה מקומית (Supabase מרוחק)

אם כבר יש פרויקט Supabase מרוחק:

```bash
npm install
cp .env.example .env   # מלא VITE_SUPABASE_URL ו-VITE_SUPABASE_ANON_KEY
npm run dev
```

## הקמת Supabase

1. צור פרויקט ב-[supabase.com](https://supabase.com) או הרץ מקומית עם ה-CLI.
2. הרץ את המיגרציות:
   ```bash
   supabase link --project-ref <project-ref>
   supabase db push
   ```
   (קבצי המיגרציה ב-`supabase/migrations/` יוצרים את כל הטבלאות, ה-RLS וזריעת 4 הסניפים.)
3. פרוס את Edge Functions:
   ```bash
   supabase functions deploy invite-user
   supabase functions deploy claude-chat
   supabase functions deploy auto-schedule
   supabase functions deploy delete-user
   ```
4. הגדר secrets לפונקציות (**לא** כ-`VITE_` — אלו לא חושפים את עצמם לדפדפן):
   ```bash
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   supabase secrets set SITE_URL=https://your-app-domain.example
   ```
   `SUPABASE_SERVICE_ROLE_KEY` ו-`SUPABASE_URL` מוזרקים אוטומטית לפונקציות ע"י Supabase.
5. צור את האדמין הראשון: הירשם דרך Supabase Studio (Authentication → Add user), ואז עדכן את שדה `role` ל-`admin` בטבלת `profiles` עבורו ידנית. כל המשתמשים הבאים מוזמנים דרך מסך "ניהול עובדים" במערכת.

## משתני סביבה

ראו `.env.example`. `VITE_*` הם הערכים הציבוריים היחידים שמותר לחשוף לדפדפן — אף מפתח שירות (`SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`) לא אמור להיות שם.
