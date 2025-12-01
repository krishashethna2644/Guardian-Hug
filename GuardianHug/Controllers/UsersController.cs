using Google.Cloud.Firestore;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;
using BCrypt.Net;
using GuardianHug.Models;
using GuardianHug.Services;

namespace GuardianHug.Controllers
{
    [ApiController]
    [Route("api/v1/[controller]")]
    public class UsersController : ControllerBase
    {
        private readonly FirestoreDb? _firestoreDb;
        private readonly CollectionReference? _usersCollection;
        private readonly CollectionReference? _otpCollection;
        private readonly AuditService? _auditService;
        private readonly EmailService? _emailService;

        public UsersController(FirestoreDb firestoreDb, AuditService? auditService = null, EmailService? emailService = null)
        {
            _firestoreDb = firestoreDb;
            _usersCollection = _firestoreDb?.Collection("users");
            _otpCollection = _firestoreDb?.Collection("otpCodes");
            _auditService = auditService;
            _emailService = emailService;
        }


        // ---------------------------
        // Register new user
        // ---------------------------
        [HttpPost("register")]
        [EnableRateLimiting("AuthPolicy")]
        [Consumes("application/json")]
        public async Task<IActionResult> Register([FromBody] Users user)
        {
            if (_firestoreDb == null || _usersCollection == null)
                return StatusCode(503, "Database service unavailable");
                
            if (user == null) return BadRequest("Invalid user data");
            
            // Validate required fields
            if (string.IsNullOrWhiteSpace(user.Email) || 
                string.IsNullOrWhiteSpace(user.PasswordHash) ||
                string.IsNullOrWhiteSpace(user.FullName) ||
                string.IsNullOrWhiteSpace(user.Role))
                return BadRequest("Email, password, full name, and role are required");
                
            // Validate password strength
            if (user.PasswordHash.Length < 6)
                return BadRequest("Password must be at least 6 characters");
                
            // Validate role
            var validRoles = new[] { "Owner", "Beneficiary", "Admin" };
            if (!validRoles.Contains(user.Role, StringComparer.OrdinalIgnoreCase))
                return BadRequest("Invalid role");

            var snapshot = await _usersCollection.WhereEqualTo("Email", user.Email.Trim()).GetSnapshotAsync();
            if (snapshot.Documents.Count > 0)
                return BadRequest("Email already exists");

            // Sanitize inputs
            user.Email = user.Email.Trim();
            user.FullName = user.FullName.Trim();
            
            // Hash password
            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(user.PasswordHash);

            // Set active status
            user.IsActive = user.Role == "Beneficiary" ? "Dormant" : "Active";

            // ✅ Set phone number (preserving your model’s structure)
            user.PhoneNumber = user.PhoneNumber ?? string.Empty;

            // Set timestamps
            user.CreatedAt = DateTime.UtcNow;
            user.LastUpdatedAt = DateTime.UtcNow;
            user.LastLogin = DateTime.MinValue.ToUniversalTime();

            // Generate doc ID and store in Firestore
            var docRef = _usersCollection.Document();
            user.Id = docRef.Id;
            await docRef.SetAsync(user);

            if (user.Role == "Owner")
            {
                var ownersCollection = _firestoreDb.Collection("owners");
                await ownersCollection.Document(user.Id).SetAsync(user);
            }
            else if (user.Role == "Beneficiary")
            {
                var beneficiariesCollection = _firestoreDb.Collection("beneficiaries");
                await beneficiariesCollection.Document(user.Id).SetAsync(user);
            }
            else if(user.Role=="Admin")
            {
                var adminCollection = _firestoreDb.Collection("admins");
                await adminCollection.Document(user.Id).SetAsync(user);
            }

            // Audit log
            if (_auditService != null)
                await _auditService.LogAsync(user.Id, "User Registration", "Users", user.Id, $"Role: {user.Role}, Email: {user.Email}");

                return Ok(new { message = "User registered successfully", user.Id, user.Email });
        }


        // ---------------------------
        // Login
        // ---------------------------
        [HttpPost("login")]
        [EnableRateLimiting("AuthPolicy")]
        [Consumes("application/json")]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            if (_firestoreDb == null || _usersCollection == null)
                return StatusCode(503, "Database service unavailable");
                
            if (dto == null)
                return BadRequest("Login data is required");
                
            if (!ModelState.IsValid)
                return BadRequest(ModelState);
                
            if (string.IsNullOrWhiteSpace(dto.Email) || 
                string.IsNullOrWhiteSpace(dto.Password) ||
                string.IsNullOrWhiteSpace(dto.Role))
                return BadRequest("Email, password, and role are required");
                
            var validRoles = new[] { "Owner", "Beneficiary", "Admin" };
            if (!validRoles.Contains(dto.Role, StringComparer.OrdinalIgnoreCase))
                return BadRequest("Invalid role");
                
            try
            {
                var query = _usersCollection
                    .WhereEqualTo("Email", dto.Email.Trim())
                    .WhereEqualTo("Role", dto.Role);
                
                var snapshot = await query.GetSnapshotAsync();
                var doc = snapshot.Documents.FirstOrDefault();
                if (doc == null)
                    return Unauthorized("Invalid email, password, or role");

                var user = doc.ConvertTo<Users>();
                if (!BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
                    return Unauthorized("Invalid email, password, or role");

                // Check if 2FA is enabled
                if (user.TwoFAEnabled)
                {
                    // Generate and send OTP
                    var otp = new Random().Next(100000, 999999).ToString();
                    var otpDoc = new
                    {
                        UserId = doc.Id,
                        Code = otp,
                        ExpiresAt = DateTime.UtcNow.AddMinutes(10),
                        CreatedAt = DateTime.UtcNow,
                        Used = false,
                        Purpose = "Login"
                    };

                    if (_otpCollection != null)
                        await _otpCollection.AddAsync(otpDoc);
                    
                    // Send OTP via Email
                    if (_emailService != null)
                        await _emailService.SendEmailAsync(user.Email, "GuardianHug Login Verification", $"Your login verification code is: {otp}\n\nThis code will expire in 10 minutes.");

                    return Ok(new
                    {
                        Message = "2FA required",
                        RequireOTP = true,
                        UserId = doc.Id,
                        Email = user.Email
                    });
                }

                // Update last login
                user.LastLogin = DateTime.UtcNow;
                await doc.Reference.SetAsync(user, SetOptions.MergeAll);

                // Audit log
                if (_auditService != null)
                    await _auditService.LogAsync(doc.Id, "User Login", "Users", doc.Id, $"Role: {user.Role}");

                return Ok(new
                {
                    Message = "Login successful",
                    Id = doc.Id,
                    Email = user.Email,
                    FullName = user.FullName,
                    Role = user.Role,
                    TwoFAEnabled = user.TwoFAEnabled
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }

        // ---------------------------
        // Seed Admin (Development only)
        // ---------------------------
        [HttpPost("seed-admin")]
        public async Task<IActionResult> SeedAdmin()
        {
            if (_firestoreDb == null || _usersCollection == null)
                return StatusCode(503, "Database service unavailable");

            var adminUser = new Users
            {
                Email = "Admin@gmail.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
                FullName = "System Administrator",
                PhoneNumber = "",
                Role = "Admin",
                IsActive = "Active",
                TwoFAEnabled = false,
                CreatedAt = DateTime.UtcNow,
                LastUpdatedAt = DateTime.UtcNow,
                LastLogin = DateTime.MinValue.ToUniversalTime()
            };

            var docRef = _usersCollection.Document();
            adminUser.Id = docRef.Id;
            await docRef.SetAsync(adminUser);

            var adminCollection = _firestoreDb.Collection("admins");
            await adminCollection.Document(adminUser.Id).SetAsync(adminUser);

            return Ok(new { message = "Admin user created successfully", adminUser.Email });
        }

        // ---------------------------
        // Verify Login OTP
        // ---------------------------
        [HttpPost("verify-login-otp")]
        [EnableRateLimiting("AuthPolicy")]
        public async Task<IActionResult> VerifyLoginOTP([FromBody] LoginOTPDto dto)
        {
            if (_firestoreDb == null || _usersCollection == null || _otpCollection == null)
                return StatusCode(503, "Service unavailable");
                
            if (dto == null || string.IsNullOrWhiteSpace(dto.UserId) || string.IsNullOrWhiteSpace(dto.Code))
                return BadRequest("User ID and OTP code are required");

            try
            {
                // Find valid OTP
                var otpSnapshot = await _otpCollection
                    .WhereEqualTo("UserId", dto.UserId)
                    .WhereEqualTo("Code", dto.Code.Trim())
                    .WhereEqualTo("Used", false)
                    .WhereEqualTo("Purpose", "Login")
                    .GetSnapshotAsync();
                
                var otpDoc = otpSnapshot.Documents.FirstOrDefault();
                if (otpDoc == null)
                    return Unauthorized("Invalid verification code");

                var otpData = otpDoc.ToDictionary();
                var expiresAt = ((Timestamp)otpData["ExpiresAt"]).ToDateTime();
                
                if (DateTime.UtcNow > expiresAt)
                    return Unauthorized("Verification code has expired");

                // Mark OTP as used
                await otpDoc.Reference.UpdateAsync("Used", true);

                // Get user details
                var userDoc = await _usersCollection.Document(dto.UserId).GetSnapshotAsync();
                if (!userDoc.Exists)
                    return NotFound("User not found");

                var user = userDoc.ConvertTo<Users>();
                
                // Update last login
                user.LastLogin = DateTime.UtcNow;
                await userDoc.Reference.SetAsync(user, SetOptions.MergeAll);

                // Audit log
                if (_auditService != null)
                    await _auditService.LogAsync(dto.UserId, "2FA Login", "Users", dto.UserId, $"Role: {user.Role}");

                return Ok(new
                {
                    Message = "Login successful",
                    Id = dto.UserId,
                    Email = user.Email,
                    FullName = user.FullName,
                    Role = user.Role,
                    TwoFAEnabled = user.TwoFAEnabled
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }

        // ---------------------------
        // Toggle 2FA
        // ---------------------------
        [HttpPost("{id}/2fa")]
        public async Task<IActionResult> SetTwoFA(string id, [FromQuery] bool enable)
        {
            if (_firestoreDb == null || _usersCollection == null)
                return StatusCode(503, "Database service unavailable");
                
            if (string.IsNullOrWhiteSpace(id))
                return BadRequest("User ID is required");
                
            try
            {
                var docRef = _usersCollection.Document(id);
                var snapshot = await docRef.GetSnapshotAsync();
                if (!snapshot.Exists) return NotFound("User not found");

                var user = snapshot.ConvertTo<Users>();
                user.TwoFAEnabled = enable;
                user.LastUpdatedAt = DateTime.UtcNow;

                user.TwoFAEnabled = enable;
                user.LastUpdatedAt = DateTime.UtcNow;
                await docRef.SetAsync(user);

                // Update role-specific collection
                if (user.Role == "Owner")
                {
                    var ownersCollection = _firestoreDb.Collection("owners");
                    await ownersCollection.Document(user.Id).SetAsync(user);
                }
                else if (user.Role == "Admin")
                {
                    var adminCollection = _firestoreDb.Collection("admins");
                    await adminCollection.Document(user.Id).SetAsync(user);
                }
                else if (user.Role == "Beneficiary")
                {
                    var beneficiariesCollection = _firestoreDb.Collection("beneficiaries");
                    await beneficiariesCollection.Document(user.Id).SetAsync(user);
                }

                return Ok(new { FullName = user.FullName, TwoFAEnabled = enable });
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }
    }

    // DTO for login
    public class LoginDto
    {
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;
        
        [Required]
        [MinLength(6)]
        public string Password { get; set; } = string.Empty;
        
        [Required]
        public string Role { get; set; } = string.Empty;
    }

    // DTO for login OTP verification
    public class LoginOTPDto
    {
        [Required]
        public string UserId { get; set; } = string.Empty;
        
        [Required]
        public string Code { get; set; } = string.Empty;
    }
}
