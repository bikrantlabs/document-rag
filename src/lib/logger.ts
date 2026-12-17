import pino from "pino";
const isProd = process.env.NODE_ENV === "production";

export const logger = pino({
  level: isProd ? "info" : "debug",
  transport: isProd
    ? undefined // JSON to stdout
    : {
        targets: [
          {
            target: "pino-pretty",
            level: "info", // console stays readable
            options: {
              colorize: true,
              translateTime: "SYS:standard",
              ignore: "pid,hostname",
            },
          },
          {
            target: "pino/file",
            level: "debug", // file gets everything
            options: { destination: "./logs/rag.log", mkdir: true },
          },
        ],
      },
  redact: {
    paths: [
      "*.password",
      "*.token",
      "*.accessToken",
      "*.refreshToken",
      "req.headers.authorization",
    ],
    censor: "[REDACTED]",
  },
});

// Child loggers give you module-level context in every log line
export function createLogger(module: string) {
  return logger.child({ module });
}
