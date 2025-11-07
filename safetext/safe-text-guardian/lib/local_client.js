// lib/local_client.js
(function () {
  console.log('[local_client] Initializing STG_classify function');
  window.STG_classify = function (text) {
    console.log('[STG_classify] Called with text:', text ? text.substring(0, 50) + '...' : 'null');
    return new Promise((resolve) => {
      if (!text || typeof text !== 'string') {
        console.log('[STG_classify] Invalid text input');
        return resolve(null);
      }
      console.log('[STG_classify] Sending message to service worker');
      chrome.runtime.sendMessage({ type: 'LOCAL_CLASSIFY', text }, (res) => {
        console.log('[STG_classify] Received response from service worker:', res);
        if (!res || !res.ok) {
          console.log('[STG_classify] Classification failed:', res?.error || 'Unknown error', res);
          return resolve(null);
        }
        if (res.result) {
          console.log('[STG_classify] Detected toxic content:', res.result);
        } else {
          console.log('[STG_classify] No toxic content detected (result is null)');
        }
        resolve(res.result || null);
      });
    });
  };
  console.log('[local_client] STG_classify function registered:', typeof window.STG_classify);
})();
