# SafeText Guardian Frontend

A modern React frontend application for the SafeText Guardian system, built with TypeScript, Vite, and Tailwind CSS.

## 🚀 Features

- **Modern React Architecture**: Built with React 18, TypeScript, and Vite
- **Responsive Design**: Mobile-first design with Tailwind CSS
- **Authentication**: JWT-based authentication with role-based access control
- **Real-time Updates**: React Query for efficient data fetching and caching
- **Form Management**: React Hook Form with Zod validation
- **UI Components**: Custom components with Lucide React icons
- **API Integration**: Axios-based service layer for backend communication

## 📁 Project Structure

```
frontend/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── Layout.tsx       # Main layout wrapper
│   │   ├── Sidebar.tsx      # Navigation sidebar
│   │   ├── Header.tsx       # Top header bar
│   │   └── ProtectedRoute.tsx # Route protection
│   ├── pages/               # Page components
│   │   ├── LoginPage.tsx    # Authentication page
│   │   ├── DashboardPage.tsx # Main dashboard
│   │   ├── UsersPage.tsx    # User management
│   │   ├── ClassesPage.tsx  # Class management
│   │   ├── StudentsPage.tsx # Student management
│   │   ├── ToxicTextsPage.tsx # Toxic text monitoring
│   │   ├── ApprovalsPage.tsx # Approval requests
│   │   ├── ProfilePage.tsx  # User profile
│   │   └── NotFoundPage.tsx # 404 page
│   ├── contexts/            # React contexts
│   │   └── AuthContext.tsx  # Authentication context
│   ├── services/            # API services
│   │   └── api.ts          # API client and endpoints
│   ├── types/              # TypeScript type definitions
│   │   └── index.ts        # All type definitions
│   ├── utils/              # Utility functions
│   │   └── index.ts        # Helper functions
│   ├── hooks/              # Custom React hooks
│   ├── assets/             # Static assets
│   ├── App.tsx             # Main app component
│   ├── main.tsx            # Application entry point
│   └── index.css           # Global styles
├── public/                 # Static files
├── package.json            # Dependencies and scripts
├── vite.config.ts          # Vite configuration
├── tailwind.config.js      # Tailwind CSS configuration
├── tsconfig.json           # TypeScript configuration
└── README.md               # This file
```

## 🛠️ Technology Stack

- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **React Router** - Client-side routing
- **React Query** - Data fetching and caching
- **React Hook Form** - Form management
- **Zod** - Schema validation
- **Axios** - HTTP client
- **Lucide React** - Icon library
- **React Hot Toast** - Notifications

## 🚀 Getting Started

### Prerequisites

- Node.js 16+ and npm
- Backend API running on `http://localhost:8001`

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start development server:**
   ```bash
   npm run dev
   ```

3. **Open your browser:**
   Navigate to `http://localhost:3000`

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## 🔐 Authentication

The application uses JWT-based authentication with the following features:

- **Login/Logout**: Secure authentication flow
- **Token Management**: Automatic token refresh and storage
- **Role-Based Access**: Different UI based on user roles (Admin, Teacher, Parent, Student)
- **Protected Routes**: Automatic redirection for unauthenticated users
- **Session Persistence**: Login state maintained across browser sessions

### Demo Credentials

- **Admin**: `admin@example.com` / `admin123`
- **Teacher**: `teacher@example.com` / `teacher123`
- **Parent**: `parent@example.com` / `parent123`
- **Student**: `student@example.com` / `student123`

## 🎨 UI/UX Features

### Design System
- **Color Palette**: Consistent color scheme with CSS custom properties
- **Typography**: Clean, readable font hierarchy
- **Spacing**: Consistent spacing using Tailwind's spacing scale
- **Components**: Reusable, accessible components

### Responsive Design
- **Mobile-First**: Optimized for mobile devices
- **Breakpoints**: Responsive design for tablet and desktop
- **Navigation**: Collapsible sidebar for mobile
- **Touch-Friendly**: Appropriate touch targets for mobile

### Accessibility
- **Keyboard Navigation**: Full keyboard support
- **Screen Reader**: ARIA labels and semantic HTML
- **Color Contrast**: WCAG compliant color combinations
- **Focus Management**: Clear focus indicators

## 📊 Dashboard Features

### Statistics Cards
- **User Statistics**: Total users, approved users, pending approvals
- **Class Statistics**: Active classes, total students, teachers
- **Toxic Text Statistics**: Detected texts, resolution rate, unresolved issues
- **Real-time Updates**: Live data from the backend API

### Quick Actions
- **Navigation Shortcuts**: Quick access to main features
- **Role-Based Actions**: Different actions based on user role
- **Recent Activity**: Latest system events and notifications

## 🔌 API Integration

### Service Layer
The application uses a centralized API service (`src/services/api.ts`) that provides:

- **Type Safety**: Full TypeScript support for all API calls
- **Error Handling**: Consistent error handling and user feedback
- **Authentication**: Automatic token management
- **Caching**: React Query integration for efficient data management

### Endpoints Covered
- **Authentication**: Login, logout, token management
- **Users**: CRUD operations, statistics, role management
- **Classes**: Class management, teacher/student assignments
- **Students**: Student management, class associations
- **Toxic Texts**: Monitoring, resolution, statistics
- **Approvals**: Request management, approval workflow

## 🎯 Role-Based Features

### Admin
- Full access to all features
- User management and role assignment
- System-wide statistics and monitoring
- Approval request management

### Teacher
- Class management for assigned classes
- Student monitoring and management
- Toxic text review for their students
- Class-specific statistics

### Parent
- View their children's information
- Monitor toxic text reports for their children
- Limited access to class information

### Student
- View their own profile
- Limited access to their own toxic text reports
- Basic account management

## 🚧 Development Status

### ✅ Completed
- Project setup and configuration
- Authentication system
- Basic layout and navigation
- Dashboard with statistics
- API service layer
- Type definitions
- Responsive design

### 🚧 In Progress
- User management interface
- Class management interface
- Student management interface
- Toxic text monitoring interface
- Approval workflow interface

### 📋 Planned
- Real-time notifications
- Advanced filtering and search
- Data export functionality
- Advanced analytics and reporting
- Mobile app (React Native)
- Browser extension integration

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the root directory:

```env
VITE_API_BASE_URL=http://localhost:8001
VITE_APP_NAME=SafeText Guardian
VITE_APP_VERSION=1.0.0
```

### API Proxy
The Vite configuration includes a proxy to the backend API:
- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8001`
- Proxy: `/api/*` → `http://localhost:8001/*`

## 📱 Browser Support

- **Chrome**: 90+
- **Firefox**: 88+
- **Safari**: 14+
- **Edge**: 90+

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is part of the SafeText Guardian system for educational purposes.

## 🆘 Support

For support and questions:
- Check the backend API documentation
- Review the TypeScript type definitions
- Check the browser console for errors
- Ensure the backend API is running

---

**Built with ❤️ for SafeText Guardian**
