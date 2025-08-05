# Client Subscription & AMC Tracker

A comprehensive web portal for managing client subscriptions and Annual Maintenance Contracts (AMC) for hardware devices and software licenses.

## Features

### Core Functionality
- **Client Management**: Complete CRUD operations for client records
- **Subscription Tracking**: Monitor software subscriptions (one-time, 6-month, 12-month)
- **AMC Management**: Track Annual Maintenance Contracts with expiry dates
- **Automated Notifications**: Email alerts 15 days before subscription/AMC expiry
- **Role-based Access**: Admin and Team Member roles with different permissions
- **Dashboard Analytics**: Real-time statistics and overview

### Key Features
- **Modern UI**: Clean, responsive design with Tailwind CSS
- **Real-time Alerts**: Automated email notifications for expiring contracts
- **Advanced Filtering**: Search and filter clients by various criteria
- **Export Functionality**: Export client data to CSV format
- **Mobile Responsive**: Works seamlessly on desktop and mobile devices
- **Secure Authentication**: JWT-based authentication with role management

## Technology Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Nodemailer** for email notifications
- **Node-cron** for automated tasks
- **Express Validator** for input validation

### Frontend
- **React 18** with functional components and hooks
- **React Router** for navigation
- **Tailwind CSS** for styling
- **Axios** for API communication
- **React Hook Form** for form handling
- **React Hot Toast** for notifications
- **Lucide React** for icons

## Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- SMTP email service (Gmail, SendGrid, etc.)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd client-subscription-amc-tracker
   ```

2. **Install dependencies**
   ```bash
   # Install server dependencies
   npm install
   
   # Install client dependencies
   cd client
   npm install
   cd ..
   ```

3. **Environment Setup**
   Create a `.env` file in the root directory:
   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development
   
   # Database
   MONGODB_URI=mongodb://localhost:27017/amc-tracker
   
   # JWT Secret
   JWT_SECRET=your-super-secret-jwt-key
   
   # Email Configuration
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-app-password
   SMTP_FROM=noreply@amctracker.com
   ADMIN_EMAIL=admin@yourcompany.com
   
   # Client URL (for production)
   CLIENT_URL=http://localhost:3000
   ```

4. **Database Setup**
   ```bash
   # Start MongoDB (if running locally)
   mongod
   
   # Or use MongoDB Atlas for cloud hosting
   ```

5. **Create Admin User**
   ```bash
   # Start the server
   npm run server
   
   # In another terminal, create admin user via API
   curl -X POST http://localhost:5000/api/auth/users \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Admin User",
       "email": "admin@example.com",
       "password": "admin123",
       "role": "admin"
     }'
   ```

6. **Start the application**
   ```bash
   # Development mode (both server and client)
   npm run dev
   
   # Or start separately
   npm run server  # Backend on port 5000
   npm run client  # Frontend on port 3000
   ```

7. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - Login with the admin credentials created above

## Project Structure

```
├── server/
│   ├── models/          # MongoDB schemas
│   ├── routes/          # API endpoints
│   ├── middleware/      # Authentication & validation
│   ├── utils/           # Email service, cron jobs
│   └── index.js         # Server entry point
├── client/
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── pages/       # Page components
│   │   ├── context/     # React context providers
│   │   └── utils/       # Utility functions
│   └── public/          # Static assets
├── package.json         # Root package.json
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/change-password` - Change password
- `POST /api/auth/users` - Create user (Admin only)
- `GET /api/auth/users` - Get all users (Admin only)

### Clients
- `GET /api/clients` - Get all clients with filters
- `POST /api/clients` - Create new client
- `GET /api/clients/:id` - Get client details
- `PUT /api/clients/:id` - Update client
- `DELETE /api/clients/:id` - Delete client
- `POST /api/clients/:id/renew` - Renew subscription
- `GET /api/clients/dashboard/stats` - Dashboard statistics

### Devices
- `GET /api/devices` - Get all devices
- `POST /api/devices` - Create device (Admin only)
- `PUT /api/devices/:id` - Update device (Admin only)
- `DELETE /api/devices/:id` - Delete device (Admin only)

### Notifications
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `GET /api/notifications/unread/count` - Unread count

### Admin
- `GET /api/admin/overview` - System overview
- `GET /api/admin/stats` - System statistics
- `POST /api/admin/notifications/bulk` - Send bulk notifications
- `GET /api/admin/export/clients` - Export client data

## User Roles

### Admin
- Full access to all features
- Create, edit, delete clients
- Manage device models
- Send bulk notifications
- Export data
- Manage users
- View system statistics

### Team Member
- View clients and their details
- View notifications
- Limited access to admin features
- Cannot delete records

## Automated Features

### Cron Jobs
- **Daily Expiry Check** (9 AM): Checks for subscriptions/AMCs expiring in 15 days
- **Daily Status Update** (12 AM): Updates expired client statuses
- **Weekly Cleanup** (Sunday 2 AM): Removes old read notifications

### Email Notifications
- Subscription expiry alerts (15 days before)
- AMC expiry alerts (15 days before)
- Welcome emails for new users
- Password reset emails

## Deployment

### Production Setup

1. **Environment Variables**
   ```env
   NODE_ENV=production
   MONGODB_URI=your-production-mongodb-uri
   JWT_SECRET=your-production-jwt-secret
   CLIENT_URL=https://yourdomain.com
   ```

2. **Build the client**
   ```bash
   cd client
   npm run build
   ```

3. **Deploy to your preferred platform**
   - **Heroku**: Use the provided Procfile
   - **Vercel**: Deploy with Vercel CLI
   - **AWS**: Use Elastic Beanstalk or EC2
   - **DigitalOcean**: Use App Platform

### Docker Deployment
```dockerfile
# Dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN cd client && npm install && npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

## Changelog

### v1.0.0
- Initial release
- Complete client management system
- Automated notifications
- Role-based access control
- Modern React frontend
- Comprehensive API
