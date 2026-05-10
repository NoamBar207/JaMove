import type { UserRole } from "../models/User.ts";

declare module "socket.io" {
  interface SocketData {
    user: {
      id: string;
      username: string;
      role: UserRole;
      instrument?: string;
    };
    roomId: string;
  }
}
