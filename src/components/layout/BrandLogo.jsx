// Swap LOGO_SRC to a real asset path (e.g. '/src/assets/logo.svg') once the Feldman logo file is provided.
const LOGO_SRC = null

const SIZES = {
  sm: { badge: 'w-10 h-10 rounded-lg text-lg', name: 'text-sm', sub: 'text-xs' },
  md: { badge: 'w-12 h-12 rounded-xl text-xl', name: 'text-lg', sub: 'text-sm' },
  lg: { badge: 'w-16 h-16 rounded-2xl text-2xl', name: 'text-xl', sub: 'text-sm' },
}

export default function BrandLogo({ size = 'sm', withText = true, theme = 'dark' }) {
  const s = SIZES[size]
  const nameColor = theme === 'dark' ? 'text-white' : 'text-[#1A3A8F]'
  const subColor = theme === 'dark' ? 'text-gray-400' : 'text-gray-500'

  return (
    <div className="flex items-center gap-3">
      {LOGO_SRC ? (
        <img src={LOGO_SRC} alt="פלדמן" className={`${s.badge} object-contain flex-shrink-0`} />
      ) : (
        <div className={`${s.badge} bg-[#1A3A8F] flex items-center justify-center text-white font-bold flex-shrink-0`}>
          פ
        </div>
      )}
      {withText && (
        <div className="text-right">
          <div className={`font-bold leading-tight ${s.name} ${nameColor}`}>הגלידות של פלדמן</div>
          <div className={`${s.sub} ${subColor}`}>מערכת ניהול</div>
        </div>
      )}
    </div>
  )
}
