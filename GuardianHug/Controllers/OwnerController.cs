using Google.Cloud.Firestore;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Linq;
using System.Threading.Tasks;
using BCrypt.Net;
using GuardianHug.Models;
using GuardianHug.Services;

namespace GuardianHug.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class OwnerController : ControllerBase
    {
        private readonly CollectionReference _usersCollection;
        private readonly CollectionReference _assetsCollection;
        private readonly CollectionReference _beneficiariesCollection;
        private readonly CollectionReference _auditCollection;
        private readonly CollectionReference _documentsCollection;
        private readonly IServiceProvider _serviceProvider;
        private readonly AuditService? _auditService;

        public OwnerController(FirestoreDb firestoreDb, IServiceProvider serviceProvider, AuditService? auditService = null)
        {
            _usersCollection = firestoreDb.Collection("users");
            _assetsCollection = firestoreDb.Collection("assets");
            _beneficiariesCollection = firestoreDb.Collection("beneficiaries");
            _auditCollection = firestoreDb.Collection("auditLogs");
            _documentsCollection = firestoreDb.Collection("documents");
            _serviceProvider = serviceProvider;
            _auditService = auditService;
        }

        // ---------------------------
        // Update owner profile
        // ---------------------------
        [HttpPut("{ownerId}/profile")]
        public async Task<IActionResult> UpdateProfile(string ownerId, [FromBody] Users updated)
        {
            if (string.IsNullOrWhiteSpace(ownerId))
                return BadRequest("Owner ID is required");
                
            if (updated == null)
                return BadRequest("Profile data is required");
                
            try
            {
                var userDoc = _usersCollection.Document(ownerId);
                var snapshot = await userDoc.GetSnapshotAsync();
                if (!snapshot.Exists) return NotFound("Owner not found");

                var user = snapshot.ConvertTo<Users>();
                
                // Only update fields that are provided and not empty
                if (!string.IsNullOrEmpty(updated.FullName))
                    user.FullName = updated.FullName.Trim();
                if (!string.IsNullOrEmpty(updated.Email))
                    user.Email = updated.Email.Trim();
                if (!string.IsNullOrEmpty(updated.PhoneNumber))
                    user.PhoneNumber = updated.PhoneNumber.Trim();
                    
                user.LastUpdatedAt = DateTime.UtcNow;
                
                // Only update password if a new one is provided
                if (!string.IsNullOrEmpty(updated.PasswordHash) && updated.PasswordHash != "unchanged")
                {
                    if (updated.PasswordHash.Length < 6)
                        return BadRequest("Password must be at least 6 characters");
                    user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(updated.PasswordHash);
                }

                await userDoc.SetAsync(user, SetOptions.MergeAll);
                
                // Also update owners collection if user is an owner
                if (user.Role == "Owner")
                {
                    var ownersCollection = _usersCollection.Database.Collection("owners");
                    var ownerDoc = ownersCollection.Document(ownerId);
                    var ownerSnapshot = await ownerDoc.GetSnapshotAsync();
                    if (ownerSnapshot.Exists)
                    {
                        await ownerDoc.SetAsync(user, SetOptions.MergeAll);
                    }
                }
                
                // Audit log
                if (_auditService != null)
                    await _auditService.LogAsync(ownerId, "Update Profile", "Users", ownerId);
                
                // Return user without password
                var response = new
                {
                    user.Id,
                    user.FullName,
                    user.Email,
                    user.PhoneNumber,
                    user.Role,
                    user.LastUpdatedAt
                };
                return Ok(response);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }

        // ---------------------------
        // Add new asset
        // ---------------------------
        [HttpPost("{ownerId}/assets")]
        public async Task<IActionResult> AddAsset(string ownerId, [FromBody] Assets asset)
        {
            if (string.IsNullOrWhiteSpace(ownerId))
                return BadRequest("Owner ID is required");
                
            if (asset == null)
                return BadRequest("Asset data is required");
                
            if (string.IsNullOrWhiteSpace(asset.Title) || string.IsNullOrWhiteSpace(asset.AssetType))
                return BadRequest("Asset title and type are required");
                
            asset.OwnerId = ownerId.Trim();
            asset.Title = asset.Title?.Trim();
            asset.Description = asset.Description?.Trim();
            asset.AssetType = asset.AssetType?.Trim();
            asset.CreatedDate = DateTime.UtcNow;
            asset.UpdatedDate = DateTime.UtcNow;

            try
            {
                var docRef = await _assetsCollection.AddAsync(asset);

                // Audit log
                if (_auditService != null)
                    await _auditService.LogAsync(ownerId, "Add Asset", "Assets", docRef.Id, $"Title: {asset.Title}, Type: {asset.AssetType}");

                return Ok(new { Message = "Asset added successfully", Id = docRef.Id });
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }

        // ---------------------------
        // Update asset
        // ---------------------------
        [HttpPut("assets/{assetId}")]
        public async Task<IActionResult> UpdateAsset(string assetId, [FromBody] Assets updated, [FromHeader(Name = "X-User-Id")] string userId = null)
        {
            var assetDoc = _assetsCollection.Document(assetId);
            var snapshot = await assetDoc.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Asset not found");

            var asset = snapshot.ConvertTo<Assets>();
            
            // Check ownership
            if (asset.OwnerId != userId)
                return Forbid("Access denied");
            asset.Title = updated.Title;
            asset.Description = updated.Description;
            asset.AssetType = updated.AssetType;
            asset.DocumentPath = updated.DocumentPath;
            asset.BeneficiaryId = updated.BeneficiaryId;
            asset.UpdatedDate = DateTime.UtcNow;

            await assetDoc.SetAsync(asset, SetOptions.MergeAll);
            
            // Audit log
            if (_auditService != null)
                await _auditService.LogAsync(userId, "Update Asset", "Assets", assetId, $"Title: {asset.Title}");
            
            return Ok(asset);
        }

        // ---------------------------
        // Upload asset document image
        // ---------------------------
        [HttpPost("{ownerId}/assets/{assetId}/upload")]
        public async Task<IActionResult> UploadAssetDocument(string ownerId, string assetId, IFormFile file)
        {
            if (file == null || file.Length == 0)
                return BadRequest("File is required");

            var allowedTypes = new[] { 
                "image/jpeg", "image/jpg", "image/png", "application/pdf",
                "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "text/plain", "application/vnd.ms-excel", 
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            };
            if (!allowedTypes.Contains(file.ContentType.ToLower()))
                return BadRequest("Only JPG, PNG, PDF, DOC, DOCX, TXT, XLS, XLSX files are allowed");

            if (file.Length > 5 * 1024 * 1024)
                return BadRequest("File size must be less than 5MB");

            try
            {
                var assetDoc = _assetsCollection.Document(assetId);
                var snapshot = await assetDoc.GetSnapshotAsync();
                if (!snapshot.Exists) return NotFound("Asset not found");

                var asset = snapshot.ConvertTo<Assets>();
                if (asset.OwnerId != ownerId)
                    return Forbid("Access denied");

                var gitHubService = _serviceProvider.GetService<GitHubService>();
                if (gitHubService == null)
                    return StatusCode(503, "GitHub service unavailable");
                    
                using var stream = file.OpenReadStream();
                var fileBytes = new byte[file.Length];
                await stream.ReadAsync(fileBytes, 0, (int)file.Length);

                var uploadResult = await gitHubService.UploadImageAsync(fileBytes, file.FileName);
                Console.WriteLine($"GitHub upload successful. URL: {uploadResult.fileUrl}");
                    
                    // Save document record
                    var document = new Documents
                    {
                        AssetId = assetId,
                        OwnerId = ownerId,
                        FileName = file.FileName,
                        FileUrl = uploadResult.fileUrl,
                        FileType = file.ContentType,
                        FileSize = file.Length,
                        UploadedDate = DateTime.UtcNow,
                        GitHubPath = uploadResult.gitHubPath,
                        UploadDate = uploadResult.uploadDate,
                        UniqueId = uploadResult.uniqueId
                    };
                    
                    Console.WriteLine($"Saving document: {document.FileName}, Size: {document.FileSize}, URL: {document.FileUrl}");
                    
                    try
                    {
                        var docRef = await _documentsCollection.AddAsync(document);
                        document.Id = docRef.Id;
                        Console.WriteLine($"Document saved with ID: {document.Id}");
                    }
                    catch (Exception docEx)
                    {
                        Console.WriteLine($"Document save error: {docEx.Message}");
                        Console.WriteLine($"Document save stack trace: {docEx.StackTrace}");
                        return StatusCode(500, $"Failed to save document metadata: {docEx.Message}");
                    }
                    
                    return Ok(new { message = "Document uploaded successfully", document });

            }
            catch (Exception ex)
            {
                Console.WriteLine($"Upload error: {ex.Message}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                return StatusCode(500, $"Upload failed: {ex.Message}");
            }
        }

        // ---------------------------
        // Delete asset
        // ---------------------------
        [HttpDelete("assets/{assetId}")]
        public async Task<IActionResult> DeleteAsset(string assetId)
        {
            var assetDoc = _assetsCollection.Document(assetId);
            var snapshot = await assetDoc.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Asset not found");

            await assetDoc.DeleteAsync();
            
            // Audit log
            if (_auditService != null)
                await _auditService.LogAsync("Unknown", "Delete Asset", "Assets", assetId);
            
            return Ok(new { Message = "Asset deleted successfully" });
        }

        // ---------------------------
        // Assign beneficiary
        // ---------------------------
        [HttpPost("{ownerId}/beneficiaries")]
        public async Task<IActionResult> AssignBeneficiary(string ownerId, [FromBody] Beneficiary beneficiary)
        {
            Console.WriteLine($"AssignBeneficiary called with ownerId: {ownerId}");
            Console.WriteLine($"Beneficiary data: {System.Text.Json.JsonSerializer.Serialize(beneficiary)}");
            
            if (string.IsNullOrWhiteSpace(ownerId))
                return BadRequest("Owner ID is required");
                
            if (beneficiary == null)
                return BadRequest("Beneficiary data is required");
                
            if (string.IsNullOrWhiteSpace(beneficiary.Name) || 
                string.IsNullOrWhiteSpace(beneficiary.Email))
                return BadRequest("Name and email are required");
                
            // Sanitize inputs
            beneficiary.Name = beneficiary.Name?.Trim();
            beneficiary.Email = beneficiary.Email?.Trim();
            beneficiary.PhoneNumber = beneficiary.PhoneNumber?.Trim();
            beneficiary.Relation = beneficiary.Relation?.Trim();
            
            beneficiary.OwnerId = ownerId;
            beneficiary.Status = "Dormant";
            beneficiary.CreatedDate = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Utc);
            beneficiary.UpdatedDate = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Utc);

            try
            {
                // Check if user already exists in users collection
                var existingUserSnapshot = await _usersCollection
                    .WhereEqualTo("Email", beneficiary.Email)
                    .GetSnapshotAsync();
                    
                if (existingUserSnapshot.Documents.Any())
                {
                    return BadRequest("A user with this email already exists");
                }

                // Generate a unique ID for both collections
                var beneficiaryId = Guid.NewGuid().ToString();
                beneficiary.Id = beneficiaryId;
                Console.WriteLine($"Generated beneficiary ID: {beneficiaryId}");

                // Add to beneficiaries collection with specific ID
                await _beneficiariesCollection.Document(beneficiaryId).SetAsync(beneficiary);
                Console.WriteLine("Beneficiary added to beneficiaries collection");

                // Also add to users collection for authentication
                var user = new Users
                {
                    Id = beneficiaryId,
                    Role = "Beneficiary",
                    FullName = beneficiary.Name,
                    Email = beneficiary.Email,
                    PhoneNumber = beneficiary.PhoneNumber,
                    PasswordHash = "TEMP_PASSWORD", // Temporary until first login
                    IsActive = "Dormant",
                    TwoFAEnabled = false,
                    CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Utc),
                    LastUpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Utc),
                    LastLogin = DateTime.SpecifyKind(DateTime.MinValue, DateTimeKind.Utc)
                };

                await _usersCollection.Document(beneficiaryId).SetAsync(user);
                Console.WriteLine("User added to users collection");
                
                // Verify both records were created
                var verifyBeneficiary = await _beneficiariesCollection.Document(beneficiaryId).GetSnapshotAsync();
                var verifyUser = await _usersCollection.Document(beneficiaryId).GetSnapshotAsync();
                Console.WriteLine($"Beneficiary exists: {verifyBeneficiary.Exists}, User exists: {verifyUser.Exists}");

                // Log action
                await _auditCollection.AddAsync(new AuditLogs
                {
                    UserId = ownerId,
                    Action = "Assigned Beneficiary",
                    Entity = "Beneficiaries",
                    EntityId = 0,
                    DeviceInfo = "N/A",
                    IPAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown",
                    IsTamperProof = true
                });

                return Ok(new { message = "Beneficiary added successfully", beneficiary, id = beneficiaryId });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error in AssignBeneficiary: {ex.Message}");
                return StatusCode(500, $"Internal server error: {ex.Message}");
            }
        }

        // ---------------------------
        // Get owner's assets
        // ---------------------------
        [HttpGet("{ownerId}/assets")]
        public async Task<IActionResult> GetAssets(string ownerId)
        {
            var snapshot = await _assetsCollection.WhereEqualTo("OwnerId", (ownerId)).GetSnapshotAsync();
            var assets = snapshot.Documents.Select(d => {
                var asset = d.ConvertTo<Assets>();
                asset.Id = d.Id; // Set the Firestore document ID
                return asset;
            }).ToList();
            return Ok(assets);
        }

        // ---------------------------
        // Get owner's beneficiaries
        // ---------------------------
        [HttpGet("{ownerId}/beneficiaries")]
        public async Task<IActionResult> GetBeneficiaries(string ownerId)
        {
            var snapshot = await _beneficiariesCollection.WhereEqualTo("OwnerId", (ownerId)).GetSnapshotAsync();
            var list = snapshot.Documents.Select(d => d.ConvertTo<Beneficiary>()).ToList();
            return Ok(list);
        }

        // ---------------------------
        // Update beneficiary
        // ---------------------------
        [HttpPut("{ownerId}/beneficiaries/{beneficiaryId}")]
        public async Task<IActionResult> UpdateBeneficiary(string ownerId, string beneficiaryId, [FromBody] Beneficiary updated)
        {
            var beneficiaryDoc = _beneficiariesCollection.Document(beneficiaryId);
            var snapshot = await beneficiaryDoc.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Beneficiary not found");

            try
            {
                var beneficiary = snapshot.ConvertTo<Beneficiary>();
                beneficiary.Name = updated.Name?.Trim();
                beneficiary.Email = updated.Email?.Trim();
                beneficiary.PhoneNumber = updated.PhoneNumber?.Trim();
                beneficiary.Relation = updated.Relation?.Trim();
                beneficiary.ConditionType = updated.ConditionType;
                beneficiary.ConditionValue = updated.ConditionValue;
                beneficiary.UpdatedDate = DateTime.UtcNow;

                await beneficiaryDoc.SetAsync(beneficiary, SetOptions.MergeAll);
                
                // Also update corresponding user record
                var userDoc = _usersCollection.Document(beneficiaryId);
                var userSnapshot = await userDoc.GetSnapshotAsync();
                if (userSnapshot.Exists)
                {
                    var user = userSnapshot.ConvertTo<Users>();
                    user.FullName = beneficiary.Name;
                    user.Email = beneficiary.Email;
                    user.PhoneNumber = beneficiary.PhoneNumber;
                    user.LastUpdatedAt = DateTime.UtcNow;
                    
                    await userDoc.SetAsync(user, SetOptions.MergeAll);
                }

                return Ok(beneficiary);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }

        // ---------------------------
        // Get asset documents
        // ---------------------------
        [HttpGet("{ownerId}/assets/{assetId}/documents")]
        public async Task<IActionResult> GetAssetDocuments(string ownerId, string assetId)
        {
            try
            {
                Console.WriteLine($"Fetching documents for AssetId: {assetId}, OwnerId: {ownerId}");
                var snapshot = await _documentsCollection
                    .WhereEqualTo("AssetId", assetId)
                    .WhereEqualTo("OwnerId", ownerId)
                    .GetSnapshotAsync();
                
                Console.WriteLine($"Found {snapshot.Documents.Count} documents");
                
                var documents = snapshot.Documents.Select(d => {
                    var doc = d.ConvertTo<Documents>();
                    doc.Id = d.Id;
                    Console.WriteLine($"Document: {doc.FileName}, Size: {doc.FileSize}, URL: {doc.FileUrl}");
                    return doc;
                }).ToList();
                
                return Ok(documents);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error fetching documents: {ex.Message}");
                return StatusCode(500, "Error fetching documents");
            }
        }

        // ---------------------------
        // Delete document
        // ---------------------------
        [HttpDelete("{ownerId}/documents/{documentId}")]
        public async Task<IActionResult> DeleteDocument(string ownerId, string documentId)
        {
            var docRef = _documentsCollection.Document(documentId);
            var snapshot = await docRef.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Document not found");
            
            var document = snapshot.ConvertTo<Documents>();
            if (document.OwnerId != ownerId) return Forbid("Access denied");
            
            try
            {
                // Delete from GitHub if URL exists
                if (!string.IsNullOrEmpty(document.FileUrl))
                {
                    var gitHubService = _serviceProvider.GetService<GitHubService>();
                    if (gitHubService != null)
                    {
                        await gitHubService.DeleteFileAsync(document.FileUrl);
                    }
                }
                
                // Delete from database
                await docRef.DeleteAsync();
                return Ok(new { Message = "Document deleted successfully" });
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Delete error: {ex.Message}");
                return StatusCode(500, $"Delete failed: {ex.Message}");
            }
        }

        // ---------------------------
        // Serve document file
        // ---------------------------
        [HttpGet("{ownerId}/documents/{documentId}/file")]
        public async Task<IActionResult> GetDocumentFile(string ownerId, string documentId)
        {
            try
            {
                Console.WriteLine($"GetDocumentFile called - OwnerId: {ownerId}, DocumentId: {documentId}");
                var docRef = _documentsCollection.Document(documentId);
                var snapshot = await docRef.GetSnapshotAsync();
                if (!snapshot.Exists) return NotFound("Document not found");
                
                var document = snapshot.ConvertTo<Documents>();
                if (document.OwnerId != ownerId) return Forbid("Access denied");
                
                if (string.IsNullOrEmpty(document.FileUrl)) return NotFound("File URL not found");
                
                // Fetch file from GitHub
                using var httpClient = new HttpClient();
                var response = await httpClient.GetAsync(document.FileUrl);
                
                if (!response.IsSuccessStatusCode) return NotFound("File not found on GitHub");
                
                var fileBytes = await response.Content.ReadAsByteArrayAsync();
                var contentType = document.FileType ?? "application/octet-stream";
                
                return File(fileBytes, contentType, document.FileName);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error serving file: {ex.Message}");
                return StatusCode(500, "Error serving file");
            }
        }

        // ---------------------------
        // Delete beneficiary
        // ---------------------------
        [HttpDelete("{ownerId}/beneficiaries/{beneficiaryId}")]
        public async Task<IActionResult> DeleteBeneficiary(string ownerId, string beneficiaryId)
        {
            var beneficiaryDoc = _beneficiariesCollection.Document(beneficiaryId);
            var snapshot = await beneficiaryDoc.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Beneficiary not found");

            try
            {
                // Delete from beneficiaries collection
                await beneficiaryDoc.DeleteAsync();
                
                // Also delete from users collection
                var userDoc = _usersCollection.Document(beneficiaryId);
                var userSnapshot = await userDoc.GetSnapshotAsync();
                if (userSnapshot.Exists)
                {
                    await userDoc.DeleteAsync();
                }

                // Audit log
                if (_auditService != null)
                    await _auditService.LogAsync(ownerId, "Delete Beneficiary", "Beneficiaries", beneficiaryId);

                return Ok(new { Message = "Beneficiary deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }
        
        // ---------------------------
        // Verify current password
        // ---------------------------
        [HttpPost("{ownerId}/verify-password")]
        public async Task<IActionResult> VerifyPassword(string ownerId, [FromBody] VerifyPasswordRequest request)
        {
            try
            {
                var userDoc = _usersCollection.Document(ownerId);
                var snapshot = await userDoc.GetSnapshotAsync();
                if (!snapshot.Exists) return NotFound("User not found");

                var user = snapshot.ConvertTo<Users>();
                var isValid = BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);
                
                return Ok(new { isValid });
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }

        // ---------------------------
        // Get audit logs for owner
        // ---------------------------
        [HttpGet("{ownerId}/audit-logs")]
        public async Task<IActionResult> GetOwnerAuditLogs(string ownerId, [FromQuery] int limit = 50)
        {
            try
            {
                if (_auditService == null) return StatusCode(500, "Audit service not available");
                
                var logs = await _auditService.GetUserAuditLogsAsync(ownerId, limit);
                return Ok(logs);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Error fetching audit logs");
            }
        }

        // ---------------------------
        // Debug password (remove in production)
        // ---------------------------
        [HttpPost("{ownerId}/debug-login")]
        public async Task<IActionResult> DebugLogin(string ownerId, [FromBody] DebugLoginRequest request)
        {
            try
            {
                var userDoc = _usersCollection.Document(ownerId);
                var snapshot = await userDoc.GetSnapshotAsync();
                if (!snapshot.Exists) return NotFound("User not found");

                var user = snapshot.ConvertTo<Users>();
                var isValid = BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);
                
                return Ok(new { 
                    email = user.Email,
                    role = user.Role,
                    passwordValid = isValid,
                    hashExists = !string.IsNullOrEmpty(user.PasswordHash),
                    hashLength = user.PasswordHash?.Length ?? 0
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, ex.Message);
            }
        }

        public class VerifyPasswordRequest
        {
            public string Password { get; set; }
        }
        
        public class DebugLoginRequest
        {
            public string Password { get; set; }
        }
    }
}
