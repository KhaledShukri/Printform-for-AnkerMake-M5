import unittest
from print_footprint import footprint

PROFILE = "printer_model = M5\nnozzle_diameter = 0.4\nbed_shape = 0x0,235x0,235x235,0x235\n"


class FootprintTests(unittest.TestCase):
    def test_normal_print_fits(self):
        gcode = "G90\nM82\nG1 X10 Y10 Z0.2\nG1 X50 Y10 E1\nG1 X50 Y50 E2\n"
        self.assertTrue(footprint(gcode, PROFILE)["fits"])

    def test_shifted_bed_profile_is_refused(self):
        shifted = PROFILE.replace("0x0,235x0,235x235,0x235", "100x100,335x100,335x335,100x335")
        with self.assertRaises(ValueError):
            footprint("G90\nG1 X150 Y150 Z0.2\nG1 X200 Y150 E1\n", shifted)

    def test_vertical_extrusion_above_250_does_not_fit(self):
        gcode = "G90\nM82\nG1 X10 Y10 Z0.2\nG1 X50 Y10 E1\nG1 Z300 E2\n"
        self.assertFalse(footprint(gcode, PROFILE)["fits"])
        result = footprint(gcode, PROFILE)
        self.assertEqual(result["over"], [0, 0, 0, 0])  # only the height is too big, and the result says so
        self.assertGreater(result["height"], 250)

    def test_multi_extruder_nozzle_list_is_read(self):
        profile = PROFILE.replace("nozzle_diameter = 0.4", "nozzle_diameter = 0.4,0.4")
        self.assertTrue(footprint("G90\nM82\nG1 X10 Y10 Z0.2\nG1 X50 Y10 E1\n", profile)["fits"])

    def test_bad_nozzle_in_list_is_refused(self):
        with self.assertRaises(ValueError):
            footprint("G90\nG1 X10 Y10 Z0.2\n", PROFILE.replace("nozzle_diameter = 0.4", "nozzle_diameter = 0.4,5"))


    def test_travel_outside_the_bed_warns_but_still_fits(self):
        base = "G90\nM82\nG1 X10 Y10 Z0.2\nG1 X20 E1\n"
        self.assertFalse(footprint(base, PROFILE)["travel"])
        for move in ("G1 X300\n", "G1 Z300\n"):
            result = footprint(base + move, PROFILE)
            self.assertTrue(result["fits"])
            self.assertTrue(result["travel"])


if __name__ == "__main__":
    unittest.main()
