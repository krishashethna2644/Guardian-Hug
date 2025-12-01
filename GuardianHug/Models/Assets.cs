using System;
using Google.Cloud.Firestore;

namespace GuardianHug.Models
{
    [FirestoreData]
    public class Assets
    {
        [FirestoreProperty] public string Id { get; set; }
        [FirestoreProperty]
        public string OwnerId { get; set; }

        [FirestoreProperty]
        public string AssetType { get; set; }

        [FirestoreProperty]
        public string Title { get; set; }

        [FirestoreProperty]
        public string Description { get; set; }

        [FirestoreProperty]
        public string DocumentPath { get; set; }

        [FirestoreProperty]
        public string BeneficiaryId { get; set; }

        [FirestoreProperty]
        public DateTime CreatedDate { get; set; } = DateTime.Now;

        [FirestoreProperty]
        public DateTime UpdatedDate { get; set; }
    }
}
