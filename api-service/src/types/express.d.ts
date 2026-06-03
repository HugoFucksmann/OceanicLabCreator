// Extend Express Request type with custom properties
declare global {
  namespace Express {
    interface Request {
      user: {
        id: string;
      };
      rawBody?: Buffer;
    }
  }
}

export {};
