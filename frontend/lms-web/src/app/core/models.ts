// Shapes returned by LMS.API (JSON is camelCase). Enums are numeric, matching the C# enums.

export interface PaginatedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface UserDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string | null;
  roles: string[];
  fullName: string;
  isActive?: boolean;
}

export interface RoleDto { id: string; name: string; description?: string | null; }
export interface CreateUserRequest {
  email: string; password: string; firstName: string; lastName: string;
  phoneNumber?: string | null; roleIds: string[]; isActive: boolean;
}

export interface LoginRequest { email: string; password: string; rememberMe: boolean; }
export interface LoginResponse { accessToken: string; refreshToken: string; expiresAt: string; user: UserDto; }
export interface RefreshTokenResponse { accessToken: string; refreshToken: string; expiresAt: string; }
export interface RegisterRequest {
  email: string; password: string; confirmPassword: string;
  firstName: string; lastName: string; phoneNumber?: string | null;
}

export enum CopyStatus { Available = 1, Issued = 2, Reserved = 3, Lost = 4, Damaged = 5, UnderMaintenance = 6 }
export enum LoanStatus { Active = 1, Returned = 2, Overdue = 3, Lost = 4, ClaimedReturned = 5 }

export const COPY_STATUS_LABEL: Record<number, string> = {
  1: 'Available', 2: 'Issued', 3: 'Reserved', 4: 'Lost', 5: 'Damaged', 6: 'Maintenance',
};
export const LOAN_STATUS_LABEL: Record<number, string> = {
  1: 'Active', 2: 'Returned', 3: 'Overdue', 4: 'Lost', 5: 'Claimed returned',
};

// ---- catalog ----
export interface CategoryDto { id: string; name: string; description?: string | null; booksCount: number; isActive: boolean; }
export interface PublisherDto { id: string; name: string; email?: string | null; phone?: string | null; booksCount: number; isActive: boolean; }
export interface AuthorDto { id: string; firstName: string; lastName: string; fullName: string; nationality?: string | null; booksCount: number; }

export interface BookDto {
  id: string;
  title: string;
  subtitle?: string | null;
  isbn: string;
  description?: string | null;
  edition?: string | null;
  publicationYear?: number | null;
  pages?: number | null;
  language?: string | null;
  coverImageUrl?: string | null;
  categoryId: string;
  categoryName: string;
  publisherId: string;
  publisherName: string;
  authors: AuthorDto[];
  totalCopies: number;
  availableCopies: number;
}

export interface BookSummaryDto {
  id: string; title: string; isbn: string; categoryName: string; authorNames: string[]; availableCopies: number;
}

export interface CreateAuthorRequest { firstName: string; lastName: string; nationality?: string | null; }
export interface CreatePublisherRequest { name: string; email?: string | null; phone?: string | null; website?: string | null; }
export interface CreateCategoryRequest { name: string; description?: string | null; displayOrder: number; }

export interface CreateBookRequest {
  title: string; subtitle?: string | null; isbn: string; description?: string | null;
  publicationYear?: number | null; edition?: string | null; language?: string | null; pages?: number | null;
  categoryId: string; publisherId: string; authorIds: string[];
}

export interface BookCopyDto {
  id: string; bookId: string; bookTitle: string; copyNumber: string; status: CopyStatus;
  location?: string | null; barcode?: string | null; condition?: string | null;
}

export interface CreateBookCopyRequest {
  bookId: string; copyNumber: string; location?: string | null; barcode?: string | null;
  acquisitionDate: string; cost: number; condition: string; status: CopyStatus;
}

// ---- members ----
export interface MemberTypeDto {
  id: string; name: string; maxBooksAllowed: number; loanDurationDays: number; finePerDay: number;
}

export interface MemberDto {
  id: string; userId: string; membershipNumber: string;
  firstName: string; lastName: string; fullName: string; email: string; phoneNumber?: string | null;
  expiryDate?: string | null; isActive: boolean;
  memberTypeId: string; memberTypeName: string;
  activeLoansCount: number; unpaidFines: number;
}

export interface CreateMemberRequest {
  userId: string; firstName: string; lastName: string; email: string; phoneNumber?: string | null;
  dateOfBirth: string; memberTypeId: string; expiryDate?: string | null;
}

// ---- circulation ----
export interface LoanDto {
  id: string; memberId: string; memberName: string; membershipNumber: string;
  bookCopyId: string; bookTitle: string; barcode: string;
  issueDate: string; dueDate: string; returnDate?: string | null;
  status: LoanStatus; renewalCount: number; maxRenewals: number;
  isOverdue: boolean; daysOverdue: number;
}

export interface CreateLoanRequest { memberId: string; bookCopyId: string; notes?: string | null; }
export interface ReturnLoanRequest { loanId: string; condition: string; notes?: string | null; }

// ---- reports ----
export interface DashboardStatsDto {
  totalBooks: number; totalMembers: number; activeLoans: number; overdueLoans: number;
  pendingReservations: number; totalOutstandingFines: number;
  booksAddedThisMonth: number; newMembersThisMonth: number; loansThisMonth: number; returnsThisMonth: number;
}
export interface TopBorrowedBooksDto { bookId: string; title: string; isbn: string; borrowCount: number; }
