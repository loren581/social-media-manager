import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
  }

  const { code, error, error_description, state } = req.query;

  // Return HTML that sends message to parent window (popup)
  const sendMessageToParent = (type: string, data: any = {}) => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Instagram Login</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            margin: 0;
            background: linear-gradient(45deg, #405de6, #5851db, #833ab4, #c13584, #e1306c, #fd1d1d);
            color: white;
            text-align: center;
          }
          .container {
            background: rgba(255, 255, 255, 0.1);
            backdrop-filter: blur(10px);
            padding: 2rem;
            border-radius: 12px;
            border: 1px solid rgba(255, 255, 255, 0.2);
          }
          .loading {
            font-size: 18px;
          }
          .error {
            color: #ff6b6b;
            font-weight: 500;
          }
          .success {
            color: #51cf66;
            font-weight: 500;
          }
        </style>
      </head>
      <body>
        <div class="container">
          ${type === 'success' ? 
            '<div class="success">✅ Instagram connected successfully!</div>' : 
            type === 'error' ? 
            `<div class="error">❌ ${data.message || 'Login failed'}</div>` :
            '<div class="loading">Processing Instagram login...</div>'
          }
        </div>
        <script>
          // Send message to parent window (popup opener)
          if (window.opener) {
            window.opener.postMessage({
              type: '${type}',
              ...${JSON.stringify(data)}
            }, window.location.origin);
          }
          
          // Close popup after a short delay
          setTimeout(() => {
            window.close();
          }, ${type === 'error' ? '3000' : '1500'});
        </script>
      </body>
      </html>
    `;
  };

  try {
    // Handle OAuth errors
    if (error) {
      console.error('Instagram OAuth error:', error, error_description);
      return res.status(400).send(
        sendMessageToParent('INSTAGRAM_OAUTH_ERROR', {
          error: error_description || error
        })
      );
    }

    // Handle user cancellation
    if (!code) {
      return res.status(400).send(
        sendMessageToParent('INSTAGRAM_OAUTH_CANCEL', {
          message: 'Login cancelled'
        })
      );
    }

    // Success - send code to parent window for token exchange
    return res.status(200).send(
      sendMessageToParent('INSTAGRAM_OAUTH_SUCCESS', {
        code: code as string,
        state: state as string
      })
    );

  } catch (error: any) {
    console.error('OAuth callback error:', error);
    return res.status(500).send(
      sendMessageToParent('INSTAGRAM_OAUTH_ERROR', {
        error: 'Internal server error'
      })
    );
  }
}