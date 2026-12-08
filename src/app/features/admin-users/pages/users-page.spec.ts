import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { API_BASE_URL } from '@core/config/api-config.token';
import { AdminLayout } from '@core/layout/admin-layout/admin-layout';
import { AuthService } from '@core/services/auth.service';
import { UsersPage } from './users-page';

const API = 'http://api.test/api/v1';
const URL_USERS = `${API}/admin/users`;
const created = {
  id: 'u2',
  email: 'nuevo@campoverde.test',
  fullName: 'Nueva Persona',
  roles: ['CatalogEditor'],
  isActive: true,
  mustChangePassword: true,
  lastLoginAt: null,
};

describe('UsersPage', () => {
  let backend: HttpTestingController;
  let fixture: ComponentFixture<UsersPage>;
  let page: HTMLElement;
  const roles = signal<string[]>(['Admin']);

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: API },
        {
          provide: AuthService,
          useValue: { user: () => ({ id: 'u1', fullName: 'Ana', roles: roles() }) },
        },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(UsersPage);
    page = fixture.nativeElement;
    backend.expectOne(URL_USERS).flush({ data: [] });
    await fixture.whenStable();
  });

  const type = (name: string, value: string) => {
    const field = page.querySelector<HTMLInputElement>(`input[name="${name}"]`)!;
    field.value = value;
    field.dispatchEvent(new Event('input'));
  };
  const submit = async () => {
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  };

  it('requires at least one role', async () => {
    type('email', created.email);
    type('fullName', created.fullName);
    await submit();

    backend.expectNone(URL_USERS);
    expect(page.textContent).toContain('Elige al menos un rol');
  });

  it('shows the temporary password only in the creation result', async () => {
    type('email', created.email);
    type('fullName', created.fullName);
    page.querySelector<HTMLInputElement>('input[value="CatalogEditor"]')!.click();
    await submit();
    const request = backend.expectOne({ url: URL_USERS, method: 'POST' });
    expect(request.request.body.roles).toEqual(['CatalogEditor']);
    request.flush({ data: { user: created, temporaryPassword: 'Tmp-9f3k2' } });
    backend.expectOne(URL_USERS).flush({ data: [created] });
    await fixture.whenStable();
    expect(page.textContent).toContain('Tmp-9f3k2');

    [...page.querySelectorAll('button')]
      .find((b) => b.textContent!.includes('Ya la copié'))!
      .click();
    await fixture.whenStable();

    expect(page.textContent).not.toContain('Tmp-9f3k2');
    expect(page.textContent).toContain(created.email);
  });

  it('is hidden from the menu for non-admins', async () => {
    const menu = async () => {
      const layout = TestBed.createComponent(AdminLayout);
      await layout.whenStable();
      return (layout.nativeElement as HTMLElement).querySelector('nav')!.textContent;
    };

    expect(await menu()).toContain('Usuarios');
    roles.set(['CatalogEditor']);
    expect(await menu()).not.toContain('Usuarios');
  });
});
