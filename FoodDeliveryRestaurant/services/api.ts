import axios from 'axios'
import Constants from 'expo-constants'
import * as SecureStore from 'expo-secure-store'

const BASE_URL =
  Constants.expoConfig?.extra?.apiUrl ||
  // Fallback for older Expo manifests
  // @ts-expect-error legacy manifest typing
  Constants.manifest?.extra?.apiUrl ||
  'https://tuypureflow.com/FoodDelivery/api'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
})

// Log requests/responses to help diagnose network errors in RN
api.interceptors.request.use(
  async (req) => {
    try {
      // Attach persisted token if caller did not explicitly provide Authorization
      const hasAuthHeader = !!(req.headers && (req.headers as any).Authorization)
      if (!hasAuthHeader) {
        const t = await SecureStore.getItemAsync('token')
        if (t) {
          req.headers = req.headers || {}
          ;(req.headers as any).Authorization = `Bearer ${t}`
        }
      }
      console.log('API Request:', req.method, req.baseURL + req.url)
    } catch (e) {}
    return req
  },
  (err) => {
    console.error('API Request Error:', err?.message || err)
    return Promise.reject(err)
  }
)

api.interceptors.response.use(
  (res) => {
    try {
      console.log('API Response:', res.status, res.config && (res.config.baseURL + res.config.url))
    } catch (e) {}
    return res
  },
  (err) => {
    // Error handling is done in the component, don't log full error object here
    return Promise.reject(err)
  }
)

export default api
