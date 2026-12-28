"""Which kind of material each part of each device is made of, and dressing a device in a look."""

# What each part is made of, by kind. (Anything not named takes the first entry.)
KIND = {
    "jet": ("skin", {"canopy": "glass", "windscreen": "glass", "radome": "dark", "nozzle": "steel", "engine": "steel", "radar": "gold", "radar_unit": "chip", "avionics": "pcb", "seat": "rubber", "cockpit": "dark",
                     "gun": "steel", "band_aft": "steel", "band_fwd": "steel", "missile_l": "white", "missile_r": "white", "gear_main_l": "steel", "gear_main_r": "steel", "gear_nose": "steel", "radar_bolts": "steel", "wing_bolts_l": "steel", "wing_bolts_r": "steel"}),
    "drone": ("dark", {"prop_fl": "accent", "prop_fr": "accent", "prop_rl": "accent", "prop_rr": "accent", "motor_fl": "steel", "motor_fr": "steel", "motor_rl": "steel", "motor_rr": "steel", "battery": "skin", "strap": "rubber",
                       "esc": "pcb", "fc": "pcb", "vtx": "pcb", "rx": "pcb", "standoffs": "steel", "stack_bolts": "steel", "stack_nuts": "steel", "top_screws": "steel", "prop_nuts": "steel", "camera": "chip", "vtx_antenna": "white"}),
    "radio": ("skin", {"array": "gold", "asic_board": "pcb", "asic": "steel", "shield": "steel", "cpri_sfp": "steel", "gasket": "rubber", "screws": "steel", "mast": "steel", "clamp": "steel", "bracket": "steel", "filter": "steel", "rf_connectors": "gold", "handle": "dark", "radome": "white", "port_panel": "dark"}),
    "car": ("skin", {"wheel_fl": "rubber", "wheel_fr": "rubber", "wheel_rl": "rubber", "wheel_rr": "rubber", "seat_l": "dark", "seat_r": "dark", "dashboard": "dark", "display": "chip", "cluster": "chip", "steering": "rubber", "battery": "white", "ecu_abs": "steel",
                     "ecu_body": "steel", "ecu_engine": "steel", "gateway": "steel", "harness": "accent", "camera_cable": "accent", "video_cable": "accent", "terminators": "accent", "sbc": "pcb", "can_hat": "pcb", "camera": "chip", "wheel_nuts": "steel", "floor": "dark", "gear_selector": "rubber"}),
    "speaker": ("skin", {"baffle": "dark", "woofer": "rubber", "driver_l": "rubber", "driver_r": "rubber", "passive_l": "rubber", "passive_r": "rubber", "grille": "steel", "knob": "steel", "main_board": "pcb", "amp": "pcb", "battery": "white", "feet": "rubber",
                         "screws": "steel", "handle": "dark", "control_panel": "dark", "port": "dark", "rear_panel": "dark"}),
    "mark": ("skin", {}),
}


def kind(dev, part):
    d, m = KIND[dev]
    return m.get(part, d)


def dress(d, look, **kw):
    """look: kind -> material."""
    def detail(n):
        k = kind(d.name, n)
        return look.get("component", look["chip"]) if k == "pcb" else look[k]
    d.paint(lambda n: look[kind(d.name, n)], detail=detail, line=look.get("line"), dark=look.get("darkline"), **kw)
