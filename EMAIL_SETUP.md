# Email Configuration Setup

## Gmail Configuration

1. **Enable 2-Factor Authentication** on your Gmail account
2. **Generate App Password**:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate password for "Mail"
   - Copy the 16-character password

3. **Update appsettings.json**:
```json
{
  "Email": {
    "SmtpHost": "smtp.gmail.com",
    "SmtpPort": "587",
    "SmtpUser": "your-email@gmail.com",
    "SmtpPass": "your-16-char-app-password"
  }
}
```

## Alternative SMTP Providers

### Outlook/Hotmail
```json
{
  "Email": {
    "SmtpHost": "smtp-mail.outlook.com",
    "SmtpPort": "587",
    "SmtpUser": "your-email@outlook.com",
    "SmtpPass": "your-password"
  }
}
```

### SendGrid
```json
{
  "Email": {
    "SmtpHost": "smtp.sendgrid.net",
    "SmtpPort": "587",
    "SmtpUser": "apikey",
    "SmtpPass": "your-sendgrid-api-key"
  }
}
```

## Environment Variables (Recommended for Production)
```bash
EMAIL_SMTP_HOST=smtp.gmail.com
EMAIL_SMTP_PORT=587
EMAIL_SMTP_USER=your-email@gmail.com
EMAIL_SMTP_PASS=your-app-password
```

## Testing
1. Configure email settings
2. Run application
3. Try beneficiary first-time login
4. Check email inbox for OTP code
5. Console will show: "Email sent successfully to user@example.com"

## Troubleshooting
- **Authentication failed**: Check app password is correct
- **Connection timeout**: Verify SMTP host and port
- **Blocked by Gmail**: Enable "Less secure app access" (not recommended) or use App Password