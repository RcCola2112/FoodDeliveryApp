import React, { createContext, useState } from 'react'
import api from '@/services/api'

export const SignupContext = createContext<any>({})

export const SignupProvider = ({ children }: any) => {
  const [step, setStep] = useState<number>(1)
  const [account, setAccount] = useState({ ownerName: '', email: '', phone: '+63 | 9', password: '' })
  const [restaurant, setRestaurant] = useState({ name: '', cuisine: '', description: '', logo: null, cover: null })
  const [address, setAddress] = useState({ street: '', barangay: '', city: '', province: '', zip: '', lat: null, lng: null })
  const [hours, setHours] = useState({ opening: '', closing: '', days: [] as string[], breaks: [] as Array<{start?: string; end?: string}> })
  const [delivery, setDelivery] = useState({ delivery_mode: 'platform', preparation_time_minutes: null as number | null, delivery_fee_cents: null as number | null, minimum_order_cents: null as number | null })
  const [documents, setDocuments] = useState({ businessPermit: null as any, govId: null as any, sanitaryPermit: null as any })
  const [loading, setLoading] = useState(false)

  const reset = () => {
    setStep(1)
    setAccount({ ownerName: '', email: '', phone: '+63 | 9', password: '' })
    setRestaurant({ name: '', cuisine: '', description: '', logo: null, cover: null })
    setAddress({ street: '', barangay: '', city: '', province: '', zip: '', lat: null, lng: null })
    setHours({ opening: '', closing: '', days: [], breaks: [] })
    setDelivery({ delivery_mode: 'platform', preparation_time_minutes: null, delivery_fee_cents: null, minimum_order_cents: null })
    setDocuments({ businessPermit: null, govId: null, sanitaryPermit: null })
  }

  const updateStepData = (section: string, data: any) => {
    switch (section) {
      case 'account':
        setAccount((s) => ({ ...s, ...data }))
        break
      case 'restaurant':
        setRestaurant((s) => ({ ...s, ...data }))
        break
      case 'address':
        setAddress((s) => ({ ...s, ...data }))
        break
      case 'hours':
        setHours((s) => ({ ...s, ...data }))
        break
      case 'delivery':
        setDelivery((s) => ({ ...s, ...data }))
        break
      case 'documents':
        setDocuments((s) => ({ ...s, ...data }))
        break
      default:
        break
    }
  }

  const nextStep = () => setStep((s) => Math.min(8, s + 1))
  const prevStep = () => setStep((s) => Math.max(1, s - 1))

  const buildPayloadObject = () => ({
    account: { name: account.ownerName, email: account.email, phone: account.phone, password: account.password },
    restaurant: { name: restaurant.name, cuisine: restaurant.cuisine, description: restaurant.description },
    address,
    hours,
    delivery,
  })

  const hasUploadFiles = () => !!(restaurant.logo || restaurant.cover || documents.businessPermit || documents.govId || documents.sanitaryPermit)

  const buildFormData = () => {
    const fd = new FormData()

    // Keep a full payload for backward compatibility
    const payload = buildPayloadObject()
    fd.append('payload', JSON.stringify(payload))
    // debug: keep a stringified payload available in RN logs
    try {
      // @ts-ignore
      fd.append('_payload_debug', JSON.stringify(payload))
    } catch (e) {
      // ignore
    }

    // Also provide flat fields expected by current PHP endpoint
    fd.append('owner_name', account.ownerName || '')
    fd.append('email', account.email || '')
    fd.append('phone', account.phone || '')
    fd.append('password', account.password || '')
    fd.append('name', restaurant.name || '')
    fd.append('cuisine', restaurant.cuisine || '')
    fd.append('description', restaurant.description || '')
    fd.append('street', address.street || '')
    fd.append('barangay', address.barangay || '')
    fd.append('city', address.city || '')
    fd.append('province', address.province || '')
    fd.append('zip', address.zip || '')
    fd.append('lat', address.lat != null ? String(address.lat) : '')
    fd.append('lng', address.lng != null ? String(address.lng) : '')

    const appendFile = (key: string, file: any) => {
      if (!file) return
      const uri = file.uri || file
      const name = file.name || uri.split('/').pop()
      let type = file.type || file.mimeType || 'image/jpeg'
      // Expo sometimes returns generic values like "image" which break multipart on Android
      if (type === 'image') type = 'image/jpeg'
      if (type === 'document') type = 'application/octet-stream'
      // @ts-ignore
      fd.append(key, { uri, name, type })
    }

    appendFile('logo', restaurant.logo)
    appendFile('cover', restaurant.cover)
    appendFile('business_permit', documents.businessPermit)
    appendFile('government_id', documents.govId)
    appendFile('sanitary_permit', documents.sanitaryPermit)

    return fd
  }

  const submitSignup = async () => {
    setLoading(true)
    try {
      const payload = buildPayloadObject()
      // debug: log the JS payload (files omitted) so Metro shows the submitted data
      try {
        const debugPayload = { ...payload, account: { ...payload.account, password: '***' }, hasFiles: hasUploadFiles() }
        console.log('Signup: payload debug', debugPayload)
      } catch (e) {}

      const withFiles = hasUploadFiles()
      let res
      if (withFiles) {
        const fd = buildFormData()
        res = await api.post('/restaurants/register.php', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 60000,
        })
      } else {
        res = await api.post('/restaurants/register.php', {
          payload,
          owner_name: account.ownerName || '',
          email: account.email || '',
          phone: account.phone || '',
          password: account.password || '',
          name: restaurant.name || '',
          cuisine: restaurant.cuisine || '',
          description: restaurant.description || '',
          street: address.street || '',
          barangay: address.barangay || '',
          city: address.city || '',
          province: address.province || '',
          zip: address.zip || '',
          lat: address.lat,
          lng: address.lng,
        }, { timeout: 45000 })
      }

      console.log('Signup: response', res && res.data)
      setLoading(false)
      reset()
      return res.data
    } catch (e) {
      setLoading(false)
      // Normalize server error message so UI can show it
      try {
        // axios error with response
        // @ts-ignore
        const resp = e?.response?.data
        console.error('Signup: error response', e?.response || e)
        const serverMsg = resp?.error || resp?.message || JSON.stringify(resp)
        throw new Error(serverMsg || e?.message || 'Signup failed')
      } catch (ex) {
        throw e
      }
    }
  }

  return (
    <SignupContext.Provider value={{ step, nextStep, prevStep, updateStepData, account, setAccount, restaurant, setRestaurant, address, setAddress, hours, setHours, delivery, setDelivery, documents, setDocuments, submitSignup, submit: submitSignup, loading }}>
      {children}
    </SignupContext.Provider>
  )
}
