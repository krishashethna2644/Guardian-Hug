using Google.Cloud.Firestore;
using System;

namespace GuardianHug.Models
{
    [FirestoreData] // Marks the class as Firestore-serializable
    public class Users
    {
        [FirestoreProperty] public string Id { get; set; } = string.Empty;
        [FirestoreProperty] public string Role { get; set; } = string.Empty;            // Owner / Beneficiary / Admin
        [FirestoreProperty] public string FullName { get; set; } = string.Empty;
        [FirestoreProperty] public string Email { get; set; } = string.Empty;
        [FirestoreProperty] public string PhoneNumber { get; set; } = string.Empty;

        [FirestoreProperty] public string PasswordHash { get; set; } = string.Empty;    // Hashed password
        [FirestoreProperty] public string IsActive { get; set; } = string.Empty;        // Active / Dormant / Pending
        [FirestoreProperty] public bool TwoFAEnabled { get; set; }      // 2FA enabled
        [FirestoreProperty] public DateTime CreatedAt { get; set; }     // UTC timestamp
        [FirestoreProperty] public DateTime LastUpdatedAt { get; set; } // UTC timestamp
        [FirestoreProperty] public DateTime LastLogin { get; set; }     // UTC timestamp

       
    }
}
