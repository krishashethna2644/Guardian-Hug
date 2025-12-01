using Google.Cloud.Firestore;
using Microsoft.AspNetCore.Mvc;
using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using GuardianHug.Models;
using GuardianHug.Services;

namespace GuardianHug.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class BeneficiaryController : ControllerBase
    {
        private readonly CollectionReference _beneficiariesCollection;
        private readonly CollectionReference _assetsCollection;
        private readonly CollectionReference _notificationsCollection;
        private readonly GitHubService _gitHubService;

        public BeneficiaryController(FirestoreDb firestoreDb, GitHubService gitHubService)
        {
            _beneficiariesCollection = firestoreDb.Collection("beneficiaries");
            _assetsCollection = firestoreDb.Collection("assets");
            _notificationsCollection = firestoreDb.Collection("notifications");
            _gitHubService = gitHubService;
        }

        // ---------------------------
        // Activate beneficiary (after admin approval)
        // ---------------------------
        [HttpPost("activate/{beneficiaryId}")]
        public async Task<IActionResult> Activate(string beneficiaryId)
        {
            var docRef = _beneficiariesCollection.Document(beneficiaryId);
            var snapshot = await docRef.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Beneficiary not found");

            try
            {
                var beneficiary = snapshot.ConvertTo<Beneficiary>();
                beneficiary.Status = "Active";
                beneficiary.UpdatedDate = DateTime.UtcNow;

                await docRef.SetAsync(beneficiary, SetOptions.MergeAll);
                
                // Also update user status
                var usersCollection = _beneficiariesCollection.Database.Collection("users");
                var userDoc = usersCollection.Document(beneficiaryId);
                var userSnapshot = await userDoc.GetSnapshotAsync();
                if (userSnapshot.Exists)
                {
                    var user = userSnapshot.ConvertTo<Users>();
                    user.IsActive = "Active";
                    user.LastUpdatedAt = DateTime.UtcNow;
                    await userDoc.SetAsync(user, SetOptions.MergeAll);
                }

                // Send notification
                await _notificationsCollection.AddAsync(new Notification
                {
                    UserId = beneficiary.OwnerId,
                    Title = "Beneficiary Activated",
                    Message = $"Beneficiary {beneficiary.Relation} is now active.",
                    Status = "Unread",
                    CreatedAt = DateTime.UtcNow
                });

                return Ok(beneficiary);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }

        // ---------------------------
        // Get beneficiary status (without revealing sensitive info)
        // ---------------------------
        [HttpGet("{beneficiaryId}/status")]
        public async Task<IActionResult> GetStatus(string beneficiaryId)
        {
            try
            {
                var userDoc = await _beneficiariesCollection.Document(beneficiaryId).GetSnapshotAsync();
                if (!userDoc.Exists)
                {
                    // Check in users collection
                    var usersCollection = _beneficiariesCollection.Database.Collection("users");
                    var userSnapshot = await usersCollection.Document(beneficiaryId).GetSnapshotAsync();
                    if (!userSnapshot.Exists || userSnapshot.ConvertTo<Users>().Role != "Beneficiary")
                        return NotFound("User not found");
                        
                    return Ok(new { status = "Dormant", hasInheritance = false });
                }

                var beneficiary = userDoc.ConvertTo<Beneficiary>();
                var actualStatus = string.IsNullOrEmpty(beneficiary.Status) ? "Active" : beneficiary.Status;
                return Ok(new { 
                    status = actualStatus,
                    hasInheritance = actualStatus == "Active"
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }

        // ---------------------------
        // Get all assets assigned to beneficiary
        // Only if status = Active
        // ---------------------------
        [HttpGet("{beneficiaryId}/assets")]
        public async Task<IActionResult> GetAssets(string beneficiaryId)
        {
            var beneficiaryDoc = await _beneficiariesCollection.Document(beneficiaryId).GetSnapshotAsync();
            if (!beneficiaryDoc.Exists) return NotFound("Beneficiary not found");

            var beneficiary = beneficiaryDoc.ConvertTo<Beneficiary>();
            var actualStatus = string.IsNullOrEmpty(beneficiary.Status) ? "Active" : beneficiary.Status;
            if (actualStatus != "Active")
                return Unauthorized("Beneficiary not active yet");

            var snapshot = await _assetsCollection.WhereEqualTo("BeneficiaryId", beneficiaryId).GetSnapshotAsync();
            var assets = snapshot.Documents.Select(d => {
                var asset = d.ConvertTo<Assets>();
                asset.Id = d.Id;
                return asset;
            }).ToList();
            return Ok(assets);
        }

        // ---------------------------
        // Update beneficiary profile
        // ---------------------------
        [HttpPut("{beneficiaryId}/profile")]
        public async Task<IActionResult> UpdateProfile(string beneficiaryId, [FromBody] Users updated)
        {
            if (string.IsNullOrWhiteSpace(beneficiaryId))
                return BadRequest("Beneficiary ID is required");
                
            if (updated == null)
                return BadRequest("Profile data is required");
                
            try
            {
                var usersCollection = _beneficiariesCollection.Database.Collection("users");
                var userDoc = usersCollection.Document(beneficiaryId);
                var snapshot = await userDoc.GetSnapshotAsync();
                if (!snapshot.Exists) return NotFound("Beneficiary not found");

                var user = snapshot.ConvertTo<Users>();
                user.FullName = updated.FullName?.Trim();
                user.Email = updated.Email?.Trim();
                user.PhoneNumber = updated.PhoneNumber?.Trim();
                user.LastUpdatedAt = DateTime.UtcNow;
                
                await userDoc.SetAsync(user, SetOptions.MergeAll);
                
                // Also update beneficiary record if exists
                var beneficiaryDoc = _beneficiariesCollection.Document(beneficiaryId);
                var beneficiarySnapshot = await beneficiaryDoc.GetSnapshotAsync();
                if (beneficiarySnapshot.Exists)
                {
                    var beneficiary = beneficiarySnapshot.ConvertTo<Beneficiary>();
                    beneficiary.Name = user.FullName;
                    beneficiary.Email = user.Email;
                    beneficiary.PhoneNumber = user.PhoneNumber;
                    beneficiary.UpdatedDate = DateTime.UtcNow;
                    await beneficiaryDoc.SetAsync(beneficiary, SetOptions.MergeAll);
                }
                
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
        // Get notifications for beneficiary
        // ---------------------------
        [HttpGet("{beneficiaryId}/notifications")]
        public async Task<IActionResult> GetNotifications(string beneficiaryId)
        {
            var snapshot = await _notificationsCollection
                .WhereEqualTo("UserId", (beneficiaryId))
                .OrderByDescending("CreatedAt")
                .GetSnapshotAsync();

            var notifications = snapshot.Documents.Select(d => d.ConvertTo<Notification>()).ToList();
            return Ok(notifications);
        }

        // ---------------------------
        // Get documents for beneficiary's inherited assets
        // ---------------------------
        [HttpGet("{beneficiaryId}/documents")]
        public async Task<IActionResult> GetBeneficiaryDocuments(string beneficiaryId)
        {
            try
            {
                var beneficiaryDoc = await _beneficiariesCollection.Document(beneficiaryId).GetSnapshotAsync();
                if (!beneficiaryDoc.Exists) return NotFound("Beneficiary not found");

                var beneficiary = beneficiaryDoc.ConvertTo<Beneficiary>();
                var actualStatus = string.IsNullOrEmpty(beneficiary.Status) ? "Active" : beneficiary.Status;
                if (actualStatus != "Active")
                    return Unauthorized("Beneficiary not active yet");

                // Get assets assigned to this beneficiary
                var assetsSnapshot = await _assetsCollection.WhereEqualTo("BeneficiaryId", beneficiaryId).GetSnapshotAsync();
                var assets = assetsSnapshot.Documents.Select(d => {
                    var asset = d.ConvertTo<Assets>();
                    asset.Id = d.Id;
                    return asset;
                }).ToList();

                // Return all assets with their documents (if any)
                var allDocuments = new List<object>();
                var documentsCollection = _beneficiariesCollection.Database.Collection("documents");
                
                foreach (var asset in assets)
                {
                    var docsSnapshot = await documentsCollection
                        .WhereEqualTo("AssetId", asset.Id)
                        .GetSnapshotAsync();
                    
                    if (docsSnapshot.Documents.Any())
                    {
                        var assetDocs = docsSnapshot.Documents.Select(d => {
                            var doc = d.ConvertTo<Documents>();
                            return new {
                                id = d.Id,
                                fileName = asset.Title,
                                fileSize = doc.FileSize,
                                fileType = asset.AssetType,
                                uploadedDate = doc.UploadedDate,
                                fileUrl = $"http://localhost:5005/api/File/{d.Id}",
                                assetTitle = asset.Description
                            };
                        }).ToList();
                        allDocuments.AddRange(assetDocs);
                    }
                    else
                    {
                        // Add asset even if no documents
                        allDocuments.Add(new {
                            id = asset.Id,
                            fileName = asset.Title,
                            fileSize = 0,
                            fileType = asset.AssetType,
                            uploadedDate = asset.CreatedDate,
                            fileUrl = "",
                            assetTitle = asset.Description
                        });
                    }
                }

                return Ok(allDocuments);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Error fetching documents");
            }
        }

        // ---------------------------
        // Upload death proof documents
        // ---------------------------
        [HttpPost("{beneficiaryId}/upload-death-proof")]
        public async Task<IActionResult> UploadDeathProofDocuments(string beneficiaryId, IFormFile Document, IFormFile GovtID)
        {
            if (Document == null || GovtID == null)
                return BadRequest("Both death certificate and government ID are required");

            var allowedTypes = new[] { "image/jpeg", "image/jpg", "image/png", "application/pdf" };
            var files = new[] { Document, GovtID };
            foreach (var file in files)
            {
                if (!allowedTypes.Contains(file.ContentType.ToLower()) || file.Length > 5 * 1024 * 1024)
                    return BadRequest("Only JPG, PNG, PDF files under 5MB allowed");
            }

            try
            {
                var beneficiaryDoc = await _beneficiariesCollection.Document(beneficiaryId).GetSnapshotAsync();
                if (!beneficiaryDoc.Exists) return NotFound("Beneficiary not found");
                
                var beneficiary = beneficiaryDoc.ConvertTo<Beneficiary>();
                var deathProofsCollection = _beneficiariesCollection.Database.Collection("deathProofs");
                var documentsCollection = _beneficiariesCollection.Database.Collection("documents");

                // Create death proof record
                var deathProof = new DeathProof
                {
                    BeneficiaryId = beneficiaryId,
                    OwnerId = beneficiary.OwnerId,
                    UploadUserId = beneficiaryId,
                    Status = "Pending",
                    CreatedAt = DateTime.UtcNow,
                    SubmittedAt = DateTime.UtcNow
                };

                var deathProofRef = await deathProofsCollection.AddAsync(deathProof);
                var deathProofId = deathProofRef.Id;

                // Upload documents
                foreach (var file in files)
                {
                    if (_gitHubService == null)
                        return StatusCode(503, "GitHub service unavailable");
                        
                    using var stream = file.OpenReadStream();
                    var fileBytes = new byte[file.Length];
                    await stream.ReadAsync(fileBytes, 0, (int)file.Length);

                    var uploadResult = await _gitHubService.UploadImageAsync(fileBytes, file.FileName);

                    var document = new Documents
                    {
                        DeathProofId = deathProofId,
                        FileName = file.FileName,
                        FileUrl = uploadResult.fileUrl,
                        FileType = file.ContentType,
                        FileSize = file.Length,
                        UploadedDate = DateTime.UtcNow,
                        GitHubPath = uploadResult.gitHubPath,
                        UploadDate = uploadResult.uploadDate,
                        UniqueId = uploadResult.uniqueId
                    };

                    await documentsCollection.AddAsync(document);
                }

                return Ok(new { message = "Death proof documents uploaded successfully", deathProofId });
            }
            catch (Exception ex)
            {
                return StatusCode(500, $"Upload failed: {ex.Message}");
            }
        }

        // ---------------------------
        // Serve document file for beneficiary
        // ---------------------------
        [HttpGet("{beneficiaryId}/documents/{documentId}/file")]
        public async Task<IActionResult> GetDocumentFile(string beneficiaryId, string documentId)
        {
            try
            {
                var beneficiaryDoc = await _beneficiariesCollection.Document(beneficiaryId).GetSnapshotAsync();
                if (!beneficiaryDoc.Exists) return NotFound("Beneficiary not found");

                var beneficiary = beneficiaryDoc.ConvertTo<Beneficiary>();
                var actualStatus = string.IsNullOrEmpty(beneficiary.Status) ? "Active" : beneficiary.Status;
                if (actualStatus != "Active")
                    return Unauthorized("Beneficiary not active yet");

                var documentsCollection = _beneficiariesCollection.Database.Collection("documents");
                var docRef = documentsCollection.Document(documentId);
                var snapshot = await docRef.GetSnapshotAsync();
                if (!snapshot.Exists) return NotFound("Document not found");
                
                var document = snapshot.ConvertTo<Documents>();
                
                // Try GitHub API first
                if (_gitHubService != null && !string.IsNullOrEmpty(document.GitHubPath))
                {
                    var fileBytes = await _gitHubService.GetFileContentAsync(document.GitHubPath);
                    if (fileBytes != null)
                    {
                        var contentType = document.FileType ?? "application/octet-stream";
                        Response.Headers.Add("Content-Disposition", "inline");
                        return File(fileBytes, contentType);
                    }
                }
                
                // Fallback: try clean URL
                if (!string.IsNullOrEmpty(document.FileUrl))
                {
                    var cleanUrl = document.FileUrl.Split('?')[0];
                    using var httpClient = new HttpClient();
                    httpClient.DefaultRequestHeaders.Add("User-Agent", "GuardianHug-App");
                    
                    var response = await httpClient.GetAsync(cleanUrl);
                    if (response.IsSuccessStatusCode)
                    {
                        var fileBytes = await response.Content.ReadAsByteArrayAsync();
                        var contentType = document.FileType ?? "application/octet-stream";
                        Response.Headers.Add("Content-Disposition", "inline");
                        return File(fileBytes, contentType);
                    }
                }
                
                return NotFound("File not found");
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Error serving file");
            }
        }

        // ---------------------------
        // Get death proof status
        // ---------------------------
        [HttpGet("{beneficiaryId}/death-proof/status")]
        public async Task<IActionResult> GetDeathProofStatus(string beneficiaryId)
        {
            var deathProofsCollection = _beneficiariesCollection.Database.Collection("deathProofs");
            var snapshot = await deathProofsCollection
                .WhereEqualTo("BeneficiaryId", beneficiaryId)
                .OrderByDescending("SubmittedAt")
                .Limit(1)
                .GetSnapshotAsync();

            if (!snapshot.Documents.Any())
                return Ok(new { status = "None", message = "No death proof submitted" });

            var deathProof = snapshot.Documents.First().ConvertTo<DeathProof>();
            return Ok(new { 
                status = deathProof.Status,
                submittedAt = deathProof.SubmittedAt,
                reviewedAt = deathProof.ReviewedAt,
                declineReason = deathProof.DeclineReason
            });
        }

        private bool IsValidFile(IFormFile file, string[] allowedExtensions, long maxSize)
        {
            if (file == null || file.Length == 0 || file.Length > maxSize)
                return false;

            var extension = Path.GetExtension(file.FileName)?.ToLowerInvariant();
            return allowedExtensions.Contains(extension);
        }


    }
}