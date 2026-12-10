import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config';
import { toParams } from '../http-utils';
import {
  AuthorDto, BookCopyDto, BookDto, CategoryDto, CopyStatus, CreateAuthorRequest, CreateBookCopyRequest, CreateBookRequest,
  CreateCategoryRequest, CreatePublisherRequest, PaginatedResult, PublisherDto,
} from '../models';

@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_URL}/Catalog`;

  books(search: string, pageNumber: number, pageSize: number): Observable<PaginatedResult<BookDto>> {
    return this.http.get<PaginatedResult<BookDto>>(`${this.base}/books`, {
      params: toParams({ search, pageNumber, pageSize }),
    });
  }
  createBook(body: CreateBookRequest): Observable<BookDto> {
    return this.http.post<BookDto>(`${this.base}/books`, body);
  }
  updateBook(id: string, body: CreateBookRequest): Observable<BookDto> {
    return this.http.put<BookDto>(`${this.base}/books/${id}`, body);
  }
  createAuthor(body: CreateAuthorRequest): Observable<AuthorDto> {
    return this.http.post<AuthorDto>(`${this.base}/authors`, body);
  }
  createPublisher(body: CreatePublisherRequest): Observable<PublisherDto> {
    return this.http.post<PublisherDto>(`${this.base}/publishers`, body);
  }
  createCategory(body: CreateCategoryRequest): Observable<CategoryDto> {
    return this.http.post<CategoryDto>(`${this.base}/categories`, body);
  }
  deleteBook(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/books/${id}`);
  }
  categories(): Observable<PaginatedResult<CategoryDto> | CategoryDto[]> {
    return this.http.get<PaginatedResult<CategoryDto> | CategoryDto[]>(`${this.base}/categories`, { params: toParams({ pageSize: 100 }) });
  }
  publishers(): Observable<PaginatedResult<PublisherDto> | PublisherDto[]> {
    return this.http.get<PaginatedResult<PublisherDto> | PublisherDto[]>(`${this.base}/publishers`, { params: toParams({ pageSize: 100 }) });
  }
  authors(): Observable<PaginatedResult<AuthorDto> | AuthorDto[]> {
    return this.http.get<PaginatedResult<AuthorDto> | AuthorDto[]>(`${this.base}/authors`, { params: toParams({ pageSize: 100 }) });
  }
  copies(bookId: string, status?: CopyStatus): Observable<PaginatedResult<BookCopyDto> | BookCopyDto[]> {
    return this.http.get<PaginatedResult<BookCopyDto> | BookCopyDto[]>(`${this.base}/copies`, {
      params: toParams({ bookId, status, pageSize: 100 }),
    });
  }
  createCopy(body: CreateBookCopyRequest): Observable<BookCopyDto> {
    return this.http.post<BookCopyDto>(`${this.base}/copies`, body);
  }
}

/** The API sometimes returns a paged object and sometimes a plain array; accept both. */
export function itemsOf<T>(value: PaginatedResult<T> | T[]): T[] {
  return Array.isArray(value) ? value : value.items;
}
