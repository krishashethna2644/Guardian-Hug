using FirebaseAdmin;
using Google.Cloud.Firestore;
using Google.Apis.Auth.OAuth2;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Server.IIS;
using GuardianHug.Models;
using GuardianHug.Services;
using Microsoft.AspNetCore.RateLimiting;

var builder = WebApplication.CreateBuilder(args);

// Configure logging
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
if (builder.Environment.IsProduction())
{
    builder.Logging.SetMinimumLevel(LogLevel.Warning);
}
else
{
    builder.Logging.SetMinimumLevel(LogLevel.Information);
}

// ----------------------------
// Configure CORS for Vite Frontend
// ----------------------------
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend",
        policy =>
        {
            policy.AllowAnyOrigin()
                  .AllowAnyMethod()
                  .AllowAnyHeader();
        });
});

// ----------------------------
// Initialize Firebase Admin
// ----------------------------
try
{
    var firebaseJsonPath = Environment.GetEnvironmentVariable("FIREBASE_SERVICE_ACCOUNT_PATH") 
        ?? Path.Combine(Directory.GetCurrentDirectory(), "Firebase", "firebase-adminsdk.json");
        
    if (File.Exists(firebaseJsonPath))
    {
        FirebaseApp.Create(new FirebaseAdmin.AppOptions
        {
            Credential = GoogleCredential.FromFile(firebaseJsonPath)
        });

        Environment.SetEnvironmentVariable("GOOGLE_APPLICATION_CREDENTIALS", firebaseJsonPath);
        var firestoreDb = FirestoreDb.Create("guardianhug");
        builder.Services.AddSingleton(firestoreDb);
    }
    else
    {
        Console.WriteLine("Warning: Firebase configuration not found. Some features may not work.");
        // Add a dummy Firestore service to prevent DI errors
        builder.Services.AddSingleton<FirestoreDb>(provider => null);
    }
}
catch (Exception ex)
{
    Console.WriteLine($"Warning: Firebase initialization failed: {ex.Message}");
    builder.Services.AddSingleton<FirestoreDb>(provider => null);
}

// ----------------------------
// Add services
// ----------------------------
builder.Services.AddControllers(options =>
{
    options.ModelValidatorProviders.Clear();
});

// Configure request timeout
builder.Services.Configure<IISServerOptions>(options =>
{
    options.MaxRequestBodySize = 10 * 1024 * 1024; // 10MB
});

// Add health checks
builder.Services.AddHealthChecks();

// Add rate limiting
builder.Services.AddRateLimiter(options =>
{
    options.AddFixedWindowLimiter("AuthPolicy", opt =>
    {
        opt.PermitLimit = 5;
        opt.Window = TimeSpan.FromMinutes(1);
        opt.QueueProcessingOrder = System.Threading.RateLimiting.QueueProcessingOrder.OldestFirst;
        opt.QueueLimit = 2;
    });
});

builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new Microsoft.OpenApi.Models.OpenApiInfo
    {
        Title = "GuardianHug API",
        Version = "v1",
        Description = "Digital Inheritance Management System API",
        Contact = new Microsoft.OpenApi.Models.OpenApiContact
        {
            Name = "GuardianHug Support",
            Email = "support@guardianhug.com"
        }
    });
    
    // Handle file uploads
    c.OperationFilter<SwaggerFileOperationFilter>();
    
    // Add security definition
    c.AddSecurityDefinition("Bearer", new Microsoft.OpenApi.Models.OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme",
        Name = "Authorization",
        In = Microsoft.OpenApi.Models.ParameterLocation.Header,
        Type = Microsoft.OpenApi.Models.SecuritySchemeType.ApiKey
    });
});

// Register email service
builder.Services.AddSingleton<EmailService>();

// Register GitHubService as optional - always register even if null
builder.Services.AddSingleton<GitHubService>(provider =>
{
    try
    {
        var config = provider.GetRequiredService<IConfiguration>();
        return new GitHubService(config);
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Warning: GitHubService initialization failed: {ex.Message}. GitHub uploads will be disabled.");
        return null;
    }
});

// Register DocumentService
builder.Services.AddScoped<DocumentService>();

// Register AuditService
builder.Services.AddScoped<AuditService>();
builder.Services.AddHttpContextAccessor();

var app = builder.Build();

// ----------------------------
// Configure middleware
// ----------------------------
if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();
    app.UseSwagger();
    app.UseSwaggerUI();
}
else
{
    app.UseExceptionHandler("/Error");
}
app.UseCors("AllowFrontend");

// Add security headers and request ID
app.Use(async (context, next) =>
{
    var requestId = Guid.NewGuid().ToString();
    context.Response.Headers["X-Request-ID"] = requestId;
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["X-XSS-Protection"] = "1; mode=block";
    await next();
});

if (!app.Environment.IsDevelopment())
{
    app.UseHsts();
}

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}
app.UseRateLimiter();
app.UseAuthorization();
app.MapControllers();
app.MapHealthChecks("/health");

app.Run();
