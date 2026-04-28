import api from './api'

export async function login(email: string, password: string) {
  const res = await api.post('/auth/login.php', { email, password, app_type: 'merchant' })
  return res.data
}

export async function signup(payload: any) {
  const res = await api.post('/restaurants/register.php', payload)
  return res.data
}

export default { login, signup }
