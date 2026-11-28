import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AppProvider } from './contexts/AppContext'
import Layout from './components/layout/Layout'
import { Skeleton } from './components/ui/skeleton'

const LandingPage = lazy(() => import('./pages/LandingPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const AssistantPage = lazy(() => import('./pages/AssistantPage'))
const RoutinePlannerPage = lazy(() => import('./pages/RoutinePlannerPage'))
const IndoorAdvisorPage = lazy(() => import('./pages/IndoorAdvisorPage'))
const ImpactCalculatorPage = lazy(() => import('./pages/ImpactCalculatorPage'))
const MapPage = lazy(() => import('./pages/MapPage'))
const CommunityPage = lazy(() => import('./pages/CommunityPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))

function PageFallback() {
  return (
    <div className="max-w-5xl mx-auto p-6 space-y-4" aria-label="Loading page">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Layout>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/routine" element={<RoutinePlannerPage />} />
              <Route path="/indoor" element={<IndoorAdvisorPage />} />
              <Route path="/calculator" element={<ImpactCalculatorPage />} />
              <Route path="/map" element={<MapPage />} />
              <Route path="/community" element={<CommunityPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/about" element={<AboutPage />} />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  )
}
