using Google.Cloud.Firestore;
using Microsoft.AspNetCore.Mvc;
using System.Linq;
using System.Threading.Tasks;
using GuardianHug.Models;

namespace GuardianHug.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuditLogsController : ControllerBase
    {
        private readonly CollectionReference _auditCollection;

        public AuditLogsController(FirestoreDb firestoreDb)
        {
            _auditCollection = firestoreDb.Collection("auditLogs");
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var snapshot = await _auditCollection.GetSnapshotAsync();
            var logs = snapshot.Documents.Select(d => d.ConvertTo<AuditLogs>()).ToList();
            return Ok(logs);
        }

        [HttpPost("create")]
        public async Task<IActionResult> Create([FromBody] AuditLogs log)
        {
            await _auditCollection.AddAsync(log);
            return Ok(log);
        }
    }
}
