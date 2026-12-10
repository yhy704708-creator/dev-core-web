
      const originalError = console.error;
      console.error = (...args) => {
        if (typeof args[0] === 'string' && args[0].includes('ResizeObserver loop')) return;
        originalError(...args);
      };
      window.addEventListener('error', (e) => {
        if (e.message && e.message.includes('ResizeObserver loop')) {
          e.stopImmediatePropagation();
        }
      }, true); // Use capture phase to intercept before Vite
      window.onerror = function (msg) {
        if (msg.includes('ResizeObserver loop')) return true;
      };
    