# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

## Backend + MySQL setup

The app screens now fetch restaurant and auth data from the backend API.

1. Start backend server:

   ```bash
   cd server
   npm.cmd install
   npm.cmd start
   ```

2. Set frontend API base URL in your shell before starting Expo:

   ```bash
   set EXPO_PUBLIC_API_BASE_URL=http://YOUR_BACKEND_HOST:3000
   npx expo start
   ```

Notes:
- For Android emulator use `http://10.0.2.2:3000` if backend runs on same PC.
- For physical devices use your computer LAN IP (for example `http://192.168.1.20:3000`).

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Quick smoke test run instructions

Use this checklist after starting the app to verify the main customer flow quickly.

1. Start Expo:

   ```bash
   npx expo start
   ```

2. Open the app and confirm tab navigation:
   - `Home` tab loads restaurant cards.
   - `Explore` tab loads search/filter.
   - `Cart` tab opens cart view.
   - `Account` tab opens profile/settings view.

3. Run a basic browsing and cart flow:
   - From Home, tap a restaurant card.
   - Add at least one item to cart.
   - Open Cart tab and verify totals and item list.

4. Run checkout and order flow:
   - Proceed to checkout.
   - Select or add a delivery address.
   - Place order.
   - Open `My Orders` and tap the latest order.
   - Verify order details and tracking screen load.

5. Run auth screen flow:
   - Open sign in/sign up screens.
   - Verify form validation and route transitions.

6. Address and profile flow:
   - Open addresses screen, add/edit/delete one address.
   - Verify profile screen loads account actions.

If backend APIs are unavailable, some screens may still render fallback/mock restaurant data from `lib/mock.ts`.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
