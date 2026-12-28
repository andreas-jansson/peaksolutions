"""The site's radio: radio.py with its board laid out round the links (PCIe, CPRI, Ethernet, I2C).

The older pages keep the first board (radio), whose lanes their scripts know by name.
"""

from . import radio


def build():
    return radio.build("radio5g", links=True)
