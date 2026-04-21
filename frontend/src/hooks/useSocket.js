import { useEffect, useRef } from "react";
import { io } from "socket.io-client";

export function useSocket(userId, onFraudAlert) {
  const socketRef = useRef(null);

  useEffect(() => {
    if (!userId) return;
    socketRef.current = io("/", { transports: ["websocket"] });
    socketRef.current.emit("join", { user_id: userId });
    socketRef.current.on("fraud_alert", (data) => {
      if (onFraudAlert) onFraudAlert(data);
    });
    return () => {
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [userId, onFraudAlert]);

  return socketRef.current;
}
