using GuardianHug.Models;
using Microsoft.EntityFrameworkCore;
using static GuardianHug.Models.Users;

namespace GuardianHug.Data
{
    public class AppDbContext:DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<Users> Users { get; set; }
        public DbSet<Assets> Assets { get; set; }
        public DbSet<Beneficiary> Beneficiaries { get; set; }
        public DbSet<DeathProof> DeathProofs { get; set; }
        public DbSet<Sessions> Sessions { get; set; }
        public DbSet<InheritanceRules> InheritanceRules { get; set; }
        public DbSet<Notification> Notifications { get; set; }
        public DbSet<AuditLogs> AuditLogs { get; set; }
        
    }
}
