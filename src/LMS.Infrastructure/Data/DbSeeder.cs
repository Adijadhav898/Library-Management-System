using BCrypt.Net;
using LMS.Application.Settings;
using LMS.Domain.Entities;
using LMS.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace LMS.Infrastructure.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(LibraryDbContext context)
    {
        await context.Database.MigrateAsync();

        // Seed Roles
        if (!await context.Roles.AnyAsync())
        {
            var roles = new List<Role>
            {
                new Role { Name = "Admin", Description = "System Administrator with full access" },
                new Role { Name = "Librarian", Description = "Library staff with circulation and catalog management access" },
                new Role { Name = "Member", Description = "Library member with borrowing privileges" }
            };
            await context.Roles.AddRangeAsync(roles);
            await context.SaveChangesAsync();
        }

        // Seed Admin User
        if (!await context.Users.AnyAsync(u => u.Email == "admin@library.com"))
        {
            var adminRole = await context.Roles.FirstAsync(r => r.Name == "Admin");
            var adminUser = new User
            {
                Email = "admin@library.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
                FirstName = "System",
                LastName = "Administrator",
                PhoneNumber = "+1234567890",
                IsActive = true,
                EmailConfirmed = true
            };
            await context.Users.AddAsync(adminUser);
            await context.SaveChangesAsync();

            await context.UserRoles.AddAsync(new UserRole { UserId = adminUser.Id, RoleId = adminRole.Id });
            await context.SaveChangesAsync();
        }

        // Seed Member Types
        if (!await context.MemberTypes.AnyAsync())
        {
            var memberTypes = new List<MemberType>
            {
                new MemberType
                {
                    Name = "Student",
                    MaxBooksAllowed = 3,
                    LoanDays = 14,
                    MaxRenewals = 2,
                    FinePerDay = 1.00m,
                    ReservationExpiryHours = 48
                },
                new MemberType
                {
                    Name = "Faculty",
                    MaxBooksAllowed = 10,
                    LoanDays = 30,
                    MaxRenewals = 3,
                    FinePerDay = 0.50m,
                    ReservationExpiryHours = 72
                },
                new MemberType
                {
                    Name = "General",
                    MaxBooksAllowed = 2,
                    LoanDays = 14,
                    MaxRenewals = 1,
                    FinePerDay = 2.00m,
                    ReservationExpiryHours = 24
                }
            };
            await context.MemberTypes.AddRangeAsync(memberTypes);
            await context.SaveChangesAsync();
        }

        await SeedSettingsAsync(context);

        // Seed Sample Categories
        if (!await context.Categories.AnyAsync())
        {
            var categories = new List<Category>
            {
                new Category { Name = "Fiction", Description = "Fiction books including novels, short stories" },
                new Category { Name = "Non-Fiction", Description = "Non-fiction books including biographies, history" },
                new Category { Name = "Science & Technology", Description = "Science, technology, engineering books" },
                new Category { Name = "Arts & Humanities", Description = "Arts, literature, philosophy books" },
                new Category { Name = "Computer Science", Description = "Programming, software, IT books" },
                new Category { Name = "Mathematics", Description = "Mathematics and statistics books" },
                new Category { Name = "Business & Economics", Description = "Business, finance, economics books" },
                new Category { Name = "Medical & Health", Description = "Medical, health, wellness books" }
            };
            await context.Categories.AddRangeAsync(categories);
            await context.SaveChangesAsync();
        }

        // Seed Sample Publishers
        if (!await context.Publishers.AnyAsync())
        {
            var publishers = new List<Publisher>
            {
                new Publisher { Name = "Penguin Random House", Address = "1745 Broadway, New York, NY 10019", Phone = "+1-212-782-9000", Email = "info@penguinrandomhouse.com", Website = "https://www.penguinrandomhouse.com" },
                new Publisher { Name = "HarperCollins", Address = "195 Broadway, New York, NY 10007", Phone = "+1-212-207-7000", Email = "info@harpercollins.com", Website = "https://www.harpercollins.com" },
                new Publisher { Name = "Simon & Schuster", Address = "1230 Avenue of the Americas, New York, NY 10020", Phone = "+1-212-698-7000", Email = "info@simonandschuster.com", Website = "https://www.simonandschuster.com" },
                new Publisher { Name = "O'Reilly Media", Address = "1005 Gravenstein Highway North, Sebastopol, CA 95472", Phone = "+1-707-827-7000", Email = "info@oreilly.com", Website = "https://www.oreilly.com" },
                new Publisher { Name = "Addison-Wesley", Address = "75 Arlington Street, Boston, MA 02116", Phone = "+1-617-848-7000", Email = "info@addison-wesley.com", Website = "https://www.addison-wesley.com" }
            };
            await context.Publishers.AddRangeAsync(publishers);
            await context.SaveChangesAsync();
        }

        // Seed Sample Authors
        if (!await context.Authors.AnyAsync())
        {
            var authors = new List<Author>
            {
                new Author { FirstName = "Robert", LastName = "Martin", Biography = "Known as Uncle Bob, software engineering expert", DateOfBirth = new DateTime(1952, 12, 5) },
                new Author { FirstName = "Martin", LastName = "Fowler", Biography = "Author of Patterns of Enterprise Application Architecture", DateOfBirth = new DateTime(1963, 1, 18) },
                new Author { FirstName = "Eric", LastName = "Evans", Biography = "Author of Domain-Driven Design", DateOfBirth = new DateTime(1962, 1, 1) },
                new Author { FirstName = "Andrew", LastName = "Hunt", Biography = "Co-author of The Pragmatic Programmer" },
                new Author { FirstName = "David", LastName = "Thomas", Biography = "Co-author of The Pragmatic Programmer" },
                new Author { FirstName = "Kent", LastName = "Beck", Biography = "Creator of Extreme Programming and Test-Driven Development" },
                new Author { FirstName = "Donald", LastName = "Knuth", Biography = "Author of The Art of Computer Programming" }
            };
            await context.Authors.AddRangeAsync(authors);
            await context.SaveChangesAsync();
        }
    }

    /// <summary>
    /// Safe to run on every start: renames legacy keys (keeping the admin's value), removes secrets that
    /// never belonged in the database, and adds missing defaults without overwriting existing values.
    /// </summary>
    public static async Task SeedSettingsAsync(LibraryDbContext context)
    {
        var settings = await context.Settings.IgnoreQueryFilters().ToListAsync();

        Setting? Find(string key) =>
            settings.FirstOrDefault(s => string.Equals(s.Key, key, StringComparison.OrdinalIgnoreCase));

        var legacyKeys = new (string Old, string New)[]
        {
            ("DefaultLoanDays", SettingKeys.DefaultLoanPeriodDays),
            ("FinePerDay", SettingKeys.OverdueFinePerDay),
            ("MaxBooksPerMember", SettingKeys.MaxLoansPerMember)
        };

        foreach (var (oldKey, newKey) in legacyKeys)
        {
            var legacy = Find(oldKey);
            if (legacy == null)
                continue;

            if (Find(newKey) == null)
            {
                legacy.Key = newKey;
            }
            else
            {
                context.Settings.Remove(legacy);
                settings.Remove(legacy);
            }
        }

        foreach (var secretKey in new[] { "JwtSecretKey", "SmtpPassword" })
        {
            var secret = Find(secretKey);
            if (secret == null)
                continue;

            context.Settings.Remove(secret);
            settings.Remove(secret);
        }

        var defaults = new (string Key, string Value, string Description)[]
        {
            ("LibraryName", "Central Library", "Name of the library"),
            ("LibraryAddress", "123 Library Street, City, State 12345", "Library physical address"),
            ("LibraryPhone", "+1-555-123-4567", "Library contact phone"),
            ("LibraryEmail", "library@example.com", "Library contact email"),
            ("EnableEmailNotifications", "true", "Enable email notifications"),
            (SettingKeys.DefaultLoanPeriodDays, "14", "Default loan duration in days"),
            (SettingKeys.MaxRenewals, "2", "Maximum number of renewals allowed"),
            (SettingKeys.OverdueFinePerDay, "1.00", "Fine per day for overdue books"),
            (SettingKeys.MaxLoansPerMember, "5", "Maximum books a member can borrow"),
            (SettingKeys.MaxReservationsPerMember, "3", "Maximum active reservations per member"),
            (SettingKeys.ReservationExpiryHours, "48", "Hours before a reservation expires"),
            (SettingKeys.BlockLoansOnUnpaidFines, "false", "Block new loans while fines are unpaid")
        };

        foreach (var (key, value, description) in defaults)
        {
            if (Find(key) == null)
                context.Settings.Add(new Setting { Key = key, Value = value, Description = description });
        }

        await context.SaveChangesAsync();
    }
}