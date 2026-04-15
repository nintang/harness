import { Sidebar } from "./components/Sidebar";
import { Chat } from "./chat/Chat";
import { useChat } from "./chat/useChat";
import { SignInGate } from "./components/SignInGate";
import { NavBar } from "./components/NavBar";
import { useActiveService } from "./hooks/useActiveService";
import { useAuthStatus } from "./hooks/useAuthStatus";
import { CHAT_ID } from "./services";
import "./App.css";

function App() {
  const { activeId, collapsed, select, toggleCollapsed } = useActiveService();
  const { status, allSignedIn } = useAuthStatus();
  // Always mounted — turns + response listener must outlive `<Chat />`'s
  // own unmounts (which happen whenever the user switches to a service webview
  // or when auth-status transiently flaps to "signed_out").
  const chat = useChat();

  const showChat = activeId === CHAT_ID;

  return (
    <div className="app">
      <Sidebar
        activeId={activeId}
        onSelect={select}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
      />
      <main className="content">
        <NavBar activeId={activeId} />
        {/* On the Chat tab we either show the sign-in gate (until every
            service is signed in) or the real multi-AI chat UI. When a
            specific service is selected, a native child webview is
            positioned over this area by the Rust side. */}
        <div className="content-body">
          {showChat &&
            (allSignedIn ? (
              <Chat chat={chat} />
            ) : (
              <SignInGate status={status} onSignIn={select} />
            ))}
          {!activeId && (
            <div className="content-placeholder">Loading services…</div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
