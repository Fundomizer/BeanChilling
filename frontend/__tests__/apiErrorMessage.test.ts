jest.mock('../src/utils/loadEnv', () => ({ API_BASE: 'http://api.test' }));
jest.mock('@react-native-async-storage/async-storage', () => ({
    __esModule: true,
    default: {
        setItem: jest.fn(),
        getItem: jest.fn(),
        removeItem: jest.fn(),
        clear: jest.fn(),
    },
}));

import { ApiError } from '../src/services/apiClient';
import { describeApiError, describeValidationDetails } from '../src/utils/apiErrorMessage';

test('describes a single field validation failure with a friendly label', () => {
    const message = describeValidationDetails({ password: ['Length must be between 8 and 128.'] });

    expect(message).toBe('Password: Length must be between 8 and 128.');
});

test('joins every message for a field, not just the first', () => {
    // One field can fail more than one check at once.
    const message = describeValidationDetails({
        password: ['Length must be between 8 and 128.', 'Must not be your email.'],
    });

    expect(message).toBe('Password: Length must be between 8 and 128. Must not be your email.');
});

test('joins every failed field when more than one field is wrong', () => {
    const message = describeValidationDetails({
        email: ['Not a valid email address.'],
        password: ['Length must be between 8 and 128.'],
    });

    expect(message).toBe('Email: Not a valid email address. Password: Length must be between 8 and 128.');
});

test('falls back to a title-cased label for a field with no friendly name on file', () => {
    const message = describeValidationDetails({ some_new_field: ['Missing data for required field.'] });

    expect(message).toBe('Some new field: Missing data for required field.');
});

test('describeApiError reads validation details even without a matching code entry', () => {
    const cause = new ApiError('failed', 400, {
        error: 'validation_error',
        details: { password: ['Length must be between 8 and 128.'] },
    });

    expect(describeApiError(cause, { incorrect_password: 'Wrong password.' })).toBe(
        'Password: Length must be between 8 and 128.',
    );
});

test('describeApiError uses the matching domain-specific code message', () => {
    const cause = new ApiError('failed', 400, { error: 'incorrect_password' });

    expect(describeApiError(cause, { incorrect_password: 'Current password is incorrect.' })).toBe(
        'Current password is incorrect.',
    );
});

test('describeApiError falls back to the generic message for an unrecognized code', () => {
    const cause = new ApiError('failed', 500, { error: 'server_error' });

    expect(describeApiError(cause, {}, 'Something went wrong.')).toBe('Something went wrong.');
});

test('describeApiError falls back to the generic message for a non-ApiError failure', () => {
    expect(describeApiError(new TypeError('network down'), {}, 'Something went wrong.')).toBe(
        'Something went wrong.',
    );
});
