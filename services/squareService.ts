
import { Order, OrderState, LineItem, ApiLogEntry } from '../types';

/**
 * ======================================================================
 * DEVELOPER CONFIGURATION
 * ======================================================================
 */

// 1. Your Public Square Application ID (Found in Square Developer Console)
// WARNING: If this starts with 'sandbox-', you are in SANDBOX mode.
// If it starts with 'sq0idp-', you are in PRODUCTION mode.
const SQUARE_APP_ID = 'sq0idp-oVspfc25DBl5UinZseTpiA'; 

// 2. Your Backend URL (Provided from Replit)
const BACKEND_URL = 'https://ff7fc6c5-bb35-4f22-b51a-88ab71d5409f-00-3kykq3fokj5m0.janeway.replit.dev'; 

// 3. Mock Data Logic
// We check LocalStorage dynamically every time a function needs to know the mode.
// This avoids the need to reload the page to switch modes.
export const isMockModeEnabled = (): boolean => {
    return localStorage.getItem('ezkds_use_mock') === 'true';
};

export const toggleMockMode = (enable: boolean) => {
    localStorage.setItem('ezkds_use_mock', enable ? 'true' : 'false');
    // NO RELOAD here. We let React handle the state change.
};

export const safeReload = () => {
    // Clean URL: Remove all query params and hash
    const cleanUrl = window.location.origin + window.location.pathname;
    window.location.href = cleanUrl;
};

// 4. Redirect URI Logic
export const setManualRedirectUri = (uri: string) => {
    if (!uri) {
        localStorage.removeItem('ezkds_manual_redirect_uri');
    } else {
        let clean = uri.trim();
        // Strip blob: if present
        if (clean.startsWith('blob:')) {
            clean = clean.replace('blob:', '');
        }
        localStorage.setItem('ezkds_manual_redirect_uri', clean);
    }
    // For URI changes, we DO reload because this affects external OAuth callbacks
    window.location.reload();
};

export const getRedirectUri = (): string => {
   // 1. Check for manual override first
   const manual = localStorage.getItem('ezkds_manual_redirect_uri');
   if (manual) return manual;

   // 2. Robustly get current URL using Origin + Pathname
   // This is safer than href because it ignores query params (?) and hashes (#) automatically
   let url = window.location.origin + window.location.pathname;

   // 3. Clean up purely for hygiene (remove trailing slash)
   // Square is strict: https://site.com/ and https://site.com are DIFFERENT.
   // We normalize by stripping the trailing slash.
   if (url.endsWith('/') && url.length > 10) { 
       url = url.slice(0, -1);
   }
   
   return url;
};

const REDIRECT_URI = getRedirectUri();


// ======================================================================
// LOGGING SYSTEM
// ======================================================================

type LogListener = (log: ApiLogEntry) => void;
const listeners: LogListener[] = [];

export const subscribeToApiLogs = (listener: LogListener) => {
    listeners.push(listener);
    return () => {
        const idx = listeners.indexOf(listener);
        if (idx > -1) listeners.splice(idx, 1);
    };
};

const broadcastLog = (method: string, endpoint: string, data: any, status: number = 200) => {
    const log: ApiLogEntry = {
        id: Math.random().toString(36).substring(2),
        timestamp: new Date().toISOString(),
        method,
        endpoint,
        status,
        data
    };
    listeners.forEach(fn => fn(log));
};


// ======================================================================
// INTERNAL SERVICE LOGIC
// ======================================================================

// Detect Environment based on App ID prefix
const isSandbox = SQUARE_APP_ID.trim().startsWith('sandbox-');

// ----------------------------------------------------------------------
// REAL SQUARE API IMPLEMENTATION
// ----------------------------------------------------------------------

const initiateRealOAuth = () => {
  // Double check specifically for blob URLs which cause failures
  if (window.location.protocol === 'blob:' || window.location.href.startsWith('blob:')) {
      alert("SECURITY ERROR: Square cannot authenticate from a 'blob:' preview URL. You MUST deploy this app to a real URL (like Vercel, Netlify, or Google Cloud Run) to log in.");
      return;
  }

  const scopes = ['PAYMENTS_READ', 'MERCHANT_PROFILE_READ', 'ORDERS_READ']; // Added ORDERS_READ
  
  const baseUrl = isSandbox 
    ? 'https://connect.squareupsandbox.com' 
    : 'https://connect.squareup.com';

  // Use URLSearchParams for safe encoding
  const params = new URLSearchParams();
  params.append('client_id', SQUARE_APP_ID.trim());
  params.append('scope', scopes.join(' '));
  params.append('session', 'false');
  params.append('state', Math.random().toString(36).substring(7));
  params.append('redirect_uri', REDIRECT_URI);

  const url = `${baseUrl}/oauth2/authorize?${params.toString()}`;
  
  console.log(`[EZ KDS] Initiating OAuth...`);
  window.location.href = url;
};

const exchangeCodeForTokenReal = async (code: string): Promise<{ accessToken: string; merchantId: string }> => {
  try {
    broadcastLog('POST', '/api/exchange-token', { code: '***', redirect_uri: REDIRECT_URI });
    
    const response = await fetch(`${BACKEND_URL}/api/exchange-token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        code,
        isSandbox,
        redirect_uri: REDIRECT_URI // CRITICAL: Square verifies this matches the auth request
      })
    });
    
    const data = await response.json();
    broadcastLog('RESPONSE', '/api/exchange-token', data, response.status);

    if (!data.success) {
        console.error("[EZ KDS] Backend Error Details:", data);
        throw new Error('Token exchange failed: ' + (JSON.stringify(data.error) || 'Unknown Error'));
    }
    
    return {
      accessToken: data.token,
      merchantId: data.merchantId
    };
  } catch (error) {
    console.error('Backend Connection Error:', error);
    throw error;
  }
};

const fetchRealPaymentsFromApi = async (accessToken: string, beginTime?: string): Promise<Order[]> => {
  try {
    // Construct URL with begin_time if present
    let url = `${BACKEND_URL}/api/payments`;
    if (beginTime) {
        url += `?begin_time=${encodeURIComponent(beginTime)}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'X-Is-Sandbox': isSandbox ? 'true' : 'false'
      }
    });

    const data = await response.json();
    
    // Log the raw response for the Debug Console
    broadcastLog('GET', '/api/payments', data, response.status);
    
    if (data.errors) {
        console.error("Square API Errors via Proxy:", data.errors);
        throw new Error(JSON.stringify(data.errors));
    }
    
    return (data.payments || []).map(mapSquarePaymentToAppOrder);
  } catch (error: any) {
    console.error("Payment Fetch Error:", error);
    broadcastLog('ERROR', '/api/payments', { message: error.message }, 500);
    return [];
  }
};

const mapSquarePaymentToAppOrder = (payment: any): Order => {
  // 1. Check if we have the hydrated Order Detail from the backend
  const orderDetail = payment.order_detail;

  // 2. Determine Line Items
  let line_items: LineItem[] = [];

  if (orderDetail && orderDetail.line_items && orderDetail.line_items.length > 0) {
      // MAP REAL ITEMS from Order API
      line_items = orderDetail.line_items.map((li: any) => ({
          uid: li.uid,
          name: li.name,
          quantity: li.quantity,
          note: li.note, // Item level note
          modifiers: li.modifiers?.map((m: any) => ({
              uid: m.uid,
              name: m.name,
              price_money: m.price_money
          })) || [],
          variation_name: li.variation_name
      }));
  } else {
      // FALLBACK: If no order detail or no items, use Transaction generic
      line_items = [{
          uid: payment.id,
          name: "Transaction",
          quantity: "1",
          note: payment.note || "No item details available",
          modifiers: []
      }];
  }

  // 3. Construct Ticket Name
  // Prefer Ticket Name -> Customer Name -> Order ID -> Transaction ID
  let ticketName = "Ticket";
  if (orderDetail?.ticket_name) {
      ticketName = orderDetail.ticket_name;
  } else if (payment.id) {
      ticketName = `Trans #${payment.id.slice(-4)}`;
  }

  // 4. Top Level Note (from Payment or Order)
  let topLevelNote = payment.note; 
  if (!topLevelNote && orderDetail?.note) {
      topLevelNote = orderDetail.note;
  }
  
  // 5. Determine Fulfillment Type (For Here vs To Go)
  // We DO NOT default to "For Here" anymore. If undefined, we show nothing.
  let fulfillmentType: string | undefined = undefined; 
  
  if (orderDetail?.fulfillments && orderDetail.fulfillments.length > 0) {
      const type = orderDetail.fulfillments[0].type;
      if (type === 'PICKUP') {
          fulfillmentType = "Pick Up";
      } else if (type === 'DELIVERY') {
          fulfillmentType = "Delivery";
      } else if (type === 'SHIPMENT') {
          fulfillmentType = "Shipment";
      }
  }
  
  return {
    id: payment.id, // Use Payment ID as the primary KDS Key
    location_id: payment.location_id,
    created_at: payment.created_at, // Use Payment creation time
    state: OrderState.OPEN, 
    total_money: payment.amount_money,
    ticket_name: ticketName,
    line_items: line_items,
    note: topLevelNote,
    fulfillment_type: fulfillmentType
  };
};


// ----------------------------------------------------------------------
// MOCK IMPLEMENTATION
// ----------------------------------------------------------------------

const MOCK_ITEMS = ['Cheeseburger', 'Fried Chicken Sandwich', 'Cobb Salad', 'Truffle Fries', 'Milkshake', 'Onion Rings'];
const MOCK_MODIFIERS = ['No Onions', 'Extra Cheese', 'Sauce on Side', 'Gluten Free Bun', 'Well Done'];
const MOCK_VARIATIONS = ['Small', 'Large', 'Regular', 'Spicy', 'Combo'];
const MOCK_NAMES = ['Table 4', 'Order #992', 'UberEats #A12', 'John D.', 'Bar Seat 2'];
const MOCK_FULFILLMENT = ['Pick Up', 'Delivery', undefined, undefined, 'Pick Up']; // Added undefined to simulate no badge

const genId = () => Math.random().toString(36).substr(2, 9);

const generateRandomOrder = (): Order => {
  const itemCount = Math.floor(Math.random() * 3) + 1;
  const line_items: LineItem[] = [];

  for (let i = 0; i < itemCount; i++) {
    const hasMod = Math.random() > 0.7;
    const hasVar = Math.random() > 0.5;
    
    line_items.push({
      uid: genId(),
      name: MOCK_ITEMS[Math.floor(Math.random() * MOCK_ITEMS.length)],
      quantity: '1',
      modifiers: hasMod ? [{ uid: genId(), name: MOCK_MODIFIERS[Math.floor(Math.random() * MOCK_MODIFIERS.length)] }] : [],
      variation_name: hasVar ? MOCK_VARIATIONS[Math.floor(Math.random() * MOCK_VARIATIONS.length)] : undefined,
      note: Math.random() > 0.8 ? 'Allergy: Peanuts' : undefined
    });
  }

  return {
    id: genId(),
    location_id: 'L_MOCK_123',
    created_at: new Date().toISOString(),
    state: OrderState.OPEN,
    line_items,
    total_money: { amount: 2500, currency: 'USD' },
    ticket_name: MOCK_NAMES[Math.floor(Math.random() * MOCK_NAMES.length)],
    fulfillment_type: MOCK_FULFILLMENT[Math.floor(Math.random() * MOCK_FULFILLMENT.length)]
  };
};

const connectSquareMock = async (): Promise<{ accessToken: string; merchantId: string }> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        accessToken: 'mock_sq_access_token_' + genId(),
        merchantId: 'mock_merchant_id'
      });
    }, 1500);
  });
};


// ----------------------------------------------------------------------
// EXPORTED SERVICE API
// ----------------------------------------------------------------------

export const hasValidConfig = (): boolean => {
  if (isMockModeEnabled()) return true;
  return (SQUARE_APP_ID as string) !== 'sandbox-sq0idb-YOUR_APP_ID_HERE' && (SQUARE_APP_ID as string).length > 5;
};

export const isSandboxMode = (): boolean => {
    return isSandbox;
};

export const getSquareAppId = (): string => {
    return SQUARE_APP_ID;
};

export const connectSquare = async (): Promise<{ accessToken: string; merchantId: string } | void> => {
  if (isMockModeEnabled()) {
    return connectSquareMock();
  } else {
    initiateRealOAuth();
    return new Promise(() => {}); 
  }
};

export const completeOAuthFlow = async (code: string): Promise<{ accessToken: string; merchantId: string }> => {
  if (isMockModeEnabled()) {
     return connectSquareMock();
  } else {
     return exchangeCodeForTokenReal(code);
  }
};

export const fetchActiveOrders = async (accessToken: string, beginTime?: string): Promise<Order[]> => {
    if (isMockModeEnabled()) {
        return [];
    }
    // Now calls the payment logic with optional beginTime
    return fetchRealPaymentsFromApi(accessToken, beginTime);
};

export const generateMockIncomingOrder = (): Order => {
    return generateRandomOrder();
};
