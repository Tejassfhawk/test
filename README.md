# Client Subscription & AMC Tracker

A comprehensive web portal for managing client subscriptions and Annual Maintenance Contracts (AMC) for hardware devices and software licenses.

## 🚀 Features

### Core Functionality
- **Client Management**: Add, edit, and track client information
- **Subscription Tracking**: Monitor software licenses (one-time, 6-month, 12-month)
- **AMC Management**: Track Annual Maintenance Contracts
- **Automated Alerts**: Email notifications 15 days before expiry
- **Dashboard Analytics**: Real-time statistics and charts
- **Role-based Access**: Admin and Team Member roles

### Key Features
- ✅ **Modern UI**: Clean, responsive design with Tailwind CSS
- ✅ **Real-time Notifications**: Email alerts for expiring subscriptions
- ✅ **Advanced Filtering**: Search and filter clients by various criteria
- ✅ **Data Export**: Export client data (planned)
- ✅ **Mobile Responsive**: Works on all devices
- ✅ **Secure Authentication**: JWT-based authentication
- ✅ **Role-based Permissions**: Different access levels for users

## 🛠️ Technology Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Nodemailer** for email notifications
- **Express Validator** for input validation

### Frontend
- **React 18** with Hooks
- **React Router** for navigation
- **React Query** for data fetching
- **React Hook Form** for forms
- **Tailwind CSS** for styling
- **Recharts** for data visualization
- **Lucide React** for icons

## 📋 Prerequisites

Before running this application, make sure you have:

- **Node.js** (v16 or higher)
- **MongoDB** (v4.4 or higher)
- **npm** or **yarn** package manager

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd client-subscription-amc-tracker
```

### 2. Install Dependencies
```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
cd ..
```

### 3. Environment Setup
```bash
# Copy environment file
cp .env.example .env

# Edit the environment variables
nano .env
```

### 4. Configure Environment Variables

Edit `.env` file with your configuration:

```env
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/amc-tracker

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Email Configuration
EMAIL_NOTIFICATIONS=true
FROM_EMAIL=noreply@yourcompany.com

# For Development (Gmail)
GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=your-gmail-app-password

# For Production (SMTP)
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password

# Client URL (for CORS)
CLIENT_URL=http://localhost:3000
```

### 5. Start MongoDB
```bash
# Start MongoDB service
sudo systemctl start mongod

# Or if using MongoDB Atlas, use your connection string
```

### 6. Run the Application

#### Development Mode
```bash
# Start both backend and frontend
npm run dev
```

#### Production Mode
```bash
# Build frontend
npm run build

# Start backend only
npm start
```

### 7. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **API Health Check**: http://localhost:5000/api/health

## 👥 Default Users

The system comes with demo users for testing:

### Admin User
- **Email**: admin@example.com
- **Password**: password123
- **Role**: Admin (Full access)

### Team Member User
- **Email**: team@example.com
- **Password**: password123
- **Role**: Team Member (Limited access)

## 📊 Dashboard Features

### Statistics Overview
- Total Active Clients
- Software Subscriptions Expiring Soon
- AMC Contracts Expiring Soon
- Expired Clients Count

### Charts and Analytics
- Software Type Distribution (Pie Chart)
- Recent Client Activity
- Notification History

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/change-password` - Change password

### Clients
- `GET /api/clients` - Get all clients (with filters)
- `POST /api/clients` - Create new client
- `PUT /api/clients/:id` - Update client
- `DELETE /api/clients/:id` - Delete client
- `POST /api/clients/:id/renew` - Renew subscription

### Devices
- `GET /api/devices` - Get all devices
- `POST /api/devices` - Create device
- `PUT /api/devices/:id` - Update device
- `DELETE /api/devices/:id` - Delete device

### Notifications
- `GET /api/notifications` - Get notifications
- `PATCH /api/notifications/:id/read` - Mark as read
- `POST /api/notifications/generate` - Generate alerts

## 📱 User Roles & Permissions

### Admin Role
- ✅ Full access to all features
- ✅ Create, edit, delete clients
- ✅ Manage device models
- ✅ Manage team users
- ✅ Access admin panel
- ✅ Generate notifications

### Team Member Role
- ✅ View clients and their details
- ✅ View upcoming subscriptions
- ✅ View notifications
- ✅ Limited access to admin features

## 🔔 Notification System

### Email Alerts
The system automatically sends email notifications when:
- Software subscriptions expire in 15 days
- AMC contracts expire in 15 days

### Email Configuration
For development, you can use Gmail:
1. Enable 2-factor authentication
2. Generate an App Password
3. Use the App Password in your `.env` file

For production, use a proper email service like:
- SendGrid
- AWS SES
- Mailgun

## 🗄️ Database Schema

### Client Model
```javascript
{
  companyName: String,
  contactPerson: String,
  email: String,
  mobile: String,
  location: String,
  devices: [{
    model: ObjectId,
    quantity: Number
  }],
  hardwarePurchaseDate: Date,
  softwareType: String, // one_time, 6_months, 12_months
  softwareStartDate: Date,
  softwareEndDate: Date,
  amcIncluded: Boolean,
  amcStartDate: Date,
  amcEndDate: Date,
  status: String, // active, expired, suspended
  remarks: String
}
```

## 🚀 Deployment

### Backend Deployment
1. Set up a MongoDB database (MongoDB Atlas recommended)
2. Configure environment variables
3. Deploy to your preferred platform (Heroku, AWS, DigitalOcean)

### Frontend Deployment
1. Build the React app: `npm run build`
2. Deploy the `build` folder to your hosting service
3. Configure environment variables for production

## 🔒 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Input validation and sanitization
- CORS protection
- Rate limiting
- Helmet.js security headers

## 📝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact the development team
- Check the documentation

## 🔄 Updates and Maintenance

### Regular Maintenance Tasks
- Monitor database performance
- Update dependencies regularly
- Backup database regularly
- Monitor email delivery rates
- Review and update security configurations

### Future Enhancements
- [ ] Client login portal
- [ ] File attachment support
- [ ] Advanced analytics
- [ ] Mobile app
- [ ] API rate limiting
- [ ] Audit logging
- [ ] Data export functionality
- [ ] Multi-language support

---

**Built with ❤️ for efficient client management**
