import { useDispatch, useSelector } from 'react-redux'
import { RootState } from '../store/store'
import { useEffect } from 'react'
import { login, logout } from '../store/auth'

export const useCheckAuth = () => {
  const { status } = useSelector((state: RootState) => state.auth)

  const dispatch = useDispatch()

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | undefined
    Promise.all([import('firebase/auth'), import('../firebase/config')])
      .then(([{ onAuthStateChanged }, { FirebaseAuth }]) => {
        if (!active) return
        unsubscribe = onAuthStateChanged(FirebaseAuth, (user) => {
          if (!user) return dispatch(logout({}))
          const { uid, email, displayName, photoURL } = user
          dispatch(login({ uid, email, displayName, photoURL }))
        })
      })
      .catch(() => { if (active) dispatch(logout({})) })
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [dispatch])

  return status
}
