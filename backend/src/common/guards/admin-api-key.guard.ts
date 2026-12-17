import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

@Injectable()
export class AdminApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const configuredKey = process.env.ADMIN_API_KEY;

    if (!configuredKey) {
      if (process.env.NODE_ENV === 'production') {
        throw new UnauthorizedException('ADMIN_API_KEY nao configurada');
      }
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const suppliedKey = request.header('x-admin-api-key') ?? '';
    const configured = Buffer.from(configuredKey);
    const supplied = Buffer.from(suppliedKey);

    if (
      configured.length !== supplied.length ||
      !timingSafeEqual(configured, supplied)
    ) {
      throw new UnauthorizedException('Chave administrativa invalida');
    }

    return true;
  }
}
