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
  language: z.string().regex(/^[a-z]{2,3}$/).optional(),
  region: z.string().regex(/^[A-Za-z_]{2,32}$/).optional(),
});

const text = z.string().trim().min(1).max(chatConfig.maxMessageLength);

export const MessageSchema = z.object({ text, replyTo: messageId.optional() });

export const EditSchema = z.object({ messageId, text });

export const ReactSchema = z.object({ messageId, reaction: z.enum(REACTIONS).nullable() });

export const UnsendSchema = z.object({ messageId });

export const SeenSchema = z.object({ messageId });

export const RateSchema = z.object({ good: z.boolean() });

export const ReportSchema = z.object({ reason: z.enum(REPORT_REASONS) });
