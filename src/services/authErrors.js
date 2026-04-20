const authErrorMap = {
  'auth/configuration-not-found':
    'Firebase Authentication is not configured for this project yet. In Firebase Console, open Authentication, click Get started, and enable Email/Password sign-in.',
  'auth/invalid-credential':
    'The email or password is incorrect. Double-check your credentials and try again.',
  'auth/email-already-in-use':
    'That email is already registered. Try signing in instead.',
  'auth/weak-password':
    'Choose a stronger password with at least 6 characters.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/user-not-found':
    'No account was found for this email. Create an account first.',
}

export default function getAuthErrorMessage(error) {
  if (!error) {
    return 'Something went wrong while connecting to Firebase Authentication.'
  }

  return authErrorMap[error.code] || error.message || 'Authentication failed.'
}
