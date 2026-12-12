# Library Management System

A full-stack library management application with an ASP.NET Core 8 Web API and an Angular frontend.

## Features

- JWT authentication with Admin and Librarian access policies
- Catalog management: books, copies, authors, categories and publishers
- Member and staff management
- Book issue and return, loans, overdue tracking and fines
- Dashboard and reports

## Tech Stack

| Layer | Technology |
|---|---|
| API | ASP.NET Core 8, Swagger |
| Data | Entity Framework Core 8, SQL Server (LocalDB) |
| Auth | JWT, BCrypt |
| Validation and logging | FluentValidation, Serilog |
| Frontend | Angular 22, Angular Material |
| Tests | xUnit, Moq, FluentAssertions |

## Project Structure

```
src/
  LMS.API             Controllers, middleware, startup
  LMS.Application     Services, DTOs, interfaces, validators
  LMS.Domain          Entities and enums
  LMS.Infrastructure  EF Core, repositories, security
frontend/lms-web      Angular app
tests/                Unit and integration test projects
```

## Getting Started

### Prerequisites

- .NET 8 SDK
- SQL Server LocalDB
- Node.js (a version supported by Angular 22) and npm

### Set the JWT key (once)

No key is stored in the repository. Set your own random value of at least 32 characters:

```bash
dotnet user-secrets set "Jwt:SecretKey" "<your-random-value>" --project src/LMS.API
```

To generate one in PowerShell:

```powershell
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```

### Run the API

```bash
git clone https://github.com/Adijadhav898/Library-Management-System.git
cd Library-Management-System
dotnet run --project src/LMS.API --urls "http://localhost:5000" --environment Development
```

The database is migrated and seeded on every start; the API stops if either step fails. Swagger UI: http://localhost:5000/swagger

### Run the frontend

In a second terminal:

```bash
cd frontend/lms-web
npm install
npm start
```

Open http://localhost:4200. The API address is set in `src/app/core/config.ts`.

### Default login

A development admin account is seeded by `src/LMS.Infrastructure/Data/DbSeeder.cs`. Change its password before any real deployment.

## Configuration

Settings are in `src/LMS.API/appsettings.json`. Outside development, supply your own JWT key (at least 32 characters) through the `Jwt__SecretKey` environment variable.

### Existing database created without migrations

If an older run created the database from the model (it has tables but no `__EFMigrationsHistory`), migration fails with "object already exists". For a development database, drop it and let the API recreate it. To keep the data, take a backup, check that the schema matches `InitialCreate`, then run:

```sql
CREATE TABLE [__EFMigrationsHistory] (
    [MigrationId] nvarchar(150) NOT NULL PRIMARY KEY,
    [ProductVersion] nvarchar(32) NOT NULL
);
INSERT INTO [__EFMigrationsHistory] VALUES (N'20261129071010_InitialCreate', N'8.0.8');
```

## Testing

```bash
dotnet test tests/LMS.UnitTests
```

With the API running, run the smoke test in PowerShell:

```powershell
.\smoke-test.ps1
```
