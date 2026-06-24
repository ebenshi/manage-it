import AdminSchedule from '../admin/Schedule'
import { useAuth } from '../../context/AuthContext'

const DEFAULT_BRANCH = 'פלדמן גני תקווה'

export default function ManagerSchedule() {
  const { profile, viewAs } = useAuth()
  const readOnly = profile?.role === 'admin' && viewAs === 'manager'
  return <AdminSchedule storeName={profile?.store_name || DEFAULT_BRANCH} readOnly={readOnly} />
}
