import AdminPriceLists from '../admin/PriceLists'
import { useAuth } from '../../context/AuthContext'

const DEFAULT_BRANCH = 'פלדמן גני תקווה'

export default function ManagerPriceLists() {
  const { profile } = useAuth()
  return <AdminPriceLists storeName={profile?.store_name || DEFAULT_BRANCH} />
}
