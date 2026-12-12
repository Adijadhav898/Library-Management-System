using System.Globalization;
using LMS.Application.Interfaces;

namespace LMS.Application.Settings;

/// <summary>The only place setting names live. Used by the services and the seeder.</summary>
public static class SettingKeys
{
    public const string MaxLoansPerMember = "MaxLoansPerMember";
    public const string DefaultLoanPeriodDays = "DefaultLoanPeriodDays";
    public const string MaxRenewals = "MaxRenewals";
    public const string OverdueFinePerDay = "OverdueFinePerDay";
    public const string MaxReservationsPerMember = "MaxReservationsPerMember";
    public const string ReservationExpiryHours = "ReservationExpiryHours";
    public const string BlockLoansOnUnpaidFines = "BlockLoansOnUnpaidFines";
}

/// <summary>Typed reads. A missing, unparsable or out-of-range value falls back to the default.</summary>
public static class SettingReader
{
    private static readonly Dictionary<string, (int Default, int Min, int Max)> IntRules = new()
    {
        [SettingKeys.MaxLoansPerMember] = (5, 0, 100),
        [SettingKeys.DefaultLoanPeriodDays] = (14, 1, 365),
        [SettingKeys.MaxRenewals] = (2, 0, 100),
        [SettingKeys.MaxReservationsPerMember] = (3, 0, 100),
        [SettingKeys.ReservationExpiryHours] = (48, 1, 720)
    };

    public static async Task<int> GetIntAsync(
        this ISettingRepository settings, string key, CancellationToken cancellationToken = default)
    {
        var rule = IntRules[key];
        var raw = await settings.GetValueAsync(key, cancellationToken);
        return int.TryParse(raw, NumberStyles.Integer, CultureInfo.InvariantCulture, out var value)
               && value >= rule.Min && value <= rule.Max
            ? value
            : rule.Default;
    }

    public static async Task<decimal> GetDecimalAsync(
        this ISettingRepository settings, string key, CancellationToken cancellationToken = default)
    {
        var raw = await settings.GetValueAsync(key, cancellationToken);
        return decimal.TryParse(raw, NumberStyles.Number, CultureInfo.InvariantCulture, out var value)
               && value >= 0 && value <= 10_000
            ? value
            : 1.00m;
    }

    public static async Task<bool> GetBoolAsync(
        this ISettingRepository settings, string key, CancellationToken cancellationToken = default)
    {
        var raw = await settings.GetValueAsync(key, cancellationToken);
        return bool.TryParse(raw, out var value) && value;
    }
}
