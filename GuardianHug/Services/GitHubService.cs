using System.Net.Http.Headers;
using System.Text;
using Newtonsoft.Json;

namespace GuardianHug.Services
{
    public class GitHubService
{
    private readonly HttpClient _client;
    private readonly string _repoOwner;
    private readonly string _repoName;
    private readonly string _token;

    public GitHubService(IConfiguration config)
    {
        _client = new HttpClient();
        _repoOwner = config["GitHub:Owner"] ?? "krisharitika";
        _repoName = config["GitHub:Repo"] ?? "GuardianHug";
        _token = Environment.GetEnvironmentVariable("GITHUB_TOKEN") ?? config["GitHub:Token"];
        
        Console.WriteLine($"GitHub Config - Owner: {_repoOwner}, Repo: {_repoName}, Token: {(_token?.Length > 0 ? "SET" : "MISSING")}");
        
        if (string.IsNullOrEmpty(_token))
            throw new InvalidOperationException("GitHub token not configured");
            
        _client.DefaultRequestHeaders.UserAgent.Add(
            new System.Net.Http.Headers.ProductInfoHeaderValue("GuardianHug", "1.0"));
        _client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("token", _token);
    }

    public async Task<(string fileUrl, string gitHubPath, string uploadDate, string uniqueId)> UploadImageAsync(byte[] fileBytes, string fileName)
    {
        try
        {
            var uploadDate = DateTime.UtcNow.ToString("yyyy-MM-dd");
            var uniqueId = Guid.NewGuid().ToString();
            var sanitizedFileName = $"documents/{uploadDate}/{uniqueId}_{Path.GetFileName(fileName)}";
            string base64Content = Convert.ToBase64String(fileBytes);

            var payload = new
            {
                message = $"Upload document: {Path.GetFileName(fileName)}",
                content = base64Content,
                branch = "main"
            };

            string url = $"https://api.github.com/repos/{_repoOwner}/{_repoName}/contents/{sanitizedFileName}";
            var jsonPayload = new StringContent(JsonConvert.SerializeObject(payload), Encoding.UTF8, "application/json");

            Console.WriteLine($"Uploading to GitHub URL: {url}");
            var response = await _client.PutAsync(url, jsonPayload);
            Console.WriteLine($"GitHub response status: {response.StatusCode}");

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                Console.WriteLine($"GitHub API Error: {response.StatusCode} - {errorContent}");
                throw new Exception($"GitHub upload failed: {response.StatusCode} - {errorContent}");
            }
            
            var responseContent = await response.Content.ReadAsStringAsync();
            Console.WriteLine($"GitHub upload response: {responseContent}");

            // Use clean raw URL without token
            var fileUrl = $"https://raw.githubusercontent.com/{_repoOwner}/{_repoName}/main/{sanitizedFileName}";
            
            return (fileUrl, sanitizedFileName, uploadDate, uniqueId);
        }
        catch (Exception ex)
        {
            throw new Exception($"Failed to upload to GitHub: {ex.Message}");
        }
    }

    public async Task DeleteFileAsync(string fileUrl)
    {
        try
        {
            // Extract file path from GitHub URL
            // URL format: https://raw.githubusercontent.com/owner/repo/main/path/to/file
            var uri = new Uri(fileUrl);
            var pathParts = uri.AbsolutePath.Split('/');
            if (pathParts.Length < 5) throw new Exception("Invalid GitHub URL format");
            
            var filePath = string.Join("/", pathParts.Skip(4)); // Skip /owner/repo/main
            
            // Get file SHA first (required for deletion)
            string getUrl = $"https://api.github.com/repos/{_repoOwner}/{_repoName}/contents/{filePath}";
            var getResponse = await _client.GetAsync(getUrl);
            
            if (!getResponse.IsSuccessStatusCode)
            {
                Console.WriteLine($"File not found on GitHub: {filePath}");
                return; // File doesn't exist, consider it deleted
            }
            
            var fileInfo = JsonConvert.DeserializeObject<dynamic>(await getResponse.Content.ReadAsStringAsync());
            string sha = fileInfo.sha;
            
            // Delete the file
            var payload = new
            {
                message = $"Delete document: {Path.GetFileName(filePath)}",
                sha = sha,
                branch = "main"
            };
            
            string deleteUrl = $"https://api.github.com/repos/{_repoOwner}/{_repoName}/contents/{filePath}";
            var jsonPayload = new StringContent(JsonConvert.SerializeObject(payload), System.Text.Encoding.UTF8, "application/json");
            
            var deleteResponse = await _client.SendAsync(new HttpRequestMessage(HttpMethod.Delete, deleteUrl) { Content = jsonPayload });
            
            if (!deleteResponse.IsSuccessStatusCode)
            {
                var errorContent = await deleteResponse.Content.ReadAsStringAsync();
                Console.WriteLine($"GitHub delete failed: {deleteResponse.StatusCode} - {errorContent}");
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Failed to delete from GitHub: {ex.Message}");
            // Don't throw - we still want to delete from database even if GitHub delete fails
        }
    }

    public async Task<byte[]> GetFileContentAsync(string filePath)
    {
        try
        {
            string url = $"https://api.github.com/repos/{_repoOwner}/{_repoName}/contents/{filePath}";
            var response = await _client.GetAsync(url);
            
            if (!response.IsSuccessStatusCode)
            {
                Console.WriteLine($"GitHub API failed: {response.StatusCode}");
                return null;
            }
            
            var responseContent = await response.Content.ReadAsStringAsync();
            var fileInfo = JsonConvert.DeserializeObject<dynamic>(responseContent);
            
            if (fileInfo?.content == null) return null;
            
            string base64Content = fileInfo.content.ToString().Replace("\n", "").Replace("\r", "");
            return Convert.FromBase64String(base64Content);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Error getting file content: {ex.Message}");
            return null;
        }
    }

    public void Dispose()
    {
        _client?.Dispose();
    }
    }
}
