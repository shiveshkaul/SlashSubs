import { NextRequest, NextResponse } from 'next/server';
import admin from '@/lib/firebase-admin';
import { ZodSchema, z } from 'zod';
import xss from 'xss';

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function verifyAuth(req: NextRequest): Promise<string> {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.split(' ')[1];

  if (!token) {
    throw new ApiError(401, 'No authorization token provided.');
  }

  try {
    const decodedToken = await admin.auth().verifyIdToken(token);
    return decodedToken.uid;
  } catch (error) {
    console.error('Error verifying auth token:', error);
    throw new ApiError(401, 'Invalid or expired authorization token.');
  }
}

export async function validateBody<T>(req: NextRequest, schema: ZodSchema<T>): Promise<T> {
    try {
        const body = await req.json();
        const parsed = schema.safeParse(body);
        if (!parsed.success) {
            const errors = parsed.error.issues.map(issue => `${issue.path.join('.')} - ${issue.message}`).join(', ');
            throw new ApiError(400, `Invalid request body: ${errors}`);
        }
        return parsed.data;
    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(400, "Invalid JSON in request body.");
    }
}

export function sanitize(obj: Record<string, any>): Record<string, any> {
    const sanitizedObj: Record<string, any> = {};
    for (const key in obj) {
        if (typeof obj[key] === 'string') {
            sanitizedObj[key] = xss(obj[key]);
        } else if (typeof obj[key] === 'object' && obj[key] !== null) {
            sanitizedObj[key] = sanitize(obj[key]);
        } else {
            sanitizedObj[key] = obj[key];
        }
    }
    return sanitizedObj;
}


export function handleError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  // Log the full error for debugging on the server
  console.error('An unexpected error occurred:', error);
  return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
}
