/**
 * @file common/filters/global-exception.filter.ts
 * @description Intercepts and sanitizes all application exceptions.
 * Prevents sensitive information leak (like database errors) to the client
 * while logging detailed errors for developer troubleshooting.
 */

import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('GlobalException');

  /**
   * Main catch method to handle any thrown error.
   * @param exception The error object.
   * @param host Arguments host providing access to req/res.
   */
  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // Determine the status code
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    // Get the actual error message
    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal Server Error';

    // Log the detailed error privately
    this.logger.error(
      `[${request.method}] ${request.url} - Status: ${status} - Error: ${
        exception instanceof Error ? exception.stack : JSON.stringify(exception)
      }`,
    );

    // Sanitize the response for the client
    // For non-HttpExceptions, we hide the actual error and send a generic 500
    const finalMessage =
      typeof message === 'object' && message !== null
        ? (message as any).message || (message as any).error || 'Error'
        : message;

    response.status(status).json({
      success: false,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: status === HttpStatus.INTERNAL_SERVER_ERROR ? 'Internal Server Error' : finalMessage,
    });
  }
}
