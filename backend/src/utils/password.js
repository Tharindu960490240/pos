// Same rules as the frontend PasswordStrength checker (ported from the AFC portal).
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,72}$/;
export const PASSWORD_HINT = 'Password must be 8–72 characters with upper and lower case letters, a number and one of @ $ ! % * ? &';
export const isValidPassword = (v) => PASSWORD_REGEX.test(v || '');
