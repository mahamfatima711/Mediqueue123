import { useEffect } from "react";
import { useDispatch } from "react-redux";
import socketService from "../services/socketService";
import { queueUpdated } from "../features/queue/queueSlice";

// Subscribes the page to a queue room and refreshes state on every socket event.
export const useQueueLive = ({ room = null, onEvent = null }) => {
  const dispatch = useDispatch();
  useEffect(() => {
    if (room) socketService.subscribeRoom(room);
    const handler = (payload) => {
      dispatch(queueUpdated());
      if (onEvent) onEvent(payload);
    };
    socketService.onQueueUpdate(handler);
    return () => {
      if (room) socketService.unsubscribeRoom(room);
    };
  }, [dispatch, room, onEvent]);
};

export default useQueueLive;
