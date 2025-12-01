using Google.Cloud.Firestore;
using Microsoft.AspNetCore.Mvc;
using GuardianHug.Models;
using GuardianHug.Services;

namespace GuardianHug.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FileController : ControllerBase
    {
        private readonly CollectionReference _documentsCollection;
        private readonly DocumentService? _documentService;
        private readonly GitHubService? _gitHubService;

        public FileController(FirestoreDb firestoreDb, DocumentService? documentService = null, GitHubService? gitHubService = null)
        {
            _documentsCollection = firestoreDb?.Collection("documents");
            _documentService = documentService;
            _gitHubService = gitHubService;
        }
        
        [HttpGet("{documentId}")]
        public async Task<IActionResult> GetFile(string documentId)
        {
            try
            {
                if (_documentsCollection == null) return StatusCode(500, "Database service not available");
                
                var docRef = _documentsCollection.Document(documentId);
                var snapshot = await docRef.GetSnapshotAsync();
                if (!snapshot.Exists) return NotFound("Document not found in database");
                
                var document = snapshot.ConvertTo<Documents>();
                Console.WriteLine($"Document found: {document.FileName}, GitHubPath: {document.GitHubPath}");
                
                byte[] fileBytes;
                string gitHubPath = document.GitHubPath;
                
                // Extract GitHub path from URL if GitHubPath is null (for old documents)
                if (string.IsNullOrEmpty(gitHubPath) && !string.IsNullOrEmpty(document.FileUrl))
                {
                    var uri = new Uri(document.FileUrl);
                    var pathParts = uri.AbsolutePath.Split('/');
                    if (pathParts.Length >= 5) // /owner/repo/main/path...
                    {
                        gitHubPath = string.Join("/", pathParts.Skip(4)); // Skip /owner/repo/main
                        gitHubPath = gitHubPath.Split('?')[0]; // Remove query parameters
                        Console.WriteLine($"Extracted GitHub path: {gitHubPath}");
                    }
                }
                
                // Try to get file using GitHub API first
                if (_gitHubService != null && !string.IsNullOrEmpty(gitHubPath))
                {
                    fileBytes = await _gitHubService.GetFileContentAsync(gitHubPath);
                    if (fileBytes != null)
                    {
                        var contentType = document.FileType ?? "application/octet-stream";
                        Response.Headers.Add("Content-Disposition", "inline");
                        return File(fileBytes, contentType);
                    }
                }
                
                // Fallback: try clean raw URL without token
                if (!string.IsNullOrEmpty(document.FileUrl))
                {
                    var cleanUrl = document.FileUrl.Split('?')[0]; // Remove token
                    Console.WriteLine($"Trying clean URL: {cleanUrl}");
                    
                    using var httpClient = new HttpClient();
                    httpClient.DefaultRequestHeaders.Add("User-Agent", "GuardianHug-App");
                    
                    var response = await httpClient.GetAsync(cleanUrl);
                    if (response.IsSuccessStatusCode)
                    {
                        fileBytes = await response.Content.ReadAsByteArrayAsync();
                        var contentType2 = document.FileType ?? "application/octet-stream";
                        Response.Headers.Add("Content-Disposition", "inline");
                        return File(fileBytes, contentType2);
                    }
                }
                
                return NotFound("File not found on GitHub");

            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error serving file: {ex.Message}");
                Console.WriteLine($"Stack trace: {ex.StackTrace}");
                return StatusCode(500, $"Error serving file: {ex.Message}");
            }
        }

        [HttpGet("by-date/{uploadDate}")]
        public async Task<IActionResult> GetDocumentsByDate(string uploadDate)
        {
            try
            {
                if (_documentService == null) return StatusCode(500, "Document service not available");
                
                var documents = await _documentService.GetDocumentsByDate(uploadDate);
                return Ok(documents);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error getting documents by date: {ex.Message}");
                return StatusCode(500, "Error retrieving documents");
            }
        }

        [HttpGet("by-owner/{ownerId}")]
        public async Task<IActionResult> GetDocumentsByOwner(string ownerId)
        {
            try
            {
                if (_documentService == null) return StatusCode(500, "Document service not available");
                
                var documents = await _documentService.GetDocumentsByOwner(ownerId);
                return Ok(documents);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error getting documents by owner: {ex.Message}");
                return StatusCode(500, "Error retrieving documents");
            }
        }

        [HttpGet("by-unique-id/{uniqueId}")]
        public async Task<IActionResult> GetDocumentByUniqueId(string uniqueId)
        {
            try
            {
                if (_documentService == null) return StatusCode(500, "Document service not available");
                
                var document = await _documentService.GetDocumentByUniqueId(uniqueId);
                if (document == null) return NotFound("Document not found");
                
                return Ok(document);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error getting document by unique ID: {ex.Message}");
                return StatusCode(500, "Error retrieving document");
            }
        }
    }
}