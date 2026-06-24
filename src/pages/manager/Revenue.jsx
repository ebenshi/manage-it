import AdminRevenue from '../admin/Revenue'
import { useAuth } from '../../context/AuthContext'

const DEFAULT_BRANCH = 'פלדמן גני תקווה'

export default function ManagerRevenue() {
  const { profile } = useAuth()
  return <AdminRevenue storeName={profile?.store_name || DEFAULT_BRANCH} />
}
