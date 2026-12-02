import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, switchMap } from 'rxjs';
import { API_URL } from '../config';
import { toParams } from '../http-utils';
import { LoginResponse, MemberDto, MemberTypeDto, PaginatedResult, RegisterRequest } from '../models';

export interface NewMemberForm {
  firstName: string; lastName: string; email: string; password: string;
  phoneNumber: string; dateOfBirth: string; memberTypeId: string;
}

@Injectable({ providedIn: 'root' })
export class MemberApi {
  private readonly http = inject(HttpClient);

  list(search: string, pageNumber: number, pageSize: number): Observable<PaginatedResult<MemberDto>> {
    return this.http.get<PaginatedResult<MemberDto>>(`${API_URL}/Member`, { params: toParams({ search, pageNumber, pageSize }) });
  }
  types(): Observable<MemberTypeDto[] | PaginatedResult<MemberTypeDto>> {
    return this.http.get<MemberTypeDto[] | PaginatedResult<MemberTypeDto>>(`${API_URL}/Member/types`);
  }
  toggleActive(id: string): Observable<unknown> {
    return this.http.patch(`${API_URL}/Member/${id}/toggle-active`, {});
  }

  /** The API needs a user account first, so register the user, then create the member for it. */
  register(form: NewMemberForm): Observable<MemberDto> {
    const user: RegisterRequest = {
      email: form.email, password: form.password, confirmPassword: form.password,
      firstName: form.firstName, lastName: form.lastName, phoneNumber: form.phoneNumber || null,
    };
    return this.http.post<LoginResponse>(`${API_URL}/Auth/register`, user).pipe(
      switchMap((res) =>
        this.http.post<MemberDto>(`${API_URL}/Member`, {
          userId: res.user.id, firstName: form.firstName, lastName: form.lastName, email: form.email,
          phoneNumber: form.phoneNumber || null, dateOfBirth: form.dateOfBirth, memberTypeId: form.memberTypeId,
        }),
      ),
    );
  }
}
