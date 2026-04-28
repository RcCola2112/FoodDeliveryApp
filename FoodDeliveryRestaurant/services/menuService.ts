import api from './api'

async function resolveRestaurantId(headers?: Record<string, string>) {
  // Prefer owner-scoped dashboard endpoint which returns the actual restaurant id.
  const dash = await api.get('/restaurant/dashboard.php', { headers })
  const id = dash?.data?.dashboard?.restaurant?.id
  if (id) return id

  // Fallback for older backends that may not expose dashboard payload.
  const me = await api.get('/auth/me.php', { headers })
  return me?.data?.user?.id
}

function normalizeMenuItems(payload: any): any[] {
  const rows = payload?.items ?? payload?.data?.items ?? payload?.menu ?? payload;
  const list = Array.isArray(rows) ? rows : [];
  return list.map((item: any) => ({
    ...item,
    price: item?.price ?? (item?.price_cents != null ? Number(item.price_cents) / 100 : 0),
  }));
}

export async function getMenu(token?: string) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const restaurantId = await resolveRestaurantId(headers)
  const res = await api.get('/menu/menu_items.php', {
    headers,
    params: { restaurant_id: restaurantId }
  })
  return { ...res.data, items: normalizeMenuItems(res.data) }
}

export async function addMenuItem(formData: FormData, token?: string) {
  const headers: any = { 'Content-Type': 'multipart/form-data' }
  if (token) headers.Authorization = `Bearer ${token}`
  const restaurantId = await resolveRestaurantId(headers)
  formData.append('restaurant_id', String(restaurantId || ''))
  const price = (formData as any).get?.('price')
  if (price != null) {
    formData.append('price_cents', String(price))
  }
  const res = await api.post('/menu/create_item.php', formData, { headers })
  return res.data
}

export async function updateMenuItem(id: string, formData: FormData, token?: string) {
  const headers: any = { 'Content-Type': 'multipart/form-data' }
  if (token) headers.Authorization = `Bearer ${token}`
  formData.append('id', id)
  const price = (formData as any).get?.('price')
  if (price != null) {
    formData.append('price_cents', String(price))
  }
  const res = await api.post('/menu/update_item.php', formData, { headers })
  return res.data
}

export async function deleteMenuItem(id: string, token?: string) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const res = await api.post('/menu/delete_item.php', { id }, { headers })
  return res.data
}
