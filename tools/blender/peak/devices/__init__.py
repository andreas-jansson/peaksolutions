"""The devices, one module each. Every module has build(), which makes the
device in the current Blender scene and returns its top-level empty.

SITE is what the site shows, in order (index.html has the same list, with the
text that goes with each; it draws the radio from radio5g); SPARE are kept buildable but are not on the site.
"""

SITE = ("jet", "heli", "drone", "radio", "car", "speaker", "release", "mark")
SPARE = ("board", "radio5g")
ALL = SITE + SPARE
