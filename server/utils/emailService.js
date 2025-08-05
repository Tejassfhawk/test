const nodemailer = require('nodemailer');

// Create transporter (configure based on your email provider)
const createTransporter = () => {
  // For development, you can use a service like Mailtrap or configure with your email provider
  return nodemailer.createTransporter({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

// Send email notification
const sendEmailNotification = async ({ to, subject, message, client }) => {
  try {
    const transporter = createTransporter();

    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px;">
          <h2 style="color: #333; margin-bottom: 20px;">${subject}</h2>
          
          <div style="background-color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <p style="color: #666; line-height: 1.6;">${message}</p>
          </div>
          
          ${client ? `
          <div style="background-color: #e9ecef; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 10px;">Client Information</h3>
            <p><strong>Company:</strong> ${client.companyName}</p>
            <p><strong>Contact Person:</strong> ${client.contactPerson}</p>
            <p><strong>Email:</strong> ${client.email}</p>
            <p><strong>Phone:</strong> ${client.mobile}</p>
            <p><strong>Location:</strong> ${client.location}</p>
          </div>
          ` : ''}
          
          <div style="text-align: center; color: #666; font-size: 12px;">
            <p>This is an automated notification from the AMC Tracker System.</p>
            <p>Please do not reply to this email.</p>
          </div>
        </div>
      </div>
    `;

    const mailOptions = {
      from: process.env.SMTP_FROM || 'noreply@amctracker.com',
      to,
      subject,
      html: htmlContent
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', info.messageId);
    return info;
  } catch (error) {
    console.error('Email sending error:', error);
    throw error;
  }
};

// Send subscription expiry notification
const sendSubscriptionExpiryNotification = async (client, daysUntilExpiry) => {
  const subject = `Subscription Expiry Alert - ${client.companyName}`;
  const message = `
    The software subscription for ${client.companyName} is expiring in ${daysUntilExpiry} days.
    
    Please contact the client to discuss renewal options.
    
    Subscription Details:
    - Software Type: ${client.softwareType.replace('_', ' ')}
    - Start Date: ${new Date(client.softwareStartDate).toLocaleDateString()}
    - End Date: ${new Date(client.softwareEndDate).toLocaleDateString()}
  `;

  return sendEmailNotification({ to: process.env.ADMIN_EMAIL, subject, message, client });
};

// Send AMC expiry notification
const sendAMCExpiryNotification = async (client, daysUntilExpiry) => {
  const subject = `AMC Expiry Alert - ${client.companyName}`;
  const message = `
    The Annual Maintenance Contract (AMC) for ${client.companyName} is expiring in ${daysUntilExpiry} days.
    
    Please contact the client to discuss AMC renewal.
    
    AMC Details:
    - Start Date: ${new Date(client.amcStartDate).toLocaleDateString()}
    - End Date: ${new Date(client.amcEndDate).toLocaleDateString()}
  `;

  return sendEmailNotification({ to: process.env.ADMIN_EMAIL, subject, message, client });
};

// Send welcome email to new user
const sendWelcomeEmail = async (user) => {
  const subject = 'Welcome to AMC Tracker System';
  const message = `
    Welcome ${user.name}!
    
    Your account has been created successfully in the AMC Tracker System.
    
    You can now log in to the system and start managing client subscriptions and AMC contracts.
    
    If you have any questions, please contact the system administrator.
  `;

  return sendEmailNotification({ to: user.email, subject, message });
};

// Send password reset email
const sendPasswordResetEmail = async (user, resetToken) => {
  const subject = 'Password Reset Request - AMC Tracker';
  const message = `
    Hello ${user.name},
    
    You have requested a password reset for your AMC Tracker account.
    
    Please click the following link to reset your password:
    ${process.env.CLIENT_URL}/reset-password?token=${resetToken}
    
    This link will expire in 1 hour.
    
    If you did not request this reset, please ignore this email.
  `;

  return sendEmailNotification({ to: user.email, subject, message });
};

module.exports = {
  sendEmailNotification,
  sendSubscriptionExpiryNotification,
  sendAMCExpiryNotification,
  sendWelcomeEmail,
  sendPasswordResetEmail
};