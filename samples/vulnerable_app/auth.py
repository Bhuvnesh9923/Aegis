from fastapi import Header, HTTPException


def get_current_user(x_user_id: int | None = Header(default=None)):
    """Toy authentication for the demo."""
    if x_user_id is None:
        raise HTTPException(status_code=401)
    return x_user_id
