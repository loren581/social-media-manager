import React, { useState } from 'react';
import Button from './Button';

interface InstagramLoginWidgetProps {
  onSuccess: (token: string, userInfo: any) => void;
  onError: (error: string) => void;
  className?: string;
}

const InstagramLoginWidget: React.FC<InstagramLoginWidgetProps> = ({
  onSuccess,
  onError,
  className = ''
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleInstagramLogin = async () => {
    try {
      setIsLoading(true);

      // Step 1: Get Instagram OAuth URL from our backend
      const response = await fetch('/api/instagram/oauth-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error('Failed to get Instagram OAuth URL');
      }

      const { oauthUrl } = await response.json();

      // Step 2: Open Instagram OAuth in popup
      const popup = window.open(
        oauthUrl,
        'instagram-login',
        'width=600,height=700,scrollbars=yes,resizable=yes'
      );

      if (!popup) {
        throw new Error('Popup blocked. Please allow popups for this site.');
      }

      // Step 3: Listen for OAuth completion
      const messageHandler = async (event: MessageEvent) => {
        // Verify origin for security
        if (event.origin !== window.location.origin) {
          return;
        }

        if (event.data.type === 'INSTAGRAM_OAUTH_SUCCESS') {
          popup.close();
          window.removeEventListener('message', messageHandler);

          const { code } = event.data;

          try {
            // Step 4: Exchange code for token
            const tokenResponse = await fetch('/api/instagram/exchange-token', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ code }),
            });

            if (!tokenResponse.ok) {
              throw new Error('Failed to exchange code for token');
            }

            const { token, userInfo } = await tokenResponse.json();
            onSuccess(token, userInfo);

          } catch (error: any) {
            onError(error.message);
          } finally {
            setIsLoading(false);
          }
        }

        if (event.data.type === 'INSTAGRAM_OAUTH_ERROR') {
          popup.close();
          window.removeEventListener('message', messageHandler);
          onError(event.data.error || 'Instagram login failed');
          setIsLoading(false);
        }

        if (event.data.type === 'INSTAGRAM_OAUTH_CANCEL') {
          popup.close();
          window.removeEventListener('message', messageHandler);
          setIsLoading(false);
        }
      };

      window.addEventListener('message', messageHandler);

      // Step 5: Check if popup was closed manually
      const checkClosed = setInterval(() => {
        if (popup.closed) {
          clearInterval(checkClosed);
          window.removeEventListener('message', messageHandler);
          setIsLoading(false);
        }
      }, 1000);

    } catch (error: any) {
      onError(error.message);
      setIsLoading(false);
    }
  };

  return (
    <div className={`instagram-login-widget ${className}`}>
      <Button
        onClick={handleInstagramLogin}
        disabled={isLoading}
        className="flex items-center justify-center space-x-2 bg-gradient-to-r from-purple-500 via-pink-500 to-orange-500 hover:from-purple-600 hover:via-pink-600 hover:to-orange-600"
      >
        {isLoading ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
            <span>Connecting...</span>
          </>
        ) : (
          <>
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
            </svg>
            <span>Connect Instagram</span>
          </>
        )}
      </Button>
    </div>
  );
};

export default InstagramLoginWidget;