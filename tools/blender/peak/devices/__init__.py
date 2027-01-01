"""The devices, one module each. Every module has build(), which makes the
device in the current Blender scene and returns its top-level empty.

SITE is what the site shows, in order (index.html has the same list, with the
text that goes with each). SPARE are built only when asked for by name: board
is not on the site; radio5g and fpv are what the site draws for the radio and
the drone (`files` in js/site.js). BENCH is the tools of the Lab, also built
only by name (they share peak/bench.py).
"""

SITE = ("jet", "heli", "drone", "radio", "car", "speaker", "mark")
SPARE = ("board", "radio5g", "fpv")
BENCH = ("iron", "pen", "caliper", "cutters", "tweezers", "driver", "hexkey", "scope", "tray")
ALL = SITE + SPARE + BENCH
