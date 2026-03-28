import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import DashboardPage from './pages/DashboardPage'
import ExceptionDetailPage from './pages/ExceptionDetailPage'
import ShipmentTrackerPage from './pages/ShipmentTrackerPage'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/shipments" element={<ShipmentTrackerPage />} />
        <Route path="/exception/:exceptionId" element={<ExceptionDetailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

export default App
