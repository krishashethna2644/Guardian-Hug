using Google.Cloud.Firestore;

namespace GuardianHug.Models
{
    [FirestoreData]
    public class SuspiciousActivity
    {
        [FirestoreProperty] public string Id { get; set; }
        [FirestoreProperty] public string BeneficiaryId { get; set; }
        [FirestoreProperty] public string OwnerId { get; set; }
        [FirestoreProperty] public string ActivityType { get; set; } = "Death Proof Declined";
        [FirestoreProperty] public string Description { get; set; }
        [FirestoreProperty] public DateTime CreatedAt { get; set; }
        [FirestoreProperty] public string Status { get; set; } = "Dormant";
    }
}