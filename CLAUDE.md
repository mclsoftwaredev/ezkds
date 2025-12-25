# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

EZ KDS is a Kitchen Display System (KDS) that integrates with Square's payment and order APIs. It displays real-time orders from Square POS systems in a visual grid layout, allowing kitchen staff to track, manage, and "bump" (complete) orders. The app includes AI-powered kitchen load analysis using Google Gemini.

## Architecture

### Three-Tier System

1. **Frontend (React + TypeScript)**: This repository contains the React application that runs in the browser
2. **Backend (Node.js/Express)**: A separate server (typically hosted on Replit) that securely handles OAuth and proxies Square API requests
3. **Square API**: External payment and order data source

### Key Services

- **squareService.ts**: Manages Square authentication (OAuth flow), payment/order fetching, and mode switching (mock vs production vs sandbox). The service can operate in three modes:
  - Real Square API (production or sandbox)
  - Mock mode (demo data without Square connection)
  - Mode is controlled via localStorage (`ezkds_use_mock`)

- **geminiService.ts**: Handles AI analysis of kitchen load and text-to-speech announcements using Google Gemini API

- **soundService.ts**: Plays notification sounds when new orders arrive

### Data Flow

1. App initiates OAuth flow → Square OAuth → Backend exchanges code for token
2. Frontend polls backend `/api/payments` endpoint with session start time filter
3. Backend fetches payments from Square, then batch-retrieves full order details (items, modifiers, notes)
4. Backend returns "enriched" payments with order details attached as `order_detail`
5. Frontend maps the enriched payment data to `Order` objects and displays them as ticket cards

### State Management

- **orders**: Active orders displayed on screen (FIFO queue)
- **completedOrders**: Bumped orders (available for recall)
- **sessionStartTime**: ISO timestamp set on connection, used to scope API queries to current session only
- Order deduplication happens client-side using Set comparisons against both active and completed order IDs

## Development Commands

```bash
# Install dependencies
npm install

# Start development server (port 3000)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Configuration

### Square Integration Setup

1. Edit `services/squareService.ts`:
   - Set `SQUARE_APP_ID` to your Square Application ID
   - Set `BACKEND_URL` to your deployed backend URL (e.g., Replit)

2. Square App ID prefix determines environment:
   - `sandbox-*` → Sandbox mode
   - `sq0idp-*` → Production mode

3. Backend OAuth settings:
   - The backend must have `SQUARE_APP_ID` and `SQUARE_APP_SECRET` in environment variables
   - Redirect URI must exactly match between app, backend, and Square dashboard (no trailing slash)

### Environment Variables

Create a `.env` file with:
```
GEMINI_API_KEY=your_gemini_api_key_here
```

The Vite config injects this as `process.env.API_KEY` and `process.env.GEMINI_API_KEY`.

### Settings Persistence

User settings are stored in localStorage as `ezkds_settings`:
- App background color
- Ticket background color
- Late ticket color/threshold
- Sound preferences
- Polling interval

## Component Structure

- **App.tsx**: Main orchestrator - handles connection state, order polling, bump/recall logic
- **TicketCard**: Individual order display with items, modifiers, timing, fulfillment badges
- **StatsBar**: Top bar showing order counts, average bump time, action buttons
- **GeminiAssistant**: AI summary overlay panel
- **RecallModal**: Shows completed orders for recall/undo
- **AllDayPanel**: Side panel showing all active orders in list view
- **SettingsModal**: User preferences configuration
- **DebugConsole**: Real-time API call logging for troubleshooting

## Key TypeScript Types

See `types.ts` for:
- `Order`: Core order structure with line items, modifiers, fulfillment type
- `LineItem`: Individual menu item with quantity, modifiers, variation, note
- `OrderState`: OPEN | COMPLETED | CANCELED
- `AppSettings`: User preferences structure
- `ApiLogEntry`: Debug logging structure

## Square API Specifics

### OAuth Flow
1. User clicks "Connect with Square"
2. App redirects to Square OAuth (`/oauth2/authorize`)
3. Square redirects back with `?code=...`
4. Frontend sends code to backend `/api/exchange-token`
5. Backend exchanges code for access token using client secret
6. Frontend stores token and begins polling

### Payment to Order Mapping
- Payments are the primary KDS key (not order IDs)
- Backend enriches payments with full order details via `/v2/orders/batch-retrieve`
- If order details unavailable, falls back to "Transaction" generic line item
- Fulfillment types: PICKUP → "Pick Up", DELIVERY → "Delivery", undefined → no badge

### Polling Strategy
- Default: 10 second interval (configurable in settings)
- Sends `begin_time` parameter to scope queries to current session
- Client-side deduplication prevents double-display of already-bumped orders
- Sound triggers only on order count increase

## Testing with Mock Mode

The app includes a "Demo Mode" that generates realistic mock orders without Square connection:

1. Click "Try Demo Mode" on login screen
2. System generates mock orders with random items, modifiers, variations
3. Use "Simulate Order" button in stats bar to add more mock orders
4. Exit demo mode returns to login screen

## Deployment Considerations

### URL Requirements
- Square OAuth requires stable HTTPS URL (not `blob:` or WebContainer preview URLs)
- For IDX/StackBlitz: use "Deploy App" feature to get real URL
- Redirect URI must match exactly in:
  - Square Developer Dashboard OAuth settings
  - Backend token exchange request
  - Frontend OAuth initiation

### Backend Hosting
- Backend typically hosted on Replit, Railway, or similar
- Must handle CORS for frontend domain
- Must securely store Square client secret in environment variables
- Backend enriches payments with order details before returning to frontend

## Common Development Tasks

### Adding a new API endpoint
1. Add endpoint to backend (Replit)
2. Add corresponding fetch function in `squareService.ts`
3. Add logging via `broadcastLog()` for debug console
4. Update types in `types.ts` if needed

### Modifying order display
1. Update `TicketCard.tsx` for visual changes
2. Modify `mapSquarePaymentToAppOrder()` in `squareService.ts` for data mapping changes
3. Update `Order` or `LineItem` interfaces in `types.ts` for structural changes

### Changing polling behavior
1. Adjust polling interval in `AppSettings` (SettingsModal)
2. Modify polling logic in `App.tsx` useEffect (lines ~163-204)
3. Update `fetchActiveOrders()` parameters if adding filters
