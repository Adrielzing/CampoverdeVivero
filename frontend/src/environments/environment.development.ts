import { Environment } from './environment.model';

export const environment: Environment = {
  production: false,
  apiUrl: 'http://localhost:5252/api/v1',
  enableMockData: true,
  version: '1.0.0-dev',
};
