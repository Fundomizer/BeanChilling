class EmailAlreadyRegisteredError(Exception):
    pass

class InvalidCredentialsError(Exception):
    pass

class AccountSuspendedError(Exception):
    pass

class InvalidAdminCredentialsError(Exception):
    pass

class UserEmailNotFoundError(Exception):
    pass