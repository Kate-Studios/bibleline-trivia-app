const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

export interface JWTPayload {
  id: string;
  iat?: number;
  exp?: number;
}

// Simple JWT implementation without external dependencies
function base64UrlEncode(str: string): string {
  return btoa(str)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

function base64UrlDecode(str: string): string {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) {
    str += '=';
  }
  return atob(str);
}

async function signJWT(payload: JWTPayload): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  
  const jwtPayload = {
    ...payload,
    iat: now,
    exp: now + (7 * 24 * 60 * 60) // 7 days
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(jwtPayload));
  
  // Simple HMAC-SHA256 implementation
  const data = `${encodedHeader}.${encodedPayload}`;
  const signature = base64UrlEncode(await hmacSha256(data, JWT_SECRET));
  
  return `${data}.${signature}`;
}

async function verifyJWT(token: string): Promise<JWTPayload> {
  try {
    console.log("Verifying JWT token:", token.substring(0, 20) + "...");
    const parts = token.split('.');
    if (parts.length !== 3) {
      console.log("Invalid token format - expected 3 parts, got:", parts.length);
      throw new Error('Invalid token format');
    }

    const [header, payload, signature] = parts;
    
    // Verify signature
    const data = `${header}.${payload}`;
    const expectedSignature = base64UrlEncode(await hmacSha256(data, JWT_SECRET));
    
    if (signature !== expectedSignature) {
      throw new Error('Invalid signature');
    }

    // Decode payload
    const decodedPayload = JSON.parse(base64UrlDecode(payload));
    
    // Check expiration
    if (decodedPayload.exp && decodedPayload.exp < Math.floor(Date.now() / 1000)) {
      throw new Error('Token expired');
    }

    return decodedPayload;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
}

// Simple HMAC-SHA256 implementation
async function hmacSha256(data: string, key: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(key);
  const dataBuffer = encoder.encode(data);
  
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  
  const signature = await crypto.subtle.sign('HMAC', cryptoKey, dataBuffer);
  return Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

export { signJWT, verifyJWT };
