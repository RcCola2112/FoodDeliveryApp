# FoodDeliveryRestaurant Backend

## 1) Install

```bash
cd backend
npm install
```

## 2) Configure

Update `.env` values if your DB host/port differ.

## 3) Run

```bash
npm run dev
```

Server starts on `http://localhost:4000`.

## 4) Connect Expo app

Set `expo.extra.apiUrl` in `app.json` to your reachable backend URL:
- Android emulator: `http://10.0.2.2:4000/api`
- iOS simulator / same machine web: `http://localhost:4000/api`
- Real device: `http://YOUR_COMPUTER_LAN_IP:4000/api`

## Routes

- `POST /api/restaurant/login`
- `POST /api/restaurant/signup`
- `GET /api/restaurant/dashboard`
- `GET /api/restaurant/orders`
- `GET /api/restaurant/analytics`
- `GET /api/restaurant/settings`
- `GET /api/restaurant/menu`
- `POST /api/restaurant/menu/add`
- `PUT /api/restaurant/menu/update/:id`
- `DELETE /api/restaurant/menu/delete/:id`
