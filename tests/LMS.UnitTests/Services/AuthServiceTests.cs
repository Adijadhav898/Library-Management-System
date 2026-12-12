using FluentAssertions;
using LMS.Application.DTOs;
using LMS.Application.Interfaces;
using LMS.Application.Services;
using LMS.Domain.Entities;
using Moq;
using Xunit;

namespace LMS.UnitTests.Services;

public class AuthServiceTests
{
    private const string Password = "Correct-Horse-12";

    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<IRefreshTokenRepository> _refreshTokens = new();
    private readonly Mock<IRoleRepository> _roles = new();
    private readonly Mock<ITokenService> _tokens = new();
    private readonly AuthService _sut;

    public AuthServiceTests()
    {
        _tokens.Setup(t => t.GenerateRefreshToken()).Returns("refresh");
        _tokens.Setup(t => t.GenerateAccessToken(It.IsAny<User>(), It.IsAny<IEnumerable<string>>())).Returns("access");
        _sut = new AuthService(_users.Object, _refreshTokens.Object, _roles.Object, _tokens.Object);
    }

    private User GivenUser(bool isActive, params string[] roles)
    {
        var user = new User
        {
            Email = "staff@example.test",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(Password, 4),
            IsActive = isActive
        };
        _users.Setup(r => r.GetByEmailAsync(user.Email, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        _users.Setup(r => r.GetRolesAsync(user.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(roles.Select(name => new Role { Name = name }).ToList());
        return user;
    }

    [Fact]
    public async Task Login_InactiveUser_ReturnsNullAndIssuesNoToken()
    {
        var user = GivenUser(isActive: false, "Admin");

        var result = await _sut.LoginAsync(new LoginRequest { Email = user.Email, Password = Password });

        result.Should().BeNull();
        user.RefreshTokens.Should().BeEmpty();
        _tokens.Verify(t => t.GenerateAccessToken(It.IsAny<User>(), It.IsAny<IEnumerable<string>>()), Times.Never);
    }

    [Fact]
    public async Task Login_ActiveUser_PutsEveryRoleInTheToken()
    {
        var user = GivenUser(isActive: true, "Admin", "Librarian");

        var result = await _sut.LoginAsync(new LoginRequest { Email = user.Email, Password = Password });

        result.Should().NotBeNull();
        _tokens.Verify(t => t.GenerateAccessToken(
            user, It.Is<IEnumerable<string>>(r => r.SequenceEqual(new[] { "Admin", "Librarian" }))));
    }

    [Fact]
    public async Task Login_WrongPassword_ReturnsNull()
    {
        var user = GivenUser(isActive: true, "Admin");

        var result = await _sut.LoginAsync(new LoginRequest { Email = user.Email, Password = "wrong" });

        result.Should().BeNull();
    }
}
