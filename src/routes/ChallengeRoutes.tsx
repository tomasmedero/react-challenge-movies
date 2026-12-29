import { Navigate, Route, Routes } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import { Navbar } from '../components/NavBar'
import { LoadingPage } from '../auth/pages/LoadingPage'
import { ScrollRestoration } from './ScrollRestoration'

const SearchPage = lazy(() => import('../pages/SearchPage').then((module) => ({ default: module.SearchPage })))
const FavoritesPage = lazy(() => import('../pages/FavoritesPage').then((module) => ({ default: module.FavoritesPage })))
const TitleIdPage = lazy(() => import('../pages/TitleIdPage').then((module) => ({ default: module.TitleIdPage })))
const TitleTypePage = lazy(() => import('../pages/TitleTypePage').then((module) => ({ default: module.TitleTypePage })))
const TopTitlePage = lazy(() => import('../pages/TopTitlePage').then((module) => ({ default: module.TopTitlePage })))
const TypeMediaPage = lazy(() => import('../pages/TypeMediaPage').then((module) => ({ default: module.TypeMediaPage })))

export const ChallengeRoutes = () => {
  return (
    <>
      <div>
        <Navbar />
        <ScrollRestoration />
        <Suspense fallback={<LoadingPage />}>
        <Routes>
          <Route path='search/:searchQuery' element={<SearchPage />} />
          <Route path='tendency/:typeMedia' element={<TopTitlePage />} />
          <Route path='tendency' element={<TopTitlePage />} />
          <Route path=':typeMedia' element={<TitleTypePage />} />
          <Route path='favorites' element={<FavoritesPage />} />
          <Route path=':typeMedia/:typeSearch' element={<TypeMediaPage />} />
          <Route path='/card/:typeMedia/:id' element={<TitleIdPage />} />
          <Route path='/' element={<SearchPage />} />
          <Route path='/*' element={<Navigate to='/' />} />
        </Routes>
        </Suspense>
      </div>
    </>
  )
}
