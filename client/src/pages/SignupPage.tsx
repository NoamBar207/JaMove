import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.tsx";

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"player" | "singer">("player");
  const [instrument, setInstrument] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (role === "player") {
        const inst = instrument.trim();
        if (!inst) {
          setError("Instrument is required for players.");
          setBusy(false);
          return;
        }
        await signup({
          role: "player",
          username: username.trim(),
          password,
          instrument: inst,
        });
      } else {
        await signup({
          role: "singer",
          username: username.trim(),
          password,
        });
      }
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Create account</h1>
        <p className="muted small">Player or singer signup.</p>
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Username
            <input
              name="username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={3}
              pattern="^[a-zA-Z0-9_-]+$"
              title="Letters, numbers, underscore, hyphen"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
          </label>
          <fieldset className="role-field">
            <legend>Role</legend>
            <label className="inline">
              <input
                type="radio"
                name="role"
                checked={role === "player"}
                onChange={() => setRole("player")}
              />{" "}
              Player
            </label>
            <label className="inline">
              <input
                type="radio"
                name="role"
                checked={role === "singer"}
                onChange={() => setRole("singer")}
              />{" "}
              Singer
            </label>
          </fieldset>
          {role === "player" ? (
            <label>
              Instrument
              <input
                name="instrument"
                value={instrument}
                onChange={(e) => setInstrument(e.target.value)}
                required
                maxLength={64}
              />
            </label>
          ) : null}
          {error ? <p className="form-error">{error}</p> : null}
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? "Creating…" : "Sign up"}
          </button>
        </form>
        <p className="auth-links">
          <Link to="/login">Already have an account?</Link>
        </p>
      </div>
    </div>
  );
}
