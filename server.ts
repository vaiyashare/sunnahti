import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to support JSON parsing
  app.use(express.json());

  // API 1: Steadfast Courier order placement proxy
  app.post('/api/steadfast/create-order', async (req, res) => {
    try {
      const { apiKey, secretKey, orderData } = req.body;

      if (!apiKey || !secretKey || !orderData) {
        return res.status(400).json({
          success: false,
          message: 'Missing api_key, secret_key, or order details in proxy body.'
        });
      }

      const response = await fetch('https://portal.packzy.com/api/v1/create_order', {
        method: 'POST',
        headers: {
          'Api-Key': apiKey,
          'Secret-Key': secretKey,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          invoice: String(orderData.invoice),
          recipient_name: String(orderData.recipient_name),
          recipient_phone: String(orderData.recipient_phone),
          recipient_address: String(orderData.recipient_address),
          cod_amount: Number(orderData.cod_amount),
          note: String(orderData.note || ''),
          item_description: String(orderData.item_description || 'Herbal Product'),
          total_lot: Number(orderData.total_lot || 1),
          delivery_type: Number(orderData.delivery_type || 0)
        })
      });

      const responseData = await response.json();
      return res.status(response.status).json(responseData);
    } catch (error) {
      console.error('Steadfast Order Placement Error:', error);
      return res.status(500).json({
        success: false,
        message: 'Proxy connection error to Steadfast Courier. Please check server logs.',
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // API 2: Steadfast Courier account balance checker proxy
  app.post('/api/steadfast/get-balance', async (req, res) => {
    try {
      const { apiKey, secretKey } = req.body;

      if (!apiKey || !secretKey) {
        return res.status(400).json({
          success: false,
          message: 'Missing apiKey or secretKey for credential tracking.'
        });
      }

      const response = await fetch('https://portal.packzy.com/api/v1/get_balance', {
        method: 'GET',
        headers: {
          'Api-Key': apiKey,
          'Secret-Key': secretKey,
          'Content-Type': 'application/json'
        }
      });

      const responseData = await response.json();
      return res.status(response.status).json(responseData);
    } catch (error) {
      console.error('Steadfast Balance Check Error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch Steadfast balance.',
        error: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // API 3: FraudShield customer rating and history aggregator lookup proxy
  app.post('/api/fraudshield/check', async (req, res) => {
    try {
      const { apiKey, phone } = req.body;
      const finalApiKey = apiKey || process.env.FRAUDSHIELD_API_KEY || 'cf_vfA41OBSERvLwHFTFZMXgTct2o8kcxEP';

      if (!finalApiKey) {
        return res.status(400).json({
          success: false,
          error: 'Unauthorized',
          message: 'Please update and save your FraudShield API key in settings'
        });
      }

      if (!phone || !/^01[3-9]\d{8}$/.test(phone)) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          message: 'The phone field format is invalid. Required format: 11-digit Bangladeshi number starting with 013-019.'
        });
      }

      const response = await fetch('https://fraudshield.bd/api/customer/check', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${finalApiKey}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({ phone })
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorJson;
        try {
          errorJson = JSON.parse(errorText);
        } catch {
          errorJson = { message: errorText };
        }
        return res.status(response.status).json({
          success: false,
          error: 'FraudShield API issue',
          message: errorJson.message || 'Error occurred targeting upstream service.'
        });
      }

      const data = await response.json();
      return res.json(data);
    } catch (error) {
      console.error('FraudShield Check Exception:', error);
      return res.status(500).json({
        success: false,
        error: 'Proxy Network Error',
        message: 'Unable to connect to FraudShield server.',
        errorDetails: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Hot module replacement alternative: Vite middleware setup
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve production static assets compiled during step
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Sunnahti System running successfully on http://0.0.0.0:${PORT}`);
  });
}

startServer();
