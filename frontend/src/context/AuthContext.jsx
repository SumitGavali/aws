import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => (typeof window !== 'undefined' ? sessionStorage.getItem('token') : null));
  const [loading, setLoading] = useState(true);

  // Normalise: backend returns full_name (canonical) + name (alias); prefer full_name
  const normalise = (u) =>
    u ? { ...u, name: u.full_name || u.name || '' } : u;

  useEffect(() => {
    // Clean up any old leftover tokens stored in localStorage from prior versions
    try {
      localStorage.removeItem('token');
    } catch {
      /* ignore */
    }

    const savedToken = typeof window !== 'undefined' ? sessionStorage.getItem('token') : null;
    if (!savedToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    // Validate saved token with GET /auth/me
    api.get('/auth/me')
      .then((u) => {
        if (u && (u.id || u.email)) {
          setUser(normalise(u));
          setToken(savedToken);
        } else {
          try {
            sessionStorage.removeItem('token');
          } catch {
            /* ignore */
          }
          setUser(null);
          setToken(null);
        }
      })
      .catch(() => {
        // Token invalid, expired, or user not found
        try {
          sessionStorage.removeItem('token');
        } catch {
          /* ignore */
        }
        setUser(null);
        setToken(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const login = async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    sessionStorage.setItem('token', data.access_token);
    try {
      localStorage.removeItem('token');
    } catch {
      /* ignore */
    }
    setToken(data.access_token);
    const me = await api.get('/auth/me');
    const norm = normalise(me);
    setUser(norm);
    return norm;
  };

  const register = async (name, email, password) => {
    await api.post('/auth/register', { name, full_name: name, email, password });
    return login(email, password);
  };

  const logout = () => {
    try {
      sessionStorage.clear();
      localStorage.removeItem('token');
    } catch {
      /* ignore */
    }
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
