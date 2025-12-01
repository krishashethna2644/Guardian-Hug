using Google.Cloud.Firestore;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Linq;
using System.Threading.Tasks;
using GuardianHug.Models;

namespace GuardianHug.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class MigrationController : ControllerBase
    {
        private readonly CollectionReference _usersCollection;
        private readonly CollectionReference _beneficiariesCollection;

        public MigrationController(FirestoreDb firestoreDb)
        {
            _usersCollection = firestoreDb.Collection("users");
            _beneficiariesCollection = firestoreDb.Collection("beneficiaries");
            
            // Auto-migrate on startup
            _ = Task.Run(async () => await AutoMigrateBeneficiaries());
        }

        private async Task AutoMigrateBeneficiaries()
        {
            try
            {
                var beneficiariesSnapshot = await _beneficiariesCollection.GetSnapshotAsync();
                foreach (var beneficiaryDoc in beneficiariesSnapshot.Documents)
                {
                    var beneficiary = beneficiaryDoc.ConvertTo<Beneficiary>();
                    
                    var existingUserSnapshot = await _usersCollection
                        .WhereEqualTo("Email", beneficiary.Email)
                        .GetSnapshotAsync();
                        
                    if (!existingUserSnapshot.Documents.Any())
                    {
                        var user = new Users
                        {
                            Id = beneficiary.Id,
                            Role = "Beneficiary",
                            FullName = beneficiary.Name,
                            Email = beneficiary.Email,
                            PhoneNumber = beneficiary.PhoneNumber,
                            PasswordHash = "TEMP_PASSWORD",
                            IsActive = beneficiary.Status == "Active" ? "Active" : "Dormant",
                            TwoFAEnabled = false,
                            CreatedAt = beneficiary.CreatedDate,
                            LastUpdatedAt = beneficiary.UpdatedDate,
                            LastLogin = DateTime.MinValue
                        };
                        await _usersCollection.Document(beneficiary.Id).SetAsync(user);
                    }
                }
            }
            catch { /* Silent fail */ }
        }

        // ---------------------------
        // Migrate existing beneficiaries to users table
        // ---------------------------
        [HttpPost("migrate-beneficiaries")]
        public async Task<IActionResult> MigrateBeneficiaries()
        {
            try
            {
                // Get all beneficiaries
                var beneficiariesSnapshot = await _beneficiariesCollection.GetSnapshotAsync();
                var migratedCount = 0;
                var skippedCount = 0;

                foreach (var beneficiaryDoc in beneficiariesSnapshot.Documents)
                {
                    var beneficiary = beneficiaryDoc.ConvertTo<Beneficiary>();
                    
                    // Check if user already exists
                    var existingUserSnapshot = await _usersCollection
                        .WhereEqualTo("Email", beneficiary.Email)
                        .GetSnapshotAsync();
                        
                    if (existingUserSnapshot.Documents.Any())
                    {
                        skippedCount++;
                        continue;
                    }

                    // Create user record
                    var user = new Users
                    {
                        Id = beneficiary.Id,
                        Role = "Beneficiary",
                        FullName = beneficiary.Name,
                        Email = beneficiary.Email,
                        PhoneNumber = beneficiary.PhoneNumber,
                        PasswordHash = "TEMP_PASSWORD", // Temporary until first login
                        IsActive = beneficiary.Status == "Active" ? "Active" : "Dormant",
                        TwoFAEnabled = false,
                        CreatedAt = beneficiary.CreatedDate,
                        LastUpdatedAt = beneficiary.UpdatedDate,
                        LastLogin = DateTime.MinValue
                    };

                    await _usersCollection.Document(beneficiary.Id).SetAsync(user);
                    migratedCount++;
                }

                return Ok(new { 
                    message = "Migration completed successfully", 
                    migratedCount, 
                    skippedCount 
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Migration failed: {ex.Message}");
            }
        }

        // ---------------------------
        // Check beneficiaries in both collections
        // ---------------------------
        [HttpGet("check-beneficiaries")]
        public async Task<IActionResult> CheckBeneficiaries()
        {
            try
            {
                var beneficiariesSnapshot = await _beneficiariesCollection.GetSnapshotAsync();
                var usersSnapshot = await _usersCollection
                    .WhereEqualTo("Role", "Beneficiary")
                    .GetSnapshotAsync();

                var beneficiariesCount = beneficiariesSnapshot.Documents.Count;
                var beneficiaryUsersCount = usersSnapshot.Documents.Count;

                var beneficiaries = beneficiariesSnapshot.Documents
                    .Select(d => d.ConvertTo<Beneficiary>())
                    .Select(b => new { b.Id, b.Name, b.Email, b.Status })
                    .ToList();

                var beneficiaryUsers = usersSnapshot.Documents
                    .Select(d => d.ConvertTo<Users>())
                    .Select(u => new { u.Id, u.FullName, u.Email, u.IsActive })
                    .ToList();

                return Ok(new { 
                    beneficiariesCount,
                    beneficiaryUsersCount,
                    beneficiaries,
                    beneficiaryUsers
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Check failed: {ex.Message}");
            }
        }
    }
}