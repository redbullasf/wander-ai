import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { ChatMessage } from "@/types";

interface ChatState {
  messagesByTrip: Record<string, ChatMessage[]>;
  isLoading: boolean;
  isOpen: boolean;
  addMessage: (tripId: string, m: ChatMessage) => void;
  setLoading: (l: boolean) => void;
  toggleOpen: () => void;
  setOpen: (o: boolean) => void;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set) => ({
      messagesByTrip: {},
      isLoading: false,
      isOpen: false,
      addMessage: (tripId, message) =>
        set((state) => ({
          messagesByTrip: {
            ...state.messagesByTrip,
            [tripId]: [...(state.messagesByTrip[tripId] ?? []), message],
          },
        })),
      setLoading: (isLoading) => set({ isLoading }),
      toggleOpen: () => set((state) => ({ isOpen: !state.isOpen })),
      setOpen: (isOpen) => set({ isOpen }),
    }),
    {
      name: "wanderai-chat-store",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        messagesByTrip: state.messagesByTrip,
      }),
    }
  )
);
