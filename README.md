# GuardianHug - Digital Inheritance Management System

## Features

### Security Enhancements
- ✅ Input validation and sanitization
- ✅ Rate limiting on authentication endpoints
- ✅ Security headers (XSS, CSRF protection)
- ✅ Password hashing with BCrypt
- ✅ File upload validation and size limits
- ✅ Error handling without information leakage

### Beneficiary First-Time Login Flow
- ✅ OTP-based identity verification
- ✅ Privacy-protected account discovery
- ✅ First-time password setup
- ✅ Inactive dashboard state
- ✅ Neutral messaging to protect owner privacy

### File Upload to GitHub
- ✅ GitHub API integration for document storage
- ✅ Secure file upload with validation
- ✅ Organized folder structure by date
- ✅ Support for PDF, JPG, JPEG, PNG files
- ✅ 5MB file size limit

## Configuration

### GitHub Integration
Set environment variable:
```
GITHUB_TOKEN=your_github_personal_access_token
```

Or configure in appsettings.json:
```json
{
  "GitHub": {
    "Owner": "your-username",
    "Repo": "your-repo-name",
    "Token": "your-token"
  }
}
```

### Firebase Configuration
Set environment variable:
```
FIREBASE_SERVICE_ACCOUNT_PATH=path/to/firebase-adminsdk.json
```

## API Endpoints

### Authentication
- `POST /api/v1/users/register` - User registration
- `POST /api/v1/users/login` - User login
- `POST /api/v1/passwordreset/request-otp` - Request OTP for first-time login
- `POST /api/v1/passwordreset/verify-otp` - Verify OTP
- `POST /api/v1/passwordreset/set-password` - Set password after OTP verification

### File Upload
- `POST /api/deathproof/upload` - Upload files to GitHub
- `POST /api/deathproof/submit` - Submit death proof with documents

### Beneficiary
- `GET /api/beneficiary/{id}/status` - Get beneficiary status (privacy-protected)
- `GET /api/beneficiary/{id}/assets` - Get assets (only if active)

## Security Features

1. **Privacy Protection**: System never reveals if beneficiary accounts exist
2. **OTP Verification**: Secure identity verification without passwords
3. **Rate Limiting**: Prevents brute force attacks
4. **Input Validation**: All inputs sanitized and validated
5. **File Security**: Validated file types and sizes
6. **Error Handling**: No sensitive information in error messages

## Development Setup

1. Install .NET 8.0 SDK
2. Install Node.js and npm
3. Configure Firebase service account
4. Set GitHub token for file uploads
5. Run backend: `dotnet run`
6. Run frontend: `npm run dev`

## Deployment Notes

- Set `GITHUB_TOKEN` environment variable in production
- Configure Firebase service account path
- Enable HTTPS in production
- Set up proper CORS origins
- Configure rate limiting based on traffic