import { z } from "zod";
import { chatConfig } from "../config.js";
import { REACTIONS, REPORT_REASONS } from "../types.js";

/** Validation for everything a client can send. One place, so limits stay consistent. */

const messageId = z.string().min(1).max(64);

export const ClientIdSchema = z.string().regex(/^[\w-]{8,64}$/);

export const JoinSchema = z.object({
  nickname: z.string().trim().max(20).optional(),
  interests: z
    .array(z.string().trim().toLowerCase().min(1).max(chatConfig.maxInterestLength))
    .max(chatConfig.maxInterests)
    .optional(),
});

export const MessageSchema = z.object({
  text: z.string().trim().min(1).max(chatConfig.maxMessageLength),
  replyTo: messageId.optional(),
});

export const ReactSchema = z.object({ messageId, reaction: z.enum(REACTIONS).nullable() });

export const UnsendSchema = z.object({ messageId });

export const ReportSchema = z.object({ reason: z.enum(REPORT_REASONS) });
