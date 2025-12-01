using Microsoft.AspNetCore.Mvc;
using GuardianHug.Services;

namespace GuardianHug.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuditController : ControllerBase
    {
        private readonly AuditService _auditService;

        public AuditController(AuditService auditService)
        {
            _auditService = auditService;
        }

        [HttpGet("user/{userId}")]
        public async Task<IActionResult> GetUserAuditLogs(string userId, [FromQuery] int limit = 50)
        {
            try
            {
                var logs = await _auditService.GetUserAuditLogsAsync(userId, limit);
                
                // If no logs exist, create a sample log to test the system
                if (logs.Count == 0)
                {
                    await _auditService.LogAsync(userId, "Activity Logs Viewed", "Dashboard", userId, "User accessed activity logs tab");
                    logs = await _auditService.GetUserAuditLogsAsync(userId, limit);
                }
                
                return Ok(logs);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Error fetching audit logs");
            }
        }

        [HttpGet("user/all")]
        public async Task<IActionResult> GetAllAuditLogs([FromQuery] int limit = 100)
        {
            try
            {
                var logs = await _auditService.GetAllAuditLogsAsync(limit);
                return Ok(logs);
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Error fetching all audit logs");
            }
        }

        [HttpPost("logout")]
        public async Task<IActionResult> LogLogout([FromBody] LogoutRequest request)
        {
            try
            {
                if (string.IsNullOrEmpty(request.UserId))
                    return BadRequest("User ID is required");

                await _auditService.LogAsync(request.UserId, "User Logout", "Users", request.UserId);
                return Ok(new { message = "Logout logged successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, "Error logging logout");
            }
        }
    }

    public class LogoutRequest
    {
        public string UserId { get; set; }
    }
}