import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext.tsx";

export default function SignupAdminPage() {
  const { signupAdmin } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [instrument, setInstrument] = useState("");
  const [adminRegisterSecret, setAdminRegisterSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signupAdmin(
        username.trim(),
        password,
        adminRegisterSecret,
        instrument.trim() || undefined
      );
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin signup failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Admin registration</h1>
        <p className="muted small">
          Requires the server&apos;s registration secret (not your account
          password).
        </p>
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Admin registration secret
            <input
              type="password"
              name="adminRegisterSecret"
              autoComplete="off"
              value={adminRegisterSecret}
              onChange={(e) => setAdminRegisterSecret(e.target.value)}
              required
            />
          </label>
          <label>
            Username
            <input
              name="username"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={3}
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
          <label>
            Instrument <span className="muted small">(optional)</span>
            <input
              name="instrument"
              value={instrument}
              onChange={(e) => setInstrument(e.target.value)}
              maxLength={64}
            />
          </label>
          {error ? <p className="form-error">{error}</p> : null}
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? "Creating…" : "Create admin account"}
          </button>
        </form>
        <p className="auth-links">
          <Link to="/login">Back to login</Link>
          {" · "}
          <Link to="/signup">Player / singer signup</Link>
        </p>
      </div>
    </div>
  );
}
