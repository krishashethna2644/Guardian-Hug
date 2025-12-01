using System;
using Google.Cloud.Firestore;

namespace GuardianHug.Models
{
    [FirestoreData]
    public class Notification
    {
        [FirestoreProperty] public string Id { get; set; }

        [FirestoreProperty]
        public string UserId { get; set; }

        [FirestoreProperty]
        public string Title { get; set; }

        [FirestoreProperty]
        public string Message { get; set; }

        [FirestoreProperty]
        public string Status { get; set; } // e.g., Read, Sent, Pending

        [FirestoreProperty]
        public DateTime CreatedAt { get; set; }
    }
}
