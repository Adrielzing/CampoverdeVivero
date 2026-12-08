import { AppRole } from '../constants/roles';

export interface CurrentUser {
  id: string;
  email: string;
  fullName: string;
  roles: AppRole[];
  mustChangePassword: boolean;
}

export interface Session {
  accessToken: string;
  expiresAt: string;
  user: CurrentUser;
}
