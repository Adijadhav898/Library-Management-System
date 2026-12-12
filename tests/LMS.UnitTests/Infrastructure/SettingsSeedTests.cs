using FluentAssertions;
using LMS.Application.Settings;
using LMS.Domain.Entities;
using LMS.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace LMS.UnitTests.Infrastructure;

public class SettingsSeedTests
{
    private static LibraryDbContext NewContext() => new(
        new DbContextOptionsBuilder<LibraryDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options);

    private static async Task<Dictionary<string, string>> Values(LibraryDbContext context) =>
        await context.Settings.ToDictionaryAsync(s => s.Key, s => s.Value);

    [Fact]
    public async Task RenamesLegacyKeys_KeepingAdminValues_AndRemovesSecrets()
    {
        await using var context = NewContext();
        context.Settings.AddRange(
            new Setting { Key = "DefaultLoanDays", Value = "21" },
            new Setting { Key = "FinePerDay", Value = "2.50" },
            new Setting { Key = "MaxBooksPerMember", Value = "8" },
            new Setting { Key = "JwtSecretKey", Value = "x" });
        await context.SaveChangesAsync();

        await DbSeeder.SeedSettingsAsync(context);

        var values = await Values(context);
        values[SettingKeys.DefaultLoanPeriodDays].Should().Be("21");
        values[SettingKeys.OverdueFinePerDay].Should().Be("2.50");
        values[SettingKeys.MaxLoansPerMember].Should().Be("8");
        values.Keys.Should().NotContain(new[] { "DefaultLoanDays", "FinePerDay", "MaxBooksPerMember", "JwtSecretKey" });
    }

    [Fact]
    public async Task RunningAgain_DoesNotOverwriteOrDuplicate()
    {
        await using var context = NewContext();
        await DbSeeder.SeedSettingsAsync(context);
        var renewals = await context.Settings.SingleAsync(s => s.Key == SettingKeys.MaxRenewals);
        renewals.Value = "7";
        await context.SaveChangesAsync();
        var count = await context.Settings.CountAsync();

        await DbSeeder.SeedSettingsAsync(context);

        (await context.Settings.CountAsync()).Should().Be(count);
        (await Values(context))[SettingKeys.MaxRenewals].Should().Be("7");
    }
}
