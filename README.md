# הגלידות של פלדמן — מערכת ניהול

מערכת ניהול פנימית לרשת "הגלידות של פלדמן" (4 סניפים). כל סניף מנוהל ע"י מנהל סניף; מנהל ראשי (אדמין) רואה ומנהל את כל הסניפים, ועובדים מגישים זמינות ורואים את המשמרות שלהם.

תפקידים:
- **מנהל ראשי (admin)** — סקירה כללית, לוח שבועי לכל הסניפים, רווחים, בקשות, מחירונים, מועדון לקוחות, ניהול עובדים. יכול "לצפות כ-" מנהל סניף/עובד (מצב קריאה בלבד) לצורך בדיקה.
- **מנהל סניף (manager)** — אותם מסכים, מוגבל לסניף שלו בלבד.
- **עובד (employee)** — המשמרות שלו, הגשת זמינות לשבוע הבא, בקשות, תלושי שכר (בקרוב).

## טכנולוגיה

React 19 + Vite + Tailwind v4, עם Supabase (Postgres + Auth + Edge Functions) כצד שרת, ו-Claude (Anthropic) ליצירת תוכן ולסידור משמרות אוטומטי.

## התחלה מהירה (לעמית בצוות) 🚀

אם זו הפעם הראשונה שלך בפרויקט — זה כל מה שצריך כדי לראות את המערכת רצה מקצה לקצה על המחשב שלך, כולל התחברות ונתוני דוגמה.

### דרישות מקדימות

התקן (פעם אחת) ודא ש-**Docker Desktop פועל** לפני שמתחילים:

- **Node.js 20+** — https://nodejs.org (כולל `npm` ו-`npx`)
- **Docker Desktop** — https://docs.docker.com/desktop (חייב להיות **פתוח ורץ**, לא רק מותקן)

### הרצה בפקודה אחת

```bash
git clone git@github.com:ebenshi/manage-it.git
cd manage-it
./scripts/setup.sh
```

הסקריפט עושה הכול בשבילך: בודק דרישות, מתקין תלויות, יוצר `.env` מקומי, מקים את Supabase (Postgres + Auth + Edge Functions ב-Docker), מריץ את המיגרציות, זורע משתמשי דמו ונתונים, ומפעיל את שרת הפיתוח. בסיום ייפתח השרת על **http://localhost:5173**.

> הסקריפט בטוח להרצה חוזרת — כל הרצה מאפסת את ה-DB למצב נקי וזרוע מחדש. ההרצה הראשונה לוקחת כמה דקות (הורדת קונטיינרים של Docker).

### משתמשי דמו (סיסמה לכולם: `password123`)

| תפקיד | אימייל | מה רואים |
|-------|--------|----------|
| מנהל ראשי (admin) | `admin@feldman.local` | כל 4 הסניפים |
| מנהל סניף (manager) | `manager@feldman.local` | סניף אחד בלבד |
| עובד (employee) | `emp1@feldman.local` / `emp2@feldman.local` | המסכים של העובד |

> **אין הרשמה עצמית** — נכנסים עם אחד מהמשתמשים שלמעלה. במערכת אמיתית האדמין הראשון נוצר ב-Studio וכל היתר מוזמנים ממסך "ניהול עובדים".

כתובות שימושיות בזמן פיתוח:
- **האפליקציה**: http://localhost:5173
- **Supabase Studio** (צפייה/עריכה של הנתונים): http://localhost:54323
- **Mailpit** (מיילים מקומיים — הזמנות/איפוס סיסמה): http://localhost:54324

### פעם הבאה / פקודות שימושיות

לאחר ההתקנה הראשונית, לא צריך את הסקריפט המלא בכל פעם:

```bash
npx supabase start   # מפעיל את ה-DB אם הוא כבוי (no-op אם כבר רץ)
npm run dev          # מפעיל את שרת הפיתוח
npm run seed         # זורע מחדש משתמשי דמו + נתונים (בטוח לחזרה)
npx supabase db reset # מאפס סכימה לגמרי — הרץ אחריו npm run seed
npx supabase stop    # מכבה את כל הקונטיינרים של Supabase
```

### פתרון תקלות

- **`Cannot connect to the Docker daemon`** — Docker Desktop לא פתוח. פתח אותו וחכה שהאייקון יציב, ואז הרץ שוב.
- **התחברות נכשלת / "Invalid login credentials"** — כנראה ה-DB כבוי או לא זרוע. הרץ `npx supabase start && npm run seed`.
- **פורט 5173 תפוס** — שרת dev אחר רץ. סגור אותו, או Vite יציע פורט חלופי.
- **המפתחות ב-`.env` לא תואמים** — הרץ `npx supabase status` והעתק את `API_URL` ל-`VITE_SUPABASE_URL` ואת `ANON_KEY` ל-`VITE_SUPABASE_ANON_KEY`.
- **תכונות ה-AI לא עובדות** — סידור משמרות אוטומטי ועוזר מועדון הלקוחות דורשים `ANTHROPIC_API_KEY` אמיתי ב-Edge Functions; שאר המערכת עובדת בלעדיו.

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
