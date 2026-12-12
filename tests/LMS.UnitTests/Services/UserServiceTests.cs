using LMS.Application.Interfaces;
using LMS.Application.Services;
using LMS.Domain.Entities;
using Moq;
using Xunit;

namespace LMS.UnitTests.Services;

public class UserServiceTests
{
    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<IRoleRepository> _roles = new();
    private readonly Mock<IRefreshTokenRepository> _refreshTokens = new();

    private User GivenUser(bool isActive)
    {
        var user = new User { IsActive = isActive };
        _users.Setup(r => r.GetByIdAsync(user.Id, It.IsAny<CancellationToken>())).ReturnsAsync(user);
        return user;
    }

    private UserService Sut() => new(_users.Object, _roles.Object, _refreshTokens.Object);

    [Theory]
    [InlineData(true, 1)]   // disabling revokes
    [InlineData(false, 0)]  // enabling does not
    public async Task ToggleActive_RevokesTokensOnlyWhenDisabling(bool startsActive, int revocations)
    {
        var user = GivenUser(startsActive);

        await Sut().ToggleActiveAsync(user.Id);

        _refreshTokens.Verify(
            r => r.RevokeAllUserTokensAsync(user.Id, It.IsAny<CancellationToken>()), Times.Exactly(revocations));
    }

    [Fact]
    public async Task Delete_RevokesTokens()
    {
        var user = GivenUser(isActive: true);

        await Sut().DeleteAsync(user.Id);

        _refreshTokens.Verify(r => r.RevokeAllUserTokensAsync(user.Id, It.IsAny<CancellationToken>()), Times.Once);
    }
}
