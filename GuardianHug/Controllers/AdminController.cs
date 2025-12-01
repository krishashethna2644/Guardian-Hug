using Google.Cloud.Firestore;
using Microsoft.AspNetCore.Mvc;
using GuardianHug.Models;
using GuardianHug.Services;

namespace GuardianHug.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AdminController : ControllerBase
    {
        private readonly CollectionReference _deathProofsCollection;
        private readonly CollectionReference _documentsCollection;
        private readonly CollectionReference _beneficiariesCollection;
        private readonly CollectionReference _suspiciousCollection;
        private readonly CollectionReference _notificationsCollection;
        private readonly CollectionReference _usersCollection;
        private readonly EmailService _emailService;
        private readonly GitHubService? _gitHubService;
        private readonly AuditService? _auditService;

        public AdminController(FirestoreDb firestoreDb, EmailService emailService, GitHubService? gitHubService = null, AuditService? auditService = null)
        {
            _deathProofsCollection = firestoreDb.Collection("deathProofs");
            _documentsCollection = firestoreDb.Collection("documents");
            _beneficiariesCollection = firestoreDb.Collection("beneficiaries");
            _suspiciousCollection = firestoreDb.Collection("suspiciousActivities");
            _notificationsCollection = firestoreDb.Collection("notifications");
            _usersCollection = firestoreDb.Collection("users");
            _emailService = emailService;
            _gitHubService = gitHubService;
            _auditService = auditService;
        }

        // Get all pending death proofs
        [HttpGet("death-proofs/pending")]
        public async Task<IActionResult> GetPendingDeathProofs()
        {
            var snapshot = await _deathProofsCollection
                .WhereEqualTo("Status", "Pending")
                .GetSnapshotAsync();

            var deathProofsWithNames = new List<object>();

            foreach (var d in snapshot.Documents)
            {
                var proof = d.ConvertTo<DeathProof>();
                proof.Id = d.Id;

                // Get beneficiary name
                var beneficiaryDoc = await _usersCollection.Document(proof.BeneficiaryId).GetSnapshotAsync();
                var beneficiaryName = beneficiaryDoc.Exists ? beneficiaryDoc.ConvertTo<Users>().FullName : "Unknown";

                // Get owner name
                string ownerName = "Unknown";
                if (!string.IsNullOrEmpty(proof.OwnerId))
                {
                    var ownerDoc = await _usersCollection.Document(proof.OwnerId).GetSnapshotAsync();
                    ownerName = ownerDoc.Exists ? ownerDoc.ConvertTo<Users>().FullName : "Unknown";
                }

                deathProofsWithNames.Add(new
                {
                    proof.Id,
                    proof.BeneficiaryId,
                    BeneficiaryName = beneficiaryName,
                    proof.OwnerId,
                    OwnerName = ownerName,
                    proof.DocumentPath,
                    proof.GovtIDPath,
                    proof.Status,
                    proof.CreatedAt,
                    proof.SubmittedAt,
                    proof.ReviewedAt,
                    proof.ReviewedBy,
                    proof.DeclineReason
                });
            }

            return Ok(deathProofsWithNames);
        }

        // Get death proof documents
        [HttpGet("death-proofs/{deathProofId}/documents")]
        public async Task<IActionResult> GetDeathProofDocuments(string deathProofId)
        {
            var snapshot = await _documentsCollection
                .WhereEqualTo("DeathProofId", deathProofId)
                .GetSnapshotAsync();

            var documents = snapshot.Documents.Select(d => {
                var doc = d.ConvertTo<Documents>();
                doc.Id = d.Id;
                return doc;
            }).ToList();

            return Ok(documents);
        }

        // Approve death proof
        [HttpPost("death-proofs/{deathProofId}/approve")]
        public async Task<IActionResult> ApproveDeathProof(string deathProofId, [FromHeader(Name = "X-User-Id")] string adminId)
        {
            var deathProofDoc = _deathProofsCollection.Document(deathProofId);
            var snapshot = await deathProofDoc.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Death proof not found");

            var deathProof = snapshot.ConvertTo<DeathProof>();
            deathProof.Status = "Approved";
            deathProof.ReviewedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Utc);
            deathProof.ReviewedBy = adminId;

            await deathProofDoc.SetAsync(deathProof, SetOptions.MergeAll);

            // Activate beneficiary
            var beneficiaryDoc = _beneficiariesCollection.Document(deathProof.BeneficiaryId);
            var beneficiarySnapshot = await beneficiaryDoc.GetSnapshotAsync();
            if (beneficiarySnapshot.Exists)
            {
                var beneficiary = beneficiarySnapshot.ConvertTo<Beneficiary>();
                beneficiary.Status = "Active";
                beneficiary.UpdatedDate = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Utc);
                await beneficiaryDoc.SetAsync(beneficiary, SetOptions.MergeAll);
                
                // Update user status
                var usersCollection = _beneficiariesCollection.Database.Collection("users");
                var userDoc = usersCollection.Document(deathProof.BeneficiaryId);
                var userSnapshot = await userDoc.GetSnapshotAsync();
                if (userSnapshot.Exists)
                {
                    var user = userSnapshot.ConvertTo<Users>();
                    user.IsActive = "Active";
                    user.LastUpdatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Utc);
                    await userDoc.SetAsync(user, SetOptions.MergeAll);
                }
                
                // Send approval email
                try
                {
                    await _emailService.SendEmailAsync(
                        beneficiary.Email,
                        "Death Proof Approved - GuardianHug",
                        $"Dear {beneficiary.Name},\n\nYour death proof has been approved. You now have access to your inherited assets.\n\nPlease log in to your account to view your inheritance.\n\nBest regards,\nGuardianHug Team"
                    );
                }
                catch (Exception emailEx)
                {
                    Console.WriteLine($"Failed to send approval email: {emailEx.Message}");
                }
            }

            // Audit log
            if (_auditService != null)
                await _auditService.LogAsync(adminId, "Approve Death Proof", "DeathProofs", deathProofId, $"Beneficiary: {deathProof.BeneficiaryId}");

            return Ok(new { message = "Death proof approved and beneficiary activated" });
        }

        // Decline death proof
        [HttpPost("death-proofs/{deathProofId}/decline")]
        public async Task<IActionResult> DeclineDeathProof(string deathProofId, [FromBody] DeclineRequest request, [FromHeader(Name = "X-User-Id")] string adminId)
        {
            var deathProofDoc = _deathProofsCollection.Document(deathProofId);
            var snapshot = await deathProofDoc.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Death proof not found");

            var deathProof = snapshot.ConvertTo<DeathProof>();
            deathProof.Status = "Declined";
            deathProof.ReviewedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Utc);
            deathProof.ReviewedBy = adminId;
            deathProof.DeclineReason = request.Reason;

            await deathProofDoc.SetAsync(deathProof, SetOptions.MergeAll);

            // Add to suspicious activities
            var suspicious = new SuspiciousActivity
            {
                BeneficiaryId = deathProof.BeneficiaryId,
                OwnerId = deathProof.OwnerId,
                Description = $"Death proof declined: {request.Reason}",
                CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Utc)
            };

            await _suspiciousCollection.AddAsync(suspicious);

            // Get beneficiary email for notification
            var beneficiaryDoc = await _beneficiariesCollection.Document(deathProof.BeneficiaryId).GetSnapshotAsync();
            if (beneficiaryDoc.Exists)
            {
                var beneficiary = beneficiaryDoc.ConvertTo<Beneficiary>();
                
                // Send in-app notification
                await _notificationsCollection.AddAsync(new Notification
                {
                    UserId = deathProof.BeneficiaryId,
                    Title = "Death Proof Declined",
                    Message = $"Your death proof has been declined. Reason: {request.Reason}",
                    Status = "Unread",
                    CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Utc)
                });

                // Send email notification
                try
                {
                    await _emailService.SendEmailAsync(
                        beneficiary.Email,
                        "Death Proof Declined - GuardianHug",
                        $"Dear {beneficiary.Name},\n\nYour death proof submission has been declined.\n\nReason: {request.Reason}\n\nPlease review and resubmit with correct documentation.\n\nBest regards,\nGuardianHug Team"
                    );
                }
                catch (Exception emailEx)
                {
                    Console.WriteLine($"Failed to send email: {emailEx.Message}");
                }
            }

            // Audit log
            if (_auditService != null)
                await _auditService.LogAsync(adminId, "Decline Death Proof", "DeathProofs", deathProofId, $"Reason: {request.Reason}");

            return Ok(new { message = "Death proof declined and added to suspicious activities" });
        }

        // Get suspicious activities
        [HttpGet("suspicious-activities")]
        public async Task<IActionResult> GetSuspiciousActivities()
        {
            var snapshot = await _suspiciousCollection.GetSnapshotAsync();

            var activities = snapshot.Documents.Select(d => {
                var activity = d.ConvertTo<SuspiciousActivity>();
                activity.Id = d.Id;
                return activity;
            }).ToList();

            return Ok(activities);
        }

        // Serve death proof document file
        [HttpGet("death-proofs/documents/{documentId}/file")]
        public async Task<IActionResult> GetDeathProofDocumentFile(string documentId)
        {
            try
            {
                var docRef = _documentsCollection.Document(documentId);
                var snapshot = await docRef.GetSnapshotAsync();
                if (!snapshot.Exists) return NotFound("Document not found");
                
                var document = snapshot.ConvertTo<Documents>();
                
                byte[] fileBytes;
                string gitHubPath = document.GitHubPath;
                
                // Extract GitHub path from URL if GitHubPath is null (for old documents)
                if (string.IsNullOrEmpty(gitHubPath) && !string.IsNullOrEmpty(document.FileUrl))
                {
                    var uri = new Uri(document.FileUrl);
                    var pathParts = uri.AbsolutePath.Split('/');
                    if (pathParts.Length >= 5)
                    {
                        gitHubPath = string.Join("/", pathParts.Skip(4));
                        gitHubPath = gitHubPath.Split('?')[0];
                    }
                }
                
                // Try GitHub API first
                if (_gitHubService != null && !string.IsNullOrEmpty(gitHubPath))
                {
                    fileBytes = await _gitHubService.GetFileContentAsync(gitHubPath);
                    if (fileBytes != null)
                    {
                        var contentType = document.FileType ?? "application/octet-stream";
                        Response.Headers.Add("Content-Disposition", "inline");
                        return File(fileBytes, contentType);
                    }
                }
                
                // Fallback: try clean URL without token
                if (!string.IsNullOrEmpty(document.FileUrl))
                {
                    var cleanUrl = document.FileUrl.Split('?')[0];
                    using var httpClient = new HttpClient();
                    httpClient.DefaultRequestHeaders.Add("User-Agent", "GuardianHug-App");
                    
                    var response = await httpClient.GetAsync(cleanUrl);
                    if (response.IsSuccessStatusCode)
                    {
                        fileBytes = await response.Content.ReadAsByteArrayAsync();
                        var contentType = document.FileType ?? "application/octet-stream";
                        Response.Headers.Add("Content-Disposition", "inline");
                        return File(fileBytes, contentType);
                    }
                }
                
                return NotFound("File not found on GitHub");
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Error serving file");
            }
        }

        // ---------------------------
        // Get audit logs for admin
        // ---------------------------
        [HttpGet("audit-logs/{adminId}")]
        public async Task<IActionResult> GetAdminAuditLogs(string adminId, [FromQuery] int limit = 50)
        {
            try
            {
                if (_auditService == null) return StatusCode(500, "Audit service not available");
                
                var logs = await _auditService.GetUserAuditLogsAsync(adminId, limit);
                return Ok(logs);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Error fetching audit logs");
            }
        }

        // ---------------------------
        // Get all users
        // ---------------------------
        [HttpGet("users")]
        public async Task<IActionResult> GetAllUsers([FromHeader(Name = "X-User-Role")] string userRole = null)
        {
            try
            {
                var snapshot = await _usersCollection.GetSnapshotAsync();
                var users = snapshot.Documents.Select(d => d.ConvertTo<Users>()).ToList();
                return Ok(users);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }

        // ---------------------------
        // Get user by role
        // ---------------------------
        [HttpGet("users/role/{role}")]
        public async Task<IActionResult> GetUsersByRole(string role)
        {
            if (string.IsNullOrWhiteSpace(role))
                return BadRequest("Role is required");
                
            var validRoles = new[] { "Owner", "Beneficiary", "Admin" };
            if (!validRoles.Contains(role, StringComparer.OrdinalIgnoreCase))
                return BadRequest("Invalid role");
                
            try
            {
                var sanitizedRole = role.Trim();
                var snapshot = await _usersCollection.WhereEqualTo("Role", sanitizedRole).GetSnapshotAsync();
                var users = snapshot.Documents.Select(d => d.ConvertTo<Users>()).ToList();
                return Ok(users);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Internal server error");
            }
        }

        // ---------------------------
        // Get audit logs
        // ---------------------------
        [HttpGet("auditlogs")]
        public async Task<IActionResult> GetAuditLogs()
        {
            var auditCollection = _usersCollection.Database.Collection("auditLogs");
            var snapshot = await auditCollection.GetSnapshotAsync();
            var logs = snapshot.Documents.Select(d => d.ConvertTo<AuditLogs>()).ToList();
            return Ok(logs);
        }

        public class DeclineRequest
        {
            public string Reason { get; set; }
        }
    }
}