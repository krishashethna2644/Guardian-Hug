using Google.Cloud.Firestore;

namespace GuardianHug.Models
{
    [FirestoreData]
    public class DeathProof
    {
        [FirestoreProperty] public string Id { get; set; }
        [FirestoreProperty] public required string BeneficiaryId { get; set; }
        [FirestoreProperty] public string? OwnerId { get; set; }
        [FirestoreProperty] public string? UploadUserId { get; set; }
        [FirestoreProperty] public string? DocumentPath { get; set; }
        [FirestoreProperty] public string? GovtIDPath { get; set; }
        [FirestoreProperty] public string Status { get; set; } = "Pending";
        [FirestoreProperty] public DateTime CreatedAt { get; set; }
        [FirestoreProperty] public DateTime SubmittedAt { get; set; }
        [FirestoreProperty] public DateTime? ReviewedAt { get; set; }
        [FirestoreProperty] public string? ReviewedBy { get; set; }
        [FirestoreProperty] public string? ReviewAdminId { get; set; }
        [FirestoreProperty] public string? RejectionReason { get; set; }
        [FirestoreProperty] public string? DeclineReason { get; set; }
    }
}