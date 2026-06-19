// Root component: holds the session (access token in memory, per spec NFR-Sec-2)
// and switches between the auth screen and the main hub.
import { useState } from 'react';
import type { PublicUser } from './types';
import { AuthView } from './components/auth-view';
import { MainHub } from './components/main-hub';

interface Session {
  user: PublicUser;
  accessToken: string;
}

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function handleAuthenticated(user: PublicUser, accessToken: string) {
    setNotice(null);
    setSession({ user, accessToken });
  }

  function handleLogout() {
    setSession(null);
    setNotice('You’ve been logged out.');
  }

  function handleSessionExpired() {
    setSession(null);
    setNotice('Your session expired — please log in again.');
  }

  return (
    <main className="card">
      <div className="brand">
        <div className="logo">🏃</div>
        <div>
          <div className="name">TickFit</div>
          <div className="by">Move a little, often.</div>
        </div>
      </div>

      {session ? (
        <MainHub
          user={session.user}
          accessToken={session.accessToken}
          onLogout={handleLogout}
          onSessionExpired={handleSessionExpired}
        />
      ) : (
        <AuthView onAuthenticated={handleAuthenticated} notice={notice} />
      )}
    </main>
  );
}
