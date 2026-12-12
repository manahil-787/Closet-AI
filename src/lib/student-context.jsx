import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, getOwnerKey } from './supabase'
import { CAMPUSES } from './campuses'

const STUDENT_KEY = 'closetai:student-id'

const StudentContext = createContext(null)

export function StudentProvider({ children }) {
  const [student, setStudent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setAuthError(null)
    try {
      const ownerKey = getOwnerKey()
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('owner_key', ownerKey)
        .maybeSingle()
      if (error) throw error
      setStudent(data)
    } catch (err) {
      console.error(err)
      setAuthError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const signUp = useCallback(async ({ fullName, email, campusId, regNumber, idCardPath }) => {
    const campus = CAMPUSES.find((c) => c.id === campusId)
    if (!campus) throw new Error('Please pick a university from the list.')
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Please enter a valid email address.')
    if (!regNumber?.trim()) throw new Error('Please enter your registration / roll number.')
    if (!idCardPath) throw new Error('Please upload your Student ID card photo.')

    const ownerKey = getOwnerKey()
    const { data: existing } = await supabase
      .from('students')
      .select('id, email')
      .eq('email', email.trim().toLowerCase())
      .neq('owner_key', ownerKey)
      .maybeSingle()
    if (existing) throw new Error('This email is already registered on ClosetAI. Try signing in with it on this device, or use another email.')

    const payload = {
      owner_key: ownerKey,
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      campus_id: campus.id,
      campus_name: campus.fullName,
      lat: campus.lat,
      lng: campus.lng,
      reg_number: regNumber.trim(),
      id_card_url: idCardPath,
    }
    const { data, error } = await supabase
      .from('students')
      .upsert(payload, { onConflict: 'owner_key' })
      .select()
      .single()
    if (error) throw error
    setStudent(data)
    return data
  }, [])

  const signOut = useCallback(() => {
    localStorage.removeItem(STUDENT_KEY)
    setStudent(null)
  }, [])

  const value = useMemo(
    () => ({ student, loading, authError, signUp, signOut, refresh: load }),
    [student, loading, authError, signUp, signOut, load]
  )

  return <StudentContext.Provider value={value}>{children}</StudentContext.Provider>
}

export function useStudent() {
  const ctx = useContext(StudentContext)
  if (!ctx) throw new Error('useStudent must be used within StudentProvider')
  return ctx
}
