# Warehouse Dispatch Management System

A professional enterprise-grade warehouse dispatch management system built with React (Vite), Node.js (Express), and MySQL.

## Features

### Authentication
- JWT-based secure login and signup
- Protected routes with authentication middleware

### Dashboard
- **6 Stat Cards**: Total Dispatches, Total Revenue, Total Quantity, Pending, In Transit, Delivered
- **Charts**:
  - Weekly Dispatch Volume (Area Chart)
  - Monthly Trend (Line Chart - dispatches vs revenue)
  - Transport Mode Distribution (Pie Chart)
  - Status Overview (Pie Chart)
  - Mode Comparison (Bar Chart)

### Dispatch Management (CRUD)
- **Create Dispatch** with fields:
  - Client Name
  - Product Name
  - Quantity
  - Unit Price (auto-calculates Total Price)
  - Mode of Transport (Air, Sea, Road, Rail)
  - Destination
  - Dispatch Date
  - Notes
  - Status (Pending, Shipped, Delivered)

- **Search & Filter**: By client name or product
- **Filter by**: Transport Mode, Status
- **Sortable columns**: click headers to sort ascending/descending
- **Pagination**: with page size selector

### Advanced Features
- **PDF Invoice Generation**: Download branded PDF invoices using jsPDF
- **CSV Export**: Export current table view to Excel-compatible CSV

## Tech Stack

### Frontend
- React 18 with Vite
- Tailwind CSS
- Recharts (charts)
- jsPDF + jspdf-autotable (PDF generation)
- Framer Motion (animations)
- Lucide React (icons)
- Axios (HTTP client)

### Backend
- Node.js + Express
- MySQL with mysql2 (connection pooling)
- JWT for authentication
- bcrypt for password hashing

## Getting Started

### Prerequisites
- Node.js 18+
- MySQL 8.0+

### Database Setup

1. Create a MySQL database:
```
sql
CREATE DATABASE warehouse_dispatch;
```

2. Update backend/.env with your MySQL credentials:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=warehouse_dispatch
PORT=5000
```

### Installation

1. Install backend dependencies:
```
bash
cd backend
npm install
```

2. Install frontend dependencies:
```
bash
cd frontend
npm install
```

### Running the Application

1. Start the backend:
```
bash
cd backend
npm start
```

2. Start the frontend:
```
bash
cd frontend
npm run dev
```

3. Open http://localhost:3000 in your browser

### Default Login
After registering a new user, you can login with your credentials.

## API Endpoints

### Auth
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - User login

### Dispatches
- `GET /api/dispatches` - Get all dispatches (with filters)
- `GET /api/dispatches/:id` - Get single dispatch
- `POST /api/dispatches` - Create dispatch
- `PUT /api/dispatches/:id` - Update dispatch
- `DELETE /api/dispatches/:id` - Delete dispatch

### Dashboard
- `GET /api/dashboard/stats` - Get statistics
- `GET /api/dashboard/weekly-dispatches` - Weekly data
- `GET /api/dashboard/monthly-data` - Monthly trend data
- `GET /api/dashboard/transport-distribution` - Transport mode stats
- `GET /api/dashboard/status-distribution` - Status breakdown

## Project Structure

```
warehouse/
├── backend/
│   ├── config/
│   │   └── db.js          # Database configuration
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── dispatchRoutes.js
│   ├── .env
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── layout/
│   │   │       ├── Layout.jsx
│   │   │       ├── Header.jsx
│   │   │       └── Sidebar.jsx
│   │   ├── pages/
│   │   │   ├── Landing.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   └── Dispatches.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## License

MIT
