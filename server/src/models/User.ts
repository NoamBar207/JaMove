import mongoose from "mongoose";

export type UserRole = "admin" | "player" | "singer";

export interface IUser {
  username: string;
  passwordHash: string;
  instrument?: string;
  role: UserRole;
}

const userSchema = new mongoose.Schema<IUser>(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 64,
    },
    passwordHash: { type: String, required: true },
    instrument: { type: String, required: false, trim: true, maxlength: 64 },
    role: {
      type: String,
      enum: ["admin", "player", "singer"] satisfies UserRole[],
      required: true,
    },
  },
  { timestamps: true }
);

userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    const out = { ...ret } as unknown as Record<string, unknown>;
    delete out.passwordHash;
    return out;
  },
});

export const User = mongoose.model<IUser>("User", userSchema);

export type SafeUser = {
  id: string;
  username: string;
  role: UserRole;
  instrument?: string;
};

export function toSafeUser(doc: mongoose.HydratedDocument<IUser>): SafeUser {
  const inst = doc.instrument?.trim();
  const base: SafeUser = {
    id: doc._id.toString(),
    username: doc.username,
    role: doc.role,
  };
  if (inst) {
    base.instrument = inst;
  }
  return base;
}
