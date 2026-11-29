using FluentAssertions;
using LMS.Application.DTOs;
using LMS.Application.Interfaces;
using LMS.Application.Services;
using LMS.Domain.Entities;
using LMS.Domain.Enums;
using Moq;
using Xunit;

namespace LMS.UnitTests.Services;

/// <summary>
/// Unit tests for the loan / return / renew / reservation / fine rules in CirculationService.
/// Repositories are mocked, so no database is needed.
/// </summary>
public class CirculationServiceTests
{
    private readonly Mock<ILoanRepository> _loans = new();
    private readonly Mock<IBookCopyRepository> _copies = new();
    private readonly Mock<IMemberRepository> _members = new();
    private readonly Mock<IReservationRepository> _reservations = new();
    private readonly Mock<IFineRepository> _fines = new();
    private readonly Mock<ISettingRepository> _settings = new();
    private readonly Mock<IBookRepository> _books = new();
    private readonly Mock<IPaymentRepository> _payments = new();
    private readonly Mock<IUnitOfWork> _uow = new();

    private readonly CirculationService _sut;
    private readonly Guid _staffId = Guid.NewGuid();

    public CirculationServiceTests()
    {
        // Safe defaults: nothing reserved, no fines, no custom settings.
        _reservations.Setup(r => r.GetActiveByBookAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Reservation>());
        _reservations.Setup(r => r.GetActiveByMemberAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Reservation>());
        _copies.Setup(r => r.GetAvailableByBookIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<BookCopy>());
        _fines.Setup(r => r.GetByLoanAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Fine>());
        _fines.Setup(r => r.GetTotalOutstandingByMemberAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0m);
        _loans.Setup(r => r.GetActiveLoansCountByMemberAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(0);
        _settings.Setup(r => r.GetValueAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((string?)null);
        _uow.Setup(u => u.SaveChangesAsync(It.IsAny<CancellationToken>())).ReturnsAsync(1);

        _sut = new CirculationService(
            _loans.Object, _copies.Object, _members.Object, _reservations.Object,
            _fines.Object, _settings.Object, _books.Object, _payments.Object, _uow.Object);
    }

    // ---------- helpers ----------

    private Member GivenMember(bool blocked = false, DateTime? expiry = null)
    {
        var member = new Member
        {
            Id = Guid.NewGuid(),
            IsBlocked = blocked,
            ExpiryDate = expiry ?? DateTime.UtcNow.AddYears(1)
        };
        _members.Setup(r => r.GetByIdAsync(member.Id, It.IsAny<CancellationToken>())).ReturnsAsync(member);
        return member;
    }

    private BookCopy GivenCopy(CopyStatus status = CopyStatus.Available)
    {
        var copy = new BookCopy { Id = Guid.NewGuid(), BookId = Guid.NewGuid(), Status = status };
        _copies.Setup(r => r.GetByIdAsync(copy.Id, It.IsAny<CancellationToken>())).ReturnsAsync(copy);
        return copy;
    }

    private Loan GivenLoan(BookCopy copy, DateTime dueDate, LoanStatus status = LoanStatus.Active,
        int renewals = 0, int maxRenewals = 2)
    {
        var loan = new Loan
        {
            Id = Guid.NewGuid(),
            MemberId = Guid.NewGuid(),
            BookCopyId = copy.Id,
            IssueDate = DateTime.UtcNow.AddDays(-14),
            DueDate = dueDate,
            Status = status,
            RenewalCount = renewals,
            MaxRenewals = maxRenewals
        };
        _loans.Setup(r => r.GetByIdAsync(loan.Id, It.IsAny<CancellationToken>())).ReturnsAsync(loan);
        return loan;
    }

    private void GivenSetting(string key, string? value) =>
        _settings.Setup(r => r.GetValueAsync(key, It.IsAny<CancellationToken>())).ReturnsAsync(value);

    /// <summary>Makes AddAsync remember the new loan so the service's re-read (GetByIdAsync) finds it.</summary>
    private Func<Loan?> CaptureAddedLoan()
    {
        Loan? captured = null;
        _loans.Setup(r => r.AddAsync(It.IsAny<Loan>(), It.IsAny<CancellationToken>()))
            .Callback<Loan, CancellationToken>((l, _) => captured = l)
            .ReturnsAsync((Loan l, CancellationToken _) => l);
        _loans.Setup(r => r.GetByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(() => captured);
        return () => captured;
    }

    private Func<Reservation?> CaptureAddedReservation()
    {
        Reservation? captured = null;
        _reservations.Setup(r => r.AddAsync(It.IsAny<Reservation>(), It.IsAny<CancellationToken>()))
            .Callback<Reservation, CancellationToken>((x, _) => captured = x)
            .ReturnsAsync((Reservation x, CancellationToken _) => x);
        _reservations.Setup(r => r.GetByIdAsync(It.IsAny<Guid>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(() => captured);
        return () => captured;
    }

    // ---------- IssueBookAsync ----------

    [Fact]
    public async Task IssueBook_ValidRequest_CreatesActiveLoanAndMarksCopyIssued()
    {
        var member = GivenMember();
        var copy = GivenCopy();
        var added = CaptureAddedLoan();

        var result = await _sut.IssueBookAsync(
            new CreateLoanRequest { MemberId = member.Id, BookCopyId = copy.Id, Notes = "n" }, _staffId);

        result.Status.Should().Be(LoanStatus.Active);
        result.MemberId.Should().Be(member.Id);
        added()!.IssuedById.Should().Be(_staffId);
        copy.Status.Should().Be(CopyStatus.Issued);
        _copies.Verify(r => r.UpdateAsync(copy, It.IsAny<CancellationToken>()), Times.Once);
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.AtLeastOnce);
    }

    [Fact]
    public async Task IssueBook_UsesLoanPeriodFromSettings()
    {
        var member = GivenMember();
        var copy = GivenCopy();
        GivenSetting("DefaultLoanPeriodDays", "7");
        var added = CaptureAddedLoan();

        await _sut.IssueBookAsync(new CreateLoanRequest { MemberId = member.Id, BookCopyId = copy.Id }, _staffId);

        added()!.DueDate.Should().BeCloseTo(DateTime.UtcNow.AddDays(7), TimeSpan.FromSeconds(10));
    }

    [Fact]
    public async Task IssueBook_MemberNotFound_Throws()
    {
        var copy = GivenCopy();

        var act = () => _sut.IssueBookAsync(
            new CreateLoanRequest { MemberId = Guid.NewGuid(), BookCopyId = copy.Id }, _staffId);

        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("*Member not found*");
    }

    [Fact]
    public async Task IssueBook_BlockedMember_Throws()
    {
        var member = GivenMember(blocked: true);
        var copy = GivenCopy();

        var act = () => _sut.IssueBookAsync(
            new CreateLoanRequest { MemberId = member.Id, BookCopyId = copy.Id }, _staffId);

        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("*not active*");
        _loans.Verify(r => r.AddAsync(It.IsAny<Loan>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task IssueBook_ExpiredMembership_Throws()
    {
        var member = GivenMember(expiry: DateTime.UtcNow.AddDays(-1));
        var copy = GivenCopy();

        var act = () => _sut.IssueBookAsync(
            new CreateLoanRequest { MemberId = member.Id, BookCopyId = copy.Id }, _staffId);

        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("*expired*");
    }

    [Theory]
    [InlineData(CopyStatus.Issued)]
    [InlineData(CopyStatus.Reserved)]
    [InlineData(CopyStatus.Lost)]
    [InlineData(CopyStatus.Damaged)]
    public async Task IssueBook_CopyNotAvailable_Throws(CopyStatus status)
    {
        var member = GivenMember();
        var copy = GivenCopy(status);

        var act = () => _sut.IssueBookAsync(
            new CreateLoanRequest { MemberId = member.Id, BookCopyId = copy.Id }, _staffId);

        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("*not available*");
        copy.Status.Should().Be(status);
    }

    [Fact]
    public async Task IssueBook_MemberAtMaxLoanLimit_Throws()
    {
        var member = GivenMember();
        var copy = GivenCopy();
        GivenSetting("MaxLoansPerMember", "2");
        _loans.Setup(r => r.GetActiveLoansCountByMemberAsync(member.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(2);

        var act = () => _sut.IssueBookAsync(
            new CreateLoanRequest { MemberId = member.Id, BookCopyId = copy.Id }, _staffId);

        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("*maximum loan limit*");
    }

    [Fact]
    public async Task IssueBook_UnpaidFinesAndBlockingEnabled_Throws()
    {
        var member = GivenMember();
        var copy = GivenCopy();
        GivenSetting("BlockLoansOnUnpaidFines", "true");
        _fines.Setup(r => r.GetTotalOutstandingByMemberAsync(member.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(25m);

        var act = () => _sut.IssueBookAsync(
            new CreateLoanRequest { MemberId = member.Id, BookCopyId = copy.Id }, _staffId);

        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("*unpaid fines*");
    }

    [Fact]
    public async Task IssueBook_UnpaidFinesButBlockingNotEnabled_StillIssues()
    {
        var member = GivenMember();
        var copy = GivenCopy();
        _fines.Setup(r => r.GetTotalOutstandingByMemberAsync(member.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(25m);
        CaptureAddedLoan();

        var result = await _sut.IssueBookAsync(
            new CreateLoanRequest { MemberId = member.Id, BookCopyId = copy.Id }, _staffId);

        result.Status.Should().Be(LoanStatus.Active);
    }

    // ---------- RenewLoanAsync ----------

    [Fact]
    public async Task RenewLoan_ValidLoan_ExtendsDueDateAndIncrementsCount()
    {
        var copy = GivenCopy(CopyStatus.Issued);
        var originalDue = DateTime.UtcNow.AddDays(2);
        var loan = GivenLoan(copy, originalDue, renewals: 0, maxRenewals: 2);
        GivenSetting("DefaultLoanPeriodDays", "10");

        var result = await _sut.RenewLoanAsync(new RenewLoanRequest { LoanId = loan.Id }, _staffId);

        result.Should().NotBeNull();
        loan.RenewalCount.Should().Be(1);
        loan.DueDate.Should().BeCloseTo(originalDue.AddDays(10), TimeSpan.FromSeconds(5));
        loan.Status.Should().Be(LoanStatus.Active);
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.AtLeastOnce);
    }

    [Fact]
    public async Task RenewLoan_LoanNotFound_ReturnsNull()
    {
        var result = await _sut.RenewLoanAsync(new RenewLoanRequest { LoanId = Guid.NewGuid() }, _staffId);

        result.Should().BeNull();
    }

    [Fact]
    public async Task RenewLoan_MaxRenewalsReached_Throws()
    {
        var copy = GivenCopy(CopyStatus.Issued);
        var loan = GivenLoan(copy, DateTime.UtcNow.AddDays(2), renewals: 2, maxRenewals: 2);

        var act = () => _sut.RenewLoanAsync(new RenewLoanRequest { LoanId = loan.Id }, _staffId);

        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("*Maximum renewals*");
        loan.RenewalCount.Should().Be(2);
    }

    [Fact]
    public async Task RenewLoan_LoanAlreadyReturned_Throws()
    {
        var copy = GivenCopy();
        var loan = GivenLoan(copy, DateTime.UtcNow.AddDays(2), status: LoanStatus.Returned);

        var act = () => _sut.RenewLoanAsync(new RenewLoanRequest { LoanId = loan.Id }, _staffId);

        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("*active loans*");
    }

    [Fact]
    public async Task RenewLoan_BookHasActiveReservations_Throws()
    {
        var copy = GivenCopy(CopyStatus.Issued);
        var loan = GivenLoan(copy, DateTime.UtcNow.AddDays(2));
        _reservations.Setup(r => r.GetActiveByBookAsync(copy.BookId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Reservation> { new() { Id = Guid.NewGuid(), BookId = copy.BookId } });

        var act = () => _sut.RenewLoanAsync(new RenewLoanRequest { LoanId = loan.Id }, _staffId);

        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("*reservations*");
    }

    // ---------- ReturnBookAsync ----------

    [Fact]
    public async Task ReturnBook_OnTime_ReturnsLoanFreesCopyAndCreatesNoFine()
    {
        var copy = GivenCopy(CopyStatus.Issued);
        var loan = GivenLoan(copy, DateTime.UtcNow.AddDays(3));

        var result = await _sut.ReturnBookAsync(
            new ReturnLoanRequest { LoanId = loan.Id, Condition = "Good" }, _staffId);

        result!.Status.Should().Be(LoanStatus.Returned);
        loan.ReturnDate.Should().NotBeNull();
        loan.ReturnedByUserId.Should().Be(_staffId);
        copy.Status.Should().Be(CopyStatus.Available);
        _fines.Verify(r => r.AddAsync(It.IsAny<Fine>(), It.IsAny<CancellationToken>()), Times.Never);
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.AtLeastOnce);
    }

    [Fact]
    public async Task ReturnBook_Late_CreatesOverdueFineForEachLateDay()
    {
        var copy = GivenCopy(CopyStatus.Issued);
        // 5 full days and 1 hour late -> 5 days overdue.
        var loan = GivenLoan(copy, DateTime.UtcNow.AddDays(-5).AddHours(-1));
        GivenSetting("OverdueFinePerDay", "2");

        await _sut.ReturnBookAsync(new ReturnLoanRequest { LoanId = loan.Id, Condition = "Good" }, _staffId);

        _fines.Verify(r => r.AddAsync(
            It.Is<Fine>(f => f.LoanId == loan.Id
                             && f.FineType == FineType.Overdue
                             && f.Amount == 10m
                             && f.Status == FineStatus.Unpaid),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task ReturnBook_LateWithoutFineSetting_UsesDefaultRateOfOnePerDay()
    {
        var copy = GivenCopy(CopyStatus.Issued);
        var loan = GivenLoan(copy, DateTime.UtcNow.AddDays(-3).AddHours(-1));

        await _sut.ReturnBookAsync(new ReturnLoanRequest { LoanId = loan.Id, Condition = "Good" }, _staffId);

        _fines.Verify(r => r.AddAsync(It.Is<Fine>(f => f.Amount == 3m), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Theory]
    [InlineData("Damaged", CopyStatus.Damaged)]
    [InlineData("Lost", CopyStatus.Lost)]
    [InlineData("Good", CopyStatus.Available)]
    public async Task ReturnBook_SetsCopyStatusFromCondition(string condition, CopyStatus expected)
    {
        var copy = GivenCopy(CopyStatus.Issued);
        var loan = GivenLoan(copy, DateTime.UtcNow.AddDays(3));

        await _sut.ReturnBookAsync(new ReturnLoanRequest { LoanId = loan.Id, Condition = condition }, _staffId);

        copy.Status.Should().Be(expected);
    }

    [Fact]
    public async Task ReturnBook_LoanNotFound_ReturnsNull()
    {
        var result = await _sut.ReturnBookAsync(new ReturnLoanRequest { LoanId = Guid.NewGuid() }, _staffId);

        result.Should().BeNull();
    }

    [Fact]
    public async Task ReturnBook_AlreadyReturned_Throws()
    {
        var copy = GivenCopy();
        var loan = GivenLoan(copy, DateTime.UtcNow.AddDays(3), status: LoanStatus.Returned);

        var act = () => _sut.ReturnBookAsync(new ReturnLoanRequest { LoanId = loan.Id }, _staffId);

        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("*not active*");
    }

    // ---------- CreateReservationAsync ----------

    [Fact]
    public async Task CreateReservation_NoCopyAvailable_CreatesPendingReservation()
    {
        var member = GivenMember();
        var book = new Book { Id = Guid.NewGuid() };
        _books.Setup(r => r.GetByIdAsync(book.Id, It.IsAny<CancellationToken>())).ReturnsAsync(book);
        var added = CaptureAddedReservation();

        var result = await _sut.CreateReservationAsync(
            new CreateReservationRequest { MemberId = member.Id, BookId = book.Id }, CancellationToken.None);

        result.Status.Should().Be(ReservationStatus.Pending);
        added()!.BookCopyId.Should().BeNull();
        _uow.Verify(u => u.SaveChangesAsync(It.IsAny<CancellationToken>()), Times.AtLeastOnce);
    }

    [Fact]
    public async Task CreateReservation_CopyAvailable_FulfilsImmediatelyAndHoldsCopy()
    {
        var member = GivenMember();
        var book = new Book { Id = Guid.NewGuid() };
        _books.Setup(r => r.GetByIdAsync(book.Id, It.IsAny<CancellationToken>())).ReturnsAsync(book);
        var copy = new BookCopy { Id = Guid.NewGuid(), BookId = book.Id, Status = CopyStatus.Available };
        _copies.Setup(r => r.GetAvailableByBookIdAsync(book.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<BookCopy> { copy });
        var added = CaptureAddedReservation();

        var result = await _sut.CreateReservationAsync(
            new CreateReservationRequest { MemberId = member.Id, BookId = book.Id }, CancellationToken.None);

        result.Status.Should().Be(ReservationStatus.Fulfilled);
        added()!.BookCopyId.Should().Be(copy.Id);
        copy.Status.Should().Be(CopyStatus.Reserved);
    }

    [Fact]
    public async Task CreateReservation_MemberAlreadyReservedSameBook_Throws()
    {
        var member = GivenMember();
        var book = new Book { Id = Guid.NewGuid() };
        _books.Setup(r => r.GetByIdAsync(book.Id, It.IsAny<CancellationToken>())).ReturnsAsync(book);
        _reservations.Setup(r => r.GetActiveByMemberAsync(member.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Reservation> { new() { Id = Guid.NewGuid(), MemberId = member.Id, BookId = book.Id } });

        var act = () => _sut.CreateReservationAsync(
            new CreateReservationRequest { MemberId = member.Id, BookId = book.Id }, CancellationToken.None);

        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("*already has an active reservation*");
    }

    [Fact]
    public async Task CreateReservation_MemberAtReservationLimit_Throws()
    {
        var member = GivenMember();
        var book = new Book { Id = Guid.NewGuid() };
        _books.Setup(r => r.GetByIdAsync(book.Id, It.IsAny<CancellationToken>())).ReturnsAsync(book);
        GivenSetting("MaxReservationsPerMember", "1");
        _reservations.Setup(r => r.GetActiveByMemberAsync(member.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Reservation> { new() { Id = Guid.NewGuid(), MemberId = member.Id, BookId = Guid.NewGuid() } });

        var act = () => _sut.CreateReservationAsync(
            new CreateReservationRequest { MemberId = member.Id, BookId = book.Id }, CancellationToken.None);

        await act.Should().ThrowAsync<InvalidOperationException>().WithMessage("*maximum reservation limit*");
    }

    // ---------- ProcessOverdueLoansAsync ----------

    [Fact]
    public async Task ProcessOverdueLoans_ExistingUnpaidFine_UpdatesAmountInsteadOfAddingSecondFine()
    {
        var copy = GivenCopy(CopyStatus.Issued);
        var loan = GivenLoan(copy, DateTime.UtcNow.AddDays(-3).AddHours(-1));
        var existing = new Fine
        {
            Id = Guid.NewGuid(),
            LoanId = loan.Id,
            FineType = FineType.Overdue,
            Status = FineStatus.Unpaid,
            Amount = 1m
        };
        _loans.Setup(r => r.GetOverdueLoansAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Loan> { loan });
        _fines.Setup(r => r.GetByLoanAsync(loan.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Fine> { existing });
        GivenSetting("OverdueFinePerDay", "2");

        await _sut.ProcessOverdueLoansAsync();

        existing.Amount.Should().Be(6m);
        _fines.Verify(r => r.UpdateAsync(existing, It.IsAny<CancellationToken>()), Times.Once);
        _fines.Verify(r => r.AddAsync(It.IsAny<Fine>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task ProcessOverdueLoans_NoExistingFine_CreatesOne()
    {
        var copy = GivenCopy(CopyStatus.Issued);
        var loan = GivenLoan(copy, DateTime.UtcNow.AddDays(-2).AddHours(-1));
        _loans.Setup(r => r.GetOverdueLoansAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<Loan> { loan });
        GivenSetting("OverdueFinePerDay", "3");

        await _sut.ProcessOverdueLoansAsync();

        _fines.Verify(r => r.AddAsync(
            It.Is<Fine>(f => f.LoanId == loan.Id && f.Amount == 6m),
            It.IsAny<CancellationToken>()), Times.Once);
    }
}
