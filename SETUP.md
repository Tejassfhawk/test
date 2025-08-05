# Quick Setup Guide

## 🚀 Get Started in 5 Minutes

### 1. Install Dependencies
```bash
# Install all dependencies (backend + frontend)
npm run install-all
```

### 2. Set Up Environment
```bash
# Copy environment file
cp .env.example .env

# Edit the environment file (optional for development)
# You can use the default values for local development
```

### 3. Start MongoDB
```bash
# Start MongoDB service
sudo systemctl start mongod

# Or if you don't have MongoDB installed:
# Download and install from https://www.mongodb.com/try/download/community
```

### 4. Initialize Database
```bash
# Create default users and sample data
npm run init-db
```

### 5. Start the Application
```bash
# Start both backend and frontend
npm run dev
```

### 6. Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

### 7. Login with Demo Users
- **Admin**: admin@example.com / password123
- **Team Member**: team@example.com / password123

## 🔧 Configuration Options

### Email Notifications (Optional)
To enable email notifications, update your `.env` file:

```env
# For Gmail (Development)
GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=your-app-password

# For Production (SMTP)
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_USER=your-username
SMTP_PASS=your-password
```

### MongoDB Atlas (Cloud Database)
Replace the MongoDB URI in `.env`:
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/amc-tracker
```

## 📁 Project Structure

```
client-subscription-amc-tracker/
├── server/                 # Backend API
│   ├── models/            # Database models
│   ├── routes/            # API routes
│   ├── middleware/        # Authentication middleware
│   ├── utils/             # Utilities (email service)
│   └── scripts/           # Database initialization
├── client/                # React frontend
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── contexts/      # React contexts
│   │   └── utils/         # Utilities
│   └── public/            # Static files
├── package.json           # Backend dependencies
└── README.md             # Full documentation
```

## 🐛 Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   ```bash
   # Check if MongoDB is running
   sudo systemctl status mongod
   
   # Start MongoDB if not running
   sudo systemctl start mongod
   ```

2. **Port Already in Use**
   ```bash
   # Kill process on port 3000
   lsof -ti:3000 | xargs kill -9
   
   # Kill process on port 5000
   lsof -ti:5000 | xargs kill -9
   ```

3. **Node Modules Issues**
   ```bash
   # Clear node modules and reinstall
   rm -rf node_modules package-lock.json
   rm -rf client/node_modules client/package-lock.json
   npm run install-all
   ```

4. **Database Issues**
   ```bash
   # Reinitialize database
   npm run init-db
   ```

## 🚀 Production Deployment

### Backend (Node.js)
1. Set up environment variables
2. Use PM2 or similar process manager
3. Set up reverse proxy (Nginx)
4. Configure SSL certificate

### Frontend (React)
1. Build the application: `npm run build`
2. Serve static files with Nginx
3. Configure environment variables

### Database (MongoDB)
1. Use MongoDB Atlas for cloud hosting
2. Set up automated backups
3. Configure network access

## 📞 Support

If you encounter any issues:
1. Check the troubleshooting section above
2. Review the full README.md
3. Check the console logs for error messages
4. Ensure all dependencies are installed correctly

---

**Happy coding! 🎉**