using System;
using Google.Cloud.Firestore;

namespace GuardianHug.Models
{
    [FirestoreData]
    public class AuditLogs
    {
        [FirestoreProperty] public string Id { get; set; }
        [FirestoreProperty]
        public string UserId { get; set; }

        [FirestoreProperty]
        public string Action { get; set; }

        [FirestoreProperty]
        public string Entity { get; set; }

        [FirestoreProperty]
        public int EntityId { get; set; }

        [FirestoreProperty]
        public string IPAddress { get; set; }

        [FirestoreProperty]
        public string DeviceInfo { get; set; }

        [FirestoreProperty]
        public bool IsTamperProof { get; set; }
        
        [FirestoreProperty]
        public string Details { get; set; }
        
        [FirestoreProperty]
        public string EntityDocumentId { get; set; }
        
        [FirestoreProperty]
        public DateTime Timestamp { get; set; }
    }
}
