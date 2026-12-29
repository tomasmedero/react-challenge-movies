import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { LoadingPage } from '../auth/pages/LoadingPage'
import { useCheckAuth } from '../hooks/useCheckAuth'
import { ChallengeRoutes } from './ChallengeRoutes'

const AuthRoutes = lazy(() => import('../auth/routes/AuthRoutes').then((module) => ({ default: module.AuthRoutes })))

export const AppRouter = () => {
  const status = useCheckAuth()

  return (
    <Suspense fallback={<LoadingPage />}>
      <Routes>
        <Route path='/auth/*' element={status === 'autenticado' ? <Navigate to='/' /> : <AuthRoutes />} />
        <Route path='/*' element={<ChallengeRoutes />} />
      </Routes>
    </Suspense>
  )
}
