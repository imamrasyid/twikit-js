export function buildQuery(params: Record<string, any>): string {
  const searchParams = new URLSearchParams();
  
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) {
      if (typeof value === 'object') {
        searchParams.append(key, JSON.stringify(value));
      } else {
        searchParams.append(key, String(value));
      }
    }
  }
  
  return searchParams.toString();
}

export function buildGraphQLVariables(variables: Record<string, any>): string {
  return JSON.stringify(variables);
}

export function extractCsrfToken(html: string): string | null {
  const match = html.match(/ct0=([^;]+)/);
  return match ? match[1] : null;
}

export function extractGuestToken(response: any): string | null {
  return response?.guest_token || null;
}

export function generateRandomString(length: number = 16): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}