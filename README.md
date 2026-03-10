# Personal Expense Tracker

Track daily income and expenses with categories and monthly reports.

## Tech Stack

- **Next.js** (App Router)
- **React**
- **Firebase** (Firestore)
- **Tailwind CSS**

## Features

- **Email sign-in (free)** – Sign in or create account with email and password; works on the free Spark plan with no billing
- **Phone sign-in (optional)** – Sign in with phone/SMS; requires Firebase Blaze (billing) plan
- **Add income** – Record income with amount, category, and optional description
- **Add expenses** – Record expenses with amount, category, and optional description
- **Category tracking** – View totals by category for income and expenses
- **Monthly reports** – Select month/year and see total income, expenses, and balance
- **Recent transactions** – List of latest transactions (per user)

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Firebase

1. Create a project at [Firebase Console](https://console.firebase.google.com/).
2. Enable **Firestore Database** (start in test mode for development).
3. Enable **Email/Password** sign-in (free): Authentication → Sign-in method → Email/Password → Enable. Optionally enable Phone if you use billing.
4. In Project settings → General, add a web app and copy the config.
5. Copy `env.local.example` to `.env.local` and fill in the values:

```bash
cp env.local.example .env.local
```

Add your Firebase config to `.env.local`:

```
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
```

6. **Firestore index**: The app queries `transactions` by `userId` and `date`. Create the index once:
   - When you first load the dashboard, Firebase may show an error with a **"create it here"** link. Open that link in your browser and click **Create index**.
   - Or in [Firestore Console](https://console.firebase.google.com/project/expenses-tracker-7c5bc/firestore/indexes), add a composite index on collection `transactions` with fields: `userId` (Ascending), `date` (Descending).
   - The project includes `firestore.indexes.json`; if you use Firebase CLI you can run `firebase deploy --only firestore:indexes` to deploy it.

### 3. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project structure

- `app/page.js` – Main page (login vs dashboard)
- `app/context/AuthContext.js` – Auth state and phone sign-in
- `app/components/` – Login (email + optional phone), AddIncome, AddExpense, TransactionList, CategorySummary, MonthlyReport, ExpenseDashboard
- `lib/firebase.js` – Firebase init (Auth, Firestore, Analytics)
- `lib/transactions.js` – Firestore helpers (per-user), category lists
