import { rateLimit, ipKeyGenerator } from "express-rate-limit";

const limiter = ({ minutes, limit, message, ...options }) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message },
    ...options,
  });

// Only failed attempts count, so normal sign-ins are never blocked.
export const loginLimit = limiter({
  minutes: 15,
  limit: 10,
  skipSuccessfulRequests: true,
  message: "Too many attempts. Try again in 15 minutes.",
});

export const registerLimit = limiter({
  minutes: 60,
  limit: 10,
  message: "Too many new accounts from this network. Try again later.",
});

export const resetLimit = limiter({
  minutes: 15,
  limit: 5,
  message: "Too many reset requests. Try again in 15 minutes.",
});

const aiMessage = "You're going too fast. Wait a few minutes and try again.";

// Per network, checked before sign-in so it also covers anonymous floods.
export const aiIpLimit = limiter({ minutes: 15, limit: 100, message: aiMessage });

// Per account; use after auth.
export const aiUserLimit = limiter({
  minutes: 15,
  limit: 40,
  message: aiMessage,
  keyGenerator: (req) => req.userId || ipKeyGenerator(req.ip),
});

// Comments and reports, per account; use after auth.
export const communityWriteLimit = limiter({
  minutes: 10,
  limit: 30,
  message: "You're posting too fast. Wait a few minutes.",
  keyGenerator: (req) => req.userId || ipKeyGenerator(req.ip),
});
