"""The devices, one module each. Every module has build(), which makes the
device in the current Blender scene and returns its top-level empty.

SITE is what the site shows, in order (js/main.js has the same list, with the
text that goes with each); SPARE are kept buildable but are not on the site.
"""

SITE = ("jet", "drone", "radio", "car", "speaker", "mark")
SPARE = ("board",)
ALL = SITE + SPARE
