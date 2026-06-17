import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function Login() {
  const { signIn, resetPassword } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login') // 'login' | 'forgot'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await signIn(email, password)
    setLoading(false)
    if (error) {
      setError('אימייל או סיסמה שגויים. נסה שנית.')
    } else {
      navigate('/')
    }
  }

  async function handleForgot(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await resetPassword(email)
    setLoading(false)
    if (error) {
      setError('שגיאה בשליחת האימייל. בדוק את הכתובת ונסה שנית.')
    } else {
      setSuccess('קישור לאיפוס סיסמה נשלח לאימייל שלך.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FFF8F0]">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#1A3A8F] rounded-xl flex items-center justify-center text-white font-bold text-xl">
              פ
            </div>
            <div className="text-right">
              <div className="font-bold text-[#1A3A8F] text-lg leading-tight">הגלידות של פלדמן</div>
              <div className="text-sm text-gray-500">מערכת ניהול</div>
            </div>
          </div>
        </div>

        <h1 className="text-xl font-bold text-center text-gray-800 mb-6">
          {mode === 'login' ? 'כניסה למערכת' : 'איפוס סיסמה'}
        </h1>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4 text-sm">
            {success}
          </div>
        )}

        <form onSubmit={mode === 'login' ? handleLogin : handleForgot} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">אימייל</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#1A3A8F] focus:ring-1 focus:ring-[#1A3A8F]"
              placeholder="your@email.com"
              dir="ltr"
            />
          </div>

          {mode === 'login' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">סיסמה</label>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[#1A3A8F] focus:ring-1 focus:ring-[#1A3A8F]"
                placeholder="••••••••"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1A3A8F] text-white rounded-lg py-2.5 font-medium text-sm hover:bg-[#162f73] transition-colors disabled:opacity-50"
          >
            {loading ? 'טוען...' : mode === 'login' ? 'כניסה' : 'שלח קישור לאיפוס'}
          </button>
        </form>

        <div className="mt-4 text-center">
          {mode === 'login' ? (
            <button
              onClick={() => { setMode('forgot'); setError(''); setSuccess('') }}
              className="text-sm text-[#1A3A8F] hover:underline"
            >
              שכחתי סיסמה
            </button>
          ) : (
            <button
              onClick={() => { setMode('login'); setError(''); setSuccess('') }}
              className="text-sm text-[#1A3A8F] hover:underline"
            >
              חזרה לכניסה
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
