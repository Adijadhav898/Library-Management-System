import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config';
import { toParams } from '../http-utils';
import { CreateUserRequest, PaginatedResult, RoleDto, UserDto } from '../models';

@Injectable({ providedIn: 'root' })
export class UserApi {
  private readonly http = inject(HttpClient);

  list(search: string, pageNumber: number, pageSize: number): Observable<PaginatedResult<UserDto>> {
    return this.http.get<PaginatedResult<UserDto>>(`${API_URL}/User`, { params: toParams({ search, pageNumber, pageSize }) });
  }
  roles(): Observable<RoleDto[]> {
    return this.http.get<RoleDto[]>(`${API_URL}/User/roles`);
  }
  create(body: CreateUserRequest): Observable<UserDto> {
    return this.http.post<UserDto>(`${API_URL}/User`, body);
  }
  toggleActive(id: string): Observable<unknown> {
    return this.http.patch(`${API_URL}/User/${id}/toggle-active`, {});
  }
}
