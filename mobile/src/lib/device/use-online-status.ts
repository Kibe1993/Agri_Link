import { useState, useEffect } from "react";
import NetInfo from "@react-native-community/netinfo";

/**
 * Tracks device connectivity state using @react-native-community/netinfo.
 *
 * Returns `true` when online (connected to wifi/cellular/ethernet/bluetooth),
 * `false` when offline or connection state is unknown.
 *
 * Updates subscribe to NetInfo events and clean up on unmount.
 */
export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(
        state.isConnected === true && state.isInternetReachable !== false,
      );
    });

    // Fetch initial state synchronously
    NetInfo.fetch().then((state) => {
      setIsOnline(
        state.isConnected === true && state.isInternetReachable !== false,
      );
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return isOnline;
}