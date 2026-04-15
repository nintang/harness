import { SERVICES } from "../services";
import type { AuthState, ServiceId } from "../hooks/useAuthStatus";

type Props = {
  status: Record<ServiceId, AuthState>;
  /** Called when the user clicks "Sign in" for a service. Switches the
   *  active sidebar item to that service so the user can sign in natively. */
  onSignIn: (serviceId: string) => void;
};

export function SignInGate({ status, onSignIn }: Props) {
  const signedInCount = SERVICES.filter(
    (s) => status[s.id as ServiceId] === "signed_in",
  ).length;

  return (
    <div className="gate">
      <div className="gate-card">
        <h1 className="gate-title">Sign in to your AI services</h1>
        <p className="gate-subtitle">
          Harness needs to be signed in to every service before it can send
          prompts on your behalf. Click each one below, log in as you
          normally would, and come back here.
        </p>

        <div className="gate-progress">
          <div
            className="gate-progress-bar"
            style={{ width: `${(signedInCount / SERVICES.length) * 100}%` }}
          />
        </div>
        <p className="gate-progress-text">
          {signedInCount} of {SERVICES.length} signed in
        </p>

        <ul className="gate-list">
          {SERVICES.map((s) => {
            const state = status[s.id as ServiceId];
            return (
              <li
                key={s.id}
                className={`gate-row gate-row-${state}`}
              >
                <img src={s.logo} alt="" className="gate-logo" />
                <span className="gate-name">{s.name}</span>
                <span className="gate-status">
                  {state === "signed_in"
                    ? "Signed in"
                    : state === "signed_out"
                      ? "Not signed in"
                      : "Checking…"}
                </span>
                {state === "signed_in" ? (
                  <span className="gate-check" aria-hidden="true">
                    ✓
                  </span>
                ) : (
                  <button
                    type="button"
                    className="gate-signin-btn"
                    onClick={() => onSignIn(s.id)}
                  >
                    {state === "signed_out" ? "Sign in" : "Open"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        <p className="gate-hint">
          Tip: after signing in, wait a moment for Harness to detect you — the
          row will update automatically.
        </p>
      </div>
    </div>
  );
}
