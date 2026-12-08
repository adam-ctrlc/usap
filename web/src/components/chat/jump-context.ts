"use client";

import { createContext, useContext } from "react";

/**
 * Scroll to a message by id. Provided by the (virtualized) MessageList, because the target
 * may not be in the DOM yet: the list scrolls to its index first, then flashes it.
 */
export const JumpToMessageContext = createContext<(id: string) => void>(() => {});
export const useJumpToMessage = () => useContext(JumpToMessageContext);
