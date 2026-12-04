const {
  USER_SERVICE_URL,
  SERVICE_KEY,
  USER_SERVICE_TIMEOUT,
} = require('../config');

// if the user service does not answer in time, we give up
function fetchWithTimeout(path, options) {
  return fetch(USER_SERVICE_URL + path, {
    ...options,
    signal: AbortSignal.timeout(USER_SERVICE_TIMEOUT),
  });
}

// Asks the user service who the owner of the token is.
async function getUserFromToken(token) {
  if (typeof token !== 'string' || token === '') {
    return { error: 'Nincs bejelentkezve.', badToken: true };
  }

  try {
    const response = await fetchWithTimeout('/api/me', {
      headers: { Authorization: 'Bearer ' + token },
    });

    if (response.status === 401 || response.status === 404) {
      return {
        error: 'Érvénytelen vagy lejárt bejelentkezés.',
        badToken: true,
      };
    }
    if (!response.ok) {
      return {
        error: 'A belépés most nem érhető el, de vendégként játszhatsz.',
        badToken: false,
      };
    }

    const user = await response.json(); // { id, username, createdAt }
    return { user: user };
  } catch (err) {
    // the user service is not running, not reachable, or too slow
    console.error('User service is not reachable:', err.message);
    return {
      error: 'A belépés most nem érhető el, de vendégként játszhatsz.',
      badToken: false,
    };
  }
}

// Sends a finished match to the user service. Returns true if it was saved.
async function saveMatch(match) {
  try {
    const response = await fetchWithTimeout('/api/matches', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Service-Key': SERVICE_KEY,
      },
      body: JSON.stringify(match),
    });

    if (!response.ok) {
      console.error('Could not save the match, status:', response.status);
      return false;
    }
    const data = await response.json();
    return data.saved === true;
  } catch (err) {
    console.error('Could not save the match:', err.message);
    return false;
  }
}

module.exports = { getUserFromToken, saveMatch };
