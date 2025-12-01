using Google.Cloud.Firestore;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Linq;
using System.Threading.Tasks;
using GuardianHug.Models;

namespace GuardianHug.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AssetsController : ControllerBase
    {
        private readonly CollectionReference _assetsCollection;

        public AssetsController(FirestoreDb firestoreDb)
        {
            _assetsCollection = firestoreDb.Collection("assets");
        }

        [HttpPost("create")]
        public async Task<IActionResult> Create([FromBody] Assets asset)
        {
            var docRef = _assetsCollection.Document();
            asset.Id = docRef.Id;
            asset.CreatedDate = DateTime.UtcNow;
            asset.UpdatedDate = DateTime.UtcNow;

            await _assetsCollection.Document(asset.Id).SetAsync(asset);
            return Ok(asset);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(string id, [FromBody] Assets updatedAsset)
        {
            var docRef = _assetsCollection.Document(id);
            var snapshot = await docRef.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Asset not found");

            var existingAsset = snapshot.ConvertTo<Assets>();
            updatedAsset.Id = id;
            updatedAsset.CreatedDate = existingAsset.CreatedDate;
            updatedAsset.UpdatedDate = DateTime.UtcNow;
            
            await docRef.SetAsync(updatedAsset);
            return Ok(updatedAsset);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var docRef = _assetsCollection.Document(id);
            await docRef.DeleteAsync();
            return Ok(new { Message = "Asset deleted successfully" });
        }

        [HttpGet("owner/{ownerId}")]
        public async Task<IActionResult> GetByOwner(string ownerId)
        {
            var snapshot = await _assetsCollection.WhereEqualTo("OwnerId", ownerId).GetSnapshotAsync();
            var assets = snapshot.Documents.Select(d => d.ConvertTo<Assets>()).ToList();
            return Ok(assets);
        }
    }
}
