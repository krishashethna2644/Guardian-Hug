using System;
using Google.Cloud.Firestore;

namespace GuardianHug.Models
{
    [FirestoreData]
    public class Sessions
    {
        [FirestoreProperty] public string Id { get; set; }

        [FirestoreProperty]
        public string UserId { get; set; }

        [FirestoreProperty]
        public string DeviceInfo { get; set; }

        [FirestoreProperty]
        public string IPAddress { get; set; }

        [FirestoreProperty]
        public DateTime LastActive { get; set; } = DateTime.Now;

        [FirestoreProperty]
        public bool IsRevoked { get; set; }
    }
}
