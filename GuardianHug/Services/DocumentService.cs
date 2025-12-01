using Google.Cloud.Firestore;
using GuardianHug.Models;

namespace GuardianHug.Services
{
    public class DocumentService
    {
        private readonly CollectionReference _documentsCollection;
        private readonly GitHubService _gitHubService;

        public DocumentService(FirestoreDb firestoreDb, GitHubService gitHubService)
        {
            _documentsCollection = firestoreDb.Collection("documents");
            _gitHubService = gitHubService;
        }

        public async Task<string> UploadAndSaveDocument(byte[] fileBytes, string fileName, string ownerId, string? assetId = null, string? deathProofId = null)
        {
            var uploadResult = await _gitHubService.UploadImageAsync(fileBytes, fileName);
            
            var document = new Documents
            {
                Id = Guid.NewGuid().ToString(),
                AssetId = assetId,
                DeathProofId = deathProofId,
                OwnerId = ownerId,
                FileName = fileName,
                FileUrl = uploadResult.fileUrl,
                FileType = GetContentType(fileName),
                FileSize = fileBytes.Length,
                UploadedDate = DateTime.UtcNow,
                GitHubPath = uploadResult.gitHubPath,
                UploadDate = uploadResult.uploadDate,
                UniqueId = uploadResult.uniqueId
            };

            var docRef = await _documentsCollection.AddAsync(document);
            return docRef.Id;
        }

        public async Task<List<Documents>> GetDocumentsByDate(string uploadDate)
        {
            var snapshot = await _documentsCollection
                .WhereEqualTo("UploadDate", uploadDate)
                .GetSnapshotAsync();
            
            return snapshot.Documents.Select(d => d.ConvertTo<Documents>()).ToList();
        }

        public async Task<List<Documents>> GetDocumentsByOwner(string ownerId)
        {
            var snapshot = await _documentsCollection
                .WhereEqualTo("OwnerId", ownerId)
                .GetSnapshotAsync();
            
            return snapshot.Documents.Select(d => d.ConvertTo<Documents>()).ToList();
        }

        public async Task<Documents?> GetDocumentByUniqueId(string uniqueId)
        {
            var snapshot = await _documentsCollection
                .WhereEqualTo("UniqueId", uniqueId)
                .GetSnapshotAsync();
            
            return snapshot.Documents.FirstOrDefault()?.ConvertTo<Documents>();
        }

        private string GetContentType(string fileName)
        {
            var extension = Path.GetExtension(fileName).ToLowerInvariant();
            return extension switch
            {
                ".pdf" => "application/pdf",
                ".jpg" or ".jpeg" => "image/jpeg",
                ".png" => "image/png",
                _ => "application/octet-stream"
            };
        }
    }
}