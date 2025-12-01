using System;
using Google.Cloud.Firestore;

namespace GuardianHug.Models
{
    [FirestoreData]
    public class Documents
    {
        [FirestoreProperty] public string? Id { get; set; }
        [FirestoreProperty] public string? AssetId { get; set; }
        [FirestoreProperty] public string? DeathProofId { get; set; }
        [FirestoreProperty] public string? OwnerId { get; set; }
        [FirestoreProperty] public string? FileName { get; set; }
        [FirestoreProperty] public string? FileUrl { get; set; }
        [FirestoreProperty] public string? FileType { get; set; }
        [FirestoreProperty] public long FileSize { get; set; }
        [FirestoreProperty] public DateTime UploadedDate { get; set; }
        [FirestoreProperty] public string? GitHubPath { get; set; }
        [FirestoreProperty] public string? UploadDate { get; set; }
        [FirestoreProperty] public string? UniqueId { get; set; }
    }
}