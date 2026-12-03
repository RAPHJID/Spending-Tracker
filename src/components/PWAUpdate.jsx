import { useRegisterSW } from "virtual:pwa-register/react";

import {
  Download,
  WifiOff,
  X,
} from "lucide-react";

function PWAUpdate() {
  const {
    offlineReady: [
      offlineReady,
      setOfflineReady,
    ],

    needRefresh: [
      needRefresh,
      setNeedRefresh,
    ],

    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(swUrl, registration) {
      console.log(
        "Margin service worker registered:",
        swUrl
      );

      if (registration) {
        setInterval(() => {
          registration.update().catch(
            console.error
          );
        }, 60 * 60 * 1000);
      }
    },

    onRegisterError(error) {
      console.error(
        "Service worker registration failed:",
        error
      );
    },
  });

  function dismiss() {
    setOfflineReady(false);
    setNeedRefresh(false);
  }

  if (!offlineReady && !needRefresh) {
    return null;
  }

  return (
    <aside
      className="pwa-notification"
      role="status"
    >
      <div className="pwa-notification-icon">
        {needRefresh ? (
          <Download size={24} />
        ) : (
          <WifiOff size={24} />
        )}
      </div>

      <div className="pwa-notification-content">
        <strong>
          {needRefresh
            ? "A new version is available"
            : "Margin is ready for offline use"}
        </strong>

        <p>
          {needRefresh
            ? "Update to get the latest improvements."
            : "You can now track your spending without an internet connection."}
        </p>

        {needRefresh && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() =>
              updateServiceWorker(true)
            }
          >
            Update Margin
          </button>
        )}
      </div>

      <button
        type="button"
        className="pwa-dismiss"
        aria-label="Dismiss notification"
        onClick={dismiss}
      >
        <X size={18} />
      </button>
    </aside>
  );
}

export default PWAUpdate;