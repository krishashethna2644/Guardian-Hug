using FirebaseAdmin;
using FirebaseAdmin.Auth;
using Google.Apis.Auth.OAuth2;
using System.IO;

public class FirebaseService
{
    private readonly FirebaseApp _app;

    public FirebaseService()
    {
        // Build full path to the JSON at runtime
        var filePath = Path.Combine(Directory.GetCurrentDirectory(), "Firebase", "firebase-adminsdk.json");

        _app = FirebaseApp.Create(new AppOptions()
        {
            Credential = GoogleCredential.FromFile(filePath)
        });
    }

    public FirebaseAuth GetAuth()
    {
        return FirebaseAuth.GetAuth(_app);
    }
}
