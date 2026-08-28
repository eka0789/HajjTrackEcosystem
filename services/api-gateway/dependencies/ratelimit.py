from slowapi import Limiter
from slowapi.util import get_remote_address

# Instance bersama untuk seluruh router API Gateway
limiter = Limiter(key_func=get_remote_address)
