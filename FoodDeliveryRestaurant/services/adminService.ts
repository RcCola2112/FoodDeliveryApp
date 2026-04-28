import api from './api'

export async function getDashboard(token?: string) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const [dashboardResult, ordersResult] = await Promise.allSettled([
    api.get('/restaurant/dashboard.php', { headers }),
    api.get('/restaurant/orders.php', { headers }),
  ])

  const dashboardPayload = dashboardResult.status === 'fulfilled' ? dashboardResult.value.data : null
  const ordersPayload = ordersResult.status === 'fulfilled' ? ordersResult.value.data : null
  const orders = Array.isArray(ordersPayload?.orders) ? ordersPayload.orders : []

  const today = new Date()
  const isToday = (value: any) => {
    const d = new Date(value)
    return !Number.isNaN(d.getTime()) && d.toDateString() === today.toDateString()
  }

  const todaysOrders = orders.filter((o: any) => isToday(o?.time || o?.created_at))
  const pendingStatuses = new Set(['pending', 'confirmed', 'preparing', 'ready_for_pickup', 'assigned', 'picked_up'])
  const completedStatuses = new Set(['delivered', 'completed'])

  return {
    stats: {
      todaysOrders: todaysOrders.length,
      pending: orders.filter((o: any) => pendingStatuses.has(String(o?.status || '').toLowerCase())).length,
      completed: orders.filter((o: any) => completedStatuses.has(String(o?.status || '').toLowerCase())).length,
      revenue: todaysOrders.reduce((sum: number, o: any) => sum + Number(o?.total || 0), 0),
    },
    recentOrders: orders.slice(0, 10),
    dashboard: dashboardPayload?.dashboard || dashboardPayload,
  }
}

export async function getOrders(token?: string) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const res = await api.get('/restaurant/orders.php', { headers })
  return res.data
}

export async function getOrderDetails(orderId: string, token?: string) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const res = await api.get(`/orders/details.php?id=${encodeURIComponent(orderId)}`, { headers })
  return res.data
}

export async function updateOrderStatus(orderId: string, status: string, token?: string) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const res = await api.post('/restaurant/update_order_status.php', { order_id: orderId, status }, { headers })
  return res.data
}

export async function getAnalytics(token?: string) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const res = await api.get('/restaurant/analytics.php', { headers })
  return res.data
}

export async function getSettings(token?: string) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const res = await api.get('/restaurant/settings.php', { headers })
  return res.data
}

export async function updateRestaurantProfile(form: FormData, token?: string) {
  const headers: Record<string, string> = {
    'Content-Type': 'multipart/form-data',
  }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await api.post('/restaurant/update_settings.php', form, {
    headers,
    timeout: 60000,
  })
  return res.data
}

export async function updateOperatingHours(payload: {
  days: string[]
  open_time: string
  close_time: string
  break_start?: string
  break_end?: string
}, token?: string) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const res = await api.post('/restaurant/update_hours.php', payload, { headers })
  return res.data
}

export async function updateDeliverySettings(payload: {
  delivery_mode: 'platform' | 'restaurant' | 'both'
  preparation_time_minutes: number
  delivery_fee_cents: number
  minimum_order_cents: number
}, token?: string) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const res = await api.post('/restaurant/update_delivery_settings.php', payload, { headers })
  return res.data
}

export async function changePassword(payload: { current_password: string; new_password: string }, token?: string) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const res = await api.post('/auth/change_password.php', payload, { headers })
  return res.data
}
