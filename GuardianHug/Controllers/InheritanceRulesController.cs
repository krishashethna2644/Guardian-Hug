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
    public class InheritanceRulesController : ControllerBase
    {
        private readonly CollectionReference _rulesCollection;

        public InheritanceRulesController(FirestoreDb firestoreDb)
        {
            _rulesCollection = firestoreDb.Collection("inheritanceRules");
        }

        [HttpPost("create")]
        public async Task<IActionResult> Create([FromBody] InheritanceRules rule)
        {
            rule.CreatedAt = DateTime.UtcNow;
            await _rulesCollection.AddAsync(rule);
            return Ok(rule);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(string id, [FromBody] InheritanceRules updatedRule)
        {
            var docRef = _rulesCollection.Document(id);
            var snapshot = await docRef.GetSnapshotAsync();
            if (!snapshot.Exists) return NotFound("Rule not found");

            await docRef.SetAsync(updatedRule, SetOptions.MergeAll);
            return Ok(updatedRule);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(string id)
        {
            var docRef = _rulesCollection.Document(id);
            await docRef.DeleteAsync();
            return Ok(new { Message = "Rule deleted successfully" });
        }

        [HttpGet("asset/{assetId}")]
        public async Task<IActionResult> GetByAsset(string assetId)
        {
            var snapshot = await _rulesCollection.WhereEqualTo("AssetId", assetId).GetSnapshotAsync();
            var rules = snapshot.Documents.Select(d => d.ConvertTo<InheritanceRules>()).ToList();
            return Ok(rules);
        }

        [HttpGet("beneficiary/{beneficiaryId}")]
        public async Task<IActionResult> GetByBeneficiary(string beneficiaryId)
        {
            var snapshot = await _rulesCollection.WhereEqualTo("BeneficiaryId", beneficiaryId).GetSnapshotAsync();
            var rules = snapshot.Documents.Select(d => d.ConvertTo<InheritanceRules>()).ToList();
            return Ok(rules);
        }
    }
}
