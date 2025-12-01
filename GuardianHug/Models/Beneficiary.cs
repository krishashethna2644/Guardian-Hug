using System;
using Google.Cloud.Firestore;

namespace GuardianHug.Models
{
    [FirestoreData]
    public class Beneficiary
    {
        [FirestoreProperty] public string Id { get; set; }
        [FirestoreProperty]
        public string OwnerId { get; set; }
        [FirestoreProperty]
        public string Name { get; set; }
        [FirestoreProperty]
        public string Email { get; set; }
        
        [FirestoreProperty]
        public string PhoneNumber { get; set; }

        [FirestoreProperty]
        public string Relation { get; set; }

        [FirestoreProperty]
        public string ConditionType { get; set; }

        [FirestoreProperty]
        public string ConditionValue { get; set; }

        [FirestoreProperty]
        public string Status { get; set; }

        [FirestoreProperty]
        public DateTime CreatedDate { get; set; }

        [FirestoreProperty]
        public DateTime UpdatedDate { get; set; }
    }
}
