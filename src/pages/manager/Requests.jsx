import AdminRequests from '../admin/Requests'
import { useAuth } from '../../context/AuthContext'

const DEFAULT_BRANCH = 'פלדמן גני תקווה'

export default function ManagerRequests() {
  const { profile } = useAuth()
  return <AdminRequests storeName={profile?.store_name || DEFAULT_BRANCH} />
}
