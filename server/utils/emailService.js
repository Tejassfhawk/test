const nodemailer = require('nodemailer');

// Create transporter (configure based on your email provider)
const createTransporter = () => {
  // For development, you can use Gmail or other providers
  // For production, use a proper email service like SendGrid, AWS SES, etc.
  
  if (process.env.NODE_ENV === 'production') {
    return nodemailer.createTransporter({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: true,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  } else {
    // For development, you can use Gmail or create a test account
    return nodemailer.createTransporter({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD // Use App Password for Gmail
      }
    });
  }
};

// Email templates
const emailTemplates = {
  subscription_expiry: (data) => ({
    subject: `Software Subscription Expiring - ${data.clientName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #d32f2f;">⚠️ Software Subscription Expiring Soon</h2>
        
        <div style="background-color: #fff3e0; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3>Client Details:</h3>
          <p><strong>Company:</strong> ${data.clientName}</p>
          <p><strong>Contact Person:</strong> ${data.contactPerson}</p>
          <p><strong>Email:</strong> ${data.email}</p>
          <p><strong>Mobile:</strong> ${data.mobile}</p>
        </div>
        
        <div style="background-color: #ffebee; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3>Subscription Details:</h3>
          <p><strong>Type:</strong> ${data.type}</p>
          <p><strong>Expiry Date:</strong> ${data.expiryDate}</p>
          <p><strong>Days Until Expiry:</strong> ${data.daysUntilExpiry}</p>
        </div>
        
        <div style="background-color: #e8f5e8; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3>Action Required:</h3>
          <p>Please contact the client to discuss renewal options and ensure service continuity.</p>
        </div>
        
        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          This is an automated notification from the Client Subscription & AMC Tracker system.
        </p>
      </div>
    `
  }),
  
  amc_expiry: (data) => ({
    subject: `AMC Expiring - ${data.clientName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #d32f2f;">⚠️ AMC Expiring Soon</h2>
        
        <div style="background-color: #fff3e0; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3>Client Details:</h3>
          <p><strong>Company:</strong> ${data.clientName}</p>
          <p><strong>Contact Person:</strong> ${data.contactPerson}</p>
          <p><strong>Email:</strong> ${data.email}</p>
          <p><strong>Mobile:</strong> ${data.mobile}</p>
        </div>
        
        <div style="background-color: #ffebee; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3>AMC Details:</h3>
          <p><strong>Type:</strong> ${data.type}</p>
          <p><strong>Expiry Date:</strong> ${data.expiryDate}</p>
          <p><strong>Days Until Expiry:</strong> ${data.daysUntilExpiry}</p>
        </div>
        
        <div style="background-color: #e8f5e8; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3>Action Required:</h3>
          <p>Please contact the client to discuss AMC renewal and ensure maintenance service continuity.</p>
        </div>
        
        <p style="color: #666; font-size: 12px; margin-top: 30px;">
          This is an automated notification from the Client Subscription & AMC Tracker system.
        </p>
      </div>
    `
  })
};

// Send email notification
const sendEmailNotification = async ({ to, subject, template, data }) => {
  try {
    // Check if email notifications are enabled
    if (process.env.EMAIL_NOTIFICATIONS === 'false') {
      console.log('Email notifications disabled');
      return;
    }

    const transporter = createTransporter();
    
    // Get template
    const templateFn = emailTemplates[template];
    if (!templateFn) {
      throw new Error(`Email template '${template}' not found`);
    }

    const emailContent = templateFn(data);
    
    const mailOptions = {
      from: process.env.FROM_EMAIL || 'noreply@yourcompany.com',
      to: Array.isArray(to) ? to.join(', ') : to,
      subject: emailContent.subject,
      html: emailContent.html
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('Email sent successfully:', result.messageId);
    return result;
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
};

// Test email configuration
const testEmailConfig = async () => {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log('Email configuration is valid');
    return true;
  } catch (error) {
    console.error('Email configuration error:', error);
    return false;
  }
};

module.exports = {
  sendEmailNotification,
  testEmailConfig
};