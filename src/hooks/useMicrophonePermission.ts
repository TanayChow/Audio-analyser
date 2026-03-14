import { useEffect, useState } from 'react';

type PermissionState = 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable';

export function useMicrophonePermission(): PermissionState {
  const [state, setState] = useState<PermissionState>('idle');

  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setState('unavailable');
      return;
    }

    // Check current permission state if PermissionsAPI is available
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((result) => {
          if (result.state === 'granted') {
            setState('granted');
          } else if (result.state === 'denied') {
            setState('denied');
          }
          // 'prompt' → stay 'idle'
        })
        .catch(() => {
          // PermissionsAPI not available for microphone — stay idle
        });
    }
  }, []);

  return state;
}
