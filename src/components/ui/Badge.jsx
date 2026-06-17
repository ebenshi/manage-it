const roleColors = {
  admin: 'bg-purple-100 text-purple-800',
  manager: 'bg-blue-100 text-blue-800',
  employee: 'bg-green-100 text-green-800',
}

const roleLabels = {
  admin: 'מנהל ראשי',
  manager: 'מנהל סניף',
  employee: 'עובד',
}

export function RoleBadge({ role }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${roleColors[role] || 'bg-gray-100 text-gray-600'}`}>
      {roleLabels[role] || role}
    </span>
  )
}

export function StatusBadge({ status }) {
  const map = {
    pending: 'bg-yellow-100 text-yellow-800',
    in_progress: 'bg-blue-100 text-blue-800',
    resolved: 'bg-green-100 text-green-800',
    draft: 'bg-gray-100 text-gray-600',
    scheduled: 'bg-blue-100 text-blue-800',
    sent: 'bg-green-100 text-green-800',
    printed: 'bg-green-100 text-green-800',
    needs_printing: 'bg-orange-100 text-orange-800',
  }
  const labels = {
    pending: 'ממתין',
    in_progress: 'בטיפול',
    resolved: 'טופלה',
    draft: 'טיוטה',
    scheduled: 'מתוזמן',
    sent: 'נשלח',
    printed: 'הודפס',
    needs_printing: 'צריך הדפסה',
  }
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${map[status] || 'bg-gray-100 text-gray-600'}`}>
      {labels[status] || status}
    </span>
  )
}
