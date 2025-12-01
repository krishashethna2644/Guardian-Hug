using Google.Cloud.Firestore;
using Microsoft.AspNetCore.Http;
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
    public class DeathProofController : ControllerBase
    {
        private readonly CollectionReference? _deathProofsCollection;
        private readonly CollectionReference? _notificationsCollection;
        private readonly CollectionReference? _auditCollection;
        private readonly GitHubService? _gitHubService;

        public DeathProofController(FirestoreDb? firestoreDb, GitHubService? gitHubService = null)
        {
            _deathProofsCollection = firestoreDb?.Collection("deathProofs");
            _notificationsCollection = firestoreDb?.Collection("notifications");
            _auditCollection = firestoreDb?.Collection("auditLogs");
            _gitHubService = gitHubService;
        }

        // ---------------------------
        // Submit death proof
        // ---------------------------
        [HttpPost("submit")]
        [RequestSizeLimit(10 * 1024 * 1024)] // 10MB limit
        [Consumes("multipart/form-data")]     // Important for Swagger
        public async Task<IActionResult> Submit([FromForm] DeathProofUploadDto dto)
        {
            if (_deathProofsCollection == null || _notificationsCollection == null || _auditCollection == null)
                return StatusCode(500, "Database service not available");

            if (dto == null)
                return BadRequest("Upload data is required");

            if (dto.Document == null || dto.GovtID == null)
                return BadRequest("Both death certificate and government ID are required");

            if (string.IsNullOrWhiteSpace(dto.BeneficiaryId) || string.IsNullOrWhiteSpace(dto.UploadUserId))
                return BadRequest("Beneficiary ID and Upload User ID are required");

            // Validate file types and sizes
            var allowedExtensions = new[] { ".pdf", ".jpg", ".jpeg", ".png" };
            var maxFileSize = 5 * 1024 * 1024; // 5MB

            if (!IsValidFile(dto.Document, allowedExtensions, maxFileSize) ||
                !IsValidFile(dto.GovtID, allowedExtensions, maxFileSize))
                return BadRequest("Invalid file type or size. Only PDF, JPG, JPEG, PNG files under 5MB are allowed");

            try
            {
                // Upload files to GitHub or local storage
                string docPath, idPath;

                if (_gitHubService != null)
                {
                    using (var docStream = new MemoryStream())
                    {
                        await dto.Document.CopyToAsync(docStream);
                        var docResult = await _gitHubService.UploadImageAsync(docStream.ToArray(), dto.Document.FileName);
                        docPath = docResult.fileUrl;
                    }

                    using (var idStream = new MemoryStream())
                    {
                        await dto.GovtID.CopyToAsync(idStream);
                        var idResult = await _gitHubService.UploadImageAsync(idStream.ToArray(), dto.GovtID.FileName);
                        idPath = idResult.fileUrl;
                    }
                }
                else
                {
                    docPath = $"documents/{Guid.NewGuid()}_{Path.GetFileName(dto.Document.FileName)}";
                    idPath = $"documents/{Guid.NewGuid()}_{Path.GetFileName(dto.GovtID.FileName)}";
                }

                var proof = new DeathProof
                {
                    BeneficiaryId = dto.BeneficiaryId,
                    UploadUserId = dto.UploadUserId,
                    DocumentPath = docPath,
                    GovtIDPath = idPath,
                    Status = "Pending",
                    CreatedAt = DateTime.UtcNow
                };

                var docRef = await _deathProofsCollection.AddAsync(proof);

                // Audit log
                await _auditCollection.AddAsync(new AuditLogs
                {
                    UserId = dto.UploadUserId,
                    Action = "Submitted Death Proof",
                    Entity = "DeathProofs",
                    EntityId = 0,
                    DeviceInfo = "N/A",
                    IPAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "Unknown",
                    IsTamperProof = true
                });

                // Notify admin
                await _notificationsCollection.AddAsync(new Notification
                {
                    UserId = "", // admin id for demo
                    Title = "New Death Proof Submitted",
                    Message = $"Beneficiary ID {dto.BeneficiaryId} submitted death proof.",
                    Status = "Unread",
                    CreatedAt = DateTime.UtcNow
                });

                return Ok(new { Message = "Death proof submitted successfully", Id = docRef.Id });
            }
            catch
            {
                return StatusCode(500, "Internal server error");
            }
        }

        // ---------------------------
        // Upload single file to GitHub
        // ---------------------------
        [HttpPost("upload")]
        [RequestSizeLimit(10 * 1024 * 1024)] // 10MB
        [Consumes("multipart/form-data")]     // Important for Swagger
        public async Task<IActionResult> UploadFile([FromForm] FileUploadDto dto)
        {
            if (dto.File == null || dto.File.Length == 0)
                return BadRequest("File is required");

            if (string.IsNullOrWhiteSpace(dto.UserId))
                return BadRequest("User ID is required");

            // Validate file
            var allowedExtensions = new[] { ".pdf", ".jpg", ".jpeg", ".png" };
            var maxFileSize = 5 * 1024 * 1024; // 5MB

            if (!IsValidFile(dto.File, allowedExtensions, maxFileSize))
                return BadRequest("Invalid file type or size. Only PDF, JPG, JPEG, PNG files under 5MB are allowed");

            try
            {
                if (_gitHubService == null)
                    return StatusCode(500, "File upload service not configured");

                using (var stream = new MemoryStream())
                {
                    await dto.File.CopyToAsync(stream);
                    var result = await _gitHubService.UploadImageAsync(stream.ToArray(), dto.File.FileName);

                    return Ok(new
                    {
                        message = "File uploaded successfully",
                        url = result.fileUrl,
                        fileName = dto.File.FileName,
                        gitHubPath = result.gitHubPath,
                        uploadDate = result.uploadDate,
                        uniqueId = result.uniqueId
                    });
                }
            }
            catch
            {
                return StatusCode(500, "File upload failed");
            }
        }

        // ---------------------------
        // Admin approve proof
        // ---------------------------
        [HttpPost("approve/{proofId}")]
        public async Task<IActionResult> Approve(string proofId, [FromQuery] string adminId)
        {
            if (_deathProofsCollection == null || _notificationsCollection == null || _auditCollection == null)
                return StatusCode(500, "Database service not available");

            var docRef = _deathProofsCollection.Document(proofId);
            var snapshot = await docRef.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Proof not found");

            var proof = snapshot.ConvertTo<DeathProof>();
            proof.Status = "Approved";
            proof.ReviewAdminId = adminId;
            proof.ReviewedAt = DateTime.UtcNow;

            await docRef.SetAsync(proof, SetOptions.MergeAll);

            // Notify beneficiary
            await _notificationsCollection.AddAsync(new Notification
            {
                UserId = proof.BeneficiaryId,
                Title = "Inheritance Access Granted",
                Message = "Your inheritance is now available after admin approval.",
                Status = "Unread",
                CreatedAt = DateTime.UtcNow
            });

            // Audit log
            await _auditCollection.AddAsync(new AuditLogs
            {
                UserId = adminId,
                Action = "Approved Death Proof",
                Entity = "DeathProofs",
                EntityId = 0,
                DeviceInfo = "N/A",
                IPAddress = "N/A",
                IsTamperProof = true
            });

            return Ok(proof);
        }

        // ---------------------------
        // Admin reject proof
        // ---------------------------
        [HttpPost("reject/{proofId}")]
        public async Task<IActionResult> Reject(string proofId, [FromQuery] string adminId, [FromQuery] string reason)
        {
            if (_deathProofsCollection == null || _notificationsCollection == null || _auditCollection == null)
                return StatusCode(500, "Database service not available");

            var docRef = _deathProofsCollection.Document(proofId);
            var snapshot = await docRef.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Proof not found");

            var proof = snapshot.ConvertTo<DeathProof>();
            proof.Status = "Rejected";
            proof.ReviewAdminId = adminId;
            proof.ReviewedAt = DateTime.UtcNow;
            proof.RejectionReason = reason;

            await docRef.SetAsync(proof, SetOptions.MergeAll);

            // Notify beneficiary
            await _notificationsCollection.AddAsync(new Notification
            {
                UserId = proof.BeneficiaryId,
                Title = "Inheritance Rejected",
                Message = $"Your inheritance claim was rejected: {reason}",
                Status = "Unread",
                CreatedAt = DateTime.UtcNow
            });

            // Audit log
            await _auditCollection.AddAsync(new AuditLogs
            {
                UserId = adminId,
                Action = "Rejected Death Proof",
                Entity = "DeathProofs",
                EntityId = 0,
                DeviceInfo = "N/A",
                IPAddress = "N/A",
                IsTamperProof = true
            });

            return Ok(proof);
        }

        // ---------------------------
        // Get pending proofs for admin
        // ---------------------------
        [HttpGet("pending")]
        public async Task<IActionResult> GetPending()
        {
            if (_deathProofsCollection == null)
                return StatusCode(500, "Database service not available");

            var snapshot = await _deathProofsCollection
                .WhereEqualTo("Status", "Pending")
                .GetSnapshotAsync();

            var list = snapshot.Documents.Select(d => d.ConvertTo<DeathProof>()).ToList();
            return Ok(list);
        }

        // ---------------------------
        // Helpers
        // ---------------------------
        private bool IsValidFile(IFormFile file, string[] allowedExtensions, long maxSize)
        {
            if (file == null || file.Length == 0 || file.Length > maxSize)
                return false;

            var extension = Path.GetExtension(file.FileName)?.ToLowerInvariant();
            return allowedExtensions.Contains(extension);
        }

        // ---------------------------
        // DTOs
        // ---------------------------
        public class FileUploadDto
        {
            [FromForm(Name = "file")]
            public IFormFile File { get; set; }

            [FromForm(Name = "userId")]
            public string UserId { get; set; }
        }

        public class DeathProofUploadDto
        {
            [FromForm(Name = "document")]
            public IFormFile Document { get; set; }

            [FromForm(Name = "govtID")]
            public IFormFile GovtID { get; set; }

            [FromForm(Name = "beneficiaryId")]
            public string BeneficiaryId { get; set; }

            [FromForm(Name = "uploadUserId")]
            public string UploadUserId { get; set; }
        }
    }
}
