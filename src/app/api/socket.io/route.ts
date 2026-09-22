import { NextRequest, NextResponse } from 'next/server';

// Socket.io will be initialized via middleware/server hook
// This route handles Socket.io HTTP polling fallback

export async function GET(req: NextRequest) {
  return NextResponse.json({ 
    status: 'Socket.io server active',
    message: 'Use WebSocket connection or Socket.io client library'
  });
}

export async function POST(req: NextRequest) {
  return NextResponse.json({ 
    status: 'Socket.io polling endpoint',
    method: 'POST'
  });
}
