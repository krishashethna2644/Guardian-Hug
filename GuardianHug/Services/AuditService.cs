using Google.Cloud.Firestore;
using GuardianHug.Models;
using Microsoft.AspNetCore.Http;

namespace GuardianHug.Services
{
    public class AuditService
    {
        private readonly CollectionReference _auditCollection;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public AuditService(FirestoreDb firestoreDb, IHttpContextAccessor httpContextAccessor)
        {
            _auditCollection = firestoreDb.Collection("auditLogs");
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task LogAsync(string userId, string action, string entity, string entityId = null, string details = null)
        {
            try
            {
                var httpContext = _httpContextAccessor.HttpContext;
                var ipAddress = "127.0.0.1";
                if (httpContext?.Connection?.RemoteIpAddress != null)
                {
                    var remoteIp = httpContext.Connection.RemoteIpAddress.ToString();
                    ipAddress = remoteIp == "::1" ? "127.0.0.1" : remoteIp;
                }

                var auditLog = new AuditLogs
                {
                    UserId = userId,
                    Action = action,
                    Entity = entity,
                    EntityId = 0, // Keep as int for compatibility
                    IPAddress = ipAddress,
                    DeviceInfo = httpContext?.Request?.Headers["User-Agent"].ToString() ?? "Unknown",
                    IsTamperProof = true,
                    Details = details,
                    EntityDocumentId = entityId,
                    Timestamp = DateTime.UtcNow
                };

                await _auditCollection.AddAsync(auditLog);
            }
            catch (Exception ex)
            {
                // Log error but don't throw to avoid breaking main operations
                Console.WriteLine($"Audit logging failed: {ex.Message}");
            }
        }

        public async Task<List<AuditLogs>> GetUserAuditLogsAsync(string userId, int limit = 50)
        {
            try
            {
                var snapshot = await _auditCollection
                    .WhereEqualTo("UserId", userId)
                    .GetSnapshotAsync();

                return snapshot.Documents.Select(d => {
                    var log = d.ConvertTo<AuditLogs>();
                    log.Id = d.Id;
                    return log;
                }).OrderByDescending(log => log.Timestamp).Take(limit).ToList();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Failed to fetch audit logs: {ex.Message}");
                return new List<AuditLogs>();
            }
        }

        public async Task<List<AuditLogs>> GetAllAuditLogsAsync(int limit = 100)
        {
            try
            {
                var snapshot = await _auditCollection.GetSnapshotAsync();

                return snapshot.Documents.Select(d => {
                    var log = d.ConvertTo<AuditLogs>();
                    log.Id = d.Id;
                    return log;
                }).OrderByDescending(log => log.Timestamp).Take(limit).ToList();
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Failed to fetch all audit logs: {ex.Message}");
                return new List<AuditLogs>();
            }
        }
    }
}