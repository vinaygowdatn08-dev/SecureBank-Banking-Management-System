# SecureBank - Banking Transaction Management System

A modern, professional, and responsive banking web application frontend built with React.js, Vite, JavaScript, and Tailwind CSS.

![SecureBank](https://img.shields.io/badge/SecureBank-Banking%20App-blue)
![React](https://img.shields.io/badge/React-19.3-blue)
![Vite](https://img.shields.io/badge/Vite-8.4-purple)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-cyan)

## 🎯 Project Overview

SecureBank is an educational banking simulation with the existing React/Vite frontend and a Node.js, Express, and MongoDB backend. It does not connect to payment networks or handle real customer funds.

## ✨ Features

### 🔐 Authentication
- User registration with generated Customer ID and initial account
- Secure login system with form validation
- Remember me functionality
- Session management
- Protected routes

### 📊 Dashboard
- Welcome message with customer name
- Account balance card with show/hide toggle
- Quick action buttons (Deposit, Withdraw, Transfer, History)
- Recent transactions table
- Income and expense summary cards
- Interactive balance trend chart
- Refresh balance functionality

### 💰 Account Management
- Create additional accounts
- List all user-owned accounts
- View account details
- Account information display
- Balance information
- Account type and status
- Security information

### 💵 Transactions
#### Deposit
- Add funds to account
- Transaction description
- Real-time balance update
- Transaction confirmation

#### Withdrawal
- Withdraw funds from account
- Insufficient balance validation
- Transaction description
- Transaction confirmation

#### Transfer
- Send money to another account
- Beneficiary validation
- Transfer confirmation modal
- Real-time balance update
- Transaction receipt

### 📜 Transaction History
- View all transactions
- Filter by transaction type (All, Deposit, Withdrawal, Transfer)
- Search by transaction ID or description
- Date range filtering
- Export to CSV functionality
- Color-coded transactions (Green: Deposit, Red: Withdrawal, Blue: Transfer)

### 👤 Profile Management
- View personal information
- Edit profile (name, email, phone)
- Change password
- View account details
- Account security information

### 👥 Beneficiary Management
- Add, view, rename, and remove beneficiaries
- Validate recipient account ownership/existence before saving
- Select saved beneficiaries during transfers

## 🛠️ Technology Stack

- **Node.js and Express.js** - Backend REST API
- **MongoDB and Mongoose** - Persistent storage and transactional ledger
- **JWT and bcryptjs** - Authentication and password hashing
- **Express Validator** - Request validation
- **React.js 19.3** - UI library
- **Vite 8.4** - Build tool and dev server
- **JavaScript (ES6+)** - Programming language
- **Tailwind CSS 3.4** - Utility-first CSS framework
- **React Router DOM 7** - Client-side routing
- **Axios 1.23** - HTTP client for API calls
- **Lucide React 1.72** - Icon library
- **Recharts 3.10** - Charting library for data visualization

## 📁 Project Structure

```
banking-app/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── admin/              # Administrator console
│   ├── components/
│   │   ├── BalanceCard.jsx
│   │   ├── ConfirmationModal.jsx
│   │   ├── DashboardCard.jsx
│   │   ├── LoadingSpinner.jsx
│   │   ├── Navbar.jsx
│   │   ├── NotificationToast.jsx
│   │   ├── Sidebar.jsx
│   │   ├── TransactionForm.jsx
│   │   └── TransactionTable.jsx
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── BankingContext.jsx
│   ├── layouts/
│   │   └── DashboardLayout.jsx
│   ├── pages/
│   │   ├── Account.jsx
│   │   ├── Dashboard.jsx
│   │   ├── Deposit.jsx
│   │   ├── Login.jsx
│   │   ├── Profile.jsx
│   │   ├── Register.jsx
│   │   ├── Beneficiaries.jsx
│   │   ├── Transfer.jsx
│   │   ├── TransactionHistory.jsx
│   │   └── Withdraw.jsx
│   ├── services/
│   │   ├── api.js
│   │   ├── authService.js
│   │   └── bankingService.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── postcss.config.js
├── tailwind.config.js
├── vite.config.js
├── backend/                  # Express/Mongoose REST API and tests
├── docs/                     # Static documentation/deployment assets
├── postman/                  # Importable API test collection
└── README.md
```

## 🚀 Run the full application

1. Configure `backend/.env` from `backend/.env.example` with a MongoDB Atlas URI (or local replica-set URI) and a random JWT secret of at least 32 characters.
2. In a terminal, install and start the API: `cd backend`, `npm install`, `npm run dev`.
3. In a second terminal at the repository root, set `VITE_API_BASE_URL=http://localhost:8080/api` in `.env`, then run `npm install` and `npm run dev`.
4. Open `http://localhost:5173/BankingFrontend/login` and choose **Create an account**. The initial account balance is zero; only simulated deposits change the ledger.

MongoDB transactions require Atlas or a local replica set. See [backend/README.md](./backend/README.md) for the full setup, endpoint reference, data model, security notes, and Postman test instructions. Import [postman/SecureBank.postman_collection.json](./postman/SecureBank.postman_collection.json) to exercise the API.

The frontend uses `VITE_API_BASE_URL` from the root `.env`. Create local `.env` files from the checked-in examples; do not commit credentials or environment files.

## 📝 Available Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint
```

## 🎨 Design Features

- **Modern Banking UI** - Clean and professional design
- **Responsive Layout** - Works on desktop, tablet, and mobile
- **Navy Blue & Light Blue Theme** - Professional banking colors
- **Smooth Animations** - Fade-in and slide-in transitions
- **Hover Effects** - Interactive elements with visual feedback
- **Rounded Cards** - Modern card-based layout
- **Professional Typography** - Clear and readable fonts
- **Icon Integration** - Beautiful Lucide React icons
- **Data Visualization** - Interactive charts for balance trends
- **Toast Notifications** - User-friendly feedback system
- **Loading States** - Clear loading indicators
- **Form Validation** - Client-side validation with error messages
- **Confirmation Modals** - Safety confirmation for critical actions

## 🔒 Security Features

- Protected routes with authentication
- Token-based authentication
- Password show/hide toggle
- Session management
- Secure API communication
- Input validation
- Transaction confirmation
- Auto logout on token expiration

## 🌟 Key Highlights for Presentation

1. **Professional UI/UX** - Modern banking interface that looks production-ready
2. **Complete Feature Set** - All banking operations implemented
3. **Full-stack application** - React frontend and Express/MongoDB API
4. **Documented API** - Backend endpoint reference and Postman collection
5. **Responsive Design** - Works on all devices
6. **Interactive Charts** - Visual data representation
7. **Transaction History** - Complete transaction management with filters
8. **Export Functionality** - Download transactions as CSV
9. **Profile Management** - Complete user profile CRUD operations
10. **Real-time Updates** - Balance updates after each transaction

## 🐛 Troubleshooting

### Port Already in Use
If port 5173 is already in use:
```bash
# Kill the process using port 5173
# Windows:
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# Or change the port in vite.config.js
```

### Dependencies Installation Issues
```bash
# Clear npm cache
npm cache clean --force

# Remove node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Build Issues
```bash
# Clean and rebuild
npm run clean
npm install
npm run build
```

## 📦 Production Deployment

### Build for Production
```bash
npm run build
```

This creates an optimized production build in the `dist` folder.

### Deploy to Netlify
1. Connect your repository to Netlify
2. Build command: `npm run build`
3. Publish directory: `dist`

### Deploy to Vercel
1. Connect your repository to Vercel
2. Framework: Vite
3. Build command: `npm run build`
4. Output directory: `dist`

## 🤝 Contributing

This is a college project for educational purposes.

## 📄 License

This project is created for educational purposes as part of a college project.

## 👨‍💻 Author

**College Project**  
Banking Transaction Management System Frontend

## 🙏 Acknowledgments

- React.js Team
- Vite Team
- Tailwind CSS Team
- Lucide Icons
- Recharts Library

## 📞 Support

For questions or issues regarding this project, please contact your project supervisor or team members.

---

**Note:** SecureBank is an educational full-stack simulation. It does not connect to payment networks or handle real funds. Keep `.env` files and all credentials local; use the sanitized `.env.example` files as setup templates.

**Happy Banking! 🏦**
