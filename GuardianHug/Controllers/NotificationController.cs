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
    public class NotificationController : ControllerBase
    {
        private readonly CollectionReference _notificationsCollection;

        public NotificationController(FirestoreDb firestoreDb)
        {
            _notificationsCollection = firestoreDb.Collection("notifications");
        }

        // ---------------------------
        // Get notifications for a user
        // ---------------------------
        [HttpGet("user/{userId}")]
        public async Task<IActionResult> GetNotifications(string userId)
        {
            var snapshot = await _notificationsCollection
                .WhereEqualTo("UserId", (userId))
                .OrderByDescending("CreatedAt")
                .GetSnapshotAsync();

            var notifications = snapshot.Documents.Select(d => d.ConvertTo<Notification>()).ToList();
            return Ok(notifications);
        }

        // ---------------------------
        // Mark notification as read
        // ---------------------------
        [HttpPut("{notificationId}/read")]
        public async Task<IActionResult> MarkAsRead(string notificationId)
        {
            var docRef = _notificationsCollection.Document(notificationId);
            var snapshot = await docRef.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Notification not found");

            var notification = snapshot.ConvertTo<Notification>();
            notification.Status = "Read";

            await docRef.SetAsync(notification, SetOptions.MergeAll);
            return Ok(notification);
        }

        // ---------------------------
        // Send a notification
        // ---------------------------
        [HttpPost("send")]
        public async Task<IActionResult> SendNotification([FromBody] Notification notification)
        {
            notification.CreatedAt = DateTime.UtcNow;
            notification.Status = "Unread";

            await _notificationsCollection.AddAsync(notification);
            return Ok(notification);
        }
    }
}
