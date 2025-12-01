using Google.Cloud.Firestore;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using System;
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
    public class PasswordResetController : ControllerBase
    {
        private readonly FirestoreDb? _firestoreDb;
        private readonly CollectionReference? _usersCollection;
        private readonly CollectionReference? _otpCollection;
        private readonly EmailService _emailService;

        public PasswordResetController(FirestoreDb firestoreDb, EmailService emailService)
        {
            _firestoreDb = firestoreDb;
            _usersCollection = _firestoreDb?.Collection("users");
            _otpCollection = _firestoreDb?.Collection("otpCodes");
            _emailService = emailService;
        }

        [HttpPost("request-otp")]
        [EnableRateLimiting("AuthPolicy")]
        [Consumes("application/json")]
        public async Task<IActionResult> RequestOTP([FromBody] OTPRequestDto dto)
        {
            if (_firestoreDb == null || _usersCollection == null || _otpCollection == null)
                return StatusCode(503, "Service unavailable");
                
            if (dto == null || string.IsNullOrWhiteSpace(dto.EmailOrPhone))
                return BadRequest("Email is required");

            try
            {
                Console.WriteLine($"\n=== OTP REQUEST DEBUG ===\nRequested email: {dto.EmailOrPhone}\nSearching for beneficiary...");
                
                // First, let's see all users in the collection
                var allUsersSnapshot = await _usersCollection.GetSnapshotAsync();
                Console.WriteLine($"Total users in database: {allUsersSnapshot.Documents.Count}");
                
                foreach (var doc in allUsersSnapshot.Documents)
                {
                    var userData = doc.ToDictionary();
                    Console.WriteLine($"User: Email={userData.GetValueOrDefault("Email", "N/A")}, Role={userData.GetValueOrDefault("Role", "N/A")}");
                }
                
                // Check if user exists (but don't reveal if they exist or not)
                var snapshot = await _usersCollection
                    .WhereEqualTo("Email", dto.EmailOrPhone.Trim())
                    .WhereEqualTo("Role", "Beneficiary")
                    .GetSnapshotAsync();

                Console.WriteLine($"Found {snapshot.Documents.Count} matching beneficiaries for email: {dto.EmailOrPhone.Trim()}");
                
                var userDoc = snapshot.Documents.FirstOrDefault();

                if (userDoc != null)
                {
                    var user = userDoc.ConvertTo<Users>();
                    Console.WriteLine($"Beneficiary found: {user.Email} (ID: {user.Id})");
                    
                    // Generate OTP
                    var otp = new Random().Next(100000, 999999).ToString();
                    var otpDoc = new
                    {
                        UserId = user.Id,
                        Code = otp,
                        ExpiresAt = DateTime.UtcNow.AddMinutes(10),
                        CreatedAt = DateTime.UtcNow,
                        Used = false
                    };

                    await _otpCollection.AddAsync(otpDoc);
                    
                    // Send OTP via Email
                    bool sent = await _emailService.SendEmailAsync(dto.EmailOrPhone, "GuardianHug Verification Code", $"Your verification code is: {otp}\n\nThis code will expire in 10 minutes.\n\nIf you didn't request this code, please ignore this message.");
                    
                    Console.WriteLine($"\n=== OTP GENERATED ===\nEmail: {dto.EmailOrPhone}\nOTP Code: {otp}\nExpires: {DateTime.UtcNow.AddMinutes(10)}\nEmail sent: {sent}\n====================\n");
                }
                else
                {
                    Console.WriteLine($"No beneficiary found with email: {dto.EmailOrPhone}");
                }

                // Always return the same neutral message
                return Ok(new { message = "If this account exists, we have sent an OTP to your registered email." });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"OTP Request Error: {ex.Message}");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpPost("verify-otp")]
        [EnableRateLimiting("AuthPolicy")]
        [Consumes("application/json")]
        public async Task<IActionResult> VerifyOTP([FromBody] OTPVerifyDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.EmailOrPhone) || string.IsNullOrWhiteSpace(dto.Code))
                return BadRequest("Email and OTP code are required");

            try
            {
                Console.WriteLine($"\n=== OTP VERIFY DEBUG ===\nEmail: {dto.EmailOrPhone}\nCode: {dto.Code}");
                
                // Find user
                var userSnapshot = await _usersCollection
                    .WhereEqualTo("Email", dto.EmailOrPhone.Trim())
                    .WhereEqualTo("Role", "Beneficiary")
                    .GetSnapshotAsync();

                var userDoc = userSnapshot.Documents.FirstOrDefault();
                if (userDoc == null)
                {
                    Console.WriteLine("User not found");
                    return Unauthorized("Invalid verification code");
                }

                var user = userDoc.ConvertTo<Users>();
                Console.WriteLine($"User found: {user.Id}");

                // Find valid OTP
                var otpSnapshot = await _otpCollection
                    .WhereEqualTo("UserId", user.Id)
                    .WhereEqualTo("Code", dto.Code.Trim())
                    .WhereEqualTo("Used", false)
                    .GetSnapshotAsync();

                Console.WriteLine($"Found {otpSnapshot.Documents.Count} matching OTP records");
                
                var otpDoc = otpSnapshot.Documents.FirstOrDefault();
                if (otpDoc == null)
                {
                    Console.WriteLine("No valid OTP found");
                    return Unauthorized("Invalid verification code");
                }

                var otpData = otpDoc.ToDictionary();
                var expiresAt = ((Timestamp)otpData["ExpiresAt"]).ToDateTime();
                Console.WriteLine($"OTP expires at: {expiresAt}, Current time: {DateTime.UtcNow}");
                
                if (DateTime.UtcNow > expiresAt)
                {
                    Console.WriteLine("OTP expired");
                    return Unauthorized("Verification code has expired");
                }

                // Mark OTP as used
                await otpDoc.Reference.UpdateAsync("Used", true);
                Console.WriteLine("OTP verified successfully\n=====================\n");

                return Ok(new { 
                    message = "OTP verified successfully",
                    userId = user.Id,
                    canSetPassword = string.IsNullOrEmpty(user.PasswordHash) || user.PasswordHash == "TEMP_PASSWORD"
                });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"OTP Verify Error: {ex.Message}");
                return StatusCode(500, "Internal server error");
            }
        }

        [HttpPost("set-password")]
        [EnableRateLimiting("AuthPolicy")]
        [Consumes("application/json")]
        public async Task<IActionResult> SetPassword([FromBody] SetPasswordDto dto)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.UserId) || string.IsNullOrWhiteSpace(dto.Password))
                return BadRequest("User ID and password are required");

            if (dto.Password.Length < 6)
                return BadRequest("Password must be at least 6 characters");

            try
            {
                var userDoc = _usersCollection.Document(dto.UserId);
                var snapshot = await userDoc.GetSnapshotAsync();
                if (!snapshot.Exists)
                    return NotFound("User not found");

                var user = snapshot.ConvertTo<Users>();
                if (user.Role != "Beneficiary")
                    return Forbid("Access denied");

                // Set password
                user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password);
                user.LastUpdatedAt = DateTime.UtcNow;

                await userDoc.SetAsync(user, SetOptions.MergeAll);

                return Ok(new { message = "Password set successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }
        

    }

    public class OTPRequestDto
    {
        [Required]
        public string EmailOrPhone { get; set; } = string.Empty;
    }

    public class OTPVerifyDto
    {
        [Required]
        public string EmailOrPhone { get; set; } = string.Empty;
        
        [Required]
        public string Code { get; set; } = string.Empty;
    }

    public class SetPasswordDto
    {
        [Required]
        public string UserId { get; set; } = string.Empty;
        
        [Required]
        [MinLength(6)]
        public string Password { get; set; } = string.Empty;
    }
}