using System;
using Google.Cloud.Firestore;

namespace GuardianHug.Models
{
    [FirestoreData]
    public class InheritanceRules
    {
        [FirestoreProperty] public string Id { get; set; }

        [FirestoreProperty]
        public string AssetId { get; set; }

        [FirestoreProperty]
        public string BeneficiaryId { get; set; }

        [FirestoreProperty]
        public string Condition { get; set; }

        [FirestoreProperty]
        public DateTime AccessTime { get; set; }

        [FirestoreProperty]
        public string IPAddress { get; set; }

        [FirestoreProperty]
        public string DeviceInfo { get; set; }

        [FirestoreProperty]
        public DateTime CreatedAt { get; set; }
    }
}
