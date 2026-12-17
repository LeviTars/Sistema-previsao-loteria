import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AdminApiKeyGuard } from './admin-api-key.guard';

function createContext(key?: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        header: (name: string) =>
          name === 'x-admin-api-key' ? key : undefined,
      }),
    }),
  } as unknown as ExecutionContext;
}

describe('AdminApiKeyGuard', () => {
  const originalNodeEnv = process.env.NODE_ENV;
  const originalAdminKey = process.env.ADMIN_API_KEY;

  afterEach(() => {
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
    if (originalAdminKey === undefined) delete process.env.ADMIN_API_KEY;
    else process.env.ADMIN_API_KEY = originalAdminKey;
  });

  it('allows local development when no key is configured', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.ADMIN_API_KEY;

    expect(new AdminApiKeyGuard().canActivate(createContext())).toBe(true);
  });

  it('requires configuration in production', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.ADMIN_API_KEY;

    expect(() => new AdminApiKeyGuard().canActivate(createContext())).toThrow(
      UnauthorizedException,
    );
  });

  it('accepts only the configured key', () => {
    process.env.ADMIN_API_KEY = 'project-secret';
    const guard = new AdminApiKeyGuard();

    expect(guard.canActivate(createContext('project-secret'))).toBe(true);
    expect(() => guard.canActivate(createContext('wrong-secret'))).toThrow(
      UnauthorizedException,
    );
  });
});
