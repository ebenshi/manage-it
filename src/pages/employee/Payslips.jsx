import { FileText } from 'lucide-react'

export default function Payslips() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <FileText size={40} className="text-gray-300 mb-4" />
      <h1 className="text-xl font-bold text-gray-700 mb-1">תלושי שכר</h1>
      <p className="text-gray-400 text-sm">בקרוב</p>
    </div>
  )
}
