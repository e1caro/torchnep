"""Tests of the result parsers. The numbers in these fixtures are invented on purpose (round values that are
easy to check); they test the file formats, not any physics.

run:  python -m unittest discover -s tests   (from the command-room folder)
"""
import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))

from commandroom import reports, results  # noqa: E402

KAPPA_A = ("  300.0   0.10000E+03   0.1E-17  -0.7E-17   0.5E-17   0.20000E+03  -0.5E-18  -0.1E-16  -0.7E-18   0.30000E+03    15\n"
           "  400.0   0.50000E+02   0.1E-17  -0.7E-17   0.5E-17   0.50000E+02  -0.5E-18  -0.1E-16  -0.7E-18   0.50000E+02    13\n")
KAPPA_B = KAPPA_A.replace("0.10000E+03", "0.07000E+03").replace("0.50000E+02", "0.45000E+02")
CONTROL = "&crystal\n\t scell(:)=4 4 4\n&end\n&parameters\n\tT_min=300.0\n\tscalebroad=0.1\n&end\n\t ngrid(:)=22 22 22\n&flags\n\tnonanalytic=.FALSE.\n&end\n"
LOG = ("run demo: {} split tt\n"
       "epoch     1 loss 1.38441 lr 5.0e-05 train E 11.173 F 400.0 | test E 12.954 F 500.0 [16 s]\n"
       "epoch   250 loss 0.66969 lr 4.7e-05 train E 2.122 F 200.0 | test E 5.476 F 300.0 [47 s]\n"
       "after L-BFGS (4000 it) train E 0.450 F 10.0 | test E 0.833 F 150.0 [824 s]\n"
       "done in 825 s\n")


class Kappa(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = os.path.join(self.tmp.name, "material", "results")
        for name, text, grid in (("DFT_rfe", KAPPA_A, CONTROL), ("TORCH_x_rfe", KAPPA_B, CONTROL), ("TORCH_x_ls", KAPPA_B, CONTROL.replace("22 22 22", "8 8 8")), ("empty", "", "")):
            os.makedirs(os.path.join(self.root, name))
            if text:
                with open(os.path.join(self.root, name, "BTE.KappaTensorVsT_CONV"), "w") as f:
                    f.write(text)
                with open(os.path.join(self.root, name, "CONTROL"), "w") as f:
                    f.write(grid)

    def tearDown(self):
        self.tmp.cleanup()

    def test_mean_of_the_diagonal(self):
        rows = results.parse_kappa(KAPPA_A)
        self.assertEqual([r["T"] for r in rows], [300.0, 400.0])
        self.assertAlmostEqual(rows[0]["k"], 200.0)
        self.assertAlmostEqual(rows[1]["k"], 50.0)
        self.assertEqual(results.parse_kappa("not a table\n1 2 3\n"), [])

    def test_control(self):
        self.assertEqual(results.parse_control(CONTROL), {"ngrid": "22 22 22", "scell": "4 4 4", "scalebroad": "0.1", "nonanalytic": False, "material": ""})

    def test_runs_are_found_and_named(self):
        runs = results.kappa_runs([self.root])
        self.assertEqual([(r["name"], r["source"], r["method"], r["grid"]) for r in runs],
                         [("DFT_rfe", "DFT", "rfe", "22"), ("TORCH_x_ls", "TORCH_x", "ls", "8"), ("TORCH_x_rfe", "TORCH_x", "rfe", "22")])
        self.assertEqual(results.kappa_runs([os.path.join(self.tmp.name, "nothing")]), [])

    def test_difference_to_reference(self):
        runs = {r["name"]: r for r in results.kappa_runs([self.root])}
        diff = results.difference(runs["TORCH_x_rfe"], runs["DFT_rfe"])
        self.assertAlmostEqual(diff[0]["pct"], -5.0)
        self.assertAlmostEqual(diff[1]["pct"], -10.0)

    def test_unfair_comparison_is_named(self):
        runs = {r["name"]: r for r in results.kappa_runs([self.root])}
        self.assertEqual(results.comparable(runs["TORCH_x_rfe"], runs["DFT_rfe"]), [])
        reasons = results.comparable(runs["TORCH_x_ls"], runs["DFT_rfe"])
        self.assertIn("q grid differs (8 × 8 × 8 against 22 × 22 × 22)", reasons)
        self.assertTrue(any("fit method" in r for r in reasons))


class Grids(unittest.TestCase):
    """Run folders whose name ends in _g<N>: ShengBTE on an N x N x N q grid. The values are invented."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = os.path.join(self.tmp.name, "material", "results")
        coarse, fine = CONTROL.replace("22 22 22", "10 10 10"), CONTROL.replace("22 22 22", "18 18 18")
        for name, text, control in (("DFT_ls", KAPPA_A, coarse), ("TORCH_x_ls", KAPPA_B, coarse), ("TORCH_x_rfe", KAPPA_B, coarse),
                                    ("DFT_ls_g18", KAPPA_A.replace("0.20000E+03", "0.26000E+03"), fine), ("TORCH_x_ls_g18", KAPPA_B, fine), ("TORCH_x_rfe_g18", KAPPA_B, fine),
                                    ("TORCH_y_ls_g18", KAPPA_B, coarse), ("TORCH_z_ls_g12", KAPPA_B, "")):
            os.makedirs(os.path.join(self.root, name))
            with open(os.path.join(self.root, name, "BTE.KappaTensorVsT_CONV"), "w") as f:
                f.write(text)
            if control:
                with open(os.path.join(self.root, name, "CONTROL"), "w") as f:
                    f.write(control)
        self.runs = {r["name"]: r for r in results.kappa_runs([self.root], [{"part": "g([0-9]+)$", "means": "q grid {1}"}])}

    def tearDown(self):
        self.tmp.cleanup()

    def test_a_name_is_split_into_source_fit_and_grid(self):
        self.assertEqual(results.split_name("TORCH_x_ls_g18"), ("TORCH_x", "ls", "18"))
        self.assertEqual(results.split_name("DFT_ls_g18"), ("DFT", "ls", "18"))
        self.assertEqual(results.split_name("DFT_rfe"), ("DFT", "rfe", ""))
        self.assertEqual(results.split_name("DFT_ls_no3rd"), ("DFT_ls_no3rd", "", ""))
        self.assertEqual(results.split_name("plain_g7"), ("plain", "", "7"))

    def test_the_grid_is_the_one_of_control_and_the_name_only_without_it(self):
        self.assertEqual((results.grid_key({"ngrid": "18 18 18"}), results.grid_key({"ngrid": "8 8 4"}), results.grid_key({}, "12"), results.grid_key({})), ("18", "8 8 4", "12", ""))
        self.assertEqual((results.grid_words("18"), results.grid_words("8 8 4"), results.grid_words("")), ("18 × 18 × 18", "8 × 8 × 4", ""))
        self.assertEqual(sorted(["10", "", "18", "8 8 4"], key=results.grid_points, reverse=True), ["18", "10", "8 8 4", ""])
        self.assertEqual({n: (r["source"], r["method"], r["grid"]) for n, r in self.runs.items()},
                         {"DFT_ls": ("DFT", "ls", "10"), "TORCH_x_ls": ("TORCH_x", "ls", "10"), "TORCH_x_rfe": ("TORCH_x", "rfe", "10"),
                          "DFT_ls_g18": ("DFT", "ls", "18"), "TORCH_x_ls_g18": ("TORCH_x", "ls", "18"), "TORCH_x_rfe_g18": ("TORCH_x", "rfe", "18"),
                          "TORCH_y_ls_g18": ("TORCH_y", "ls", "10"), "TORCH_z_ls_g12": ("TORCH_z", "ls", "12")})
        self.assertIn("q grid of 18 × 18 × 18 points", {a["label"]: a["text"] for a in self.runs["DFT_ls_g18"]["about"]}["ShengBTE"])
        self.assertIn("from the name", {a["label"]: a["text"] for a in self.runs["TORCH_z_ls_g12"]["about"]}["ShengBTE"])

    def test_a_name_that_disagrees_with_control_is_warned_about(self):
        wrong = self.runs["TORCH_y_ls_g18"]
        self.assertIn("The name says a q grid of 18 × 18 × 18 but its CONTROL file has 10 × 10 × 10", {a["label"]: a["text"] for a in wrong["about"]}["Warning"])
        self.assertEqual(len(wrong["decoded"]["warn"]), 1)
        self.assertNotIn("Warning", {a["label"] for a in self.runs["TORCH_x_ls_g18"]["about"]})
        self.assertEqual(self.runs["TORCH_x_ls_g18"]["decoded"]["warn"], [])

    def test_a_run_is_measured_only_against_the_reference_of_its_fit_and_grid(self):
        runs = list(self.runs.values())
        self.assertEqual(results.reference_of(self.runs["TORCH_x_ls_g18"], runs)["name"], "DFT_ls_g18")
        self.assertEqual(results.reference_of(self.runs["TORCH_x_ls"], runs)["name"], "DFT_ls")
        self.assertEqual(results.reference_of(self.runs["TORCH_y_ls_g18"], runs)["name"], "DFT_ls")
        self.assertIsNone(results.reference_of(self.runs["TORCH_x_rfe_g18"], runs))
        self.assertIsNone(results.reference_of(self.runs["TORCH_z_ls_g12"], runs))
        self.assertIsNone(results.reference_of(self.runs["TORCH_x_ls_g18"], [r for r in runs if r["name"] != "DFT_ls_g18"]))
        other = dict(self.runs["DFT_ls_g18"], material="Other")
        self.assertIsNone(results.reference_of(self.runs["TORCH_x_ls_g18"], [other]))
        fine = results.difference(self.runs["TORCH_x_ls_g18"], results.reference_of(self.runs["TORCH_x_ls_g18"], runs))
        coarse = results.difference(self.runs["TORCH_x_ls"], results.reference_of(self.runs["TORCH_x_ls"], runs))
        self.assertAlmostEqual(fine[0]["pct"], -13.636363636)
        self.assertAlmostEqual(coarse[0]["pct"], -5.0)
        self.assertEqual(results.comparable(self.runs["TORCH_x_ls_g18"], self.runs["DFT_ls_g18"]), [])
        self.assertEqual(results.comparable(self.runs["TORCH_x_ls_g18"], self.runs["DFT_ls"]), ["q grid differs (18 × 18 × 18 against 10 × 10 × 10)"])

    def test_the_report_keeps_each_grid_on_its_own_pages(self):
        try:
            import matplotlib  # noqa: F401
        except ImportError:
            self.skipTest("matplotlib is not installed")
        seen = []
        real = results.difference

        def spy(run, reference, which="conv"):
            seen.append((run["name"], reference["name"]))
            return real(run, reference, which)
        results.difference = spy
        try:
            path = reports.kappa_report(list(self.runs.values()), "DFT", os.path.join(self.tmp.name, "reports"))
        finally:
            results.difference = real
        self.assertTrue(os.path.getsize(path) > 2000)
        self.assertEqual(sorted(seen), [("TORCH_x_ls", "DFT_ls"), ("TORCH_x_ls_g18", "DFT_ls_g18"), ("TORCH_y_ls_g18", "DFT_ls")])
        with self.assertRaises(ValueError):
            reports.kappa_report([self.runs["TORCH_x_ls"]], "DFT", os.path.join(self.tmp.name, "reports"))


class Potentials(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = os.path.join(self.tmp.name, "project", "runs")
        os.makedirs(self.root)
        for name, test in (("good", 1.0), ("bad", 3.0)):
            with open(os.path.join(self.root, name + ".json"), "w") as f:
                json.dump({"args": {"split": "tt"}, "cfg": {"rc_r": 6}, "seconds": 10,
                           "test": {"A": {"rel_pct": test, "F_meV_A": 5.0, "E_meV_atom": 0.1}, "B": {"rel_pct": test + 1, "F_meV_A": 6.0, "E_meV_atom": 0.1}},
                           "train": {"A": {"rel_pct": 0.5, "F_meV_A": 2.0, "E_meV_atom": 0.1}},
                           "rows": [{"src": "A", "job": "job-01", "dft_frms_meV": 100.0, "F_meV_A": 5.0, "rel_pct": 5.0, "E_meV_atom": 0.1, "test": True}]}, f)
        with open(os.path.join(self.root, "good.log"), "w") as f:
            f.write(LOG)
        with open(os.path.join(self.root, "notarun.json"), "w") as f:
            f.write("[1, 2]")

    def tearDown(self):
        self.tmp.cleanup()

    def test_training_curve(self):
        points = results.parse_training_log(LOG)
        self.assertEqual([(p["step"], p["train"], p["test"], p["phase"]) for p in points],
                         [(1, 400.0, 500.0, "Adam"), (250, 200.0, 300.0, "Adam"), (4250, 10.0, 150.0, "L-BFGS")])

    def test_runs_sorted_by_held_out_error(self):
        runs = results.potential_runs([self.root])
        self.assertEqual([r["name"] for r in runs], ["good", "bad"])
        self.assertAlmostEqual(runs[0]["test"], 1.5)
        self.assertAlmostEqual(runs[0]["train"], 0.5)

    def test_run_name_decoded_and_checked(self):
        rules = [{"part": "AB$", "means": "set AB", "short": "ab"},
                 {"part": "rc([0-9])([0-9])", "means": "cutoffs {1} and {2}", "short": "rc {1}/{2}", "check": {"rc_r": "{1}", "rc_a": "{2}"}},
                 {"part": "s([0-9]+)", "means": "seed {1}", "short": "seed {1}", "check": {"seed": "{1}"}}]
        d = results.decode_name("AB_rc75s2_zz", rules, {"cfg": {"rc_r": 7.0, "rc_a": 5.0}, "args": {"seed": 2}})
        self.assertEqual(d["short"], "ab, rc 7/5, seed 2")
        self.assertEqual(d["unknown"], ["zz"])
        self.assertEqual(d["warn"], [])
        self.assertEqual([p["ok"] for p in d["parts"]], [None, True, True, None])
        bad = results.decode_name("AB_rc76", rules, {"cfg": {"rc_r": 7.0, "rc_a": 5.0}})
        self.assertEqual(len(bad["warn"]), 1)
        self.assertFalse(bad["parts"][1]["ok"])
        self.assertIsNone(results.decode_name("AB_rc75", []))
        run = results.potential_runs([self.root], None, rules)[0]
        self.assertIn("decoded", run)

    def test_held_out_without_the_hardest_structure(self):
        rows = [{"src": "R", "job": f"job-0{k}", "rel_pct": p, "test": True} for k, p in ((1, 1.0), (2, 2.0), (3, 9.0))]
        rows.append({"src": "R", "job": "job-04", "rel_pct": 50.0, "test": False})
        wo, hardest = results.held_out_without_hardest({"rows": rows})
        self.assertAlmostEqual(wo, 1.5)
        self.assertEqual(hardest, {"structure": "R job-03", "pct": 9.0})
        self.assertEqual(results.held_out_without_hardest({"rows": rows[:2]}), (None, None))
        self.assertIsNone(results.potential_runs([self.root])[0]["test_wo"])

    def test_element_from_the_run_file(self):
        self.assertEqual(results.element_of({"element": "Ge"}, "x"), "Ge")
        self.assertEqual(results.element_of({"args": {"elements": ["Mg", "O"]}}, "x"), "MgO")
        self.assertEqual(results.element_of({"element": "Ge"}, "x", {"Si": {"names": ["x"]}}), "Ge")

    def test_element_from_the_rules(self):
        rules = {"Aa": {"splits": ["tt"], "sets": ["shared"]}, "Bb": {"names": ["K_*"], "sets": ["shared", "own"]}}
        run = {"args": {"split": "tt"}, "rows": [{"src": "own"}]}
        self.assertEqual(results.element_of(run, "K_1", rules), "Aa")
        self.assertEqual(results.element_of({"rows": [{"src": "other"}]}, "K_1", rules), "Bb")
        self.assertEqual(results.element_of({"test": {"own": {}, "all": {}}}, "run", rules), "Bb")
        self.assertEqual(results.element_of({"rows": [{"src": "other"}]}, "run", rules), "")

    def test_formula(self):
        self.assertEqual(results.formula("PbTe"), "PbTe")

    def test_a_conductivity_run_described_in_plain_words(self):
        run = {"source": "TORCH_x", "method": "rfe", "control": {"ngrid": "22 22 22", "scell": "4 4 4", "nonanalytic": False}, "conv": [1], "rta": []}
        about = {line["label"]: line["text"] for line in results.describe_kappa(run)}
        self.assertEqual(about["Forces"], "The forces come from the potential TORCH_x instead of VASP.")
        self.assertIn("RFE", about["Fit"])
        self.assertEqual(about["ShengBTE"], "ShengBTE used a q grid of 22 × 22 × 22 points and force constants from a 4 × 4 × 4 supercell. It has the iterative solution.")
        self.assertIn("VASP (DFT)", results.describe_kappa({"source": "DFT", "method": "", "control": {}})[0]["text"])

    def test_names_in_formulas(self):
        self.assertEqual([results.formula(x) for x in ("C", "MgO", "CoSb3", "Rattle30", "Hiphive1", "all", "")], ["C", "MgO", "CoSb3", "", "", "", ""])

    def test_material_of_a_control_file(self):
        self.assertEqual(results.control_material(" elements='C',\n types=1 1 1 1 1 1 1 1,\n"), "C")
        self.assertEqual(results.control_material(' elements="Co" "Sb"\n types=1 1 1 1 2 2 2 2 2 2 2 2 2 2 2 2\n'), "CoSb3")
        self.assertEqual(results.control_material(" elements='Mg','O'\n"), "MgO")
        self.assertEqual(results.control_material(CONTROL), "")

    def test_a_new_result_changes_the_stamp(self):
        cfg = {"kappa": [], "runs": [self.root]}
        before = results.stamp(cfg)
        with open(os.path.join(self.root, "new.json"), "w") as f:
            json.dump({"test": {}, "rows": [{"src": "MgO"}]}, f)
        self.assertNotEqual(results.stamp(cfg), before)
        self.assertEqual({r["name"]: r["element"] for r in results.potential_runs([self.root])}["new"], "MgO")

    def test_element_from_a_data_set_named_as_a_symbol(self):
        self.assertEqual(results.element_of({"rows": [{"src": "Si"}, {"src": "Rattle"}]}, "x"), "Si")
        self.assertEqual(results.element_of({"rows": [{"src": "Si"}, {"src": "C"}]}, "x"), "")
        self.assertEqual(results.element_of({"rows": [{"src": "Rattle"}]}, "C_2layer"), "")

    def test_runs_carry_their_element(self):
        runs = results.potential_runs([self.root], {"Aa": {"names": ["good"]}, "Cc": {"splits": ["tt"]}})
        self.assertEqual({r["name"]: r["element"] for r in runs}, {"good": "Cc", "bad": "Cc"})
        runs = results.potential_runs([self.root], {"Aa": {"names": ["good"]}})
        self.assertEqual({r["name"]: r["element"] for r in runs}, {"good": "Aa", "bad": "B"})

    def test_a_run_described_in_plain_words(self):
        data = {"cfg": {"rc_r": 7.0, "rc_a": 5.0, "n_r": 10, "n_a": 10, "k_r": 16, "k_a": 16, "lmax": 8, "hidden": [128], "act": "tanh"},
                "args": {"split": "fold3", "epochs": 1500, "lbfgs": 4000, "init": None, "seed": 1}, "n_params": 13303,
                "rows": [{"src": "A", "test": False}, {"src": "A", "test": False}, {"src": "B", "test": True}, {"src": "C", "test": False, "role": "unseen"}]}
        about = {line["label"]: line["text"] for line in results.describe_run(data)}
        self.assertIn("up to 7 Å for distances and 5 Å for angles", about["Model"])
        self.assertIn("one hidden layer of 128 neurons (tanh)", about["Model"])
        self.assertIn("13303 parameters", about["Model"])
        self.assertEqual(about["Data"], "Trained on 2 structures (A). Checked on 1 structure it never saw (B). 1 more was left out of both (C). This choice of structures is the split called fold3.")
        self.assertEqual(about["Training"], "1500 steps of Adam, then 4000 steps of L-BFGS. It started from random weights. Seed 1.")
        self.assertEqual(results.brief_run(data), "cutoffs 7 and 5 Å; 128 neurons; 2 trained, 1 held out")
        data["args"]["lbfgs_tol"] = 1e-07
        about = {line["label"]: line["text"] for line in results.describe_run(data)}
        self.assertTrue(about["Training"].startswith("1500 steps of Adam, then at most 4000 steps of L-BFGS (it stops earlier when the loss changes by less than 1e-07)."))
        warm = results.describe_run({"args": {"epochs": 10, "init": "runs/base_v1.pt", "rescale": True}, "rows": [{"src": "A", "test": False}]})
        self.assertIn("No structure was held out", warm[0]["text"])
        self.assertIn("started from the model base_v1, with the descriptor scale recomputed", warm[1]["text"])
        self.assertEqual(results.describe_run({}), [])
        self.assertTrue(all(r["about"] and "brief" in r for r in results.potential_runs([self.root])))

    def test_run_detail(self):
        run = results.potential_run([self.root], "good")
        self.assertEqual(len(run["curve"]), 3)
        self.assertEqual(run["rows"][0]["role"], "test")
        self.assertIsNone(results.potential_run([self.root], "missing"))
        self.assertIsNone(results.potential_run([self.root], "../good"))



class HeldCase(unittest.TestCase):
    def test_a_run_with_a_common_held_out_group_is_scored_on_it(self):
        with tempfile.TemporaryDirectory() as tmp:
            run = {"material": "Ge", "test": {"A": {"rel_pct": 1.0}, "all": {"rel_pct": 1.0}},
                   "held": {"A": {"rel_pct": 1.0, "S_GPa": 0.2}, "B": {"rel_pct": 5.0, "S_GPa": 0.6}, "all": {"rel_pct": 3.0, "S_GPa": 0.4}}, "train": {"all": {"rel_pct": 0.5}},
                   "rows": [{"src": "A", "job": "1", "rel_pct": 1.0, "role": "test", "test": True, "held": True}, {"src": "B", "job": "2", "rel_pct": 4.0, "role": "unseen", "held": True},
                            {"src": "B", "job": "3", "rel_pct": 6.0, "role": "unseen", "held": True}, {"src": "A", "job": "4", "rel_pct": 0.5, "role": "train", "held": False}]}
            with open(os.path.join(tmp, "GeX.json"), "w") as f:
                json.dump(run, f)
            r = results.potential_runs([tmp])[0]
            self.assertAlmostEqual(r["test"], 3.0)
            self.assertEqual((r["stress"], r["common_test"], r["sets"]["B"]), (0.4, True, 5.0))
            self.assertAlmostEqual(r["test_wo"], 2.5)
            self.assertEqual(r["hardest"]["structure"], "B 3")


class StudyCase(unittest.TestCase):
    def test_a_comparison_is_found_by_its_data_folder_and_its_files_stay_inside(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = os.path.join(tmp, "Mg_data", "study", "_compare")
            os.makedirs(d)
            with open(os.path.join(d, "compare.json"), "w") as f:
                json.dump({"material": "MgX", "made": "2026-11-18 09:00", "models": [{"name": "MgX_ref"}, {"name": "MgX2_ref"}],
                           "conclusions": {"best_short": "Best all-round: MgX_ref"}}, f)
            for name in ("kappa.png", "MgX_compare.pdf"):
                open(os.path.join(d, name), "w").close()
            pat = [os.path.join(tmp, "*_data", "study")]
            c = results.study_compares(pat)
            self.assertEqual([x["id"] for x in c], ["Mg_data"])
            self.assertEqual(c[0]["figures"], ["kappa"])
            self.assertTrue(c[0]["pdf"])
            self.assertEqual(results.study_names(pat), {})
            self.assertTrue(results.compare_file(pat, "Mg_data", "pdf").endswith("MgX_compare.pdf"))
            self.assertTrue(results.compare_file(pat, "Mg_data", "kappa").endswith("kappa.png"))
            self.assertIsNone(results.compare_file(pat, "Mg_data", "eos"))
            self.assertIsNone(results.compare_file(pat, "Mg_data", "../../secret"))
            self.assertIsNone(results.compare_file(pat, "../Mg_data", "pdf"))
            self.assertIsNone(results.compare_file(pat, "Other", "folder"))

    def test_a_study_is_found_by_model_name_and_its_files_stay_inside_its_folder(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = os.path.join(tmp, "Mg_data", "study", "MgX_ref")
            os.makedirs(d)
            study = {"made": "2026-11-17 15:19", "trained_on": ["MDNPT"], "held_out_fifth": {"MDNPT": {"n": 48, "F_meV_A": 4.7, "rel_pct": 0.63}, "all": None},
                     "elastic": {"structures": 144, "reference_a_A": 4.2573, "dft": {"C11": 280.3, "C12": 89.8, "P0": -0.2}, "model": {"C11": 284.3, "C12": 90.8, "P0": -0.6},
                                 "dft_err": {"C11": 0.1}, "model_err": {"C11": 0.2}},
                     "eos": {"dft": {"B0_GPa": 150.0}, "model": {"B0_GPa": 150.6}, "dft_E": {"a0_A": 4.2628}, "pulay_GPa": 0.39, "V": [1.0]}}
            with open(os.path.join(d, "study.json"), "w") as f:
                json.dump(study, f)
            for name in ("parity.png", "MgX_ref_study.pdf"):
                open(os.path.join(d, name), "wb").close()
            pat = [os.path.join(tmp, "*_data", "study")]
            self.assertEqual(list(results.study_names(pat)), ["MgX_ref"])
            s = results.study_of(pat, "MgX_ref")
            self.assertEqual(([c["name"] for c in s["elastic"]], s["p0"], s["figures"], s["pdf"], list(s["held"])), (["C11", "C12"], [-0.2, -0.6], ["parity"], True, ["MDNPT"]))
            self.assertEqual(s["elastic"][0]["model_err"], 0.2)
            self.assertEqual((sorted(s["eos"]), s["pulay"]), (["dft", "dft_E", "model"], 0.39))
            self.assertTrue(results.study_file(pat, "MgX_ref", "parity").endswith("parity.png"))
            self.assertIsNone(results.study_file(pat, "MgX_ref", "eos"))
            self.assertIsNone(results.study_file(pat, "MgX_ref", "../../secret"))
            self.assertIsNone(results.study_of(pat, "../MgX_ref"))
            self.assertIsNone(results.study_of(pat, "Other"))


class WhenCase(unittest.TestCase):
    def test_a_rule_with_when_is_used_only_for_the_names_it_names(self):
        rules = [{"part": "v1$", "means": "first step on 16 structures", "when": "^Mg"}, {"part": "v1$", "means": "first step on 5 structures"},
                 {"part": "[A-Za-z0-9]+", "means": "something"}]
        self.assertEqual(results.decode_name("MgX_v1", rules)["parts"][-1]["means"], "first step on 16 structures")
        self.assertEqual(results.decode_name("CX_v1", rules)["parts"][-1]["means"], "first step on 5 structures")


if __name__ == "__main__":
    unittest.main()
