using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using FluentAssertions;
using LMS.Domain.Entities;
using LMS.Infrastructure.Security;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace LMS.UnitTests.Infrastructure;

public class TokenServiceTests
{
    [Fact]
    public void GenerateAccessToken_AddsOneClaimPerRole()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:SecretKey"] = new string('k', 64)
            })
            .Build();

        var token = new TokenService(configuration)
            .GenerateAccessToken(new User { Email = "a@example.test" }, new[] { "Admin", "Librarian" });

        new JwtSecurityTokenHandler().ReadJwtToken(token).Claims
            .Where(c => c.Type == ClaimTypes.Role)
            .Select(c => c.Value)
            .Should().BeEquivalentTo("Admin", "Librarian");
    }
}
