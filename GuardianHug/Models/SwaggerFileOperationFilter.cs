using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;
using System.Reflection;

public class SwaggerFileOperationFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        var hasFormFile = context.MethodInfo.GetParameters()
            .Any(p => p.ParameterType == typeof(IFormFile) || 
                     p.GetCustomAttributes<Microsoft.AspNetCore.Mvc.FromFormAttribute>().Any());

        if (hasFormFile)
        {
            var properties = new Dictionary<string, OpenApiSchema>();
            
            foreach (var param in context.MethodInfo.GetParameters())
            {
                if (param.ParameterType == typeof(IFormFile))
                {
                    properties[param.Name] = new OpenApiSchema { Type = "string", Format = "binary" };
                }
                else if (param.GetCustomAttributes<Microsoft.AspNetCore.Mvc.FromFormAttribute>().Any())
                {
                    properties[param.Name] = new OpenApiSchema { Type = "string" };
                }
            }

            operation.RequestBody = new OpenApiRequestBody
            {
                Content = {
                    ["multipart/form-data"] = new OpenApiMediaType
                    {
                        Schema = new OpenApiSchema
                        {
                            Type = "object",
                            Properties = properties
                        }
                    }
                }
            };
            
            // Clear parameters that are now in the request body
            operation.Parameters?.Clear();
        }
    }
}
