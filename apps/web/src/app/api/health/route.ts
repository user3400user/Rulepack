import { NextResponse } from 'next/server';

export const runtime = 'edge';

export function GET() {
  return NextResponse.json({
    ok: true,
    service: 'rulepack-web',
    version: process.env.npm_package_version ?? '0.0.1',
    timestamp: new Date().toISOString(),
  });
}
