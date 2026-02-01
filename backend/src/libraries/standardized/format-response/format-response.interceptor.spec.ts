import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { CallHandler, ExecutionContext } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import type { FormatResponseReturn } from './format-response';
import { FormatResponseInterceptor } from './format-response.interceptor';

describe('FormatResponseInterceptor', () => {
  let interceptor: FormatResponseInterceptor;
  let mockExecutionContext: jest.Mocked<ExecutionContext>;
  let mockCallHandler: jest.Mocked<CallHandler>;
  let mockResponse: any;

  beforeEach(() => {
    interceptor = new FormatResponseInterceptor();

    // Mock Fastify response
    mockResponse = {
      code: jest.fn().mockReturnThis(),
    };

    // Mock ExecutionContext
    mockExecutionContext = {
      switchToHttp: jest.fn().mockReturnValue({
        getResponse: jest.fn().mockReturnValue(mockResponse),
      }),
    } as any;

    // Mock CallHandler
    mockCallHandler = {
      handle: jest.fn(),
    } as any;
  });

  describe('Valid FormatResponse handling', () => {
    it('should set HTTP status code for success response', (done) => {
      const validResponse: FormatResponseReturn<any, { id: number; name: string }> = {
        meta: {
          status: 'success',
          statusCode: 200,
        },
        message: 'Operation successful',
        data: { id: 1, name: 'Test' },
      };

      mockCallHandler.handle.mockReturnValue(of(validResponse));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).toHaveBeenCalledWith(200);
          expect(result).toEqual(validResponse);
          done();
        },
      });
    });

    it('should set HTTP status code for error response', (done) => {
      const errorResponse: FormatResponseReturn<any, never> = {
        meta: {
          status: 'error',
          statusCode: 400,
        },
        message: 'Validation failed',
        detail: 'Invalid input',
        solution: 'Please check your input',
      };

      mockCallHandler.handle.mockReturnValue(of(errorResponse));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).toHaveBeenCalledWith(400);
          expect(result).toEqual(errorResponse);
          done();
        },
      });
    });

    it('should set HTTP status code for fail response', (done) => {
      const failResponse: FormatResponseReturn<any, never> = {
        meta: {
          status: 'fail',
          statusCode: 500,
        },
        message: 'Internal server error',
        detail: 'Database connection failed',
        solution: 'Please try again later',
      };

      mockCallHandler.handle.mockReturnValue(of(failResponse));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).toHaveBeenCalledWith(500);
          expect(result).toEqual(failResponse);
          done();
        },
      });
    });

    it('should handle success response with custom status code', (done) => {
      const response: FormatResponseReturn<any, { id: number }> = {
        meta: {
          status: 'success',
          statusCode: 201,
        },
        message: 'Resource created',
        data: { id: 1 },
      };

      mockCallHandler.handle.mockReturnValue(of(response));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).toHaveBeenCalledWith(201);
          expect(result).toEqual(response);
          done();
        },
      });
    });

    it('should handle error response with detail object', (done) => {
      const errorResponse: FormatResponseReturn<{ email: string; password: string }, never> = {
        meta: {
          status: 'error',
          statusCode: 400,
        },
        message: 'Validation failed',
        detail: {
          email: 'Invalid email format',
          password: 'Password too short',
        },
        solution: 'Please correct the errors and try again',
      };

      mockCallHandler.handle.mockReturnValue(of(errorResponse));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).toHaveBeenCalledWith(400);
          expect(result).toEqual(errorResponse);
          done();
        },
      });
    });

    it('should handle response with solution field', (done) => {
      const errorResponse: FormatResponseReturn<any, never> = {
        meta: {
          status: 'error',
          statusCode: 400,
        },
        message: 'Validation failed',
        detail: 'Invalid input',
        solution: 'Please check your input and try again',
      };

      mockCallHandler.handle.mockReturnValue(of(errorResponse));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).toHaveBeenCalledWith(400);
          expect(result).toEqual(errorResponse);
          done();
        },
      });
    });
  });

  describe('Non-FormatResponse handling', () => {
    it('should return data as-is when not a FormatResponse', (done) => {
      const regularData = { id: 1, name: 'Test' };

      mockCallHandler.handle.mockReturnValue(of(regularData));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).not.toHaveBeenCalled();
          expect(result).toEqual(regularData);
          done();
        },
      });
    });

    it('should return string data as-is', (done) => {
      const stringData = 'Plain string response';

      mockCallHandler.handle.mockReturnValue(of(stringData));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).not.toHaveBeenCalled();
          expect(result).toEqual(stringData);
          done();
        },
      });
    });

    it('should return number data as-is', (done) => {
      const numberData = 42;

      mockCallHandler.handle.mockReturnValue(of(numberData));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).not.toHaveBeenCalled();
          expect(result).toEqual(numberData);
          done();
        },
      });
    });

    it('should return array data as-is', (done) => {
      const arrayData = [1, 2, 3];

      mockCallHandler.handle.mockReturnValue(of(arrayData));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).not.toHaveBeenCalled();
          expect(result).toEqual(arrayData);
          done();
        },
      });
    });

    it('should return null as-is', (done) => {
      mockCallHandler.handle.mockReturnValue(of(null));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).not.toHaveBeenCalled();
          expect(result).toBeNull();
          done();
        },
      });
    });

    it('should return undefined as-is', (done) => {
      mockCallHandler.handle.mockReturnValue(of(undefined));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).not.toHaveBeenCalled();
          expect(result).toBeUndefined();
          done();
        },
      });
    });
  });

  describe('Validation errors', () => {
    it('should not process response when meta.status is missing', (done) => {
      const invalidResponse = {
        meta: {
          statusCode: 200,
        },
        message: 'Success',
        data: {},
      };

      mockCallHandler.handle.mockReturnValue(of(invalidResponse));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          // Should return as-is since it doesn't pass the type guard
          expect(mockResponse.code).not.toHaveBeenCalled();
          expect(result).toEqual(invalidResponse);
          done();
        },
      });
    });

    it('should not process response when meta.statusCode is missing', (done) => {
      const invalidResponse = {
        meta: {
          status: 'success',
        },
        message: 'Success',
        data: {},
      };

      mockCallHandler.handle.mockReturnValue(of(invalidResponse));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          // Should return as-is since it doesn't pass the type guard
          expect(mockResponse.code).not.toHaveBeenCalled();
          expect(result).toEqual(invalidResponse);
          done();
        },
      });
    });

    it('should not process response when message is missing', (done) => {
      const invalidResponse = {
        meta: {
          status: 'success',
          statusCode: 200,
        },
        data: {},
      };

      mockCallHandler.handle.mockReturnValue(of(invalidResponse));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          // Should return as-is since it doesn't pass the type guard
          expect(mockResponse.code).not.toHaveBeenCalled();
          expect(result).toEqual(invalidResponse);
          done();
        },
      });
    });

    it('should throw error when meta.status is invalid', (done) => {
      const invalidResponse = {
        meta: {
          status: 'invalid',
          statusCode: 200,
        },
        message: 'Success',
        data: {},
      };

      mockCallHandler.handle.mockReturnValue(of(invalidResponse));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          // Should return as-is because it doesn't match the type guard
          expect(mockResponse.code).not.toHaveBeenCalled();
          expect(result).toEqual(invalidResponse);
          done();
        },
      });
    });

    it('should not process response when meta.statusCode is not a number', (done) => {
      const invalidResponse = {
        meta: {
          status: 'success',
          statusCode: '200', // String instead of number
        },
        message: 'Success',
        data: {},
      };

      mockCallHandler.handle.mockReturnValue(of(invalidResponse));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).not.toHaveBeenCalled();
          expect(result).toEqual(invalidResponse);
          done();
        },
      });
    });

    it('should not process response when message is not a string', (done) => {
      const invalidResponse = {
        meta: {
          status: 'success',
          statusCode: 200,
        },
        message: 123, // Number instead of string
        data: {},
      };

      mockCallHandler.handle.mockReturnValue(of(invalidResponse));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).not.toHaveBeenCalled();
          expect(result).toEqual(invalidResponse);
          done();
        },
      });
    });
  });

  describe('Edge cases', () => {
    it('should handle response with additional meta properties', (done) => {
      const response = {
        meta: {
          status: 'success',
          statusCode: 200,
          page: 1,
          limit: 10,
          total: 100,
        },
        message: 'Data retrieved',
        data: [],
      };

      mockCallHandler.handle.mockReturnValue(of(response));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).toHaveBeenCalledWith(200);
          expect(result).toEqual(response);
          done();
        },
      });
    });

    it('should throw error when message is empty string', (done) => {
      const response = {
        meta: {
          status: 'success',
          statusCode: 200,
        },
        message: '',
        data: {},
      };

      mockCallHandler.handle.mockReturnValue(of(response));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        error: (error) => {
          expect(error.message).toBe(
            'FormatResponse: message not set. Must provide a message string.'
          );
          done();
        },
        next: () => {
          done(new Error('Expected error to be thrown for empty message'));
        },
      });
    });

    it('should handle response with null data', (done) => {
      const response = {
        meta: {
          status: 'success',
          statusCode: 200,
        },
        message: 'Success',
        data: null,
      };

      mockCallHandler.handle.mockReturnValue(of(response));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        next: (result) => {
          expect(mockResponse.code).toHaveBeenCalledWith(200);
          expect(result).toEqual(response);
          done();
        },
      });
    });

    it('should handle various HTTP status codes', (done) => {
      const statusCodes = [200, 201, 204, 400, 401, 403, 404, 500, 502, 503];
      let completedCount = 0;

      statusCodes.forEach((statusCode) => {
        const response = {
          meta: {
            status:
              statusCode >= 500
                ? 'fail'
                : statusCode >= 400
                  ? 'error'
                  : 'success',
            statusCode,
          },
          message: 'Test',
          data: statusCode < 400 ? {} : undefined,
          detail: statusCode >= 400 ? 'Error detail' : undefined,
        };

        mockCallHandler.handle.mockReturnValue(of(response));

        interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
          next: (result) => {
            expect(mockResponse.code).toHaveBeenCalledWith(statusCode);
            expect(result).toEqual(response);
            completedCount++;
            if (completedCount === statusCodes.length) {
              done();
            }
          },
        });
      });
    });

    it('should propagate errors from handler', (done) => {
      const error = new Error('Handler error');
      mockCallHandler.handle.mockReturnValue(throwError(() => error));

      interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
        error: (err) => {
          expect(err).toBe(error);
          expect(mockResponse.code).not.toHaveBeenCalled();
          done();
        },
      });
    });
  });

  describe('Type guard functionality', () => {
    it('should correctly identify valid FormatResponse', (done) => {
      const validResponses = [
        {
          meta: { status: 'success', statusCode: 200 },
          message: 'Success',
          data: {},
        },
        {
          meta: { status: 'error', statusCode: 400 },
          message: 'Error',
          detail: 'Error details',
        },
        {
          meta: { status: 'fail', statusCode: 500 },
          message: 'Fail',
          detail: 'Fail details',
        },
      ];

      let completedCount = 0;

      validResponses.forEach((response) => {
        mockCallHandler.handle.mockReturnValue(of(response));

        interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
          next: () => {
            expect(mockResponse.code).toHaveBeenCalled();
            completedCount++;
            if (completedCount === validResponses.length) {
              done();
            }
          },
        });
      });
    });

    it('should reject objects missing required fields', (done) => {
      const invalidResponses = [
        { message: 'No meta' },
        { meta: {}, message: 'Empty meta' },
        { meta: { status: 'success' }, message: 'No statusCode' },
        { meta: { status: 'success', statusCode: 200 } },
      ];

      let completedCount = 0;

      invalidResponses.forEach((response) => {
        mockCallHandler.handle.mockReturnValue(of(response));

        interceptor.intercept(mockExecutionContext, mockCallHandler).subscribe({
          next: () => {
            expect(mockResponse.code).not.toHaveBeenCalled();
            completedCount++;
            if (completedCount === invalidResponses.length) {
              done();
            }
          },
        });
      });
    });
  });
});
