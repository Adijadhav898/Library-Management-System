import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config';
import { toParams } from '../http-utils';
import {
  BookSummaryDto, CreateLoanRequest, DashboardStatsDto, LoanDto, PaginatedResult, ReturnLoanRequest,
  TopBorrowedBooksDto,
} from '../models';

@Injectable({ providedIn: 'root' })
export class CirculationApi {
  private readonly http = inject(HttpClient);

  loans(status: number | null, isOverdue: boolean | null, pageNumber: number, pageSize: number, memberId: string | null = null): Observable<PaginatedResult<LoanDto>> {
    return this.http.get<PaginatedResult<LoanDto>>(`${API_URL}/Circulation/loans`, {
      params: toParams({ status, isOverdue, memberId, pageNumber, pageSize, sortBy: 'IssueDate', sortDescending: true }),
    });
  }
  issue(body: CreateLoanRequest): Observable<LoanDto> {
    return this.http.post<LoanDto>(`${API_URL}/Circulation/loans/issue`, body);
  }
  renew(loanId: string): Observable<LoanDto> {
    return this.http.post<LoanDto>(`${API_URL}/Circulation/loans/renew`, { loanId });
  }
  return(body: ReturnLoanRequest): Observable<LoanDto> {
    return this.http.post<LoanDto>(`${API_URL}/Circulation/loans/return`, body);
  }
  searchBooks(q: string): Observable<BookSummaryDto[]> {
    return this.http.get<BookSummaryDto[]>(`${API_URL}/Catalog/books/search`, { params: toParams({ q, maxResults: 10 }) });
  }
  dashboard(): Observable<DashboardStatsDto> {
    return this.http.get<DashboardStatsDto>(`${API_URL}/Report/dashboard`);
  }
  topBooks(count: number): Observable<TopBorrowedBooksDto[]> {
    return this.http.get<TopBorrowedBooksDto[]>(`${API_URL}/Report/top-borrowed-books`, { params: toParams({ count }) });
  }
}
