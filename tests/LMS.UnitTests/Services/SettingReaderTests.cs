using FluentAssertions;
using LMS.Application.Interfaces;
using LMS.Application.Settings;
using Moq;
using Xunit;

namespace LMS.UnitTests.Services;

public class SettingReaderTests
{
    private static ISettingRepository Returning(string? value)
    {
        var settings = new Mock<ISettingRepository>();
        settings.Setup(s => s.GetValueAsync(It.IsAny<string>(), It.IsAny<CancellationToken>())).ReturnsAsync(value);
        return settings.Object;
    }

    [Theory]
    [InlineData("21", 21)]
    [InlineData(null, 14)]
    [InlineData("abc", 14)]
    [InlineData("0", 14)]
    [InlineData("-5", 14)]
    public async Task LoanPeriod_FallsBackForInvalidValues(string? raw, int expected)
    {
        var value = await Returning(raw).GetIntAsync(SettingKeys.DefaultLoanPeriodDays);

        value.Should().Be(expected);
    }

    [Theory]
    [InlineData("0.50", "0.50")]
    [InlineData("-1", "1.00")]
    [InlineData("abc", "1.00")]
    public async Task FineRate_FallsBackForInvalidValues(string raw, string expected)
    {
        var value = await Returning(raw).GetDecimalAsync(SettingKeys.OverdueFinePerDay);

        value.Should().Be(decimal.Parse(expected, System.Globalization.CultureInfo.InvariantCulture));
    }
}
