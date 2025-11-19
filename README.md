
# EZ KDS - Square Integration Guide

## 1. Architecture Overview

This application uses a **Frontend (React)** and a **Backend (Node.js)**.
- **Frontend**: The visual interface for the kitchen.
- **Backend**: A security guard. It holds your private Square "Client Secret" and handles the OAuth login so your users don't have to.

## 2. Hosting the Backend (Easiest Method: Replit)

We recommend **Replit** because you can just copy-paste the code below.

### Step A: Set up Replit
1.  Go to [Replit.com](https://replit.com) and sign up.
2.  Click **"Create Repl"** and select **"Node.js"**.
3.  In the file list, open `index.js` (or `main.js`).
4.  **Delete everything** in that file and paste the code below:

```javascript
// --- COPY ALL OF THIS INTO REPLIT index.js ---
const express = require('express');
const cors = require('cors');
// Note: Node 18+ has native fetch.
const app = express();

app.use(cors());
app.use(express.json());

// Secrets from Replit Environment Variables
const SQUARE_APP_ID = process.env.SQUARE_APP_ID;
const SQUARE_APP_SECRET = process.env.SQUARE_APP_SECRET;

app.get('/', (req, res) => {
  res.send('EZ KDS Backend is Running! (Enriched Payments Mode)');
});

// Helper to choose correct Square URL
const getBaseUrl = (isSandbox) => 
  isSandbox ? 'https://connect.squareupsandbox.com' : 'https://connect.squareup.com';

// 1. Exchange Auth Code for Token
app.post('/api/exchange-token', async (req, res) => {
  const { code, isSandbox, redirect_uri } = req.body;

  console.log("Received Token Exchange Request");
  
  if (!SQUARE_APP_ID || !SQUARE_APP_SECRET) {
    console.error("Missing Secrets");
    return res.status(500).json({ success: false, error: "Server secrets not configured" });
  }

  const baseUrl = getBaseUrl(isSandbox);
  
  try {
    const payload = {
      client_id: SQUARE_APP_ID,
      client_secret: SQUARE_APP_SECRET,
      code: code,
      grant_type: 'authorization_code',
    };
    if (redirect_uri) payload.redirect_uri = redirect_uri;

    const response = await fetch(`${baseUrl}/oauth2/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Square-Version': '2024-02-22', 
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (data.access_token) {
      res.json({ success: true, token: data.access_token, merchantId: data.merchant_id });
    } else {
      res.status(400).json({ success: false, error: data });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 2. Proxy Payments + Hydrate with Order Details
app.get('/api/payments', async (req, res) => {
  const token = req.headers.authorization;
  const isSandbox = req.headers['x-is-sandbox'] === 'true';
  const baseUrl = getBaseUrl(isSandbox);
  
  // Extract filter params
  const beginTime = req.query.begin_time;

  try {
    // Step A: Fetch recent payments
    // sort_order=ASC to get oldest first (FIFO for Kitchen)
    // We append begin_time if provided to scope the session
    let url = `${baseUrl}/v2/payments?sort_order=ASC&limit=50`;
    if (beginTime) {
        url += `&begin_time=${beginTime}`;
    }

    const paymentsResp = await fetch(url, {
      method: 'GET',
      headers: { 'Authorization': token, 'Content-Type': 'application/json' }
    });
    
    const paymentsData = await paymentsResp.json();
    const payments = paymentsData.payments || [];

    // Step B: Collect Order IDs from the payments
    const orderIds = [...new Set(payments.map(p => p.order_id).filter(id => id))];

    // Step C: Fetch full Order Details (Batch Retrieve)
    let ordersMap = {};
    if (orderIds.length > 0) {
      const ordersResp = await fetch(`${baseUrl}/v2/orders/batch-retrieve`, {
        method: 'POST',
        headers: { 'Authorization': token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_ids: orderIds })
      });
      const ordersData = await ordersResp.json();
      if (ordersData.orders) {
        ordersData.orders.forEach(order => {
          ordersMap[order.id] = order;
        });
      }
    }

    // Step D: Merge Payment info with Order info
    // We attach the 'order_detail' object to the payment
    const enrichedPayments = payments.map(p => ({
      ...p,
      order_detail: ordersMap[p.order_id] || null
    }));

    res.json({ payments: enrichedPayments });
  } catch (error) {
    console.error("Proxy Error:", error);
    res.status(500).json({ error: error.message });
  }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
// --- END COPY ---
```

### Step B: Add Your Secrets
In Replit, look for the **"Tools"** pane on the left. Find **"Secrets"**. Add these two:

1.  `SQUARE_APP_ID`: Your Application ID.
2.  `SQUARE_APP_SECRET`: Your Application Secret.

### Step C: Run and Get URL
1.  Click **Run**.
2.  Copy the URL of the webview window (e.g., `https://ez-kds.replit.app`).
3.  This is your **BACKEND_URL**.

---

## 3. Connect Frontend to Backend

1.  Open `services/squareService.ts` in this project.
2.  Change `USE_MOCK_DATA` to `false`.
3.  Paste your Square App ID into `SQUARE_APP_ID`.
4.  Paste your Replit URL into `BACKEND_URL`.

## 4. Final Square Configuration

1.  Go back to your **Square Developer Dashboard**.
2.  Go to **OAuth** settings.
3.  In **Redirect URL**, add the URL of your Frontend App (check the UI for the exact string).
