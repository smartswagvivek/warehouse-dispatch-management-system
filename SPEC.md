# Warehouse Dispatch Management System - Specification

## 1. Project Overview

**Project Name:** Warehouse Dispatch Management System
**Type:** Full-Stack Web Application (React + Node.js + MySQL)
**Core Functionality:** Enterprise-grade dispatch management with CRUD operations, real-time tracking, PDF invoicing, and data export capabilities.
**Target Users:** Warehouse managers, dispatch operators, logistics coordinators

---

## 2. Tech Stack

### Frontend
- **Framework:** React 18 with Vite
- **Styling:** Tailwind CSS
- **Icons:** Lucide React
- **Charts:** Recharts
- **PDF Generation:** jsPDF + jspdf-autotable
- **Animations:** Framer Motion
- **HTTP Client:** Axios

### Backend
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MySQL with mysql2 (connection pooling)
- **Authentication:** JWT (jsonwebtoken)
- **Password Hashing:** bcrypt

---

## 3. UI/UX Specification

### Color Palette
- **Primary:** #0F172A (Slate 900 - Dark Navy)
- **Secondary:** #1E293B (Slate 800)
- **Accent:** #3B82F6 (Blue 500)
- **Success:** #10B981 (Emerald 500)
- **Warning:** #F59E0B (Amber 500)
- **Danger:** #EF4444 (Red 500)
- **Background:** #F8FAFC (Slate 50)
- **Card Background:** #FFFFFF
- **Text Primary:** #1E293B
- **Text Secondary:** #64748B (Slate 500)
- **Border:** #E2E8F0 (Slate 200)

### Typography
- **Font Family:** 'Inter', system-ui, sans-serif
- **Headings:** 
  - H1: 32px, font-weight: 700
  - H2: 24px, font-weight: 600
  - H3: 20px, font-weight: 600
  - H4: 16px, font-weight: 600
- **Body:** 14px, font-weight: 400
- **Small:** 12px, font-weight: 400

### Layout Structure
- **Login Page:** Centered card with gradient background
- **Main Layout:** 
  - Fixed Left Sidebar: 260px width (collapsible on mobile)
  - Top Header: 64px height, sticky
  - Content Area: Fluid width with max-width 1400px
- **Responsive Breakpoints:**
  - Mobile: < 768px
  - Tablet: 768px - 1024px
  - Desktop: > 1024px

### Components

#### Login/Signup Page
- Centered card with shadow
- Logo at top
- Email and password fields
- "Remember me" checkbox
- Login/Signup toggle
- Submit button with loading state

#### Dashboard Layout
- Left Sidebar:
  - Logo/App name
  - Navigation items with icons (Overview, Dispatch Entry, Manage Shipments, Inventory)
  - Active state with accent color background
- Top Header:
  - Global search bar
  - Notification bell icon with badge
  - User profile dropdown
  - Logout button

#### Dispatch Form (Create/Edit)
- Client Name input
- Product Name input
- Quantity input (number)
- Mode of Transport dropdown (Air, Sea, Road, Rail)
- Destination textarea
- Status dropdown (Pending, Shipped, Delivered)
- Submit and Cancel buttons

#### Dispatch Table
- Columns: ID, Client, Product, Quantity, Mode, Destination, Status, Actions
- Search by client name
- Filter by Transport Mode
- Filter by Status
- Action buttons: Edit, Delete, Download Invoice
- Pagination

#### Charts (Dashboard Overview)
- Weekly Dispatch Volume (Bar Chart)
- Transport Mode Distribution (Pie Chart)

---

## 4. Functionality Specification

### Authentication
- JWT-based authentication
- Login with email/password
- Signup with email/password
- Token stored in localStorage
- Protected routes redirect to login
- Logout clears token

### Dispatch CRUD Engine

#### Create Dispatch
- Form with all required fields
- Auto-generate dispatch number
- Validation for all fields
- Success/error feedback

#### Read Dispatches
- Display all dispatches in table
- Search by client name
- Filter by transport mode
- Filter by status
- Sort by any column

#### Update Dispatch
- Inline edit button
- Pre-populated form
- Update confirmation

#### Delete Dispatch
- Inline delete button
- Confirmation dialog
- Soft delete or hard delete

### Advanced Features

#### PDF Invoice Generation
- jsPDF with autotable
- Company branding header
- Client details
- Product details
- Total quantity
- Download button for each record

#### Global Export
- Export current table view to CSV
- Include all filtered data
- Excel-compatible format

#### Dashboard Charts
- Weekly Dispatch Volume (last 7 days)
- Transport Mode Distribution (count by mode)

---

## 5. API Endpoints

### Auth
- `POST /api/auth/login` - User login
- `POST /api/auth/signup` - User registration
- `GET /api/auth/me` - Get current user

### Dispatches
- `GET /api/dispatches` - Get all dispatches (with filters)
- `GET /api/dispatches/:id` - Get single dispatch
- `POST /api/dispatches` - Create dispatch
- `PUT /api/dispatches/:id` - Update dispatch
- `DELETE /api/dispatches/:id` - Delete dispatch

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/weekly-dispatches` - Get weekly dispatch data
- `GET /api/dashboard/transport-distribution` - Get transport mode distribution

---

## 6. Database Schema

### Users Table
```
sql
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Dispatches Table
```
sql
CREATE TABLE dispatches (
  id INT PRIMARY KEY AUTO_INCREMENT,
  dispatch_number VARCHAR(50) UNIQUE NOT NULL,
  client_name VARCHAR(255) NOT NULL,
  product_sku VARCHAR(100) NOT NULL,
  quantity INT NOT NULL,
  mode_of_transport ENUM('Air', 'Sea', 'Road', 'Rail') NOT NULL,
  tracking_id VARCHAR(100),
  destination TEXT NOT NULL,
  status ENUM('Pending', 'Shipped', 'Delivered') DEFAULT 'Pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

---

## 7. Acceptance Criteria

### Authentication
- [ ] User can register with email and password
- [ ] User can login with valid credentials
- [ ] Invalid credentials show error message
- [ ] JWT token is stored and used for API calls
- [ ] Protected routes redirect to login when not authenticated

### Dashboard Layout
- [ ] Left sidebar shows navigation items
- [ ] Top header shows search, notifications, and user profile
- [ ] Layout is responsive on mobile/tablet

### Dispatch Management
- [ ] User can create new dispatch with all fields (client name, product name, quantity, mode, destination, status)
- [ ] Dispatch table shows all records
- [ ] Search by client name works
- [ ] Filter by transport mode works
- [ ] Filter by status works
- [ ] User can edit dispatch
- [ ] User can delete dispatch
- [ ] Changes reflect immediately without page refresh

### Advanced Features
- [ ] PDF invoice downloads with proper formatting
- [ ] CSV export downloads current table data
- [ ] Charts display weekly dispatch volume
- [ ] Charts display transport mode distribution

### Performance
- [ ] Application loads in under 3 seconds
- [ ] UI updates are instant
- [ ] No console errors

---

## 8. File Structure

```
warehouse/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── dispatchController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   └── errorMiddleware.js
│   ├── models/
│   │   ├── userModel.js
│   │   └── dispatchModel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── dispatchRoutes.js
│   ├── .env
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── Sidebar.jsx
│   │   │   │   ├── Header.jsx
│   │   │   │   └── Layout.jsx
│   │   │   ├── DispatchForm.jsx
│   │   │   ├── DispatchList.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Signup.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   └── Dispatches.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── vite.config.js
├── docker-compose.yml
└── README.md
