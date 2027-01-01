"""The short iron without a cable, for the tray."""
from .iron import make


def build():
    return make("pen", cable=False)
