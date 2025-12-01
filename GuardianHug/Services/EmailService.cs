using System.Net;
using System.Net.Mail;

namespace GuardianHug.Services
{
    public class EmailService
{
    private readonly IConfiguration _configuration;

    public EmailService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public async Task<bool> SendEmailAsync(string email, string subject, string message)
    {
        try
        {
            var smtpHost = _configuration["Email:SmtpHost"];
            var smtpPort = int.Parse(_configuration["Email:SmtpPort"] ?? "587");
            var smtpUser = _configuration["Email:SmtpUser"];
            var smtpPass = _configuration["Email:SmtpPass"];
            
            // Debug configuration values
            Console.WriteLine($"SMTP Config - Host: '{smtpHost}', User: '{smtpUser}', Pass: '{(string.IsNullOrEmpty(smtpPass) ? "EMPTY" : "SET")}'");
            Console.WriteLine($"Sending email to {email}: {subject}");
            
            if (string.IsNullOrWhiteSpace(smtpHost) || string.IsNullOrWhiteSpace(smtpUser) || string.IsNullOrWhiteSpace(smtpPass))
            {
                Console.WriteLine("Email service not configured - using console output");
                Console.WriteLine($"\n=== EMAIL OUTPUT ===\nTo: {email}\nSubject: {subject}\nMessage: {message}\n==================\n");
                return true; // Return true for demo when not configured
            }
            
            using var client = new SmtpClient(smtpHost, smtpPort);
            client.EnableSsl = true;
            client.Credentials = new NetworkCredential(smtpUser, smtpPass);
            
            var mailMessage = new MailMessage
            {
                From = new MailAddress(smtpUser, "GuardianHug"),
                Subject = subject,
                Body = message,
                IsBodyHtml = false
            };
            
            mailMessage.To.Add(email);
            await client.SendMailAsync(mailMessage);
            
            Console.WriteLine($"Email sent successfully to {email}");
            return true;
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Email sending failed: {ex.Message}");
            return false;
        }
    }
}
}